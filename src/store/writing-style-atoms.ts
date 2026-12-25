import { atom } from "jotai";
import { defaultWritingStyle, type WritingStyle } from "../features/notes/writing-style";

export const writingStyleAtom = atom<WritingStyle>(defaultWritingStyle);

export const lastCustomWritingColorAtom = atom<string | null>(null);
