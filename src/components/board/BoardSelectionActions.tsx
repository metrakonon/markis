import type { CSSProperties } from "react";
import type { Arrangement } from "../../features/boards/arrange";
import { boundsOf, type SnapFrame } from "../../features/boards/snap-guides";
import { useTranslation } from "../../hooks/use-translation";
import { DocumentIcon } from "../ui/DocumentIcon";
import { TrashIcon } from "../ui/TrashIcon";
import { ArrangeIcon } from "./BoardActionIcon";

type BoardSelectionActionsProps = {
  frames: SnapFrame[];
  visible: SnapFrame;
  zoom: number;
  onArrange: (arrangement: Arrangement) => void;
  onGroup?: () => void;
  onDelete: () => void;
};

const actions: { arrangement: Arrangement; label: string }[] = [
  { arrangement: "tidy", label: "Tidy up" },
  { arrangement: "left", label: "Align left" },
  { arrangement: "center", label: "Align center" },
  { arrangement: "top", label: "Align top" },
];

const TITLE_HEIGHT = 32;
const TOP_CLEARANCE = 112;
const SIDE_CLEARANCE = 116;

export function BoardSelectionActions({ frames, visible, zoom, onArrange, onGroup, onDelete }: BoardSelectionActionsProps) {
  const t = useTranslation();
  const bounds = boundsOf(frames);
  const side = Math.min(SIDE_CLEARANCE / zoom, visible.width / 2);
  const left = Math.min(visible.x + visible.width - side, Math.max(visible.x + side, bounds.x + bounds.width / 2));
  const top = Math.max(visible.y + TOP_CLEARANCE / zoom, bounds.y - TITLE_HEIGHT);

  return (
    <div className="board-selection-controls" style={{ left, top, "--board-control-scale": 1 / zoom } as CSSProperties}>
      <div className="board-placement-actions" role="group" aria-label={t("Selection actions")} data-board-overlay
        onPointerDown={(event) => event.stopPropagation()} onMouseDown={(event) => event.preventDefault()}>
        {actions.map(({ arrangement, label }) => <button key={arrangement} type="button" aria-label={t(label)} title={t(label)} onClick={() => onArrange(arrangement)}>
          <ArrangeIcon arrangement={arrangement} />
        </button>)}
        <span className="board-controls-divider" aria-hidden="true" />
        {onGroup && <button type="button" aria-label={t("Create group")} title={t("Create group")} onClick={onGroup}><DocumentIcon type="group" create className="size-4" /></button>}
        <button type="button" aria-label={t("Delete")} title={t("Delete")} onClick={onDelete}><TrashIcon /></button>
      </div>
    </div>
  );
}
