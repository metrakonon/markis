import type { CSSProperties } from "react";
import { themes } from "./presets";
import type { Theme } from "./types";

function cssVariables(values: Record<string, string>, prefix = "") {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [
    `--${prefix}${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
    value,
  ]));
}

function themeVariables(theme: Theme) {
  return { ...cssVariables(theme.colors), ...cssVariables(theme.note, "note-"), ...cssVariables(theme.object, "object-") };
}

function luminance(color: string) {
  const [red, green, blue] = [1, 3, 5].map((index) => {
    const channel = parseInt(color.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

export function contrastingThemeStyle(background: string): CSSProperties {
  const equalContrastLuminance = 0.19;
  const theme = luminance(background) > equalContrastLuminance ? themes.light : themes.dark;
  return { ...themeVariables(theme), colorScheme: theme.colorScheme } as CSSProperties;
}

export function tintedObjectStyle(color?: string): CSSProperties {
  if (!color) return {};
  return {
    background: color,
    "--object-edge": `color-mix(in srgb, ${color} 84%, black)`,
    "--object-edge-hover": `color-mix(in srgb, ${color} 68%, black)`,
    "--object-ring": `color-mix(in oklab, ${color} 55%, var(--foreground))`,
  } as CSSProperties;
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;

  for (const [property, value] of Object.entries(themeVariables(theme))) {
    root.style.setProperty(property, value);
  }

  root.dataset.theme = theme.id;
  root.style.colorScheme = theme.colorScheme;
}
