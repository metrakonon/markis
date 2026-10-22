import { useEffect } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { notesAtom, notesReadyAtom } from "./store/note-atoms";
import {
  groupsAtom,
  groupsReadyAtom,
  expandedGroupIdsAtom,
} from "./store/group-atoms";
import { applyTheme } from "./themes/apply-theme";
import { loadNotes, saveNotes } from "./features/notes/notes-db";

import { loadGroups, saveGroups } from "./features/groups/groups-db";
import { AppLayout } from "./components/layout/AppLayout";
import { useBoardPersistence } from "./hooks/use-board-persistence";

function App() {
  useBoardPersistence();
  const theme = useAtomValue(resolvedThemeAtom);

  const notes = useAtomValue(notesAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const setNotes = useSetAtom(notesAtom);
  const setNotesReady = useSetAtom(notesReadyAtom);

  const groups = useAtomValue(groupsAtom);
  const groupsReady = useAtomValue(groupsReadyAtom);
  const setGroups = useSetAtom(groupsAtom);
  const setGroupsReady = useSetAtom(groupsReadyAtom);
  const setExpandedGroupIds = useSetAtom(expandedGroupIdsAtom);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([loadNotes(), loadGroups()])
      .then(([storedNotes, storedGroups]) => {
        if (cancelled) return;

        setNotes(storedNotes.sort((a, b) => b.updatedAt - a.updatedAt));
        setGroups(storedGroups);

        setExpandedGroupIds(storedGroups.map((group) => group.id));

        setNotesReady(true);
        setGroupsReady(true);
      })
      .catch((error) => {
        console.error("Failed to load library:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [setNotes, setGroups, setNotesReady, setGroupsReady, setExpandedGroupIds]);

  useEffect(() => {
    if (!notesReady) return;

    const timeout = window.setTimeout(() => {
      saveNotes(notes).catch((error) => {
        console.error("Failed to save notes:", error);
      });
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [notes, notesReady]);

  useEffect(() => {
    if (!groupsReady) return;

    const timeout = window.setTimeout(() => {
      saveGroups(groups).catch((error) => {
        console.error("Failed to save groups:", error);
      });
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [groups, groupsReady]);

  return <AppLayout />;
}

export default App;
