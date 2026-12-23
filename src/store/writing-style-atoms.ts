import { atom } from "jotai";
import { DEFAULT_WRITING_SIZE, type WritingStyle } from "../features/notes/writing-style";

export const writingStyleAtom = atom<WritingStyle>({
  color: null,
  fontFamily: null,
  fontSize: DEFAULT_WRITING_SIZE,
});

export const lastCustomWritingColorAtom = atom<string | null>(null);
