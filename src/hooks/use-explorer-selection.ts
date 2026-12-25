import { useState, type MouseEvent } from "react";
import { includesItem } from "../features/explorer/tree-utils";
import type { ExplorerItem } from "../features/explorer/types";

export function useExplorerSelection(visible: ExplorerItem[], openItem: ExplorerItem | null) {
  const [selected, setSelected] = useState<ExplorerItem[]>([]);
  const [anchor, setAnchor] = useState<ExplorerItem | null>(null);
  const selection = visible.filter((item) => includesItem(selected, item));

  const indexOf = (target: ExplorerItem | null) => visible.findIndex((item) => item.id === target?.id && item.type === target.type);

  const click = (event: MouseEvent<HTMLElement>, item: ExplorerItem) => {
    if (event.shiftKey) {
      const end = indexOf(item);
      const start = [indexOf(anchor), indexOf(openItem), end].find((index) => index >= 0) ?? end;
      setSelected(visible.slice(Math.min(start, end), Math.max(start, end) + 1));
      setAnchor(visible[start] ?? item);
    } else if (event.ctrlKey || event.metaKey) {
      setSelected(includesItem(selection, item)
        ? selection.filter(({ id, type }) => id !== item.id || type !== item.type)
        : [...selection, item]);
      setAnchor(item);
    } else {
      if (event.target instanceof Element && event.target.closest("[aria-expanded]")) return;
      setSelected([]);
      setAnchor(item);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  return {
    selection,
    click,
    clear: () => setSelected([]),
    selectAll: () => setSelected(visible),
    itemsAt: (item: ExplorerItem) => {
      if (includesItem(selection, item)) return selection;
      setSelected([]);
      return [item];
    },
  };
}
