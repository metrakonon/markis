import { useTranslation } from "../../hooks/use-translation";
import { useRef, useState, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import type { BoardPlacement, ImagePlacement } from "../../features/boards/types";
import { changePlacement } from "../../features/boards/board-utils";
import { useStoredImage } from "../../hooks/use-stored-image";
import { TrashIcon } from "../ui/TrashIcon";

type BoardImageProps = {
  placement: ImagePlacement;
  connectionHandles: ReactNode;
  selected: boolean;
  highlighted: boolean;
  zoom: number;
  onSelect: () => void;
  onRemove: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: BoardPlacement, resize?: boolean) => void;
  onChange: (placement: BoardPlacement) => void;
};

export function BoardImage({ connectionHandles, placement, selected, highlighted, zoom, onSelect, onRemove, onStart, onChange }: BoardImageProps) {
  const t = useTranslation();
  const preview = useRef<HTMLDialogElement>(null);
  const [editingCaption, setEditingCaption] = useState(false);
  const { source, failed, markFailed } = useStoredImage(placement.imageId);

  return (
    <figure
      data-board-placement={placement.id}
      className={`board-image${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, "--board-control-scale": 1 / zoom } as CSSProperties}
      data-framed={placement.framed}
      tabIndex={0}
      onDoubleClick={(event) => {
        if (!source || failed || !(event.target instanceof Element) || event.target.closest("button,input,dialog")) return;
        preview.current?.showModal();
      }}
      aria-label={placement.alt || t("Image")}
      onFocus={onSelect}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        event.currentTarget.focus({ preventScroll: true });
        onStart(event, placement);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" && source && !failed) {
          event.preventDefault();
          preview.current?.showModal();
          return;
        }
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          onRemove();
          return;
        }
        const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const direction = directions[event.key];
        if (!direction) return;
        event.preventDefault();
        const step = event.shiftKey ? 20 : 5;
        onChange(changePlacement(placement, direction[0] * step, direction[1] * step, 1, false));
      }}
    >
      {source && !failed ? <img src={source} alt={placement.alt} draggable={false} onError={markFailed} /> : <span role="status">{failed ? t("Image unavailable") : t("Loading image…")}</span>}
      {(placement.caption || editingCaption) && <figcaption onPointerDown={(event) => event.stopPropagation()}>
        {editingCaption ? <input autoFocus aria-label={t("Caption")} placeholder={t("Caption")} value={placement.caption ?? ""}
          onChange={(event) => onChange({ ...placement, caption: event.target.value })}
          onBlur={() => setEditingCaption(false)}
          onKeyDown={(event) => {
            if (!event.nativeEvent.isComposing && (event.key === "Enter" || event.key === "Escape")) {
              event.stopPropagation();
              setEditingCaption(false);
              event.currentTarget.closest("figure")?.focus({ preventScroll: true });
            }
          }} /> : <button type="button" onClick={() => setEditingCaption(true)}>{placement.caption}</button>}
      </figcaption>}
      {source && !failed && <dialog ref={preview} role="dialog" className="board-image-preview" data-board-overlay
        aria-label={t("Preview image")} onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()} onClick={(event) => {
          if (event.target === event.currentTarget) preview.current?.close();
        }}>
        <button type="button" aria-label={t("Close")} onClick={() => preview.current?.close()}>×</button>
        <img src={source} alt={placement.alt} />
        {placement.caption && <p>{placement.caption}</p>}
      </dialog>}
      {selected && <>
        <div className="board-placement-actions" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" title={t("Preview image")} aria-label={t("Preview image")} disabled={!source || failed} onClick={() => preview.current?.showModal()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>
          </button>
          <button type="button" title={t("Caption")} aria-label={t("Caption")} onClick={() => setEditingCaption(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="12"/><path d="M5 20h14"/></svg>
          </button>
          <button type="button" title={t("Frame")} aria-label={t("Frame")} aria-pressed={!!placement.framed} onClick={() => onChange({ ...placement, framed: !placement.framed })}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 3h18v18H3zM7 7h10v10H7z"/></svg>
          </button>
          <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
        </div>
        <button
          type="button"
          className="board-note-resize board-note-resize-se"
          aria-label={t("Resize image")}
          title={t("Resize image")}
          onPointerDown={(event) => onStart(event, placement, true)}
          onKeyDown={(event) => {
            const directions: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
            const direction = directions[event.key];
            if (!direction) return;
            event.preventDefault();
            event.stopPropagation();
            onChange(changePlacement(placement, direction[0], direction[1], 1, true));
          }}
        />
      </>}
      {connectionHandles}
    </figure>
  );
}
