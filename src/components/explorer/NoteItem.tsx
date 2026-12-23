import { useTranslation } from "../../hooks/use-translation";
import type { Note } from "../../features/notes/types";
import type { ExplorerActions } from "../../features/explorer/types";
import { InlineNameInput } from "./InlineNameInput";
import { ExplorerItemMenuButton } from "./ExplorerItemMenuButton";
import { DocumentIcon } from "../ui/DocumentIcon";

type NoteItemProps = {
  note: Note;
  level: number;
  selected: boolean;
  editing: boolean;
  dragging: boolean;
  actions: ExplorerActions;
};

export function NoteItem({
  note,
  level,
  selected,
  editing,
  dragging,
  actions,
}: NoteItemProps) {
  const t = useTranslation();
  return (
    <div
      data-delete-type="note"
      data-delete-id={note.id}
      draggable={!editing}
      onDragStart={(event) => {
        event.stopPropagation();
        actions.dragStart(event, { id: note.id, type: "note" });
      }}
      onDragEnd={actions.dragEnd}
      onContextMenu={(event) =>
        actions.openContextMenu(event, { id: note.id, type: "note" })
      }
      style={{ "--explorer-indent": `${level * 14 + 8}px` } as React.CSSProperties}
      className={`explorer-row flex min-w-0 items-center rounded-md ${
        dragging
          ? "opacity-40"
          : selected
            ? "bg-surface-active"
            : "hover:bg-surface-hover"
      } ${editing ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      <DocumentIcon type="note" />

      {editing ? (
        <div className="flex min-w-0 flex-1 py-1 pr-2">
          <InlineNameInput
            initialValue={note.title}
            onSave={actions.saveName}
            onCancel={actions.cancelName}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => actions.selectNote(note.id)}
          onDoubleClick={() => actions.rename(note.id, "note")}
          onKeyDown={(event) => {
            if (event.key === "F2") {
              event.preventDefault();
              actions.rename(note.id, "note");
            }
          }}
          title={note.title || t("Untitled Note")}
          className={`min-w-0 flex-1 cursor-grab truncate px-2 py-2 text-left text-sm active:cursor-grabbing ${
            selected ? "text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {note.title.trim() || t("Untitled Note")}
        </button>
      )}
      {!editing && <ExplorerItemMenuButton item={{ id: note.id, type: "note" }} onOpen={actions.openContextMenu} />}
    </div>
  );
}
