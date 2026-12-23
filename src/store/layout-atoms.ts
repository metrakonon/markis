import { atom } from "jotai";
import { isMobileLayout } from "../features/layout/mobile-layout";

export type ActivePanel = "vault" | "search" | null;

export const sidebarWidthAtom = atom(256);
export const activePanelAtom = atom<ActivePanel>(isMobileLayout() ? null : "vault");
export const activeDocumentAtom = atom<"note" | "board">("note");
export const noteBoardOriginAtom = atom<{ boardId: string; placementId: string; noteId: string } | null>(null);
export const selectedBoardIdAtom = atom<string | null>(null);

export const vaultRevealGroupIdAtom = atom<string | null>(null);
