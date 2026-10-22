import type { JSONContent } from "@tiptap/core";

export type Note = {
  id: string;
  title: string;
  content: string;
  richContent?: JSONContent;
  parentGroupId?: string | null;
  createdAt: number;
  updatedAt: number;
};
