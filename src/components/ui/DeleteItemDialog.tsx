import type { ExplorerItem } from "../../features/explorer/types";
import { ConfirmDialog } from "./ConfirmDialog";

type Props = {
  item: ExplorerItem | null;
  name?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function DeleteItemDialog({ item, name, onConfirm, onCancel }: Props) {
  if (!item) return null;
  const label = item.type === "group" ? "group" : item.type === "board" ? "board" : "note";
  const description = item.type === "group"
    ? `Delete "${name ?? "this group"}" and its nested groups, notes, and boards? This cannot be undone.`
    : item.type === "board"
      ? `Delete "${name || "Untitled Board"}" and its placements? Original notes are kept. This cannot be undone.`
      : `Delete "${name || "Untitled Note"}"? This cannot be undone.`;

  return <ConfirmDialog title={`Delete ${label}?`} description={description} confirmLabel={`Delete ${label}`} onConfirm={onConfirm} onCancel={onCancel} />;
}
