import { themes } from "./presets";
import type { CustomTheme, Theme, ThemeId } from "./types";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && Object.hasOwn(themes, value);
}

export function normalizeHexColor(value: string): string | null {
  const hex = value.trim().replace(/^#/, "");
  if (/^[\da-f]{6}$/i.test(hex)) return `#${hex.toLowerCase()}`;
  if (/^[\da-f]{3}$/i.test(hex)) return `#${[...hex].map((character) => character.repeat(2)).join("").toLowerCase()}`;
  return null;
}

export function isCustomTheme(value: unknown): value is CustomTheme {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CustomTheme>;
  if (!isThemeId(candidate.basePreset) || !["dark", "light"].includes(candidate.colorScheme ?? "")) return false;
  if (typeof candidate.noteBackground !== "string" || !normalizeHexColor(candidate.noteBackground)) return false;
  const colors = candidate.colors;
  if (!colors || typeof colors !== "object") return false;
  return Object.keys(themes.dark.colors).every((key) => {
    const color = colors[key as keyof typeof colors];
    return typeof color === "string" && normalizeHexColor(color) !== null;
  });
}

export function createCustomTheme(basePreset: ThemeId): CustomTheme {
  const preset = themes[basePreset];
  return {
    basePreset,
    colorScheme: preset.colorScheme,
    colors: { ...preset.colors },
    noteBackground: preset.note.background === "var(--surface)" ? preset.colors.surface : preset.note.background,
  };
}

export function resolveCustomTheme(custom: CustomTheme): Theme {
  const colors = { ...themes[custom.basePreset].colors };
  for (const key of Object.keys(colors) as (keyof typeof colors)[]) {
    colors[key] = normalizeHexColor(custom.colors[key])!;
  }
  return {
    id: "custom",
    name: "Custom",
    colorScheme: custom.colorScheme,
    colors,
    note: { ...themes[custom.basePreset].note, background: normalizeHexColor(custom.noteBackground)! },
  };
}
