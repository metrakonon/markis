import type { ReactNode } from "react";
import { useTranslation } from "../../hooks/use-translation";
import { LeaveGroupIcon } from "./BoardActionIcon";
import { BoardLabel } from "./BoardLabel";

type BoardHeadingProps = {
  title: string;
  label: string;
  placeholder: string;
  controlsLabel: string;
  selected: boolean;
  hideEmpty?: boolean;
  renaming: boolean;
  onRename: (title: string) => void;
  onRenameEnd: () => void;
  onLeaveGroup?: () => void;
  children: ReactNode;
};

export function BoardHeading({ title, label, placeholder, controlsLabel, selected, hideEmpty = false, renaming, onRename, onRenameEnd, onLeaveGroup, children }: BoardHeadingProps) {
  const t = useTranslation();
  return (
    <div className="board-heading">
      {(title || selected || renaming || !hideEmpty) && <BoardLabel
        value={title}
        label={label}
        placeholder={placeholder}
        renaming={renaming}
        onRename={onRename}
        onRenameEnd={onRenameEnd}
      />}
      {selected && <div className="board-placement-actions" role="group" aria-label={controlsLabel} data-board-overlay
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}>
        {onLeaveGroup && <button type="button" aria-label={t("Remove from group")} title={t("Remove from group")} onClick={onLeaveGroup}><LeaveGroupIcon /></button>}
        {children}
      </div>}
    </div>
  );
}
