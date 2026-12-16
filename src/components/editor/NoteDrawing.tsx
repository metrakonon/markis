import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState } from "react";
import type { BoardStroke } from "../../features/boards/types";
import type { Note } from "../../features/notes/types";
import { drawingPath } from "../../features/boards/drawing-utils";
import { NOTE_DRAWING_WIDTH, noteDrawingHeight, noteDrawingStrokes } from "../../features/drawings/note-drawing-utils";

export function NoteDrawing({ note }: { note: Note }) {
  const strokes = noteDrawingStrokes(note.richContent);
  return strokes.length ? <SavedSketch strokes={strokes} /> : null;
}

function SavedSketch({ strokes }: { strokes: BoardStroke[] }) {
  const t = useTranslation();
  const surface = useRef<SVGSVGElement>(null);
  const [height, setHeight] = useState(NOTE_DRAWING_WIDTH);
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

  return (
    <svg ref={surface} className="note-drawing-layer" viewBox={`0 0 ${NOTE_DRAWING_WIDTH} ${height}`}
      preserveAspectRatio="none" role="img" aria-label={t("Note drawings")}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((stroke) => <path key={stroke.id} d={drawingPath(stroke)} stroke={stroke.color} strokeWidth={stroke.width} />)}
      </g>
    </svg>
  );
}
