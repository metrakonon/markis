import type { JSONContent } from "@tiptap/core";

export type NoteTitleAlignment = "left" | "center" | "right";

export type Note = {
  id: string;
  title: string;
  titleAlignment: NoteTitleAlignment;
  titleFontSize?: number;
  content: string;
  richContent: JSONContent;
  parentGroupId: string | null;
  createdAt: number;
  updatedAt: number;
};
