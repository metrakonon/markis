import { atom } from "jotai";
import { isMobileLayout } from "../features/layout/mobile-layout";

export type ActivePanel = "vault" | "search" | "appearance" | null;

export const sidebarWidthAtom = atom(256);
export const activePanelAtom = atom<ActivePanel>(isMobileLayout() ? null : "vault");
export const activeDocumentAtom = atom<"note" | "board">("note");
export const noteBoardOriginAtom = atom<{ boardId: string; placementId: string; noteId: string } | null>(null);
export const selectedBoardIdAtom = atom<string | null>(null);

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
