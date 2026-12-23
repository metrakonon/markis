import type { Theme } from "./types";

export const themes = {
  dark: {
    id: "dark",
    name: "Dark",
    colorScheme: "dark",
    colors: {
      background: "#121212",
      surface: "#191919",
      surfaceHover: "#292929",
      surfaceActive: "#404040",
      foreground: "#e2e2ea",
      muted: "#a4a3b0",
      primary: "#c8c8c8",
      border: "#373641",
    },
    note: {
      background: "#29282b",
      gloss: "#222222",
      selectionBackground: "var(--surface-active)",
      selectionForeground: "#f1efff",
      inkRed: "#ff8787",
      inkGreen: "#8ce99a",
      inkBlue: "#74c0fc",
      inkAmber: "#ffd43b",
    },
  },
  light: {
    id: "light",
    name: "Light",
    colorScheme: "light",
    colors: {
      background: "#f7f7f9",
      surface: "#ffffff",
      surfaceHover: "#eeeeF3",
      surfaceActive: "var(--surface-hover)",
      foreground: "#252936",
      muted: "#747b8c",
      primary: "#596ad6",
      border: "#dfe2e9",
    },
    note: {
      background: "#fcfaf6",
      gloss: "#ffffff",
      selectionBackground: "#f3d489",
      selectionForeground: "#4b2d16",
      inkRed: "#b42338",
      inkGreen: "#217346",
      inkBlue: "#225fa5",
      inkAmber: "#895200",
    },
  },
} satisfies Record<string, Theme>;

export const DEFAULT_THEME_ID = "dark";
