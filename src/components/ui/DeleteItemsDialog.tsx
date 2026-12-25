import type { ExplorerItem } from "../../features/explorer/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { useTranslation } from "../../hooks/use-translation";

type Props = {
  items: ExplorerItem[];
  name?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const headings = { note: "Delete {count} notes?", board: "Delete {count} boards?", group: "Delete {count} groups?" };
const placeholders = { note: "Untitled Note", board: "Untitled Board", group: "Untitled Group" };

export function DeleteItemsDialog({ items, name, onConfirm, onCancel }: Props) {
  const t = useTranslation();
  const [item] = items;
  if (!item) return null;
  const type = items.every((other) => other.type === item.type) ? item.type : null;
  const title = items.length === 1
    ? t('Delete "{name}"?', { name: name?.trim() || t(placeholders[item.type]) })
    : t(type ? headings[type] : "Delete {count} items?", { count: items.length });
  const description = items.some((other) => other.type === "group")
    ? items.length === 1 ? "Everything inside it is deleted too. This cannot be undone." : "Everything inside the selected groups is deleted too. This cannot be undone."
    : type === "board" ? "Original notes are kept. This cannot be undone." : "This cannot be undone.";

  return <ConfirmDialog title={title} description={t(description)} confirmLabel={t("Delete")} onConfirm={onConfirm} onCancel={onCancel} />;
}
