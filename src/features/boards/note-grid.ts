import type { JSONContent } from "@tiptap/core";
import type { Note } from "../notes/types";
import { DEFAULT_FONT, DEFAULT_STEP, defaultFontSize, fonts, type FontId, type TextStep } from "../appearance/fonts";
import { COLUMN_GAP, ROW_GAP } from "./arrange";
import { compactCardHeight } from "./board-utils";
import type { DrawingPoint } from "./types";

const CARD_PADDING = 42;
const BOARD_TEXT_SCALE = 16 / defaultFontSize;

function largestFontSize(node: JSONContent): number {
  const attrs: { font?: FontId | null; size?: TextStep | null } | undefined = node.marks?.find((mark) => mark.type === "textStyle")?.attrs;
  const size = fonts[attrs?.font ?? DEFAULT_FONT].sizes[attrs?.size ?? DEFAULT_STEP];
  return Math.max(defaultFontSize, size, ...(node.content ?? []).map(largestFontSize));
}

function estimateNoteHeight(note: Note, width: number) {
  const fontSize = largestFontSize(note.richContent) * BOARD_TEXT_SCALE;
  const lineLength = Math.max(1, Math.floor((width - CARD_PADDING) / (fontSize * 0.6)));
  const lines = note.content.split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / lineLength)), 0);
  return compactCardHeight(lines * fontSize * 1.5, CARD_PADDING);
}

export function arrangeNotes(notes: Note[], center: DrawingPoint, width: number) {
  const columns = Math.ceil(Math.sqrt(notes.length));
  const heights = notes.map((note) => estimateNoteHeight(note, width));
  const rows = Array.from({ length: Math.ceil(notes.length / columns) }, (_, row) => Math.max(...heights.slice(row * columns, (row + 1) * columns)));
  const left = center.x - (columns * width + (columns - 1) * COLUMN_GAP) / 2;
  const top = center.y - (rows.reduce((total, height) => total + height, 0) + (rows.length - 1) * ROW_GAP) / 2;
  return notes.map((note, index) => {
    const row = Math.floor(index / columns);
    return {
      noteId: note.id,
      x: left + (index % columns) * (width + COLUMN_GAP),
      y: top + rows.slice(0, row).reduce((total, height) => total + height + ROW_GAP, 0),
      width,
      height: heights[index],
    };
  });
}
