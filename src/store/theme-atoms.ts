import { atomWithStorage } from "jotai/utils";
import type { ThemeId } from "../themes/types";

export const themeAtom = atomWithStorage<ThemeId>(
  "markis-theme",
  "dark",
  undefined,
  { getOnInit: true },
);
