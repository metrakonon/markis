import type { JSONContent } from "@tiptap/core";

export type Note = {
  id: string;
  title: string;
  titleFontSize?: number;
  content: string;
  richContent: JSONContent;
  parentGroupId: string | null;
  createdAt: number;
  updatedAt: number;
};
