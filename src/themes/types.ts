import type { themes } from "./presets";

export type ThemeId = keyof typeof themes;

type ThemeColors = {
  boardBackground: string;
  background: string;
  surface: string;
  surfaceHover: string;
  surfaceActive: string;
  foreground: string;
  muted: string;
  primary: string;
  border: string;
};

type NoteAppearance = {
  gloss: string;
  background: string;
  selectionBackground: string;
  selectionForeground: string;
  inkRed: string;
  inkGreen: string;
  inkBlue: string;
  inkAmber: string;
};

export type Theme = {
  id: string;
  name: string;
  colorScheme: "dark" | "light";
  colors: ThemeColors;
  note: NoteAppearance;
};
