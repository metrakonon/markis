import type { DragEvent, MouseEvent } from "react";

export type ExplorerItemType = "note" | "board" | "group";

export type ExplorerItem = {
  id: string;
  type: ExplorerItemType;
};

export type EditingItem = ExplorerItem & {
  isNew: boolean;
};

export type ContextMenuState = {
  items: ExplorerItem[];
  x: number;
  y: number;
};

export type ExplorerActions = {
  select: (event: MouseEvent<HTMLElement>, item: ExplorerItem) => void;
  selectNote: (id: string) => void;
  selectBoard: (id: string) => void;
  createBoard: (parentId: string | null) => void;
  createNote: (parentId: string | null) => void;
  createGroup: (parentId: string | null) => void;
  rename: (id: string, type: ExplorerItemType) => void;
  saveName: (name: string) => void;
  cancelName: () => void;
  toggleGroup: (id: string) => void;
  openContextMenu: (event: MouseEvent<HTMLElement>, item: ExplorerItem) => void;
  dragStart: (event: DragEvent<HTMLDivElement>, item: ExplorerItem) => void;
  dragEnd: () => void;
  dragOver: (event: DragEvent<HTMLDivElement>, targetId: string | null) => void;
  dragLeave: (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => void;
  drop: (event: DragEvent<HTMLDivElement>, targetId: string | null) => void;
};
