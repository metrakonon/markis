import { themes } from "./presets";
import type { ThemeId } from "./types";

export function applyTheme(themeId: ThemeId) {
  const theme = themes[themeId];
  const root = document.documentElement;

  for (const [key, value] of Object.entries(theme.colors)) {
    const property = key.replace(
      /[A-Z]/g,
      (letter) => `-${letter.toLowerCase()}`,
    );

    root.style.setProperty(`--${property}`, value);
  }

  root.dataset.theme = theme.id;
  root.style.colorScheme = theme.colorScheme;
}
