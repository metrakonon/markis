import { desktopClose, isDesktopClosing } from "../features/storage/desktop-close";
import { useEffect, useSyncExternalStore } from "react";
import { useAtom, useSetAtom } from "jotai";
import { boardErrorAtom } from "../store/board-atoms";
import { boardsAtom, boardsReadyAtom } from "../store/board-library-atoms";
import { loadBoards, saveBoards } from "../features/boards/boards-db";

export function useBoardPersistence() {
  const closing = useSyncExternalStore(desktopClose.subscribe, desktopClose.getSnapshot).phase !== "idle";
  const [boards, setBoards] = useAtom(boardsAtom);
  const [ready, setReady] = useAtom(boardsReadyAtom);
  const setError = useSetAtom(boardErrorAtom);

  useEffect(() => {
    let cancelled = false;
    loadBoards().then((stored) => {
      if (!cancelled) {
        setBoards(stored);
        setReady(true);
      }
    }).catch(() => {
      if (!cancelled) setError("Could not load boards. Reload to retry.");
    });
    return () => { cancelled = true; };
  }, [setBoards, setReady, setError]);

  useEffect(() => {
    if (!ready || closing) return;
    const timeout = window.setTimeout(() => {
      if (isDesktopClosing()) return;
      saveBoards(boards).then(() => setError("")).catch(() => setError("Could not save boards."));
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [boards, ready, setError, closing]);
}
