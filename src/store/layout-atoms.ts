import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export type ActivePanel = "workspace" | "vault" | "appearance" | null;

export const activePanelAtom = atom<ActivePanel>("vault");
export const activeDocumentAtom = atom<"note" | "board">("note");
export const selectedBoardIdAtom = atom<string | null>(null);

export const workspaceGroupIdAtom = atomWithStorage<string | null>(
  "markis-workspace-group",
  null,
  undefined,
  { getOnInit: true },
);

export const vaultRevealGroupIdAtom = atom<string | null>(null);

export const focusModeAtom = atom(false);
