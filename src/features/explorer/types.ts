import type { DragEvent } from "react";

export type ExplorerItemType = "note" | "group";

export type ExplorerItem = {
  id: string;
  type: ExplorerItemType;
};

export type EditingItem = ExplorerItem & {
  isNew: boolean;
};

export type ExplorerActions = {
  selectNote: (id: string) => void;
  createNote: (parentId: string) => void;
  createGroup: (parentId: string | null) => void;
  rename: (id: string, type: ExplorerItemType) => void;
  saveName: (name: string) => void;
  cancelName: () => void;
  toggleGroup: (id: string) => void;
  requestDeleteGroup: (id: string) => void;
  dragStart: (event: DragEvent<HTMLDivElement>, item: ExplorerItem) => void;
  dragEnd: () => void;
  dragOver: (event: DragEvent<HTMLDivElement>, targetId: string | null) => void;
  dragLeave: (
    event: DragEvent<HTMLDivElement>,
    targetId: string | null,
  ) => void;
  drop: (event: DragEvent<HTMLDivElement>, targetId: string | null) => void;
};
