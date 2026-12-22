import type { Theme } from "./types";

export const themes = {
  dark: {
    id: "dark",
    name: "Dark",
    colorScheme: "dark",
    colors: {
      background: "#161821",
      surface: "#1e202b",
      surfaceHover: "#292c3a",
      foreground: "#e4e7ef",
      muted: "#9298ad",
      primary: "#8b9cf7",
      border: "#35394a",
    },
    note: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      radius: "1rem",
      shadow: "0 12px 36px rgb(0 0 0 / 18%)",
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
      foreground: "#252936",
      muted: "#747b8c",
      primary: "#596ad6",
      border: "#dfe2e9",
    },
    note: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      radius: "1rem",
      shadow: "0 12px 36px rgb(25 30 45 / 8%)",
    },
  },
  "tokyo-night": {
    id: "tokyo-night",
    name: "Tokyo Night",
    colorScheme: "dark",
    colors: {
      background: "#1a1b26",
      surface: "#16161e",
      surfaceHover: "#292e42",
      foreground: "#c0caf5",
      muted: "#a9b1d6",
      primary: "#7aa2f7",
      border: "#3b4261",
    },
    note: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      radius: "1rem",
      shadow: "0 12px 36px rgb(0 0 0 / 18%)",
    },
  },
  "catppuccin-mocha": {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    colorScheme: "dark",
    colors: {
      background: "#1e1e2e",
      surface: "#181825",
      surfaceHover: "#313244",
      foreground: "#cdd6f4",
      muted: "#a6adc8",
      primary: "#cba6f7",
      border: "#45475a",
    },
    note: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      radius: "1rem",
      shadow: "0 12px 36px rgb(0 0 0 / 18%)",
    },
  },
} satisfies Record<string, Theme>;

export const DEFAULT_THEME_ID = "dark";
