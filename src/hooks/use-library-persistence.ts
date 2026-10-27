import { desktopClose, isDesktopClosing } from "../features/storage/desktop-close";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAtom, useSetAtom } from "jotai";
import { notesAtom, notesReadyAtom } from "../store/note-atoms";
import { expandedGroupIdsAtom, groupsAtom, groupsReadyAtom } from "../store/group-atoms";
import { loadNotes, saveNotes } from "../features/notes/notes-db";
import { loadGroups, saveGroups } from "../features/groups/groups-db";
import { getSettingsStatus, retrySettings, subscribeSettingsStatus } from "../features/storage/settings-storage";

function useAutosave<T>(value: T, ready: boolean, save: (value: T) => Promise<void>) {
  const closing = useSyncExternalStore(desktopClose.subscribe, desktopClose.getSnapshot).phase !== "idle";
  const [failed, setFailed] = useState(false);
  const [settled, setSettled] = useState<{ value: T; attempt: number } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!ready || closing) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (isDesktopClosing()) return;
      save(value).then(() => {
        if (!cancelled) setFailed(false);
      }).catch(() => {
        if (!cancelled) setFailed(true);
      }).finally(() => {
        if (!cancelled) setSettled({ value, attempt });
      });
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [value, ready, save, attempt, closing]);

  const busy = ready && (settled?.value !== value || settled.attempt !== attempt);
  return { failed, busy, retry: () => setAttempt((current) => current + 1) };
}

export function useLibraryPersistence() {
  const settingsStatus = useSyncExternalStore(subscribeSettingsStatus, getSettingsStatus);
  const [notes, setNotes] = useAtom(notesAtom);
  const [notesReady, setNotesReady] = useAtom(notesReadyAtom);
  const [groups, setGroups] = useAtom(groupsAtom);
  const [groupsReady, setGroupsReady] = useAtom(groupsReadyAtom);
  const setExpandedGroupIds = useSetAtom(expandedGroupIdsAtom);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([loadNotes(), loadGroups()]).then(([storedNotes, storedGroups]) => {
      if (cancelled) return;
      setNotes(storedNotes.sort((a, b) => b.updatedAt - a.updatedAt));
      setGroups(storedGroups);
      setExpandedGroupIds(storedGroups.map((group) => group.id));
      setNotesReady(true);
      setGroupsReady(true);
      setLoadFailed(false);
    }).catch(() => {
      if (!cancelled) setLoadFailed(true);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [loadAttempt, setNotes, setGroups, setExpandedGroupIds, setNotesReady, setGroupsReady]);

  const noteSave = useAutosave(notes, notesReady, saveNotes);
  const groupSave = useAutosave(groups, groupsReady, saveGroups);

  return [
    ...(settingsStatus.failed ? [{ message: "Could not save settings.", busy: settingsStatus.busy, retry: retrySettings }] : []),
    ...(loadFailed ? [{ message: "Could not load notes and groups.", busy: loading, retry: () => { setLoading(true); setLoadAttempt((current) => current + 1); } }] : []),
    ...(noteSave.failed ? [{ message: "Could not save notes.", busy: noteSave.busy, retry: noteSave.retry }] : []),
    ...(groupSave.failed ? [{ message: "Could not save groups.", busy: groupSave.busy, retry: groupSave.retry }] : []),
  ];
}
