import type { Board } from "../../features/boards/types";
import type { ExplorerActions } from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";

export function BoardItem({ board, level, selected, editing, dragging, actions }: {
  board: Board;
  level: number;
  selected: boolean;
  editing: boolean;
  dragging: boolean;
  actions: ExplorerActions;
}) {
  return (
    <div
      draggable={!editing}
      onDragStart={(event) => {
        event.stopPropagation();
        actions.dragStart(event, { id: board.id, type: "board" });
      }}
      onDragEnd={actions.dragEnd}
      onContextMenu={(event) => actions.openContextMenu(event, { id: board.id, type: "board" })}
      style={{ paddingLeft: level * 14 + 8 }}
      className={`flex min-w-0 items-center rounded-md ${dragging ? "opacity-40" : selected ? "bg-surface-hover" : "hover:bg-surface-hover"} ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-muted" aria-hidden="true">
        <rect x="3" y="3" width="7" height="10" rx="1" />
        <rect x="14" y="5" width="7" height="6" rx="1" />
        <rect x="12" y="15" width="8" height="6" rx="1" />
      </svg>
      {editing ? <div className="flex min-w-0 flex-1 py-1 pr-2">
        <InlineNameInput initialValue={board.title} onSave={actions.saveName} onCancel={actions.cancelName} />
      </div> : <button
        type="button"
        onClick={() => actions.selectBoard(board.id)}
        onDoubleClick={() => actions.rename(board.id, "board")}
        onKeyDown={(event) => {
          if (event.key === "F2") {
            event.preventDefault();
            actions.rename(board.id, "board");
          }
        }}
        title={board.title || "Untitled Board"}
        className={`min-w-0 flex-1 cursor-grab truncate px-2 py-2 text-left text-sm active:cursor-grabbing ${selected ? "text-foreground" : "text-muted hover:text-foreground"}`}
      >{board.title || "Untitled Board"}</button>}
    </div>
  );
}
