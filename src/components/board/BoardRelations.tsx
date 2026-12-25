import { connectionCurve, curvePath, placedConnection, type BoardPoint } from "../../features/boards/connection-geometry";
import { BoardGroupFrame } from "./BoardGroupFrame";
import { BoardActionIcon } from "./BoardActionIcon";
import { BoardLabel } from "./BoardLabel";
import { contrastingThemeStyle } from "../../themes/apply-theme";
import { useId } from "react";
import { TrashIcon } from "../ui/TrashIcon";
import { BackgroundColorButton } from "../appearance/BackgroundColorButton";
import type { PointerEvent } from "react";
import type { Board, BoardGroup, BoardPlacement, ConnectionSide } from "../../features/boards/types";
import { useTranslation } from "../../hooks/use-translation";

type Props = {
  board: Board;
  placements: BoardPlacement[];
  preview?: { start: BoardPoint; end: BoardPoint; fromSide?: ConnectionSide; toSide?: ConnectionSide; reversed?: boolean };
  detachedLine?: string;
  selectedGroup: string | null;
  renamingGroup: string | null;
  onRenamingGroup: (id: string | null) => void;
  zoom: number;
  onSelectGroup: (id: string) => void;
  onDeleteGroup: (group: BoardGroup) => void;
  selectedLines: string[];
  onLine: (id: string, additive: boolean) => void;
  onMove: (event: PointerEvent<HTMLElement>, group: BoardGroup) => void;
  onGroups: (groups: BoardGroup[]) => void;
};

export function BoardRelations({ board, placements, preview, detachedLine, selectedGroup, renamingGroup, onRenamingGroup, zoom, onSelectGroup, onDeleteGroup, selectedLines, onLine, onMove, onGroups }: Props) {
  const arrow = useId();
  const t = useTranslation();
  const byId = new Map(placements.map((placement) => [placement.id, placement]));
  const groups = board.groups ?? [];
  const updateGroup = (id: string, changes: Partial<Pick<BoardGroup, "title" | "color" | "margins">>) =>
    onGroups(groups.map((group) => group.id === id ? { ...group, ...changes } : group));

  return <>
    {groups.map((group) => {
      const members = placements.filter((placement) => group.members.includes(placement.id));
      if (!members.length) return null;
      return <BoardGroupFrame key={group.id} group={group} members={members} selected={selectedGroup === group.id} zoom={zoom}
        onRename={() => onRenamingGroup(group.id)}
        onMove={(event) => { onSelectGroup(group.id); onMove(event, group); }}
        onResize={(margins) => updateGroup(group.id, { margins })}>
        {selectedGroup === group.id && <div className="board-placement-actions board-group-actions" role="group" aria-label={t("Group actions")} data-board-overlay>
          <button type="button" title={t("Ungroup")} aria-label={t("Ungroup")} onClick={() => onGroups(groups.filter((item) => item.id !== group.id))}>
            <BoardActionIcon><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/><rect x="6" y="7" width="5" height="5"/><rect x="13" y="12" width="5" height="5"/></BoardActionIcon>
          </button>
          <BackgroundColorButton value={group.color} onChange={(color) => { if (color !== group.color) updateGroup(group.id, { color }); }} />
          <button type="button" title={t("Delete")} aria-label={t("Delete")} onClick={() => onDeleteGroup(group)}><TrashIcon /></button>
        </div>}
        <div className="board-group-tag" tabIndex={0} role="group" aria-label={group.title || t("Untitled Group")}
          style={{ backgroundColor: group.color, ...contrastingThemeStyle(group.color) }}
          onFocus={() => onSelectGroup(group.id)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || (event.key !== "F2" && event.key !== "Enter")) return;
            event.preventDefault();
            onRenamingGroup(group.id);
          }}>
          <BoardLabel
            value={group.title}
            label={t("Title")}
            placeholder={t("Untitled Group")}
            renaming={renamingGroup === group.id}
            onRename={(title) => updateGroup(group.id, { title })}
            onRenameEnd={() => onRenamingGroup(null)}
          />
        </div>
      </BoardGroupFrame>;
    })}
    <svg className="board-connections" width="1" height="1">
      <defs>
        <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10 2.5 5Z" fill="context-stroke" />
        </marker>
      </defs>
      {board.connections?.map((line) => {
        if (line.id === detachedLine) return null;
        const from = byId.get(line.from);
        const to = byId.get(line.to);
        if (!from || !to) return null;
        const path = curvePath(placedConnection(line, from, to).curve);
        return <g key={line.id} fill="none">
          <path d={path} markerEnd={`url(#${arrow})`} stroke={selectedLines.includes(line.id) ? "var(--primary)" : "var(--muted)"} strokeWidth="2" />
          <path d={path} className="board-connection-hit" data-wire-id={line.id} stroke="transparent" strokeWidth="14" onPointerDown={(event) => {
            if (event.button === 0) { event.preventDefault(); onLine(line.id, event.shiftKey); }
          }} />
        </g>;
      })}
      {preview && <path d={curvePath(connectionCurve(preview.start, preview.end, preview.fromSide, preview.toSide))} fill="none"
        markerStart={preview.reversed ? `url(#${arrow})` : undefined} markerEnd={preview.reversed ? undefined : `url(#${arrow})`} stroke="var(--primary)" strokeWidth="2" pointerEvents="none" />}
    </svg>
  </>;
}
