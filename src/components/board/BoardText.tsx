import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { DEFAULT_FONT, fontStyle, scaledFontSize } from "../../features/appearance/fonts";
import { lineColors } from "../../features/appearance/color-presets";
import { changePlacement, textSizes, type ResizeDirection } from "../../features/boards/board-utils";
import type { TextPlacement } from "../../features/boards/types";
import { useBoardTextSize } from "../../hooks/use-board-text-size";
import { useTranslation } from "../../hooks/use-translation";
import { contrastingThemeStyle } from "../../themes/apply-theme";
import { ColorButton } from "../appearance/ColorButton";
import { FontOptions, FontSample } from "../appearance/FontOptions";
import { ToolbarMenu } from "../ui/ToolbarMenu";
import { TrashIcon } from "../ui/TrashIcon";
import { BoardPlacementActions } from "./BoardPlacementActions";
import { BoardResize } from "./BoardResize";
import { BoardTextEditor } from "./BoardTextEditor";

type BoardTextProps = {
  placement: TextPlacement;
  connectionPorts: ReactNode;
  background?: string;
  selected: boolean;
  highlighted: boolean;
  editing: boolean;
  measuring: boolean;
  zoom: number;
  onEdit: () => void;
  onEditEnd: () => void;
  onSelect: () => void;
  onRemove: () => void;
  onLeaveGroup?: () => void;
  onStart: (event: PointerEvent<HTMLElement>, placement: TextPlacement, resize?: ResizeDirection) => void;
  onChange: (placement: TextPlacement) => void;
};

export function BoardText({ placement, connectionPorts, background, selected, highlighted, editing, measuring, zoom, onEdit, onEditEnd, onSelect, onRemove, onLeaveGroup, onStart, onChange }: BoardTextProps) {
  const t = useTranslation();
  const content = useBoardTextSize(placement, measuring && !editing, onChange);
  const { text, fontSize, autoWidth, font = DEFAULT_FONT, color } = placement;
  const style = { ...(background && contrastingThemeStyle(background)), ...fontStyle(font), fontSize: scaledFontSize(font, fontSize), color: color ?? "var(--foreground)" };

  return (
    <article
      data-board-placement={placement.id}
      className={`board-text${highlighted ? " is-highlighted" : ""}${selected ? " is-selected" : ""}`}
      style={{ left: placement.x, top: placement.y, width: autoWidth ? "max-content" : placement.width, "--board-control-scale": 1 / zoom } as CSSProperties}
      tabIndex={0}
      aria-label={text}
      onFocus={onSelect}
      onDoubleClick={(event) => {
        if (event.target instanceof Element && event.target.closest("button")) return;
        onEdit();
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onSelect();
        event.currentTarget.focus({ preventScroll: true });
        onStart(event, placement);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === "F2") {
          event.preventDefault();
          onEdit();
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
      {editing ? <BoardTextEditor text={text} autoWidth={autoWidth} style={style} onFinish={(edited) => {
        if (!edited.text.trim()) onRemove();
        else if (edited.text !== text) onChange({ ...placement, text: edited.text });
        onEditEnd();
      }} /> : <div ref={content} className="board-text-content" data-auto-width={autoWidth || undefined} style={style}>{text}</div>}
      {selected && !editing && <BoardPlacementActions label={t("Text controls")} onLeaveGroup={onLeaveGroup}>
        <ToolbarMenu label="Font" icon={<FontSample font={font} />}>
          {(close) => <FontOptions value={font} onChange={(value) => { onChange({ ...placement, font: value }); close(); }} />}
        </ToolbarMenu>
        <span className="board-controls-divider" aria-hidden="true" />
        {textSizes.map(({ label, name, value }) => <button key={value} type="button" className="board-text-size" aria-label={t(name)} title={t(name)}
          aria-pressed={fontSize === value} onClick={() => onChange({ ...placement, fontSize: value })}>{label}</button>)}
        <span className="board-controls-divider" aria-hidden="true" />
        <ColorButton label="Text color" presets={lineColors} value={color}
          onChange={(value) => onChange({ ...placement, color: value })}
          onReset={() => onChange({ ...placement, color: undefined })} />
        <button type="button" aria-label={t("Remove from board")} title={t("Remove from board")} onClick={onRemove}><TrashIcon /></button>
      </BoardPlacementActions>}
      {!editing && <BoardResize placement={placement} onStart={onStart} onChange={onChange} />}
      {connectionPorts}
    </article>
  );
}
