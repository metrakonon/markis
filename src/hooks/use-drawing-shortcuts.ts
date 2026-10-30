import { useEffect } from "react";
import type { RefObject } from "react";
import type { DrawingTool } from "../features/boards/types";

export const drawingShortcuts = {
  select: "v",
  pen: "b",
  eraser: "e",
  rectangle: "r",
  line: "l",
} satisfies Record<DrawingTool, string>;

export function useDrawingShortcuts(toolbar: RefObject<HTMLDivElement | null>, onToolChange: (tool: DrawingTool) => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu]")) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
      const board = toolbar.current?.closest(".board-view");
      if (board ? !board.contains(event.target) : !event.target.closest("main, .note-drawing-tools-panel")) return;
      const editingCard = event.target.closest(".board-card.is-editing");
      if (board && editingCard && document.querySelector(".note-drawing-tools-panel")) return;
      if (!board && event.target.closest(".board-view") && !editingCard) return;
      const tool = event.key === "Escape" ? "select" : (Object.keys(drawingShortcuts) as DrawingTool[]).find((tool) => drawingShortcuts[tool] === event.key.toLowerCase());
      if (!tool) return;
      event.preventDefault();
      onToolChange(tool);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toolbar, onToolChange]);
}
