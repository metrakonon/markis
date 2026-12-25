import type { CSSProperties } from "react";

export const fontIds = ["normal", "elegant", "handwritten", "code"] as const;
export const textSteps = ["S", "M", "L", "XL"] as const;
export type FontId = typeof fontIds[number];
export type TextStep = typeof textSteps[number];

type Font = { label: string; family: string; weight: number; sizes: Record<TextStep, number> };

export const DEFAULT_FONT: FontId = "normal";
export const DEFAULT_STEP: TextStep = "M";

export const fonts: Record<FontId, Font> = {
  normal: { label: "Normal", family: '"Nunito", sans-serif', weight: 600, sizes: { S: 18, M: 22, L: 27, XL: 36 } },
  elegant: { label: "Elegant", family: '"Playfair Display", serif', weight: 600, sizes: { S: 18, M: 22, L: 27, XL: 36 } },
  handwritten: { label: "Handwritten", family: '"Caveat", cursive', weight: 700, sizes: { S: 26, M: 31, L: 38, XL: 50 } },
  code: { label: "Code", family: '"JetBrains Mono", monospace', weight: 500, sizes: { S: 16, M: 19, L: 24, XL: 32 } },
};

export const defaultFontSize = fonts[DEFAULT_FONT].sizes[DEFAULT_STEP];

export function fontStyle(font: FontId = DEFAULT_FONT): CSSProperties {
  const { family, weight } = fonts[font];
  return { fontFamily: family, fontWeight: weight };
}

export function scaledFontSize(font: FontId = DEFAULT_FONT, size: number) {
  return size * fonts[font].sizes[DEFAULT_STEP] / defaultFontSize;
}
