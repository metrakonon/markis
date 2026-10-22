import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { DEFAULT_THEME_ID, themes } from "../themes/presets";
import type { ThemeId } from "../themes/types";

const savedThemeAtom = atomWithStorage<unknown>(
  "markis-theme",
  DEFAULT_THEME_ID,
  undefined,
  { getOnInit: true },
);

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && Object.hasOwn(themes, value);
}

export const themeAtom = atom(
  (get): ThemeId => {
    const saved = get(savedThemeAtom);

    return isThemeId(saved) ? saved : DEFAULT_THEME_ID;
  },
  (get, set, update: ThemeId | ((current: ThemeId) => ThemeId)) => {
    const saved = get(savedThemeAtom);
    const current = isThemeId(saved) ? saved : DEFAULT_THEME_ID;
    const next = typeof update === "function" ? update(current) : update;

    set(savedThemeAtom, isThemeId(next) ? next : DEFAULT_THEME_ID);
  },
);
