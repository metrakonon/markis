import { useLayoutEffect, useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import type { ChecklistPlacement } from "../../features/boards/types";
import type { ResizeDirection } from "../../features/boards/board-utils";
import { useBoardCardHeight } from "../../hooks/use-board-card-height";
import { useTranslation } from "../../hooks/use-translation";
import { TrashIcon } from "../ui/TrashIcon";
import { BoardResize } from "./BoardResize";

type ChecklistProps = {
  placement: ChecklistPlacement;
  connectionHandles: ReactNode;
  selected: boolean;
  highlighted: boolean;
  measuring: boolean;
  zoom: number;
  onSelect: () => void;
  onRemove: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: ChecklistPlacement, resize?: ResizeDirection) => void;
  onChange: (placement: ChecklistPlacement) => void;
};

export function BoardChecklist({ connectionHandles, placement, selected, highlighted, measuring, zoom, onSelect, onRemove, onStart, onChange }: ChecklistProps) {
  const t = useTranslation();
  const { items } = placement;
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
    <article ref={card} tabIndex={0} aria-label={t("Checklist")}
      data-board-placement={placement.id}
      className={`board-card board-checklist${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}`}
      style={{ left: placement.x, top: placement.y, width: placement.width, height: placement.height, "--board-control-scale": 1 / zoom } as CSSProperties}
      onFocus={onSelect}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        if (event.target instanceof Element && event.target.closest("button,input")) return;
        event.currentTarget.focus({ preventScroll: true });
        onStart(event, placement);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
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
      <div className="board-card-content" data-board-editor={selected}>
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
      {selected && <>
        <div className="board-placement-actions">
          <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
        </div>
        <BoardResize placement={placement} onStart={onStart} onChange={onChange} />
      </>}
      {connectionHandles}
    </article>
  );
}
