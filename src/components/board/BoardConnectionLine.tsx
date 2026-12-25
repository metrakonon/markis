import type { CSSProperties, ReactNode } from "react";
import { connectionShape, type Curve } from "../../features/boards/connection-geometry";

type BoardConnectionLineProps = {
  curve: Curve;
  color?: string;
  selected?: boolean;
  children?: ReactNode;
};

export function BoardConnectionLine({ curve, color = "var(--muted)", selected = false, children }: BoardConnectionLineProps) {
  const { path, arrow } = connectionShape(curve);
  return (
    <g className="board-connection" data-selected={selected ? true : undefined} style={{ "--connection-color": color } as CSSProperties}>
      <path d={path} className="board-connection-glow" />
      <path d={path} />
      <path d={arrow} />
      {children}
    </g>
  );
}
