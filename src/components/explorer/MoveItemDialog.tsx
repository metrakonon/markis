import { projectName } from "../../features/storage/desktop-storage";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "../../hooks/use-translation";
import type { Group } from "../../features/groups/types";
import type { ExplorerItem } from "../../features/explorer/types";
import { isValidDropDestination } from "../../features/explorer/tree-utils";
import { getGroupPath } from "../../features/search/search-utils";

type Props = {
  item: ExplorerItem;
  groups: Group[];
  currentParentId: string | null;
  onClose: () => void;
  onMove: (id: string | null) => void;
};

export function MoveItemDialog({ item, groups, currentParentId, onClose, onMove }: Props) {
  const t = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const label = useId();
  const [value, setValue] = useState(currentParentId ?? "");
  const valid = (id: string | null) => id !== currentParentId && isValidDropDestination(item, id, groups);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return createPortal(
    <dialog ref={dialog} aria-labelledby={label} onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-border bg-surface p-4 text-foreground shadow-xl backdrop:bg-black/60">
      <form className="flex flex-col gap-3" onSubmit={(event) => {
        event.preventDefault();
        if (valid(value || null)) onMove(value || null);
      }}>
        <label id={label} htmlFor={`${label}-destination`} className="font-semibold">{t("Move to")}</label>
        <select id={`${label}-destination`} className="min-h-11 w-full rounded-md border border-border bg-background px-2"
          value={value} onChange={(event) => setValue(event.target.value)}>
          <option value={currentParentId ?? ""} disabled>{t("Select a destination")}</option>
          {valid(null) && <option value="">{projectName || t("Explorer")}</option>}
          {groups.filter(({ id }) => valid(id)).map((group) => (
            <option key={group.id} value={group.id}>{getGroupPath(group.id, groups).map(({ name }) => name).join(" / ")}</option>
          ))}
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" className="min-h-11 rounded-md px-3 hover:bg-surface-hover" onClick={onClose}>{t("Cancel")}</button>
          <button type="submit" disabled={!valid(value || null)} className="min-h-11 rounded-md bg-primary/20 px-3 disabled:opacity-40">{t("Move")}</button>
        </div>
      </form>
    </dialog>, document.body,
  );
}
