import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { BoardGroup, BoardPlacement, GroupMargins } from "../../features/boards/types";
import type { ResizeDirection } from "../../features/boards/board-utils";
import { BoardResizeHandles } from "./BoardResize";

const defaultMargins: GroupMargins = { top: 0, right: 0, bottom: 0, left: 0 };

function resizeMargins(margins: GroupMargins, direction: ResizeDirection, dx: number, dy: number): GroupMargins {
  return {
    left: Math.max(0, margins.left - (direction.includes("w") ? dx : 0)),
    right: Math.max(0, margins.right + (direction.includes("e") ? dx : 0)),
    top: Math.max(0, margins.top - (direction.includes("n") ? dy : 0)),
    bottom: Math.max(0, margins.bottom + (direction.includes("s") ? dy : 0)),
  };
}

type Props = {
  group: BoardGroup;
  members: BoardPlacement[];
  selected: boolean;
  zoom: number;
  children: ReactNode;
  onRename: () => void;
  onMove: (event: PointerEvent<HTMLElement>) => void;
  onResize: (margins: GroupMargins) => void;
};

export function BoardGroupFrame({ group, members, selected, zoom, children, onRename, onMove, onResize }: Props) {
  const saved = group.margins ?? defaultMargins;
  const drag = useRef<{ id: number; x: number; y: number; direction: ResizeDirection; margins: GroupMargins; zoom: number } | null>(null);
  const [preview, setPreview] = useState<GroupMargins | null>(null);
  const margins = preview ?? saved;
  const left = Math.min(...members.map((item) => item.x)) - 16 - margins.left;
  const top = Math.min(...members.map((item) => item.y)) - 72 - margins.top;
  const width = Math.max(...members.map((item) => item.x + item.width)) + 16 + margins.right - left;
  const height = Math.max(...members.map((item) => item.y + item.height)) + 16 + margins.bottom - top;

  function cancel() {
    drag.current = null;
    setPreview(null);
  }

  function track(event: PointerEvent, finish: boolean) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const next = resizeMargins(start.margins, start.direction, (event.clientX - start.x) / start.zoom, (event.clientY - start.y) / start.zoom);
    if (finish) {
      cancel();
      if (next.left !== saved.left || next.right !== saved.right || next.top !== saved.top || next.bottom !== saved.bottom) onResize(next);
    } else setPreview(next);
  }

  return <section className="board-group" style={{ left, top, width, height, borderColor: selected ? group.color : `color-mix(in srgb, ${group.color} 45%, transparent)`, backgroundColor: group.color + "28", "--board-control-scale": 1 / zoom } as CSSProperties}
    onPointerDown={(event) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const tag = event.target.closest(".board-group-tag");
      if (!tag && (event.target !== event.currentTarget || event.shiftKey)) return;
      event.currentTarget.querySelector<HTMLElement>(".board-group-tag")?.focus({ preventScroll: true });
      onMove(event);
    }}
    onDoubleClick={(event) => {
      const tag = document.elementFromPoint(event.clientX, event.clientY)?.closest(".board-group-tag");
      if (tag && event.currentTarget.contains(tag)) onRename();
    }}>
    {children}
    <div data-board-overlay className="board-group-resize-controls"
      onPointerMove={(event) => track(event, false)}
      onPointerUp={(event) => track(event, true)}
      onLostPointerCapture={(event) => { if (drag.current?.id === event.pointerId) cancel(); }}>
      <BoardResizeHandles label="Resize group {direction}"
        onStart={(event, direction) => {
          if (event.button !== 0 || drag.current) return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, direction, margins: saved, zoom };
        }}
        onStep={(direction, dx, dy) => onResize(resizeMargins(saved, direction, dx, dy))}
      />
    </div>
  </section>;
}
