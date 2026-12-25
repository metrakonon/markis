import { useTranslation } from "../../hooks/use-translation";
import { Fragment, type ReactNode } from "react";
import type { DrawingTool } from "../../features/boards/types";
import { lineColors } from "../../features/appearance/color-presets";
import { ColorSwatches } from "../appearance/ColorSwatches";
import { DrawingToolIcon } from "./DrawingToolIcon";
import { drawingShortcuts, useDrawingShortcuts } from "../../hooks/use-drawing-shortcuts";

type DrawingHistoryControls = {
  canUndo: boolean;
  canRedo: boolean;
  travel: (direction: "undo" | "redo") => void;
};

type Props = {
  leadingControls?: ReactNode;
  panControl?: ReactNode;
  trailingControls?: ReactNode;
  history: DrawingHistoryControls;
  tool: DrawingTool | "pan";
  panning: boolean;
  color: string;
  width: number;
  busy: boolean;
  onToolChange: (tool: DrawingTool) => void;
  onColorChange: (color: string) => void;
  onWidthChange: (width: number) => void;
};

const tools = [
  { value: "select", label: "Select" },
  { value: "pen", label: "Pen" },
  { value: "eraser", label: "Eraser" },
] as const;

const widths = [
  { label: "Thin", value: 2 },
  { label: "Medium", value: 3 },
  { label: "Thick", value: 6 },
];

export function DrawingTools({ leadingControls, panControl, trailingControls, history, tool, panning, color, width, busy, onToolChange, onColorChange, onWidthChange }: Props) {
  const t = useTranslation();
  useDrawingShortcuts(onToolChange);

  return (
    <>
      <div className="board-drawing-tools" data-board-overlay role="group" aria-label={t("Drawing tools")} onPointerDown={(event) => event.stopPropagation()}>
        {leadingControls}
        {tools.map((item) => <Fragment key={item.value}>
          <button type="button" aria-label={t(item.label)} aria-keyshortcuts={drawingShortcuts[item.value]} title={`${t(item.label)} (${drawingShortcuts[item.value].toUpperCase()})`} aria-pressed={!panning && tool === item.value} onClick={() => onToolChange(item.value)}>
            <DrawingToolIcon tool={item.value} />
          </button>
          {item.value === "select" && panControl}
        </Fragment>)}
        {trailingControls}
        {(["undo", "redo"] as const).map((direction) => <button key={direction} type="button" aria-label={t(direction === "undo" ? "Undo" : "Redo")} title={t(direction === "undo" ? "Undo (Ctrl+Z)" : "Redo (Ctrl+Shift+Z)")}
          disabled={busy || !(direction === "undo" ? history.canUndo : history.canRedo)} onMouseDown={(event) => event.preventDefault()} onClick={() => history.travel(direction)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: direction === "redo" ? "scaleX(-1)" : undefined }}>
            <path d="M9 5 4 10l5 5M4 10h9a7 7 0 0 1 7 7v2" />
          </svg>
        </button>)}
      </div>
      {tool === "pen" && <div className="board-tool-options tool-options" data-board-overlay role="group" aria-label={t("Drawing style")} onPointerDown={(event) => event.stopPropagation()}>
        <div role="group" aria-label={t("Colors")}>
          <ColorSwatches presets={lineColors} value={color} onChange={onColorChange} onCustomChange={onColorChange} />
        </div>
        <span className="board-controls-divider" aria-hidden="true" />
        <div role="group" aria-label={t("Size")}>
          {widths.map(({ label, value }) => <button key={value} type="button" aria-label={t(label)} title={t(label)} aria-pressed={width === value} onClick={() => onWidthChange(value)}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9h10" stroke="currentColor" strokeWidth={value} strokeLinecap="round" /></svg>
          </button>)}
        </div>
      </div>}
    </>
  );
}
