import { useEffect } from "react";
import type { DrawingTool } from "../features/boards/types";

export const drawingShortcuts = {
  select: "v",
  pen: "b",
  eraser: "e",
  rectangle: "r",
  line: "l",
} satisfies Record<DrawingTool, string>;

export function useDrawingShortcuts(onToolChange: (tool: DrawingTool) => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("input, textarea, select, [contenteditable=true], [role=textbox], .board-card.is-editing")) return;
      if (document.querySelector('dialog[open], :popover-open, [role="dialog"]:not(dialog, [popover], [hidden]), [role="alertdialog"]:not(dialog, [popover], [hidden]), [role="menu"]:not([popover], [hidden])')) return;

      const key = event.key.toLowerCase();
      const shortcut = /^[a-z]$/.test(key) ? key : event.code?.replace(/^Key/, "").toLowerCase();
      const tool = key === "escape" && event.target.closest(".board-view")
        ? "select"
        : (Object.keys(drawingShortcuts) as DrawingTool[]).find((tool) => drawingShortcuts[tool] === shortcut);
      if (!tool) return;
      event.preventDefault();
      onToolChange(tool);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onToolChange]);
}
