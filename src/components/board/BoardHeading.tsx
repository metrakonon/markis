import type { ReactNode } from "react";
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
  children: ReactNode;
};

export function BoardHeading({ title, label, placeholder, controlsLabel, selected, hideEmpty = false, renaming, onRename, onRenameEnd, children }: BoardHeadingProps) {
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
        {children}
      </div>}
    </div>
  );
}
