import type { themes } from "./presets";

export type ThemeId = keyof typeof themes;

type ThemeColors = {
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
  background: string;
  selectionBackground: string;
  selectionForeground: string;
  inkRed: string;
  inkGreen: string;
  inkBlue: string;
  inkAmber: string;
};

type ObjectAppearance = {
  edge: string;
  edgeHover: string;
  ring: string;
  shadow: string;
  shadowHover: string;
  shadowSelected: string;
  shadowLifted: string;
};

export type Theme = {
  id: string;
  name: string;
  colorScheme: "dark" | "light";
  colors: ThemeColors;
  note: NoteAppearance;
  object: ObjectAppearance;
};
