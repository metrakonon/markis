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

const writerEnabledAtom = atom(false);
export const writerChromeVisibleAtom = atom(true);
export const writerModeAtom = atom(
  (get) => get(writerEnabledAtom),
  (get, set, update: boolean | ((current: boolean) => boolean)) => {
    const current = get(writerEnabledAtom);
    const enabled = typeof update === "function" ? update(current) : update;
    if (enabled === current) return;
    set(writerChromeVisibleAtom, !enabled);
    set(writerEnabledAtom, enabled);
  },
);
