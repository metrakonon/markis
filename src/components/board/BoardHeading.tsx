import type { ReactNode } from "react";
import { BoardLabel } from "./BoardLabel";
import { BoardPlacementActions } from "./BoardPlacementActions";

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
      {selected && <BoardPlacementActions label={controlsLabel} onLeaveGroup={onLeaveGroup}>{children}</BoardPlacementActions>}
    </div>
  );
}
