# Sanpeggio's customer accounts: API

The web app's account screens call these endpoints. The mobile app can use the same ones.

Customers sign in with their mobile number and a 6-digit code sent by text. There is no password.

## Setup

| | |
|---|---|
| Base URL | Set `NEXT_PUBLIC_ACCOUNT_API` in the web app, for example `https://api.sanpeggios.com/v1`. Without it the web app runs a stand-in that keeps accounts in the browser and shows the code on screen. Use it to click through every screen before the API exists. |
| Format | JSON in and out. Phone numbers are sent as E.164 (`+12055550142`). Times are milliseconds since 1970 (UTC). |
| Auth | `POST /auth/otp/verify` returns a `token`. Send it on every `/me…` call as `Authorization: Bearer <token>`. |
| 401 | The app signs the customer out and asks them to sign in again. Return 401 only for a missing, expired or revoked token. |
| CORS | Allow the site origins (`https://sanpeggios-pizza.vercel.app`, the custom domain, and `http://localhost:6600` for development) with the headers `content-type` and `authorization`. |

## The flow

```
Sign in or join:  phone ─► POST /auth/otp/start ─► code ─► POST /auth/otp/verify
                                                              │
                          isNew: false ◄──────────────────────┤ signed in (profile returned)
                          isNew: true  ─► name, email, choices ─► POST /me ─► signed in (+25 points)

Change number:    new phone ─► POST /me/phone/start ─► code ─► POST /me/phone/verify
```

## Objects

### Profile

Every `/me…` call that changes something returns the whole profile as `{ "profile": Profile }`.

```json
{
  "id": "c_8f2k1x9a",
  "first": "Maria",
  "last": "Lopez",
  "name": "Maria Lopez",
  "phone": "(205) 555-0142",
  "email": "maria@example.com",
  "points": 70,
  "joined": 1796804692318,
  "prefs": { "orderTexts": true, "dealTexts": false, "dealEmails": true },
  "addresses": [
    { "id": "a_ck2ik36x", "label": "Home", "line": "16 Chelsea Corners Way, Chelsea, AL 35043", "apt": "", "notes": "Blue door, ring twice", "isDefault": true }
  ],
  "hist": [
    { "at": 1796804848330, "pts": 45, "why": "Order SP 1042" },
    { "at": 1796804692318, "pts": 25, "why": "Joined Sanpeggio’s Rewards" }
  ]
}
```

| Field | Notes |
|---|---|
| `phone` | Shown as written. The app accepts it formatted or as E.164. |
| `email` | Optional, used for receipts. An empty string means none. |
| `points` | The current balance. The server owns it (see Points). |
| `prefs.orderTexts` | Texts when the order is ready or on its way. On by default. |
| `prefs.dealTexts` | Marketing texts. Off by default. Record when it was turned on (consent), and honour a STOP reply. |
| `prefs.dealEmails` | Marketing email. Can be on only while there is an email. Turn it off if the email is cleared. |
| `addresses` | Saved delivery addresses. Exactly one is `isDefault` whenever the list is not empty. `notes` is the note for the driver (max 140 characters). `label` is `Home`, `Work` or a name the customer types (max 24 characters). |
| `hist` | Points history, newest first. The app shows the latest 5 and can expand to 60. `pts` is negative for a reward used or a cancelled order. |

## Endpoints

| Method | Path | Token | Body | Returns |
|---|---|---|---|---|
| POST | `/auth/otp/start` | no | `{ phone }` | `{ resendIn }` |
| POST | `/auth/otp/verify` | no | `{ phone, code }` | `{ token, isNew, profile }` |
| POST | `/me` | yes | NewProfile | `{ profile }` |
| GET | `/me` | yes | | `{ profile }` |
| PATCH | `/me` | yes | `{ first?, last?, email?, prefs? }` | `{ profile }` |
| POST | `/me/phone/start` | yes | `{ phone }` | `{ resendIn }` |
| POST | `/me/phone/verify` | yes | `{ phone, code }` | `{ profile }` |
| POST | `/me/addresses` | yes | Address without `id` | `{ profile }` |
| PATCH | `/me/addresses/:id` | yes | Address | `{ profile }` |
| DELETE | `/me/addresses/:id` | yes | | `{ profile }` |
| POST | `/me/orders/claim` | yes | `{ orderId }` | `{ profile, points }` |
| POST | `/auth/logout` | yes | | `{}` |
| DELETE | `/me` | yes | | `{}` |

### POST /auth/otp/start

```json
{ "phone": "+12055550142" }
→ 200 { "resendIn": 30 }
```

- Text a random 6-digit code: *"Your Sanpeggio's code is 838400. It expires in 10 minutes."*
- The code lasts 10 minutes and allows 5 tries. A new code replaces the old one.
- Allow a new code for the same number only after 30 seconds. Until then, return the seconds left in `resendIn` and send nothing.
- Return the same answer whether or not the number has an account.
- Store a hash of the code, not the code.
- Rate-limit by number and by IP, for example 5 codes per number per hour. Return `rate_limited` when it is reached.

### POST /auth/otp/verify

```json
{ "phone": "+12055550142", "code": "838400" }
→ 200 { "token": "…", "isNew": false, "profile": { …Profile } }
→ 200 { "token": "…", "isNew": true,  "profile": null }
```

- `isNew: false`: the number has an account. The customer is signed in, and the app shows "Welcome back".
- `isNew: true`: no account yet. The token is good only for `POST /me`, the join step.
- Errors: `code_wrong` (with `attemptsLeft`), `code_expired`, `too_many_attempts`.

### POST /me (join)

```json
{
  "first": "Sam", "last": "Rivera", "email": "",
  "prefs": { "orderTexts": true, "dealTexts": true, "dealEmails": false },
  "claimOrder": "1043"
}
→ 201 { "profile": { …Profile } }
```

- Add 25 join points with the history line `Joined Sanpeggio’s Rewards`.
- `claimOrder` is optional. It is set when the customer joins from an order's confirmation page ("Keep the 49 points from this order").
  - Add that order's points only if the order's phone matches the account's and no account has claimed it before.
- `first` is required. `last` and `email` are optional.
- Errors: `invalid_email`, `already_joined`.

### PATCH /me

Send only the fields that change. `name` is `first` + `last`.

The app updates message settings immediately when a switch is tapped. If the call fails, it switches back.

### POST /me/phone/start, POST /me/phone/verify

These move the account to a new number, with the same code rules as sign-in.

- `start` returns `phone_taken` if the new number already has an account.
- After `verify`, codes and order texts go to the new number.

### Addresses

- `POST` adds an address. `PATCH` changes one. `DELETE` removes one.
- The server keeps exactly one default:
  - The first address is the default.
  - Setting `isDefault: true` clears it on the others.
  - Deleting the default makes the first remaining address the default.
- `line` must contain a house number. The app also requires a house number, street and city.

### POST /me/orders/claim

```json
{ "orderId": "SP1043" }
→ 200 { "profile": { …Profile }, "points": 49 }
```

An existing member placed an order as a guest, then signed in from its confirmation page. The order's points are added once, with the same phone check as `claimOrder`. Return `points: 0` if nothing was added.

### DELETE /me

- Delete the profile, addresses, message choices and points.
- Keep order records, which the store needs for its books, without the link to the account.
- Revoke all tokens.
- Stop deal texts and emails.

App stores require this for any app with sign-in.

## Errors

```json
→ 4xx { "error": { "code": "code_wrong", "message": "That code isn’t right. 4 tries left.", "attemptsLeft": 4 } }
```

The app shows `message` as written, so write it for customers.

| Code | Status | Message the app expects |
|---|---|---|
| `invalid_phone` | 400 | Enter a 10-digit US mobile number. |
| `rate_limited` | 429 | Too many codes. Try again in a few minutes. |
| `code_wrong` | 400 | That code isn’t right. N tries left. |
| `code_expired` | 400 | That code has expired. Send a new one. |
| `too_many_attempts` | 400 | Too many tries. Send a new code. |
| `phone_taken` | 409 | That number already has an account. Sign out and sign in with it instead. |
| `invalid_email` | 400 | Check the email address. |
| `already_joined` | 409 | This number already has an account. |
| `not_found` | 404 | That address was already removed. |
| (any other) | 5xx | Something went wrong on our side. Try again. |

## Points

These are the rules the screens show, the same as the stores' Toast rewards.

- 25 points for joining.
- 1 point per dollar of the order's subtotal after discounts, rounded down (before tax, fees and tip).
- 80 points give $5.00 off an order. Using the reward takes 80 points (history line `Reward used · …`).
- Cancelling an order takes back its points and returns a reward it used (`Order SP 1042 cancelled`, `Reward given back`).
- Add points when the order is placed. If an order can't be completed, take them back.

The server is the record. Today the web app adds an order's points on the device for an instant display. When the order API exists, send the customer's token with the order. The server then links the order and adds the points, and the app reloads the profile with `GET /me` when it opens.

The order is assembled in `lib/order/bag-actions.ts` (`place`).

## Screens

The screens live at https://sanpeggios-pizza.vercel.app/order once they are deployed, and at `http://localhost:6600/order` in development.

| Screen | Where |
|---|---|
| Sign in or join (phone → code → join) | The header's account button (desktop), More → "Sign in or join", the checkout's rewards row, the order confirmation. Code: `components/order/sheets/AccountSheet.tsx` |
| Account | `/order/account`: profile, rewards and history, details, delivery addresses, message settings, sign out, delete. Code: `components/order/views/Account.tsx` |
| Edit details, Add/Edit address, Delete account | Sheets opened from the account page. Code: `components/order/sheets/AccountEdit.tsx` |
| Saved addresses at delivery | "Where & when" → Delivery fills in the default address and shows a chip for each saved one. The address's driver note fills the checkout's drop-off note. |
| API calls | `lib/order/account.ts`. Every call above, plus the stand-in used without `NEXT_PUBLIC_ACCOUNT_API`. |
