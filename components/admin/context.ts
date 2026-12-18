'use client';
// What the admin's screens and its editor share: the data, the screen's own choices, and what the buttons do.
import { createContext, useContext } from 'react';
import type { Data, Doc, Pic } from './lib';

// the open editor: a document (a dish, a store, the settings …) or the words and pictures of a page
export type DocEditor = { id: number; page?: undefined; type: string; key: string | null; isNew: boolean; orig: Doc; val: Doc; secs: [string, string[]][]; keys: string[]; title: string };
export type PageEditor = { id: number; page: string; type: 'page'; key: string; isNew: false; orig: Doc; val: Doc; keys: string[]; texts: Record<string, string | null>; images: Record<string, Pic | null>; raw: Record<string, string>; title: string };
export type Editor = DocEditor | PageEditor;

export type ToastOpts = { bad?: boolean; undo?: () => void };

export type Actions = {
  setCat(k: string): void;
  setSoldStore(k: string): void;
  setQ(s: string): void;
  toggleMove(): void;
  // a switch or a price on a screen: saved at once, with Undo
  quick(id: string, shown: unknown, body: unknown, msg: string, undo?: unknown): Promise<void>;
  moveItem(type: string, key: string, by: number): Promise<void>;
  edit(type: string, key?: string | null, o?: { isNew?: boolean; sec?: string }): void;
  openPage(k: string): void;
  signout(): Promise<void>;
  toast(msg: string, o?: ToastOpts): void;
  oops(e: unknown): void;
  // the editor
  closeSheet(force?: boolean): boolean;
  saveEditor(): Promise<void>;
  remove(): Promise<void>;
  updEd(fn: (e: Editor) => Editor): void;
  editorNow(): Editor | null;
  // a store's stock: one dish, topping or shared answer at one store
  stock(store: string, ref: string, set: Doc, msg: string, undo?: Doc): Promise<void>;
  // a shared group from a preset (made the first time), and a new dish filled from a template
  preset(which: string): Promise<string | null>;
  template(k: string): Promise<void>;
  // team accounts
  person(body: Doc, msg: string): Promise<boolean>;
  refresh(): Promise<unknown>;
};

export type AdminState = { D: Data; cat: string; soldStore: string; q: string; move: boolean; pending: Record<string, unknown>; A: Actions };
export const AdminCtx = createContext<AdminState | null>(null);
export const useAdmin = () => useContext(AdminCtx)!;

export type EdState = { D: Data; E: Editor; A: Actions };
export const EdCtx = createContext<EdState | null>(null);
export const useEd = () => useContext(EdCtx)!;
