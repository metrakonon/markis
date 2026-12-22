import { DocumentIcon } from "../ui/DocumentIcon";
import { useTranslation } from "../../hooks/use-translation";
import { Fragment, type RefObject } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { createSearchPattern } from "../../features/search/search-utils";
import type { SearchResult } from "../../features/search/search-utils";
import {
  openSearchResultAtom,
  searchQueryAtom,
  searchReadyAtom,
  searchResultsAtom,
} from "../../store/search-atoms";
import { selectedNoteIdAtom } from "../../store/note-atoms";
import { activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;

  const matches = [...text.matchAll(createSearchPattern(query, true))];
  let cursor = 0;

  return (
    <>
      {matches.map((match) => {
        const start = match.index;
        const before = text.slice(cursor, start);

        cursor = start + match[0].length;

        return (
          <Fragment key={start}>
            {before}

            <mark className="rounded-sm bg-primary/20 text-foreground">
              {match[0]}
            </mark>
          </Fragment>
        );
      })}

      {text.slice(cursor)}
    </>
  );
}

function Results({ results, query }: { results: SearchResult[]; query: string }) {
  const openResult = useSetAtom(openSearchResultAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const selectedBoardId = useAtomValue(selectedBoardIdAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const titleCounts = new Map<string, number>();
  for (const { title } of results) {
    const key = title.toLowerCase();
    titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
  }

  return (
    <ul className="min-h-0 flex-1 overflow-y-auto px-2 py-1">
      {results.map(result => {
        const selected = (result.kind === "note" && activeDocument === "note" && result.id === selectedNoteId) ||
          (result.kind === "board" && activeDocument === "board" && result.id === selectedBoardId);
        return (
          <li key={result.kind + ":" + result.id} data-delete-type={result.kind} data-delete-id={result.id}>
            <button type="button" onClick={() => openResult(result)} title={result.path + " / " + result.title}
              aria-current={selected ? "page" : undefined}
              className="flex w-full cursor-pointer items-start gap-2 rounded-md border-l-2 border-transparent px-2 py-1.5 text-left hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-current:border-primary aria-current:bg-primary/15">
              <DocumentIcon type={result.kind} className="mt-0.5 size-4 shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className={selected ? "block truncate text-sm font-semibold text-primary" : "block truncate text-sm"}><Highlight text={result.title} query={query} /></span>
                {(titleCounts.get(result.title.toLowerCase()) ?? 0) > 1 && <span className="block break-words text-xs text-muted">{result.path}</span>}
                {result.preview !== undefined && <span className="mt-0.5 block line-clamp-2 break-words text-xs leading-4 text-muted">
                  <Highlight text={result.preview} query={query} />
                </span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function SearchPanel({ inputRef }: { inputRef: RefObject<HTMLInputElement | null> }) {
  const t = useTranslation();
  const [query, setQuery] = useAtom(searchQueryAtom);
  const ready = useAtomValue(searchReadyAtom);
  const { names, content } = useAtomValue(searchResultsAtom);

  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const matches = new Map(names.map(result => [result.kind + ":" + result.id, result]));
  for (const result of content) matches.set(result.kind + ":" + result.id, result);
  const results = [...matches.values()];

  const clearSearch = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-border px-2.5 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md bg-background px-2 ring-1 ring-inset ring-border focus-within:ring-primary">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="h-4 w-4 shrink-0 text-muted"
            aria-hidden="true"
          >
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>

          <input
            autoFocus
            ref={inputRef}
            type="text"
            aria-label={t("Search note, board, and group names, and note content")}
            placeholder={t("Search...")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                clearSearch();
              }
            }}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-foreground outline-none placeholder:text-muted"
          />

          {query && (
            <button
              type="button"
              aria-label={t("Clear search")}
              onClick={clearSearch}
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              ×
            </button>
          )}
        </div>

        {searching && <p role="status" className="mt-2 px-1 text-xs text-muted">
          {!ready ? t("Loading…") : results.length ? t("Results ({count})", { count: results.length }) : t("No matches.")}
        </p>}
      </div>
      {searching && ready && results.length > 0 && <Results results={results} query={trimmed} />}
    </div>
  );
}
