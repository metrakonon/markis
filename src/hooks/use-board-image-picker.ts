import { trackImageImport } from "../features/storage/image-imports";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useSetAtom, useStore } from "jotai";
import { addImagePlacementAtom, boardAtom } from "../store/board-atoms";
import { activeDocumentAtom } from "../store/layout-atoms";
import { saveImage, validateImage } from "../features/images/images-db";

import type { ConnectionSource } from "../features/boards/types";

type ImageDestination = { boardId: string; point: { x: number; y: number }; source?: ConnectionSource };

export function useBoardImagePicker() {
  const input = useRef<HTMLInputElement>(null);
  const destination = useRef<ImageDestination | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const store = useStore();
  const addImage = useSetAtom(addImagePlacementAtom);

  useEffect(() => () => { generation.current += 1; }, []);

  const open = (point: { x: number; y: number }, source?: ConnectionSource) => {
    const board = store.get(boardAtom);
    if (!board || busy.current) return;
    destination.current = { boardId: board.id, point, source };
    setError("");
    input.current?.click();
  };

  const importImages = async (loadFiles: () => Promise<File[]>, target: ImageDestination) => {
    if (busy.current) return;
    setError("");
    const currentGeneration = generation.current;
    const isCurrent = () => currentGeneration === generation.current && store.get(activeDocumentAtom) === "board" && store.get(boardAtom)?.id === target.boardId;
    busy.current = true;
    setPending(true);
    let failureMessage = "Could not read image.";

    try {
      await trackImageImport(async () => {
        const files = await loadFiles();
        for (const [index, file] of files.entries()) {
          if (!isCurrent()) return;
          failureMessage = "Could not read image.";
          const dimensions = await validateImage(file).catch((cause) => {
            if (cause instanceof Error) failureMessage = cause.message;
            throw cause;
          });
          if (!isCurrent()) return;
          failureMessage = "Could not save image.";
          const imageId = await saveImage(file);
          if (!isCurrent()) return;
          addImage({ imageId, title: file.name.replace(/\.[^.]+$/, ""), ...dimensions }, { x: target.point.x + index * 24, y: target.point.y + index * 24 }, target.source);
        }
      });
    } catch {
      if (isCurrent()) setError(failureMessage);
    } finally {
      busy.current = false;
      destination.current = null;
      if (currentGeneration === generation.current) setPending(false);
    }
  };

  const importFiles = async (files: File[] | (() => Promise<File[]>), point: { x: number; y: number }) => {
    const board = store.get(boardAtom);
    if (!board || busy.current) return;
    await importImages(typeof files === "function" ? files : () => Promise.resolve(files), { boardId: board.id, point });
  };

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const target = destination.current;
    if (file && target) await importImages(() => Promise.resolve([file]), target);
  };

  return { input, open, onChange, importFiles, pending, error };
}
