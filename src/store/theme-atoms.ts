import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { DEFAULT_THEME_ID, themes } from "../themes/presets";
import type { ThemeId } from "../themes/types";
import { isDesktop } from "../features/storage/desktop-storage";
import { desktopSettingsStorage } from "../features/storage/settings-storage";

const savedThemeAtom = atomWithStorage<unknown>(
  "markis-theme",
  DEFAULT_THEME_ID,
  isDesktop ? desktopSettingsStorage : undefined,
  { getOnInit: true },
);

export const themeAtom = atom(
  (get): ThemeId => {
    const saved = get(savedThemeAtom);
    return saved === "light" || saved === "dark" ? saved : DEFAULT_THEME_ID;
  },
  (_get, set, selection: ThemeId) => {
    set(savedThemeAtom, selection);
  },
);

export const resolvedThemeAtom = atom((get) => themes[get(themeAtom)]);
