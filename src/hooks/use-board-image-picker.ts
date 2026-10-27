import { trackImageImport } from "../features/storage/image-imports";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useSetAtom, useStore } from "jotai";
import { addImagePlacementAtom, boardAtom } from "../store/board-atoms";
import { activeDocumentAtom } from "../store/layout-atoms";
import { saveImage, validateImage } from "../features/images/images-db";

export function useBoardImagePicker() {
  const input = useRef<HTMLInputElement>(null);
  const destination = useRef<{ boardId: string; point: { x: number; y: number } } | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const store = useStore();
  const addImage = useSetAtom(addImagePlacementAtom);

  useEffect(() => () => { generation.current += 1; }, []);

  const open = (point: { x: number; y: number }) => {
    const board = store.get(boardAtom);
    if (!board || busy.current) return;
    destination.current = { boardId: board.id, point };
    setError("");
    input.current?.click();
  };

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const target = destination.current;
    if (!file || !target || busy.current) return;
    const currentGeneration = generation.current;
    const isCurrent = () => currentGeneration === generation.current && store.get(activeDocumentAtom) === "board" && store.get(boardAtom)?.id === target.boardId;
    busy.current = true;
    setPending(true);
    let failureMessage = "Could not read image.";

    try {
      await trackImageImport(async () => {
        const dimensions = await validateImage(file).catch((cause) => {
          if (cause instanceof Error) failureMessage = cause.message;
          throw cause;
        });
        if (!isCurrent()) return;
        failureMessage = "Could not save image.";
        const imageId = await saveImage(file);
        if (!isCurrent()) return;
        addImage({ imageId, alt: file.name, ...dimensions }, target.point);
      });
    } catch {
      if (isCurrent()) setError(failureMessage);
    } finally {
      busy.current = false;
      destination.current = null;
      if (currentGeneration === generation.current) setPending(false);
    }
  };

  return { input, open, onChange, pending, error };
}
