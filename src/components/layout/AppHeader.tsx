import { EditorToolbar } from "../editor/EditorToolbar";
import { useAtomValue } from "jotai";
import { activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";
import { boardsAtom } from "../../store/board-library-atoms";
import { notesAtom, selectedNoteIdAtom } from "../../store/note-atoms";
import { DeleteDocumentButton } from "../ui/DeleteDocumentButton";
import { FocusModeButton } from "./FocusModeButton";
import { FullscreenButton } from "./FullscreenButton";

export function AppHeader() {
  const activeDocument = useAtomValue(activeDocumentAtom);
  const noteId = useAtomValue(selectedNoteIdAtom);
  const notes = useAtomValue(notesAtom);
  const boardId = useAtomValue(selectedBoardIdAtom);
  const boards = useAtomValue(boardsAtom);
  const note = activeDocument === "note" ? notes.find((note) => note.id === noteId) : undefined;
  const board = activeDocument === "board" ? boards.find((board) => board.id === boardId) : undefined;
  const document = note ?? board;
  return (
    <header className="app-header grid h-12 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border bg-surface px-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <span className="justify-self-start text-base font-semibold tracking-tight text-foreground">
        Markis
      </span>

      <div className="app-editor-tools flex min-w-0 items-center overflow-x-auto sm:max-w-[65vw]">
        <EditorToolbar />
      </div>

      <div className="flex items-center gap-1 justify-self-end">
        {note && <FocusModeButton />}
        <FullscreenButton />
        {document && <DeleteDocumentButton id={document.id} type={activeDocument} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-red-500 focus-visible:outline-2 focus-visible:outline-primary" />}
      </div>
    </header>
  );
}
