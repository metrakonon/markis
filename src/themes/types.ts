export type ThemeId = "dark" | "light";

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceHover: string;
  foreground: string;
  muted: string;
  primary: string;
  border: string;
};

export type Theme = {
  id: ThemeId;
  name: string;
  colors: ThemeColors;
};
