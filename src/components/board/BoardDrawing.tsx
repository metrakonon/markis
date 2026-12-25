import { useTranslation } from "../../hooks/use-translation";
import { useState, type ReactNode } from "react";
import { useSetAtom } from "jotai";
import type { BoardStroke, BoardViewport, DrawingTool } from "../../features/boards/types";
import { lineColors } from "../../features/appearance/color-presets";
import { drawingPath } from "../../features/boards/drawing-utils";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { useBoardDrawing } from "../../hooks/use-board-drawing";
import { TrashIcon } from "../ui/TrashIcon";
import { BoardDrawingTools } from "./BoardDrawingTools";

type BoardTool = DrawingTool | "pan";

type Props = { panning: boolean; tool: BoardTool; onToolChange: (tool: BoardTool) => void; editingNote: boolean; children?: ReactNode; strokes: BoardStroke[]; viewport: BoardViewport; onActivate: () => void };

export function BoardDrawing({ panning, tool, onToolChange, editingNote, strokes, viewport, onActivate, children }: Props) {
  const t = useTranslation();
  const isDrawing = tool !== "select" && tool !== "pan";
  const [color, setColor] = useState(lineColors[0].value);
  const [width, setWidth] = useState(3);
  const [selected, setSelected] = useState<string | null>(null);
  const drawing = useBoardDrawing(strokes, viewport);
  const change = useSetAtom(changeBoardContentAtom);
  const activeSelection = !editingNote && strokes.some((stroke) => stroke.id === selected) ? selected : null;

  const removeSelection = () => {
    change({ strokes: strokes.filter((stroke) => stroke.id !== activeSelection) });
    setSelected(null);
  };

  return (
    <div className="board-drawing" onKeyDown={(event) => {
      if (event.target instanceof Element && event.target.closest("input")) return;
      if (event.key === "Escape") {
        drawing.cancel(); setSelected(null); onToolChange("select");
      } else if ((event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) {
        drawing.cancel();
      } else if (activeSelection && ["Delete", "Backspace"].includes(event.key)) {
        event.preventDefault(); event.stopPropagation();
        removeSelection();
      }
    }}>
      <BoardDrawingTools onPan={() => { drawing.cancel(); setSelected(null); onToolChange("pan"); onActivate(); }} leadingControls={activeSelection ? <>{children}<button type="button" aria-label={t("Delete stroke")} onClick={removeSelection}><TrashIcon /></button></> : children} tool={tool} panning={panning} color={color} width={width} busy={drawing.busy} onToolChange={(value) => {
        drawing.cancel(); onToolChange(value); setSelected(null);
        if (value !== "select") onActivate();
      }} onColorChange={setColor} onWidthChange={setWidth} />
      <svg className={`board-drawing-layer${isDrawing ? " is-drawing" : ""}`} aria-label={t("Board drawings")} tabIndex={editingNote ? -1 : 0}
        data-board-overlay={drawing.busy ? "true" : undefined}
        onPointerDown={(event) => {
          if (!isDrawing || event.button !== 0) return;
          drawing.start(event, tool, color, width);
          onActivate(); setSelected(null);
        }}
        onPointerMove={drawing.move} onPointerUp={drawing.finish} onPointerLeave={drawing.leave}
        onPointerCancel={drawing.cancel} onLostPointerCapture={drawing.cancel}
      >
        <g transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((stroke) => <g key={stroke.id} opacity={drawing.erased.has(stroke.id) ? 0.5 : 1}>
            {activeSelection === stroke.id && <path d={drawingPath(stroke)} stroke="var(--primary)" strokeWidth={stroke.width + 6 / viewport.zoom} opacity={0.3} />}
            <path d={drawingPath(stroke)} stroke={drawing.erased.has(stroke.id) ? "var(--muted)" : stroke.color} strokeWidth={stroke.width} />
            <path className={!editingNote && tool === "select" ? "board-stroke-hit" : undefined} d={drawingPath(stroke)} stroke="transparent"
              strokeWidth={Math.max(stroke.width, 14 / viewport.zoom)} tabIndex={!editingNote && tool === "select" ? 0 : -1} role="button" aria-label={t("Select stroke")}
              onFocus={() => { onActivate(); setSelected(stroke.id); }}
              onPointerDown={(event) => {
                if (tool !== "select" || event.button !== 0) return;
                event.stopPropagation(); event.currentTarget.focus({ preventScroll: true });
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(stroke.id); }
              }}
            />
          </g>)}
          {drawing.draft && <path d={drawingPath(drawing.draft)} stroke={drawing.draft.color} strokeWidth={drawing.draft.width} />}
          {tool === "eraser" && drawing.cursor && <circle cx={drawing.cursor.x} cy={drawing.cursor.y} r={8 / viewport.zoom} stroke="var(--foreground)" strokeWidth={1 / viewport.zoom} pointerEvents="none" />}
        </g>
      </svg>
    </div>
  );
}
