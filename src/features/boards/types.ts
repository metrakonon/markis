import type { FontId } from "../appearance/fonts";
import { DEFAULT_BOARD_ZOOM, DEFAULT_MINIMAP_AREA } from "./board-utils";

export type BoardViewport = { x: number; y: number; zoom: number };
export type MinimapArea = { x: number; y: number; width: number; height: number };

type PlacementFrame = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NotePlacement = PlacementFrame & {
  noteId: string;
  autoHeight: boolean;
  color?: string;
};
export type ChecklistItem = { id: string; text: string; done: boolean };
export type ChecklistPlacement = PlacementFrame & { items: ChecklistItem[]; autoHeight: boolean; title?: string; color?: string };
export type ImageCrop = { x: number; y: number; width: number; height: number };
export type ImagePlacement = PlacementFrame & { imageId: string; title: string; crop?: ImageCrop };
export type TextPlacement = PlacementFrame & { text: string; fontSize: number; autoWidth: boolean; font?: FontId; color?: string };
export type BoardPlacement = NotePlacement | ImagePlacement | ChecklistPlacement | TextPlacement;

export type DrawingPoint = { x: number; y: number };
export type DrawingTool = "select" | "pen" | "eraser";
export type BoardStroke = {
  id: string;
  points: DrawingPoint[];
  color: string;
  width: number;
  kind?: "rectangle" | "line";
};

export type GroupMargins = Record<"top" | "right" | "bottom" | "left", number>;
export type BoardGroup = { id: string; title: string; color: string; members: string[]; margins?: GroupMargins };
export type ConnectionSide = "top" | "right" | "bottom" | "left";
export type BoardConnection = { id: string; from: string; to: string; fromSide?: ConnectionSide; toSide?: ConnectionSide; color?: string };

export type ConnectionSource = Pick<BoardConnection, "from"> & { fromSide: ConnectionSide };

export type Board = {
  id: string;
  title: string;
  parentGroupId: string | null;
  viewport: BoardViewport;
  placements: BoardPlacement[];
  groups?: BoardGroup[];
  connections?: BoardConnection[];
  strokes: BoardStroke[];
  minimapArea: MinimapArea;
  background?: { color: string };
};

export function createBoard(parentGroupId: string | null = null): Board {
  return {
    id: crypto.randomUUID(),
    title: "Untitled Board",
    parentGroupId,
    viewport: { x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM },
    placements: [],
    strokes: [],
    minimapArea: { ...DEFAULT_MINIMAP_AREA },
  };
}
