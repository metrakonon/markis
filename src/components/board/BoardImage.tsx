import { useTranslation } from "../../hooks/use-translation";
import { useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import type { BoardPlacement, ImagePlacement } from "../../features/boards/types";
import { changePlacement, type ResizeDirection } from "../../features/boards/board-utils";
import { useStoredImage } from "../../hooks/use-stored-image";
import { TrashIcon } from "../ui/TrashIcon";
import { useBoardRename } from "../../hooks/use-board-rename";
import { croppedImageStyle } from "../../features/boards/image-crop";
import { MenuIcon } from "../ui/MenuIcon";
import { BoardHeading } from "./BoardHeading";
import { BoardImageCrop } from "./BoardImageCrop";
import { BoardResize } from "./BoardResize";

type BoardImageProps = {
  placement: ImagePlacement;
  connectionPorts: ReactNode;
  selected: boolean;
  editing: boolean;
  onEdit: () => void;
  onEditEnd: () => void;
  highlighted: boolean;
  zoom: number;
  onSelect: () => void;
  onRemove: () => void;
  onLeaveGroup?: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: BoardPlacement, resize?: ResizeDirection) => void;
  onChange: (placement: BoardPlacement) => void;
};

export function BoardImage({ connectionPorts, placement, selected, highlighted, editing, zoom, onEdit, onEditEnd, onSelect, onRemove, onLeaveGroup, onStart, onChange }: BoardImageProps) {
  const t = useTranslation();
  const preview = useRef<HTMLDialogElement>(null);
  const rename = useBoardRename();
  const { source, failed, markFailed } = useStoredImage(placement.imageId);
  const cropping = editing && Boolean(source) && !failed;

  return (
    <figure
      data-board-placement={placement.id}
      className={`board-image${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}${cropping ? " is-cropping" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, "--board-control-scale": 1 / zoom } as CSSProperties}
      tabIndex={0}
      onDoubleClick={(event) => {
        if (rename.startFromLabel(event)) return;
        if (!source || failed || !(event.target instanceof Element) || event.target.closest("button,input,dialog")) return;
        onEdit();
      }}
      aria-label={placement.title || t("Image")}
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
          onEdit();
          return;
        }
        if (event.key === "F2") {
          event.preventDefault();
          rename.start();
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
        onChange(changePlacement(placement, direction[0] * step, direction[1] * step, 1, null));
      }}
    >
      {source && !failed ? !cropping && <div className="board-image-frame">
        <img src={source} alt={placement.title} draggable={false} style={croppedImageStyle(placement.crop)} onError={markFailed} />
      </div> : <span role="status" aria-busy={!failed}>{failed ? t("Image unavailable") : t("Loading image…")}</span>}
      {cropping && source && <BoardImageCrop placement={placement} source={source} zoom={zoom} onChange={onChange} onEnd={onEditEnd} />}
      {!cropping && <BoardHeading
        title={placement.title}
        label={t("Title")}
        placeholder={t("Untitled Image")}
        controlsLabel={t("Image controls")}
        selected={selected}
        renaming={rename.renaming}
        onRename={(title) => onChange({ ...placement, title })}
        onRenameEnd={rename.end}
        onLeaveGroup={onLeaveGroup}
      >
        <button type="button" title={t("Crop image")} aria-label={t("Crop image")} disabled={!source || failed} onClick={onEdit}><MenuIcon name="crop" /></button>
        <button type="button" title={t("Preview image")} aria-label={t("Preview image")} disabled={!source || failed} onClick={() => preview.current?.showModal()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>
        </button>
        <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
      </BoardHeading>}
      {source && !failed && <dialog ref={preview} role="dialog" className="board-image-preview" data-board-overlay
        aria-label={t("Preview image")} onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()} onClick={(event) => {
          if (event.target === event.currentTarget) preview.current?.close();
        }}>
        <button type="button" aria-label={t("Close")} onClick={() => preview.current?.close()}>×</button>
        <img src={source} alt={placement.title} />
        {placement.title && <p>{placement.title}</p>}
      </dialog>}
      {!cropping && <>
        <BoardResize placement={placement} onStart={onStart} onChange={onChange} />
        {connectionPorts}
      </>}
    </figure>
  );
}
