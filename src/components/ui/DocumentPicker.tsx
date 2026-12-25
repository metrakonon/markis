import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useAtomValue } from "jotai";
import { projectName } from "../../features/storage/desktop-storage";
import { getGroupPath } from "../../features/search/search-utils";
import { useTranslation } from "../../hooks/use-translation";
import { groupsAtom } from "../../store/group-atoms";
import { DocumentIcon } from "./DocumentIcon";
import { MenuIcon } from "./MenuIcon";

export type PickerDocument<Id extends string | null = string> = { id: Id; title: string; parentGroupId: string | null; detail?: string };

const untitled = { note: "Untitled Note", board: "Untitled Board", group: "Untitled Group" } as const;

type DocumentPickerProps<Id extends string | null> = {
  type: keyof typeof untitled;
  documents: PickerDocument<Id>[];
  label: string;
  emptyText: string;
  onChoose: (id: Id) => void;
  onCreate?: () => void;
};

const ROW_HEIGHT = 44;
const VISIBLE_ROWS = 6;
const OVERSCAN = 4;

export function DocumentPicker<Id extends string | null>({ type, documents, label, emptyText, onChoose, onCreate }: DocumentPickerProps<Id>) {
  const t = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const groups = useAtomValue(groupsAtom);
  const [query, setQuery] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const placeholder = t(untitled[type]);
  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return documents.filter((document) => (document.title.trim() || placeholder).toLowerCase().includes(normalized));
  }, [documents, placeholder, query]);
  const firstMatch = onCreate ? 1 : 0;
  const total = matches.length + firstMatch;
  const active = Math.min(highlighted ?? firstMatch, total - 1);
  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const end = Math.min(total, start + VISIBLE_ROWS + OVERSCAN * 2 + 1);

  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) input.current?.focus();
  }, []);

  const choose = (index: number) => {
    const document = matches[index - firstMatch];
    if (document) onChoose(document.id);
    else if (index === 0) onCreate?.();
  };

  const highlight = (index: number) => {
    setHighlighted(index);
    const list = results.current;
    if (!list) return;
    const top = index * ROW_HEIGHT;
    list.scrollTop = Math.min(top, Math.max(list.scrollTop, top + ROW_HEIGHT - list.clientHeight));
  };

  return (
    <div>
      <div className="document-picker-search">
        <MenuIcon name="search" />
        <input ref={input} type="text" role="combobox" aria-label={label} aria-expanded="true" aria-controls={id}
          aria-activedescendant={active >= start && active < end ? `${id}-${active}` : undefined}
          placeholder={t("Search...")} value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlighted(null);
            setScrollTop(0);
            if (results.current) results.current.scrollTop = 0;
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !total) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              highlight((active + (event.key === "ArrowDown" ? 1 : -1) + total) % total);
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(active);
            }
          }} />
      </div>
      <div ref={results} id={id} role="listbox" aria-label={label} className="document-picker-results"
        style={{ height: Math.min(VISIBLE_ROWS, total) * ROW_HEIGHT }} onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}>
        <div style={{ paddingTop: start * ROW_HEIGHT, paddingBottom: (total - end) * ROW_HEIGHT }}>
          {Array.from({ length: Math.max(0, end - start) }, (_, offset) => {
            const index = start + offset;
            const document = matches[index - firstMatch];
            return <button key={document?.id ?? "create"} id={`${id}-${index}`} type="button" role="option" tabIndex={-1} className="popup-row"
              aria-selected={index === active} data-active={index === active || undefined}
              onPointerMove={() => { if (index !== active) setHighlighted(index); }} onClick={() => choose(index)}>
              <DocumentIcon type={type} create={!document} />
              <span className="document-picker-text">
                <span>{document ? document.title.trim() || placeholder : t(type === "note" ? "New note" : "New board")}</span>
                {document && <span>{document.detail ?? [projectName || t("Explorer"), ...getGroupPath(document.parentGroupId, groups).map((group) => group.name)].join(" / ")}</span>}
              </span>
            </button>;
          })}
        </div>
      </div>
      {!matches.length && <p role="status" className="document-picker-empty">{t(documents.length ? "No matches." : emptyText)}</p>}
    </div>
  );
}
