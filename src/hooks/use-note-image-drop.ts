import { useRef, useState } from "react";
import type { DragEvent, RefObject } from "react";
import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Selection, type Transaction } from "@tiptap/pm/state";
import { closeHistory } from "@tiptap/pm/history";
import { isFileDrop } from "../features/images/file-drop";
import { saveImage, validateImage } from "../features/images/images-db";
import { trackImageImport } from "../features/storage/image-imports";
import { useNativeImageDrop } from "./use-native-image-drop";
import type { ImageDrop } from "../features/images/native-file-drop";
import { findImageRowTarget, insertNoteImages } from "../features/images/image-row-utils";

export function useNoteImageDrop(editor: Editor | null, target: RefObject<HTMLElement | null>) {
  const busy = useRef(false);
  const [error, setError] = useState("");

  const onDragOverCapture = (event: DragEvent<HTMLElement>) => {
    if (!isFileDrop(event.dataTransfer)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = editor?.isEditable && !busy.current ? "copy" : "none";
  };

  const importImages = ({ loadFiles, x, y }: ImageDrop) => {
    if (!editor || editor.isDestroyed || !editor.isEditable || busy.current) return;
    const position = editor.view.posAtCoords({ left: x, top: y })?.pos ?? editor.state.doc.content.size;
    let imageTarget = findImageRowTarget(editor.view, x, y);
    let bookmark = Selection.near(editor.state.doc.resolve(position)).getBookmark();
    const mapPosition = ({ transaction }: { transaction: Transaction }) => {
      bookmark = bookmark.map(transaction.mapping);
      if (imageTarget) {
        const mapped = transaction.mapping.mapResult(imageTarget.position);
        imageTarget = mapped.deleted ? undefined : { ...imageTarget, position: mapped.pos };
      }
    };
    editor.on("transaction", mapPosition);
    busy.current = true;
    setError("");
    void trackImageImport(async () => {
      const files = await loadFiles();
      const content: ProseMirrorNode[] = [];
      for (const file of files) {
        await validateImage(file);
        if (editor.isDestroyed || !editor.isEditable) return;
        const imageId = await saveImage(file);
        if (editor.isDestroyed || !editor.isEditable) return;
        content.push(editor.schema.nodes.noteImage.create({ imageId, alt: file.name }));
      }
      const inserted = editor.chain().command(({ tr }) => {
        closeHistory(tr);
        tr.setSelection(bookmark.resolve(tr.doc));
        return true;
      }).command(({ tr }) => insertNoteImages(tr, content, imageTarget)).focus().run();
      if (!inserted) throw new Error("Could not insert image.");
      editor.view.dispatch(closeHistory(editor.state.tr));
    }).catch((cause: unknown) => {
      if (!editor.isDestroyed) setError(cause instanceof Error ? cause.message : "Could not save image.");
    }).finally(() => {
      editor.off("transaction", mapPosition);
      busy.current = false;
    });
  };

  const onDropCapture = (event: DragEvent<HTMLElement>) => {
    if (!isFileDrop(event.dataTransfer)) return;
    event.preventDefault();
    event.stopPropagation();
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    importImages({ loadFiles: () => Promise.resolve(files), x: event.clientX, y: event.clientY });
  };

  useNativeImageDrop(target, importImages, Boolean(editor));

  return { handlers: { onDragOverCapture, onDropCapture }, error };
}
