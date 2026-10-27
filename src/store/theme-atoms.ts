import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { DEFAULT_THEME_ID, themes } from "../themes/presets";
import type { CustomTheme, Theme, ThemeSelection } from "../themes/types";
import { createCustomTheme, isCustomTheme, isThemeId, resolveCustomTheme } from "../themes/custom-theme";
import { isDesktop } from "../features/storage/desktop-storage";
import { desktopSettingsStorage } from "../features/storage/settings-storage";

const savedThemeAtom = atomWithStorage<unknown>(
  "markis-theme",
  DEFAULT_THEME_ID,
  isDesktop ? desktopSettingsStorage : undefined,
  { getOnInit: true },
);

const savedCustomThemeAtom = atomWithStorage<unknown>(
  "markis-custom-theme",
  null,
  isDesktop ? desktopSettingsStorage : undefined,
  { getOnInit: true },
);

export const customThemeAtom = atom(
  (get): CustomTheme | null => {
    const saved = get(savedCustomThemeAtom);
    return isCustomTheme(saved) ? saved : null;
  },
  (_get, set, custom: CustomTheme) => {
    if (isCustomTheme(custom)) set(savedCustomThemeAtom, custom);
  },
);

export const themeAtom = atom(
  (get): ThemeSelection => {
    const saved = get(savedThemeAtom);

    if (saved === "custom" && get(customThemeAtom)) return "custom";
    return isThemeId(saved) ? saved : DEFAULT_THEME_ID;
  },
  (get, set, selection: ThemeSelection) => {
    if (selection === "custom") {
      if (!get(customThemeAtom)) {
        const saved = get(savedThemeAtom);
        set(customThemeAtom, createCustomTheme(isThemeId(saved) ? saved : DEFAULT_THEME_ID));
      }
      set(savedThemeAtom, "custom");
    } else {
      set(savedThemeAtom, isThemeId(selection) ? selection : DEFAULT_THEME_ID);
    }
  },
);

export const resolvedThemeAtom = atom((get): Theme => {
  const selection = get(themeAtom);
  const custom = get(customThemeAtom);
  return selection === "custom" && custom ? resolveCustomTheme(custom) : themes[selection === "custom" ? DEFAULT_THEME_ID : selection];
});
