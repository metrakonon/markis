import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import { useCurrentEditor } from "@tiptap/react";
import { useAtom, useAtomValue } from "jotai";
import type { Note } from "../../features/notes/types";
import { drawingPath } from "../../features/boards/drawing-utils";
import { changeNoteDrawing, NOTE_DRAWING_WIDTH, noteDrawingHeight, noteDrawingStrokes } from "../../features/drawings/note-drawing-utils";
import { noteDrawingColorAtom, noteDrawingToolAtom, noteDrawingWidthAtom } from "../../store/note-drawing-atoms";
import { useDrawing } from "../../hooks/use-drawing";
import { useEditorHistory } from "../../hooks/use-editor-history";

export function NoteDrawing({ note, editable = false }: { note: Note; editable?: boolean }) {
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const [tool, setTool] = useAtom(noteDrawingToolAtom);
  const color = useAtomValue(noteDrawingColorAtom);
  const width = useAtomValue(noteDrawingWidthAtom);
  const strokes = noteDrawingStrokes(note.richContent);
  const surface = useRef<SVGSVGElement>(null);
  const [height, setHeight] = useState(NOTE_DRAWING_WIDTH);
  const active = editable && Boolean(editor?.isEditable);
  const drawing = useDrawing(strokes, { x: 0, y: 0, zoom: 1 }, (next) => {
    if (active && editor) changeNoteDrawing(editor, next);
  }, NOTE_DRAWING_WIDTH);
  const cancelDrawing = drawing.cancel;
  const history = useEditorHistory(active ? editor : null);
  const extent = noteDrawingHeight(strokes);

  useEffect(() => {
    const paper = surface.current?.parentElement;
    if (!paper) return;
    const measure = () => {
      const paperWidth = paper.clientWidth;
      if (!paperWidth) return;
      paper.style.setProperty("--drawing-min-height", `${extent * paperWidth / NOTE_DRAWING_WIDTH}px`);
      setHeight(Math.max(1, paper.clientHeight * NOTE_DRAWING_WIDTH / paperWidth));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(paper);
    measure();
    return () => {
      observer.disconnect();
      paper.style.removeProperty("--drawing-min-height");
    };
  }, [extent]);

  useEffect(() => { cancelDrawing(); }, [tool, active, cancelDrawing]);

  return (
    <svg ref={surface} className={`note-drawing-layer${active && tool !== "select" ? " is-drawing" : ""}`}
      viewBox={`0 0 ${NOTE_DRAWING_WIDTH} ${height}`} preserveAspectRatio="none" role="img" aria-label={t("Note drawings")}
      tabIndex={active && tool !== "select" ? 0 : undefined} data-board-overlay={drawing.busy ? "true" : undefined}
      onPointerDown={(event) => {
        if (active && tool !== "select" && event.button === 0) drawing.start(event, tool, color, width);
      }}
      onPointerMove={active ? drawing.move : undefined} onPointerUp={active ? drawing.finish : undefined}
      onPointerLeave={drawing.leave} onPointerCancel={drawing.cancel} onLostPointerCapture={drawing.cancel}
      onClick={(event) => { if (active && tool !== "select") event.stopPropagation(); }}
      onKeyDown={(event) => {
        if (!active) return;
        if (event.key === "Escape") {
          event.preventDefault(); event.stopPropagation();
          drawing.cancel(); setTool("select"); editor?.commands.focus();
        } else if ((event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) {
          event.preventDefault(); event.stopPropagation(); drawing.cancel();
          history.travel(event.shiftKey || event.key.toLowerCase() === "y" ? "redo" : "undo");
        }
      }}
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((stroke) => <path key={stroke.id} d={drawingPath(stroke)} stroke={drawing.erased.has(stroke.id) ? "var(--muted)" : stroke.color}
          strokeWidth={stroke.width} opacity={drawing.erased.has(stroke.id) ? 0.5 : 1} />)}
        {drawing.draft && <path d={drawingPath(drawing.draft)} stroke={drawing.draft.color} strokeWidth={drawing.draft.width} />}
        {active && tool === "eraser" && drawing.cursor && <circle cx={drawing.cursor.x} cy={drawing.cursor.y} r={drawing.cursor.radius} stroke="var(--foreground)" strokeWidth={1} pointerEvents="none" />}
      </g>
    </svg>
  );
}
