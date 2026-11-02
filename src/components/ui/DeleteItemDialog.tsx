import type { ExplorerItem } from "../../features/explorer/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { useTranslation } from "../../hooks/use-translation";

type Props = {
  item: ExplorerItem | null;
  name?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function DeleteItemDialog({ item, name, onConfirm, onCancel }: Props) {
  const t = useTranslation();
  if (!item) return null;
  const title = t(item.type === "group" ? "Delete group?" : item.type === "board" ? "Delete board?" : "Delete note?");
  const confirmLabel = t(item.type === "group" ? "Delete group" : item.type === "board" ? "Delete board" : "Delete note");
  const description = item.type === "group"
    ? t('Delete "{name}" and its nested groups, notes, and boards? This cannot be undone.', { name: name ?? t("this group") })
    : item.type === "board"
      ? t('Delete "{name}" and its placements? Original notes are kept. This cannot be undone.', { name: name || t("Untitled Board") })
      : t('Delete "{name}"? This cannot be undone.', { name: name || t("Untitled Note") });

  return <ConfirmDialog title={title} description={description} confirmLabel={confirmLabel} onConfirm={onConfirm} onCancel={onCancel} />;
}
