import type { themes } from "./presets";

export type ThemeId = keyof typeof themes;
export type ThemeSelection = ThemeId | "custom";

export type CustomTheme = {
  basePreset: ThemeId;
  colorScheme: "dark" | "light";
  colors: ThemeColors;
  noteBackground: string;
};

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceHover: string;
  foreground: string;
  muted: string;
  primary: string;
  border: string;
};

export type NoteAppearance = {
  background: string;
  border: string;
  radius: string;
  shadow: string;
};

export type Theme = {
  id: string;
  name: string;
  colorScheme: "dark" | "light";
  colors: ThemeColors;
  note: NoteAppearance;
};
