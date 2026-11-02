import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "@tiptap/core";
import { useAtom } from "jotai";
import { noteDrawingColorAtom, noteDrawingToolAtom, noteDrawingWidthAtom } from "../../store/note-drawing-atoms";
import { useEditorHistory } from "../../hooks/use-editor-history";
import { DrawingToolIcon } from "../drawing/DrawingToolIcon";
import { DrawingTools } from "../drawing/DrawingTools";

export function NoteDrawingButton({ editor }: { editor: Editor }) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [tool, setTool] = useAtom(noteDrawingToolAtom);
  const [color, setColor] = useAtom(noteDrawingColorAtom);
  const [width, setWidth] = useAtom(noteDrawingWidthAtom);
  const button = useRef<HTMLButtonElement>(null);
  const history = useEditorHistory(editor);

  useEffect(() => {
    const reposition = () => {
      const bounds = button.current?.getBoundingClientRect();
      if (bounds) setPosition({ top: bounds.bottom + 8, left: Math.max(8, Math.min(bounds.left, window.innerWidth - 328)) });
    };
    reposition();
    window.addEventListener("resize", reposition);
    return () => {
      setTool("select");
      window.removeEventListener("resize", reposition);
    };
  }, [setTool]);

  return (
    <>
      <button ref={button} type="button" aria-label={t("Draw on note")} title={t("Draw on note")} aria-pressed={open} aria-expanded={open} aria-controls={open ? "note-drawing-tools" : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          const bounds = button.current?.getBoundingClientRect();
          if (bounds) setPosition({ top: bounds.bottom + 8, left: Math.max(8, Math.min(bounds.left, window.innerWidth - 328)) });
          setOpen(!open);
          setTool(open ? "select" : "pen");
        }}
        className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary ${open ? "bg-primary/20 text-primary" : "text-muted"}`}
      ><DrawingToolIcon tool="pen" /></button>
      {open && createPortal(
        <div id="note-drawing-tools" className="note-drawing-tools-panel" style={position} data-board-overlay data-writer-overlay
          onKeyDown={(event) => {
            if (event.key === "Escape") { setOpen(false); setTool("select"); button.current?.focus(); }
            else if (!(event.target instanceof HTMLInputElement) && (event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) {
              event.preventDefault();
              history.travel(event.shiftKey || event.key.toLowerCase() === "y" ? "redo" : "undo");
            }
          }}
        ><DrawingTools tool={tool} color={color} width={width} busy={false} showSelect={false} history={history} onToolChange={setTool} onColorChange={setColor} onWidthChange={setWidth} /></div>, document.body
      )}
    </>
  );
}
