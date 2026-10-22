export type BoardViewport = { x: number; y: number; zoom: number };

type PlacementFrame = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NotePlacement = PlacementFrame & { noteId: string };
export type ImagePlacement = PlacementFrame & { imageId: string; alt: string };
export type BoardPlacement = NotePlacement | ImagePlacement;

export type Board = {
  id: string;
  title: string;
  viewport: BoardViewport;
  placements: BoardPlacement[];
};

export function createBoard(): Board {
  return {
    id: "board",
    title: "Board",
    viewport: { x: 0, y: 0, zoom: 1 },
    placements: [],
  };
}
