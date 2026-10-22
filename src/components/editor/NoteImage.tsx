import { useEffect, useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { closeHistory } from "@tiptap/pm/history";
import { loadImage } from "../../features/images/images-db";

export function NoteImage({ node, selected, editor, deleteNode }: ReactNodeViewProps) {
  const imageId = node.attrs.imageId as string;
  const alt = node.attrs.alt as string;
  const [result, setResult] = useState<{
    imageId: string;
    source?: string;
    failed?: boolean;
  } | null>(null);
  const source = result?.imageId === imageId ? result.source : undefined;
  const failed = result?.imageId === imageId && result.failed;

  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;

    loadImage(imageId)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setResult({ imageId, source: url });
      })
      .catch(() => {
        if (!cancelled) setResult({ imageId, failed: true });
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageId]);

  return (
    <NodeViewWrapper
      contentEditable={false}
      draggable={editor.isEditable}
      data-drag-handle=""
      className={`note-image${selected ? " is-selected" : ""}`}
    >
      {editor.isEditable && (
        <button
          type="button"
          className="note-image-remove"
          draggable={false}
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={() => {
            editor.view.dispatch(closeHistory(editor.state.tr));
            deleteNode();
            editor.view.dispatch(closeHistory(editor.state.tr));
            editor.commands.focus();
          }}
        >
          Remove image
        </button>
      )}
      {source && !failed ? (
        <img
          src={source}
          alt={alt}
          draggable={false}
          onError={() => setResult({ imageId, failed: true })}
        />
      ) : (
        <span role="status">{failed ? "Image unavailable" : "Loading image…"}</span>
      )}
    </NodeViewWrapper>
  );
}
