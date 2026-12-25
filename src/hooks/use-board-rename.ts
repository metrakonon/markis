import { useState, type MouseEvent } from "react";

export function useBoardRename() {
  const [renaming, setRenaming] = useState(false);

  const startFromLabel = (event: MouseEvent<HTMLElement>) => {
    const label = document.elementFromPoint(event.clientX, event.clientY)?.closest(".board-label");
    if (!label || !event.currentTarget.contains(label)) return false;
    event.preventDefault();
    event.stopPropagation();
    setRenaming(true);
    return true;
  };

  return { renaming, start: () => setRenaming(true), end: () => setRenaming(false), startFromLabel };
}
