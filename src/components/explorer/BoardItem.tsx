import { useTranslation } from "../../hooks/use-translation";
import type { Board } from "../../features/boards/types";
import type { ExplorerActions } from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";
import { ExplorerItemMenuButton } from "./ExplorerItemMenuButton";
import { DocumentIcon } from "../ui/DocumentIcon";

export function BoardItem({ board, level, selected, editing, dragging, actions }: {
  board: Board;
  level: number;
  selected: boolean;
  editing: boolean;
  dragging: boolean;
  actions: ExplorerActions;
}) {
  const t = useTranslation();
  return (
    <div
      data-delete-type="board"
      data-delete-id={board.id}
      draggable={!editing}
      onDragStart={(event) => {
        event.stopPropagation();
        actions.dragStart(event, { id: board.id, type: "board" });
      }}
      onDragEnd={actions.dragEnd}
      onContextMenu={(event) => actions.openContextMenu(event, { id: board.id, type: "board" })}
      style={{ "--explorer-indent": `${level * 14 + 8}px` } as React.CSSProperties}
      className={`explorer-row flex min-w-0 items-center rounded-md ${dragging ? "opacity-40" : selected ? "bg-surface-active" : "hover:bg-surface-hover"} ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      <DocumentIcon type="board" />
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
        title={board.title || t("Untitled Board")}
        className={`min-w-0 flex-1 cursor-grab truncate px-2 py-2 text-left text-sm active:cursor-grabbing ${selected ? "text-foreground" : "text-muted hover:text-foreground"}`}
      >{board.title || t("Untitled Board")}</button>}
      {!editing && <ExplorerItemMenuButton item={{ id: board.id, type: "board" }} onOpen={actions.openContextMenu} />}
    </div>
  );
}
