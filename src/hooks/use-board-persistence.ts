import { useEffect } from "react";
import { useAtom, useSetAtom } from "jotai";
import { boardAtom, boardErrorAtom } from "../store/board-atoms";
import { loadBoard, saveBoard } from "../features/boards/boards-db";

export function useBoardPersistence() {
  const [board, setBoard] = useAtom(boardAtom);
  const setError = useSetAtom(boardErrorAtom);

  useEffect(() => {
    let cancelled = false;
    loadBoard().then((stored) => {
      if (!cancelled) setBoard(stored);
    }).catch(() => {
      if (!cancelled) setError("Could not load board. Reload to retry.");
    });
    return () => { cancelled = true; };
  }, [setBoard, setError]);

  useEffect(() => {
    if (!board) return;
    const timeout = window.setTimeout(() => {
      saveBoard(board).then(() => setError("")).catch(() => setError("Could not save board."));
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [board, setError]);
}
