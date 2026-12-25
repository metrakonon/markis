import type { ReactNode } from "react";
import { useTranslation } from "../../hooks/use-translation";
import { LeaveGroupIcon } from "./BoardActionIcon";

export function BoardPlacementActions({ label, onLeaveGroup, children }: { label: string; onLeaveGroup?: () => void; children: ReactNode }) {
  const t = useTranslation();
  return (
    <div className="board-placement-actions" role="group" aria-label={label} data-board-overlay
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}>
      {onLeaveGroup && <button type="button" aria-label={t("Remove from group")} title={t("Remove from group")} onClick={onLeaveGroup}><LeaveGroupIcon /></button>}
      {children}
    </div>
  );
}
