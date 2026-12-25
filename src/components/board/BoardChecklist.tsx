import { useLayoutEffect, useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import type { ChecklistPlacement } from "../../features/boards/types";
import type { ResizeDirection } from "../../features/boards/board-utils";
import { useBoardCardHeight } from "../../hooks/use-board-card-height";
import { useTranslation } from "../../hooks/use-translation";
import { TrashIcon } from "../ui/TrashIcon";
import { useBoardRename } from "../../hooks/use-board-rename";
import { contrastingThemeStyle, tintedObjectStyle } from "../../themes/apply-theme";
import { ColorButton } from "../appearance/ColorButton";
import { BoardHeading } from "./BoardHeading";
import { BoardResize } from "./BoardResize";

type ChecklistProps = {
  placement: ChecklistPlacement;
  connectionPorts: ReactNode;
  selected: boolean;
  highlighted: boolean;
  measuring: boolean;
  zoom: number;
  onSelect: () => void;
  onRemove: () => void;
  onLeaveGroup?: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: ChecklistPlacement, resize?: ResizeDirection) => void;
  onChange: (placement: ChecklistPlacement) => void;
};

export function BoardChecklist({ connectionPorts, placement, selected, highlighted, measuring, zoom, onSelect, onRemove, onLeaveGroup, onStart, onChange }: ChecklistProps) {
  const t = useTranslation();
  const { items } = placement;
  const rename = useBoardRename();
  const { card, content } = useBoardCardHeight(placement, false, measuring, onChange);
  const pendingFocus = useRef<number | null>(selected ? 0 : null);

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    content.current?.querySelectorAll<HTMLInputElement>('input[type="text"]')[pendingFocus.current]?.focus({ preventScroll: true });
    pendingFocus.current = null;
  }, [items, content]);

  const insert = (index: number) => {
    pendingFocus.current = index;
    onChange({ ...placement, items: items.toSpliced(index, 0, { id: crypto.randomUUID(), text: "", done: false }) });
  };

  const remove = (index: number) => {
    pendingFocus.current = Math.max(0, index - 1);
    onChange({ ...placement, items: items.toSpliced(index, 1) });
  };

  return (
    <article ref={card} tabIndex={0} aria-label={placement.title || t("Checklist")}
      data-board-placement={placement.id}
      className={`board-card board-checklist${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, ...tintedObjectStyle(placement.color), "--board-control-scale": 1 / zoom } as CSSProperties}
      onFocus={onSelect}
      onDoubleClick={rename.startFromLabel}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        if (event.target instanceof Element && event.target.closest("button,input")) return;
        event.currentTarget.focus({ preventScroll: true });
        onStart(event, placement);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "F2") {
          event.preventDefault();
          rename.start();
          return;
        }
        if (event.key === "Backspace" || event.key === "Delete") {
          event.preventDefault();
          onRemove();
          return;
        }
        const step = event.shiftKey ? 20 : 5;
        const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!delta) return;
        event.preventDefault();
        onChange({ ...placement, x: placement.x + delta[0], y: placement.y + delta[1] });
      }}>
      <BoardHeading
        title={placement.title ?? ""}
        label={t("Title")}
        placeholder={t("Checklist")}
        controlsLabel={t("Checklist controls")}
        selected={selected}
        hideEmpty
        renaming={rename.renaming}
        onRename={(title) => onChange({ ...placement, title })}
        onRenameEnd={rename.end}
        onLeaveGroup={onLeaveGroup}
      >
        <ColorButton
          value={placement.color}
          onChange={(color) => onChange({ ...placement, color })}
          onReset={() => onChange({ ...placement, color: undefined })}
        />
        <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
      </BoardHeading>
      <div className="board-card-content" data-board-editor={selected} style={placement.color ? contrastingThemeStyle(placement.color) : undefined}>
        <div className="board-card-document" ref={content}>
          <div className="board-card-note">
            {items.map((item, index) => (
              <div className="board-task" key={item.id}>
                <input type="checkbox" aria-label={item.text || t("Task")} checked={item.done}
                  onChange={() => onChange({ ...placement, items: items.toSpliced(index, 1, { ...item, done: !item.done }) })} />
                <input type="text" value={item.text} aria-label={t("Task")} placeholder={t("Task")}
                  onChange={(event) => onChange({ ...placement, items: items.toSpliced(index, 1, { ...item, text: event.target.value }) })}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === "Enter") {
                      event.preventDefault();
                      insert(index + 1);
                    } else if (event.key === "Backspace" && !item.text && items.length > 1) {
                      event.preventDefault();
                      remove(index);
                    }
                  }} />
                <button type="button" aria-label={t("Remove item")} onClick={() => remove(index)}>×</button>
              </div>
            ))}
            <button type="button" className="board-add-task" onClick={() => insert(items.length)}>+ {t("Add item")}</button>
          </div>
        </div>
      </div>
      <BoardResize placement={placement} onStart={onStart} onChange={onChange} />
      {connectionPorts}
    </article>
  );
}
