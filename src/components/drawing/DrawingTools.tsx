import type { ReactNode } from "react";
import type { DrawingTool } from "../../features/boards/types";
import { DrawingToolIcon } from "./DrawingToolIcon";

export type DrawingHistoryControls = {
  canUndo: boolean;
  canRedo: boolean;
  travel: (direction: "undo" | "redo") => void;
};

type Props = {
  leadingControls?: ReactNode;
  history: DrawingHistoryControls;
  tool: DrawingTool;
  color: string;
  width: number;
  busy: boolean;
  showSelect?: boolean;
  onToolChange: (tool: DrawingTool) => void;
  onColorChange: (color: string) => void;
  onWidthChange: (width: number) => void;
};

const tools = [
  { value: "select", label: "Select" },
  { value: "pen", label: "Pen" },
  { value: "eraser", label: "Eraser" },
  { value: "rectangle", label: "Rectangle", hint: "Rectangle (Shift for square)" },
  { value: "line", label: "Line", hint: "Line (Shift to constrain angle)" },
] as const;

const colors = [
  { label: "Charcoal", value: "#374151" },
  { label: "Red", value: "#ef4444" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Green", value: "#22c55e" },
  { label: "Violet", value: "#8b5cf6" },
];

export function DrawingTools({ leadingControls, history, tool, color, width, busy, showSelect = true, onToolChange, onColorChange, onWidthChange }: Props) {
  const showStyle = tool === "pen" || tool === "rectangle" || tool === "line";

  return (
    <>
      <div className="board-drawing-tools" data-board-overlay role="group" aria-label="Drawing tools" onPointerDown={(event) => event.stopPropagation()}>
        {leadingControls}
        {tools.filter((item) => showSelect || item.value !== "select").map((item) => <button key={item.value} type="button" aria-label={item.label} title={"hint" in item ? item.hint : item.label} aria-pressed={tool === item.value} onClick={() => onToolChange(item.value)}>
          <DrawingToolIcon tool={item.value} />
        </button>)}
        {(["undo", "redo"] as const).map((direction) => <button key={direction} type="button" aria-label={direction === "undo" ? "Undo" : "Redo"} title={direction === "undo" ? "Undo (Ctrl+Z)" : "Redo (Ctrl+Shift+Z)"}
          disabled={busy || !(direction === "undo" ? history.canUndo : history.canRedo)} onMouseDown={(event) => event.preventDefault()} onClick={() => history.travel(direction)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: direction === "redo" ? "scaleX(-1)" : undefined }}>
            <path d="M9 5 4 10l5 5M4 10h9a7 7 0 0 1 7 7v2" />
          </svg>
        </button>)}
      </div>
      {showStyle && <div className="board-drawing-style" data-board-overlay role="group" aria-label="Drawing style" onPointerDown={(event) => event.stopPropagation()}>
        <div className="board-stroke-colors" role="group" aria-label="Stroke colour presets">
          {colors.map((preset) => <button key={preset.value} type="button" className="board-color-swatch" aria-label={preset.label} title={preset.label} aria-pressed={color.toLowerCase() === preset.value} onClick={() => onColorChange(preset.value)}>
            <span style={{ backgroundColor: preset.value }} aria-hidden="true" />
          </button>)}
          <input type="color" aria-label="Stroke colour" title="Custom colour" value={color} onChange={(event) => onColorChange(event.target.value)} />
        </div>
        <div className="board-stroke-widths" role="group" aria-label="Stroke width">
          {[2, 3, 6].map((value) => <button key={value} type="button" aria-label={`${value} px stroke`} title={`${value} px`} aria-pressed={width === value} onClick={() => onWidthChange(value)}>
            <svg width="28" height="16" viewBox="0 0 28 16" aria-hidden="true"><path d="M4 8h20" stroke="currentColor" strokeWidth={value} strokeLinecap="round" /></svg>
          </button>)}
        </div>
      </div>}
    </>
  );
}
