import { DEFAULT_BOARD_ZOOM, DEFAULT_MINIMAP_AREA } from "./board-utils";

export type BoardViewport = { x: number; y: number; zoom: number };
export type BoardBackground = { pattern: "none" | "dots" | "grid"; color: string | null };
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
};
export type ChecklistItem = { id: string; text: string; done: boolean };
export type ChecklistPlacement = PlacementFrame & { items: ChecklistItem[]; autoHeight: boolean };
export type ImagePlacement = PlacementFrame & { imageId: string; alt: string; caption?: string; framed?: boolean };
export type BoardPlacement = NotePlacement | ImagePlacement | ChecklistPlacement;

export type DrawingPoint = { x: number; y: number };
export type DrawingTool = "select" | "pen" | "eraser" | "rectangle" | "line";
export type BoardStroke = {
  id: string;
  points: DrawingPoint[];
  color: string;
  width: number;
  kind?: "rectangle" | "line";
};

export type Board = {
  id: string;
  title: string;
  parentGroupId: string | null;
  viewport: BoardViewport;
  placements: BoardPlacement[];
  strokes: BoardStroke[];
  minimapArea: MinimapArea;
  background?: BoardBackground;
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
