import { useTranslation } from "../../hooks/use-translation";
import { Fragment, useRef } from "react";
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
import { ExplorerTree } from "../explorer/ExplorerTree";
import { activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";
import { isDesktop } from "../../features/storage/desktop-storage";
import { OpenVaultFolderButton } from "../layout/OpenVaultFolderButton";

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

function ResultSection({
  title,
  results,
  query,
}: {
  title: string;
  results: SearchResult[];
  query: string;
}) {
  const t = useTranslation();
  const openResult = useSetAtom(openSearchResultAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const selectedBoardId = useAtomValue(selectedBoardIdAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);

  return (
    <section aria-label={t("{title} results", { title: t(title) })} className="py-2">
      <h3 className="px-3 py-2 text-xs font-semibold text-muted">
        {t(title)} ({results.length})
      </h3>

      {results.length === 0 ? (
        <p className="px-3 pb-2 text-xs text-muted">{t("No matches.")}</p>
      ) : (
        <ul className="space-y-1 px-2">
          {results.map((result) => {
            const selected =
              (result.kind === "note" && activeDocument === "note" && result.id === selectedNoteId) ||
              (result.kind === "board" && activeDocument === "board" && result.id === selectedBoardId);

            return (
              <li key={`${result.kind}:${result.id}`} data-delete-type={result.kind} data-delete-id={result.id}>
                <button
                  type="button"
                  onClick={() => openResult(result)}
                  title={`${
                    t(result.kind === "group" ? "Reveal group" : result.kind === "board" ? "Open board" : "Open note")
                  }: ${result.path} / ${result.title}`}
                  className={`w-full cursor-pointer rounded-md px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-primary ${
                    selected ? "bg-primary/10" : "hover:bg-surface-hover"
                  }`}
                >
                  <span className="block text-xs text-muted">
                    {result.kind === "group" ? t("Group") : result.kind === "board" ? t("Board") : t("Note")}
                  </span>

                  <span className="block truncate text-sm font-medium text-foreground">
                    <Highlight text={result.title} query={query} />
                  </span>

                  <span className="block truncate text-xs text-muted">
                    {result.path}
                  </span>

                  {result.preview !== undefined && (
                    <span className="mt-1 block line-clamp-3 wrap-break-word whitespace-pre-wrap text-xs leading-5 text-muted">
                      <Highlight text={result.preview} query={query} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function SearchPanel() {
  const t = useTranslation();
  const [query, setQuery] = useAtom(searchQueryAtom);
  const ready = useAtomValue(searchReadyAtom);
  const { names, content } = useAtomValue(searchResultsAtom);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();
  const searching = trimmed.length > 0;

  const clearSearch = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-border p-3">
        <div className="flex items-center gap-1">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-background px-2 focus-within:border-primary">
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
              ref={inputRef}
              type="text"
              aria-label={t("Search note, board, and group names, and note content")}
              placeholder={t("Search Vault...")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  clearSearch();
                }
              }}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-muted"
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
          {isDesktop && <OpenVaultFolderButton />}
        </div>

        {searching && (
          <p role="status" className="mt-2 text-xs text-muted">
            {!ready
              ? t("Loading your Vault...")
              : t("{names} name matches · {notes} notes with matching text", { names: names.length, notes: content.length })}
          </p>
        )}
      </div>

      {searching ? (
        ready && (
          <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
            <ResultSection title={t("Names")} results={names} query={trimmed} />

            <ResultSection title={t("Content")} results={content} query={trimmed} />
          </div>
        )
      ) : (
        <ExplorerTree />
      )}
    </div>
  );
}
