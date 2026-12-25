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
      background: "#252427",
      selectionBackground: "var(--surface-active)",
      selectionForeground: "#f1efff",
      inkRed: "#ff8787",
      inkGreen: "#8ce99a",
      inkBlue: "#74c0fc",
      inkAmber: "#ffd43b",
    },
    object: {
      edge: "color-mix(in srgb, var(--foreground) 8%, transparent)",
      edgeHover: "color-mix(in srgb, var(--foreground) 18%, transparent)",
      ring: "color-mix(in srgb, var(--foreground) 45%, transparent)",
      shadow: "inset 0 1px 0 rgb(255 255 255 / 6%), 0 2px 4px rgb(0 0 0 / 50%), 0 3px 15px rgb(196 190 220 / 8%)",
      shadowHover: "inset 0 1px 0 rgb(255 255 255 / 6%), 0 2px 5px rgb(0 0 0 / 50%), 0 4px 18px rgb(196 190 220 / 9%)",
      shadowSelected: "inset 0 1px 0 rgb(255 255 255 / 9%), 0 3px 7px rgb(0 0 0 / 50%), 0 6px 22px rgb(196 190 220 / 10%)",
      shadowLifted: "inset 0 1px 0 rgb(255 255 255 / 10%), 0 6px 12px rgb(0 0 0 / 50%), 0 10px 32px rgb(196 190 220 / 13%)",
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
      background: "#fffdf9",
      selectionBackground: "#f3d489",
      selectionForeground: "#4b2d16",
      inkRed: "#b42338",
      inkGreen: "#217346",
      inkBlue: "#225fa5",
      inkAmber: "#895200",
    },
    object: {
      edge: "color-mix(in srgb, var(--foreground) 11%, transparent)",
      edgeHover: "color-mix(in srgb, var(--foreground) 18%, transparent)",
      ring: "color-mix(in srgb, var(--foreground) 45%, transparent)",
      shadow: "0 1px 3px rgb(58 46 30 / 14%), 0 4px 15px rgb(58 46 30 / 11%)",
      shadowHover: "0 1px 4px rgb(58 46 30 / 14%), 0 5px 19px rgb(58 46 30 / 13%)",
      shadowSelected: "0 2px 5px rgb(58 46 30 / 14%), 0 8px 24px rgb(58 46 30 / 14%)",
      shadowLifted: "0 4px 10px rgb(58 46 30 / 15%), 0 14px 34px rgb(58 46 30 / 18%)",
    },
  },
} satisfies Record<string, Theme>;

export const DEFAULT_THEME_ID = "dark";
