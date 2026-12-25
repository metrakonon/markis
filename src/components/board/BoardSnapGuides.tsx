import type { SnapGuide } from "../../features/boards/snap-guides";
import { contrastingThemeStyle } from "../../themes/apply-theme";

export function BoardSnapGuides({ guides, zoom, background }: { guides: SnapGuide[]; zoom: number; background?: string }) {
  const theme = background ? contrastingThemeStyle(background) : undefined;
  return guides.map(({ axis, position, from, to }) => {
    const thickness = 1 / zoom;
    const start = position - thickness / 2;
    return <div key={`${axis}:${position}`} className="board-snap-guide" aria-hidden="true"
      style={{ ...theme, ...(axis === "x" ? { left: start, top: from, width: thickness, height: to - from } : { left: from, top: start, width: to - from, height: thickness }) }} />;
  });
}
