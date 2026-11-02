import { useTranslation } from "../../hooks/use-translation";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { closeHistory } from "@tiptap/pm/history";
import { useStoredImage } from "../../hooks/use-stored-image";
import { useImageResize, type ImageCorner } from "../../hooks/use-image-resize";
import { TrashIcon } from "../ui/TrashIcon";

const CORNERS: ImageCorner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export function NoteImage({ node, selected, editor, deleteNode, updateAttributes }: ReactNodeViewProps) {
  const t = useTranslation();
  const resize = useImageResize(editor, updateAttributes);
  const imageId = node.attrs.imageId as string;
  const alt = node.attrs.alt as string;
  const { source, failed, markFailed } = useStoredImage(imageId);

  return (
    <NodeViewWrapper
      contentEditable={false}
      draggable={editor.isEditable && resize.previewWidth === null}
      data-drag-handle=""
      style={{ width: resize.previewWidth ?? node.attrs.width ?? undefined }}
      className={`note-image${selected ? " is-selected" : ""}`}
    >
      {editor.isEditable && (
        <button
          type="button"
          className="note-image-remove"
          aria-label={t("Remove image")}
          title={t("Remove image")}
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
          <TrashIcon />
        </button>
      )}
      {editor.isEditable && selected && source && !failed && CORNERS.map((corner) => (
        <button
          key={corner}
          type="button"
          tabIndex={-1}
          aria-label={t("Resize image from {corner}", { corner: t(corner.replace("-", " ")) })}
          className={`note-image-resize ${corner}`}
          draggable={false}
          onPointerDown={(event) => resize.start(event, corner)}
          onPointerMove={resize.move}
          onPointerUp={resize.finish}
          onPointerCancel={resize.cancel}
          onLostPointerCapture={resize.cancel}
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onDragStart={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        />
      ))}
      {source && !failed ? (
        <img
          src={source}
          alt={alt}
          draggable={false}
          onError={markFailed}
        />
      ) : (
        <span role="status">{failed ? t("Image unavailable") : t("Loading image…")}</span>
      )}
    </NodeViewWrapper>
  );
}
