import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useAtom, useAtomValue } from "jotai";
import { activePanelAtom } from "../../store/layout-atoms";
import { notesAtom, selectedNoteIdAtom } from "../../store/note-atoms";

const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 180;
const SNAP_THRESHOLD = 20;
const ACTIVITY_BAR_WIDTH = 48;
const MIN_WORKSPACE_WIDTH = 240;

type DragState = {
  startX: number;
  startWidth: number;
  pointerId: number;
};

export function SidePanel() {
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const notes = useAtomValue(notesAtom);
  const [selectedNoteId, setSelectedNoteId] = useAtom(selectedNoteIdAtom);

  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragState = useRef<DragState | null>(null);

  const getMaxWidth = () =>
    Math.max(
      MIN_WIDTH,
      window.innerWidth - ACTIVITY_BAR_WIDTH - MIN_WORKSPACE_WIDTH,
    );

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    dragState.current = {
      startX: event.clientX,
      startWidth: width,
      pointerId: event.pointerId,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const nextWidth = drag.startWidth + event.clientX - drag.startX;

    setWidth(Math.min(getMaxWidth(), Math.max(0, nextWidth)));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const nextWidth = drag.startWidth + event.clientX - drag.startX;

    dragState.current = null;

    if (nextWidth <= SNAP_THRESHOLD) {
      setActivePanel(null);
    } else {
      setWidth(Math.min(getMaxWidth(), Math.max(MIN_WIDTH, nextWidth)));
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = () => {
    dragState.current = null;
    setWidth((current) =>
      Math.min(getMaxWidth(), Math.max(MIN_WIDTH, current)),
    );
  };

  if (!activePanel) return null;

  return (
    <aside
      aria-label={`${activePanel} panel`}
      style={{ width }}
      className="relative flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-surface"
    >
      <div className="flex h-12 shrink-0 items-center overflow-hidden border-b border-border px-4">
        <h2 className="whitespace-nowrap text-xs font-semibold tracking-wider text-foreground uppercase">
          {activePanel}
        </h2>
      </div>

      {activePanel === "explorer" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 px-4 py-3 text-xs font-medium text-muted">
            MY LIBRARY
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4">
            {notes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => setSelectedNoteId(note.id)}
                title={note.title}
                className={`w-full cursor-pointer truncate rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  selectedNoteId === note.id
                    ? "bg-surface-hover text-foreground"
                    : "text-muted hover:bg-surface-hover hover:text-foreground"
                }`}
              >
                {note.title.trim() || "Untitled Note"}
              </button>
            ))}

            {notes.length === 0 && (
              <span className="px-3 py-2 text-xs text-muted">#notehere</span>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 text-xs text-muted">#notehere</div>
      )}

      <div
        role="separator"
        aria-label="Resize side panel"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={getMaxWidth()}
        aria-valuenow={Math.round(width)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none select-none hover:bg-primary/30"
      />
    </aside>
  );
}
