import { atom } from "jotai";
import type { WritingStyle } from "../features/notes/writing-style";

export const writingStyleAtom = atom<WritingStyle>({
  color: null,
  fontFamily: null,
  fontSize: "16px",
});
