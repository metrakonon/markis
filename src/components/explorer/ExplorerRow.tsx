import type { CSSProperties } from "react";
import type { ExplorerActions, ExplorerItem } from "../../features/explorer/types";
import { useTranslation } from "../../hooks/use-translation";
import { DocumentIcon } from "../ui/DocumentIcon";
import { ExplorerItemMenuButton } from "./ExplorerItemMenuButton";
import { InlineNameInput } from "./InlineNameInput";

type ExplorerRowProps = {
  item: ExplorerItem;
  title: string;
  placeholder: string;
  level: number;
  open?: boolean;
  expanded?: boolean;
  creationTarget?: boolean;
  dropTarget?: boolean;
  revealed?: boolean;
  selected: boolean;
  editing: boolean;
  dragging: boolean;
  actions: ExplorerActions;
  onOpen: () => void;
};

export function ExplorerRow({ item, title, placeholder, level, open, expanded, creationTarget, dropTarget, revealed, selected, editing, dragging, actions, onOpen }: ExplorerRowProps) {
  const t = useTranslation();
  const name = title.trim() || t(placeholder);
  const isGroup = item.type === "group";

  return (
    <div
      className="explorer-row"
      style={{ "--explorer-indent": `${level * 14 + 6}px` } as CSSProperties}
      data-delete-type={item.type}
      data-delete-id={item.id}
      data-explorer-group-id={isGroup ? item.id : undefined}
      data-open={open || undefined}
      data-selected={selected || undefined}
      data-creation-target={creationTarget || undefined}
      data-drop-target={dropTarget || undefined}
      data-revealed={revealed || undefined}
      data-dragging={dragging || undefined}
      draggable={!editing}
      onClickCapture={(event) => { if (!editing) actions.select(event, item); }}
      onDragStart={(event) => {
        event.stopPropagation();
        actions.dragStart(event, item);
      }}
      onDragEnd={actions.dragEnd}
      onDragOver={isGroup ? (event) => actions.dragOver(event, item.id) : undefined}
      onDragLeave={isGroup ? (event) => actions.dragLeave(event, item.id) : undefined}
      onDrop={isGroup ? (event) => actions.drop(event, item.id) : undefined}
      onContextMenu={(event) => actions.openContextMenu(event, item)}
    >
      {isGroup ? <button type="button" className="explorer-row-toggle" tabIndex={-1} aria-expanded={expanded}
        aria-label={t(expanded ? "Collapse {name}" : "Expand {name}", { name })} onClick={onOpen}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m9 5 7 7-7 7" />
        </svg>
      </button> : <span className="explorer-row-toggle" aria-hidden="true" />}
      <DocumentIcon type={item.type} expanded={expanded} />
      {editing ? <InlineNameInput initialValue={title} onSave={actions.saveName} onCancel={actions.cancelName} /> : <button type="button" className="explorer-row-name" data-explorer-name title={name}
        aria-current={open ? "page" : undefined} aria-pressed={isGroup ? creationTarget : undefined}
        onClick={(event) => {
          if (event.detail === 0 && item.type === "note" && !open) event.currentTarget.blur();
          onOpen();
        }}
        onDoubleClick={(event) => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey) actions.rename(item.id, item.type); }}
        onKeyDown={(event) => {
          if (event.key !== "F2") return;
          event.preventDefault();
          actions.rename(item.id, item.type);
        }}>{name}</button>}
      {!editing && <ExplorerItemMenuButton item={item} onOpen={actions.openContextMenu} />}
    </div>
  );
}
