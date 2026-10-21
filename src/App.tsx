import { useEffect } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { themeAtom } from "./store/theme-atoms";
import { notesAtom, notesReadyAtom } from "./store/note-atoms";
import { applyTheme } from "./themes/apply-theme";
import { loadNotes, saveNotes } from "./features/notes/notes-db";
import { AppLayout } from "./components/layout/AppLayout";

function App() {
  const theme = useAtomValue(themeAtom);
  const notes = useAtomValue(notesAtom);
  const ready = useAtomValue(notesReadyAtom);

  const setNotes = useSetAtom(notesAtom);
  const setReady = useSetAtom(notesReadyAtom);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    loadNotes()
      .then((storedNotes) => {
        if (cancelled) return;

        setNotes(storedNotes.sort((a, b) => b.updatedAt - a.updatedAt));
        setReady(true);
      })
      .catch((error) => {
        console.error("Failed to load notes:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [setNotes, setReady]);

  useEffect(() => {
    if (!ready) return;

    const timeout = window.setTimeout(() => {
      saveNotes(notes).catch((error) => {
        console.error("Failed to save notes:", error);
      });
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [notes, ready]);

  return <AppLayout />;
}

export default App;
