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
} satisfies Record<string, Theme>;

export const DEFAULT_THEME_ID = "dark";
