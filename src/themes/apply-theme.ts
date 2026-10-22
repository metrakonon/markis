import { themes } from "./presets";
import type { ThemeId } from "./types";

function applyVariables(
  root: HTMLElement,
  values: Record<string, string>,
  prefix = "",
) {
  for (const [key, value] of Object.entries(values)) {
    const property = key.replace(
      /[A-Z]/g,
      (letter) => `-${letter.toLowerCase()}`,
    );

    root.style.setProperty(`--${prefix}${property}`, value);
  }
}

export function applyTheme(themeId: ThemeId) {
  const theme = themes[themeId];
  const root = document.documentElement;

  applyVariables(root, theme.colors);
  applyVariables(root, theme.note, "note-");

  root.dataset.theme = theme.id;
  root.style.colorScheme = theme.colorScheme;
}
