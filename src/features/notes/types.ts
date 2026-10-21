export type Note = {
  id: string;
  title: string;
  content: string;
  parentGroupId?: string | null;
  createdAt: number;
  updatedAt: number;
};
