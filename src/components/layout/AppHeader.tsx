import { useCurrentEditor } from "@tiptap/react";
import { NoteStyleControls } from "../editor/NoteStyleControls";

export function AppHeader() {
  const { editor } = useCurrentEditor();
  if (!editor?.isEditable || editor.isDestroyed) return null;

  return (
    <header className="app-header-chrome relative z-[5] flex shrink-0 justify-center px-3 pt-3">
      <NoteStyleControls />
    </header>
  );
}
