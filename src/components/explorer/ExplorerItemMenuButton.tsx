import { useTranslation } from "../../hooks/use-translation";
import type { ExplorerActions, ExplorerItem } from "../../features/explorer/types";

export function ExplorerItemMenuButton({ item, onOpen }: { item: ExplorerItem; onOpen: ExplorerActions["openContextMenu"] }) {
  const t = useTranslation();
  return <button type="button" className="explorer-item-menu h-11 w-11 shrink-0 rounded-md text-lg text-muted hover:bg-surface-hover"
    aria-label={t("Item actions")} aria-haspopup="menu" onClick={(event) => onOpen(event, item)}>
    <span aria-hidden="true">⋯</span>
  </button>;
}
