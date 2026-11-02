import { useTranslation } from "../../hooks/use-translation";
import { useCurrentEditor } from "@tiptap/react";
import { flushSync } from "react-dom";
import { InsertImageButton } from "../editor/InsertImageButton";
import type { ReactNode } from "react";
import { TrashIcon } from "../ui/TrashIcon";

type BoardNoteActionsProps = {
  available: boolean;
  editing: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
};

function ActionIcon({ children }: { children: ReactNode }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

export function BoardNoteActions({ available, editing, onOpen, onEdit, onRemove }: BoardNoteActionsProps) {
  const t = useTranslation();
  const { editor } = useCurrentEditor();

  return (
    <div className="board-note-actions" role="group" aria-label={t("Note controls")} onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>
      {available && <>
        <button type="button" aria-label={t("Open note")} title={t("Open note")} onClick={onOpen}>
          <ActionIcon><path d="M14 3h7v7M21 3l-10 10M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" /></ActionIcon>
        </button>
        <button type="button" aria-label={t(editing ? "Done editing" : "Edit note")} title={t(editing ? "Done editing" : "Edit note")} aria-pressed={editing} onClick={onEdit}>
          <ActionIcon>{editing ? <path d="m5 12 4 4L19 6" /> : <path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" />}</ActionIcon>
        </button>
      </>}
      {available && <InsertImageButton editor={editor} onPrepare={() => {
        if (!editing) flushSync(onEdit);
        return !editing;
      }} />}
      <span className="board-note-action-divider" />
      <button type="button" className="board-note-remove" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
    </div>
  );
}
