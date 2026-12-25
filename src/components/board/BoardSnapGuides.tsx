import type { CSSProperties } from "react";
import type { SnapGuide } from "../../features/boards/snap-guides";
import { contrastingThemeStyle } from "../../themes/apply-theme";

const MIN_GAP = 32;
const SHORT_LENGTH = 72;
const OVERHANG = 12;
const FADE = 24;

export function BoardSnapGuides({ guides, zoom, background }: { guides: SnapGuide[]; zoom: number; background?: string }) {
  const theme = background ? contrastingThemeStyle(background) : undefined;
  return guides.map(({ axis, position, from, to }) => {
    const short = (to - from) * zoom < MIN_GAP;
    const length = short ? SHORT_LENGTH / zoom : to - from + 2 * OVERHANG / zoom;
    const start = (from + to - length) / 2;
    const thickness = 1 / zoom;
    const offset = position - thickness / 2;
    return <div key={`${axis}:${position}`} className="board-snap-guide" data-axis={axis} data-short={short || undefined} aria-hidden="true"
      style={{
        ...theme,
        ...(axis === "x" ? { left: offset, top: start, width: thickness, height: length } : { left: start, top: offset, width: length, height: thickness }),
        "--guide-fade": `${FADE / zoom}px`,
      } as CSSProperties} />;
  });
}
