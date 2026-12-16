import { EditorToolbar } from "../editor/EditorToolbar";
import { useAtomValue } from "jotai";
import { activeDocumentAtom } from "../../store/layout-atoms";
import { notesAtom, selectedNoteIdAtom } from "../../store/note-atoms";
import { FocusModeButton } from "./FocusModeButton";
import { FullscreenButton } from "./FullscreenButton";

export function AppHeader() {
  const activeDocument = useAtomValue(activeDocumentAtom);
  const noteId = useAtomValue(selectedNoteIdAtom);
  const notes = useAtomValue(notesAtom);
  const note = activeDocument === "note" ? notes.find((note) => note.id === noteId) : undefined;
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
      </div>
    </header>
  );
}
