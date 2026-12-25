import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAtomValue } from "jotai";
import { renderBoardImage } from "../../features/boards/board-image";
import { isTextPlacement } from "../../features/boards/board-utils";
import { connectionEnds } from "../../features/boards/connection-geometry";
import { drawingPath } from "../../features/boards/drawing-utils";
import { contentBounds } from "../../features/boards/fit-board";
import type { Board, BoardPlacement } from "../../features/boards/types";
import { notesAtom } from "../../store/note-atoms";
import { BoardCard } from "./BoardCard";
import { BoardChecklist } from "./BoardChecklist";
import { BoardConnectionPorts } from "./BoardConnectionPorts";
import { BoardImage } from "./BoardImage";
import { BoardRelations } from "./BoardRelations";
import { BoardText } from "./BoardText";

const MARGIN = 64;
const LIST_MARKER_STYLES = ".markis-editor li::marker { font-size: var(--list-marker-size, 1em); }";
const ignore = () => {};

export function BoardSnapshot({ board, onFinish }: { board: Board; onFinish: (image: Blob | null) => void }) {
  const notes = useAtomValue(notesAtom);
  const snapshot = useRef<HTMLDivElement>(null);
  const [placements, setPlacements] = useState(board.placements);
  const updatePlacement = useCallback((next: BoardPlacement) => {
    setPlacements((current) => current.map((item) => item.id === next.id ? next : item));
  }, []);

  useEffect(() => {
    if (!snapshot.current) return;
    const controller = new AbortController();
    const finish = (image: Blob | null) => { if (!controller.signal.aborted) onFinish(image); };
    renderBoardImage(snapshot.current, controller.signal).then(finish, () => finish(null));
    return () => controller.abort();
  }, [onFinish]);

  const bounds = contentBounds({ ...board, placements });
  if (!bounds) return null;
  const left = Math.floor(bounds.left) - MARGIN;
  const top = Math.floor(bounds.top) - MARGIN;
  const width = Math.ceil(bounds.right) + MARGIN - left;
  const height = Math.ceil(bounds.bottom) + MARGIN - top;
  const ends = connectionEnds(placements, board.connections);

  return createPortal(
    <div className="board-snapshot" inert>
      <div ref={snapshot} className="board-surface" style={{ width, height, backgroundColor: board.background?.color ?? "var(--background)" }}>
        <style>{LIST_MARKER_STYLES}</style>
        <div className="board-world" style={{ transform: `translate(${-left}px, ${-top}px)` }}>
          <BoardRelations board={board} placements={placements} zoom={1} selectedGroup={null} renamingGroup={null} selectedLines={[]}
            onRenamingGroup={ignore} onSelectGroup={ignore} onDeleteGroup={ignore} onLine={ignore} onMove={ignore} onGroups={ignore}
            snapTargets={() => []} onGuides={ignore} />
          {placements.map((placement) => {
            const shared = {
              selected: false,
              highlighted: false,
              editing: false,
              measuring: true,
              zoom: 1,
              connectionPorts: <BoardConnectionPorts placementId={placement.id} ends={ends} drag={null} interactive={false} />,
              onSelect: ignore,
              onEdit: ignore,
              onEditEnd: ignore,
              onRemove: ignore,
              onStart: ignore,
              onChange: updatePlacement,
            };
            if ("imageId" in placement) return <BoardImage key={placement.id} placement={placement} {...shared} />;
            if ("items" in placement) return <BoardChecklist key={placement.id} placement={placement} {...shared} />;
            if (isTextPlacement(placement)) return <BoardText key={placement.id} placement={placement} background={board.background?.color} {...shared} />;
            return <BoardCard key={placement.id} placement={placement} note={notes.find((note) => note.id === placement.noteId)} onOpen={ignore} {...shared} />;
          })}
        </div>
        <svg className="board-drawing-layer">
          <g transform={`translate(${-left} ${-top})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {board.strokes.map((stroke) => <path key={stroke.id} d={drawingPath(stroke)} stroke={stroke.color} strokeWidth={stroke.width} />)}
          </g>
        </svg>
      </div>
    </div>,
    document.body,
  );
}
