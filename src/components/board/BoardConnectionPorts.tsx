import type { CSSProperties } from "react";
import { connectionSides } from "../../features/boards/connection-geometry";
import type { BoardConnection, ConnectionSide } from "../../features/boards/types";
import type { ConnectionDrag } from "../../hooks/use-board-connection";
import { useTranslation } from "../../hooks/use-translation";

type ConnectionEnd = { wire: BoardConnection; placement: string; side: ConnectionSide; reversed: boolean };

type BoardConnectionPortsProps = {
  placementId: string;
  ends: ConnectionEnd[];
  selectedLine?: string;
  drag: ConnectionDrag | null;
  dragColor?: string;
  interactive: boolean;
};

export function BoardConnectionPorts({ placementId, ends, selectedLine, drag, dragColor, interactive }: BoardConnectionPortsProps) {
  const t = useTranslation();
  const attached = ends.filter((end) => end.placement === placementId && end.wire.id !== drag?.detach?.id);

  return connectionSides.map((side) => {
    const sideEnds = attached.filter((end) => end.side === side);
    const starts = sideEnds.filter((end) => end.reversed);
    const start = starts.find((end) => end.wire.id === selectedLine) ?? starts.at(-1);
    const anchored = drag?.from === placementId && drag.fromSide === side;
    const targeted = drag?.to === placementId && drag.toSide === side;
    const dragged = targeted || (anchored && !drag.detach?.reversed);
    const state = dragged || start ? "start" : anchored || sideEnds.length ? "end" : "free";
    if (!interactive && state !== "start") return null;
    const color = (dragged ? dragColor : start?.wire.color) ?? "var(--muted)";
    const reconnectable = sideEnds.some((end) => end.wire.id === selectedLine);
    return <span key={side} className="board-connection-port" data-connection-side={side} data-port={state}
      data-interactive={interactive ? true : undefined}
      data-reconnectable={reconnectable ? true : undefined}
      tabIndex={interactive ? 0 : undefined}
      style={state === "start" ? { "--connection-color": color } as CSSProperties : undefined}
      title={interactive ? t(reconnectable ? "Drag to reconnect or disconnect" : "Connect from {side}", { side: t(side) }) : undefined} />;
  });
}
