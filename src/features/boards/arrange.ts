import { groupFrame } from "./group-utils";
import { boundsOf, type SnapFrame } from "./snap-guides";
import type { Board, BoardPlacement } from "./types";

export type Arrangement = "tidy" | "left" | "center" | "top";

type Block = { ids: string[]; frame: SnapFrame };

export const COLUMN_GAP = 32;
export const ROW_GAP = 64;

function blocksOf(board: Board, ids: string[]): Block[] {
  const items = board.placements.filter((item) => ids.includes(item.id));
  const groups = (board.groups ?? []).filter((group) => group.members.every((id) => ids.includes(id)));
  const grouped = new Set(groups.flatMap((group) => group.members));
  const blocks = [
    ...groups.map((group) => ({ ids: group.members, frame: groupFrame(items.filter((item) => group.members.includes(item.id)), group.margins) })),
    ...items.filter((item) => !grouped.has(item.id)).map((item) => ({ ids: [item.id], frame: item })),
  ];
  return blocks.length > 1 ? blocks : items.map((item) => ({ ids: [item.id], frame: item }));
}

function sharesRow(a: SnapFrame, b: SnapFrame) {
  const overlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return overlap > Math.min(a.height, b.height) / 2;
}

function rowsOf(blocks: Block[]) {
  const rows: Block[][] = [];
  for (const block of blocks.toSorted((a, b) => a.frame.y - b.frame.y)) {
    const row = rows.at(-1);
    if (row && sharesRow(row[0].frame, block.frame)) row.push(block);
    else rows.push([block]);
  }
  return rows.flatMap((row) => {
    const width = row.reduce((total, { frame }) => total + frame.width, 0);
    const piled = width > boundsOf(row.map(({ frame }) => frame)).width * 1.5;
    const columns = piled ? Math.ceil(Math.sqrt(row.length)) : row.length;
    const sorted = row.toSorted((a, b) => a.frame.x - b.frame.x);
    return Array.from({ length: Math.ceil(row.length / columns) }, (_, index) => sorted.slice(index * columns, (index + 1) * columns));
  });
}

function tidyPositions(blocks: Block[], bounds: SnapFrame) {
  let y = bounds.y;
  return rowsOf(blocks).flatMap((row) => {
    let x = bounds.x;
    const positions = row.map((block) => {
      const position = { block, x, y };
      x += block.frame.width + COLUMN_GAP;
      return position;
    });
    y += Math.max(...row.map(({ frame }) => frame.height)) + ROW_GAP;
    return positions;
  });
}

function alignedPositions(blocks: Block[], bounds: SnapFrame, arrangement: Exclude<Arrangement, "tidy">) {
  if (arrangement === "top") {
    let left = -Infinity;
    return blocks.toSorted((a, b) => a.frame.x - b.frame.x || a.frame.y - b.frame.y).map((block) => {
      const x = Math.max(block.frame.x, left);
      left = x + block.frame.width + COLUMN_GAP;
      return { block, x, y: bounds.y };
    });
  }
  let top = -Infinity;
  return blocks.toSorted((a, b) => a.frame.y - b.frame.y || a.frame.x - b.frame.x).map((block) => {
    const y = Math.max(block.frame.y, top);
    top = y + block.frame.height + ROW_GAP;
    return { block, x: arrangement === "left" ? bounds.x : bounds.x + (bounds.width - block.frame.width) / 2, y };
  });
}

export function arrangePlacements(board: Board, ids: string[], arrangement: Arrangement): BoardPlacement[] | null {
  const blocks = blocksOf(board, ids);
  if (blocks.length < 2) return null;
  const bounds = boundsOf(blocks.map(({ frame }) => frame));
  const positions = arrangement === "tidy" ? tidyPositions(blocks, bounds) : alignedPositions(blocks, bounds, arrangement);
  const offsets = new Map(positions.flatMap(({ block, x, y }) => block.ids.map((id) => [id, { dx: x - block.frame.x, dy: y - block.frame.y }] as const)));
  if ([...offsets.values()].every(({ dx, dy }) => Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01)) return null;
  return board.placements.map((item) => {
    const offset = offsets.get(item.id);
    return offset ? { ...item, x: item.x + offset.dx, y: item.y + offset.dy } : item;
  });
}

export function layerPlacements(placements: BoardPlacement[], ids: string[], layer: "front" | "back"): BoardPlacement[] | null {
  const moved = placements.filter((item) => ids.includes(item.id));
  const rest = placements.filter((item) => !ids.includes(item.id));
  const layered = layer === "front" ? [...rest, ...moved] : [...moved, ...rest];
  return layered.every((item, index) => item === placements[index]) ? null : layered;
}
