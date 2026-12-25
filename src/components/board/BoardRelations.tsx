import { connectionCurve, curvePath, placedConnection, type BoardPoint } from "../../features/boards/connection-geometry";
import { BoardConnectionLine } from "./BoardConnectionLine";
import { BoardGroupFrame } from "./BoardGroupFrame";
import { UngroupIcon } from "./BoardActionIcon";
import type { SnapFrame, SnapGuide } from "../../features/boards/snap-guides";
import { BoardLabel } from "./BoardLabel";
import { contrastingThemeStyle } from "../../themes/apply-theme";
import { TrashIcon } from "../ui/TrashIcon";
import { ColorButton } from "../appearance/ColorButton";
import type { PointerEvent } from "react";
import type { Board, BoardGroup, BoardPlacement, ConnectionSide } from "../../features/boards/types";
import { useTranslation } from "../../hooks/use-translation";

type Props = {
  board: Board;
  placements: BoardPlacement[];
  preview?: { start: BoardPoint; end: BoardPoint; fromSide?: ConnectionSide; toSide?: ConnectionSide; reversed?: boolean; color?: string };
  detachedLine?: string;
  selectedGroup: string | null;
  dropGroup?: string;
  renamingGroup: string | null;
  onRenamingGroup: (id: string | null) => void;
  zoom: number;
  onSelectGroup: (id: string) => void;
  onDeleteGroup: (group: BoardGroup) => void;
  selectedLines: string[];
  onLine: (id: string, additive: boolean) => void;
  onMove: (event: PointerEvent<HTMLElement>, group: BoardGroup) => void;
  onGroups: (groups: BoardGroup[]) => void;
  snapTargets: (ids: string[]) => SnapFrame[];
  onGuides: (guides: SnapGuide[]) => void;
};

export function BoardRelations({ board, placements, preview, detachedLine, selectedGroup, dropGroup, renamingGroup, onRenamingGroup, zoom, onSelectGroup, onDeleteGroup, selectedLines, onLine, onMove, onGroups, snapTargets, onGuides }: Props) {
  const t = useTranslation();
  const byId = new Map(placements.map((placement) => [placement.id, placement]));
  const groups = board.groups ?? [];
  const updateGroup = (id: string, changes: Partial<Pick<BoardGroup, "title" | "color" | "margins">>) =>
    onGroups(groups.map((group) => group.id === id ? { ...group, ...changes } : group));

  return <>
    {groups.map((group) => {
      const members = placements.filter((placement) => group.members.includes(placement.id));
      if (!members.length) return null;
      return <BoardGroupFrame key={group.id} group={group} members={members} selected={selectedGroup === group.id} dropTarget={dropGroup === group.id} zoom={zoom}
        onRename={() => onRenamingGroup(group.id)}
        onMove={(event) => { onSelectGroup(group.id); onMove(event, group); }}
        snapTargets={() => snapTargets(group.members)}
        onGuides={onGuides}
        onResize={(margins) => updateGroup(group.id, { margins })}>
        {selectedGroup === group.id && <div className="board-placement-actions board-group-actions" role="group" aria-label={t("Group actions")} data-board-overlay>
          <button type="button" title={t("Ungroup")} aria-label={t("Ungroup")} onClick={() => onGroups(groups.filter((item) => item.id !== group.id))}>
            <UngroupIcon />
          </button>
          <ColorButton value={group.color} onChange={(color) => { if (color !== group.color) updateGroup(group.id, { color }); }} />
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
      {board.connections?.map((line) => {
        if (line.id === detachedLine) return null;
        const from = byId.get(line.from);
        const to = byId.get(line.to);
        if (!from || !to) return null;
        const { curve } = placedConnection(line, from, to);
        return <BoardConnectionLine key={line.id} curve={curve} color={line.color} selected={selectedLines.includes(line.id)}>
          <path d={curvePath(curve)} className="board-connection-hit" data-wire-id={line.id} stroke="transparent" strokeWidth="14" onPointerDown={(event) => {
            if (event.button === 0) { event.preventDefault(); onLine(line.id, event.shiftKey); }
          }} />
        </BoardConnectionLine>;
      })}
      {preview && <BoardConnectionLine color={preview.color} curve={preview.reversed
        ? connectionCurve(preview.end, preview.start, preview.toSide, preview.fromSide)
        : connectionCurve(preview.start, preview.end, preview.fromSide, preview.toSide)} />}
    </svg>
  </>;
}
