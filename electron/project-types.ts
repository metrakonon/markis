export type ProjectEntry = {
  id: string;
  path: string;
  name: string;
  current: boolean;
  available: boolean;
};

export type ProjectAction =
  | { type: "create"; name: string }
  | { type: "open" }
  | { type: "select"; id: string }
  | { type: "rename"; name: string }
  | { type: "forget"; id: string };
