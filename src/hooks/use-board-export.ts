import { useCallback, useState } from "react";
import { useAtomValue } from "jotai";
import type { Board } from "../features/boards/types";
import { notesReadyAtom } from "../store/note-atoms";
import { useTranslation } from "./use-translation";

const DOWNLOAD_LIFETIME = 60_000;

function downloadImage(image: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(image);
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), DOWNLOAD_LIFETIME);
}

export function useBoardExport(board: Board) {
  const t = useTranslation();
  const notesReady = useAtomValue(notesReadyAtom);
  const [exported, setExported] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const title = exported?.title || t("Untitled Board");
  const finish = useCallback((image: Blob | null) => {
    setExported(null);
    setFailed(!image);
    if (image) downloadImage(image, `${title}.png`);
  }, [title]);

  return {
    exported,
    failed,
    available: notesReady && !exported && (board.placements.length > 0 || board.strokes.length > 0),
    start: () => { setFailed(false); setExported(board); },
    finish,
  };
}
