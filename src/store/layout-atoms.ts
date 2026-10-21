import { atom } from "jotai";

export type ActivePanel = "explorer" | "search" | null;

export const activePanelAtom = atom<ActivePanel>("explorer");

export const focusModeAtom = atom(false);
