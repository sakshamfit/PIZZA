// The admin's line icons: drawn once in the page, used everywhere by name.
const PATHS: Record<string, string> = {
  today: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  menu: 'M3 6c6-3 12-3 18 0L12 21zM9 9h.01M14 9h.01M12 14h.01',
  builder: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v18M3 12h18',
  deals: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  stores: 'M4 9l1-5h14l1 5M5 9v11h14V9M10 20v-5h4v5',
  catering: 'M3 18h18M5 18a7 7 0 0114 0M12 8v3M10 7h4',
  pages: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 2.5h5L16 13h5',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  stock: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  team: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M19 21a7 7 0 00-3-5.7',
  x: 'M6 6l12 12M18 6L6 18',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
};

export function Sprite() {
  return (
    <svg width="0" height="0" aria-hidden="true" {...({ hidden: true } as object)}>
      {Object.entries(PATHS).map(([n, d]) => <symbol key={n} id={'a-' + n} viewBox="0 0 24 24"><path d={d} /></symbol>)}
    </svg>
  );
}

export const Ic = ({ n }: { n: string }) => <svg aria-hidden="true"><use href={'#a-' + n} /></svg>;
