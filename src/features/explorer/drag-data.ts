export const NOTE_DRAG_TYPE = "application/x-markis-note";
export const EXPLORER_DRAG_TYPE = "application/x-markis-explorer";

export function draggedNoteIds(transfer: DataTransfer): string[] {
  try {
    const ids: unknown = JSON.parse(transfer.getData(NOTE_DRAG_TYPE));
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function showDragCount(transfer: DataTransfer, label: string) {
  const image = document.createElement("div");
  image.className = "explorer-drag-count";
  const badge = document.createElement("span");
  badge.textContent = label;
  image.append(badge);
  document.body.append(image);
  transfer.setDragImage(image, 0, 0);
  window.setTimeout(() => image.remove());
}
