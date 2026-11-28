import { useTranslation } from "../../hooks/use-translation";
import { useAtomValue, useSetAtom } from "jotai";
import { createBoardAtom, selectBoardAtom } from "../../store/board-atoms";
import { boardsAtom, boardsReadyAtom } from "../../store/board-library-atoms";
import { groupsReadyAtom } from "../../store/group-atoms";
import { createNoteAtom, notesAtom, notesReadyAtom, selectedNoteIdAtom } from "../../store/note-atoms";

type DocumentListProps = {
  label: string;
  documents: { id: string; title: string }[];
  ready: boolean;
  onOpen: (id: string) => void;
};

function DocumentList({ label, documents, ready, onOpen }: DocumentListProps) {
  const t = useTranslation();
  const sortedDocuments = [...documents].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <section aria-label={t(label)} className="min-w-0 text-center">
      <h2 className="mb-3 text-sm font-medium text-muted">{t(label)}</h2>
      {!ready ? (
        <p role="status" className="text-sm text-muted">{t("Loading…")}</p>
      ) : sortedDocuments.length === 0 ? (
        <p className="text-sm text-muted">{t(label === "Notes" ? "No notes yet." : "No boards yet.")}</p>
      ) : (
        <ul className="space-y-1">
          {sortedDocuments.map((document) => (
            <li key={document.id}>
              <button
                type="button"
                onClick={() => onOpen(document.id)}
                title={document.title || t("Untitled")}
                className="w-full cursor-pointer truncate rounded-md px-3 py-2 text-center text-sm text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
              >
                {document.title || t("Untitled")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function HomeScreen() {
  const t = useTranslation();
  const notes = useAtomValue(notesAtom);
  const boards = useAtomValue(boardsAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const boardsReady = useAtomValue(boardsReadyAtom);
  const groupsReady = useAtomValue(groupsReadyAtom);
  const createNote = useSetAtom(createNoteAtom);
  const createBoard = useSetAtom(createBoardAtom);
  const selectNote = useSetAtom(selectedNoteIdAtom);
  const selectBoard = useSetAtom(selectBoardAtom);

  return (
    <main aria-label={t("Home")} className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background p-4 sm:p-8">
      <div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center py-8">
        <div className="grid grid-cols-2 items-start gap-6">
          <div className="flex min-w-0 flex-col gap-6">
            <button
              type="button"
              disabled={!notesReady}
              onClick={() => createNote()}
              className="cursor-pointer rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("New note")}</button>
            <DocumentList label="Notes" documents={notes} ready={notesReady} onOpen={selectNote} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <button
              type="button"
              disabled={!boardsReady || !groupsReady}
              onClick={() => createBoard()}
              className="cursor-pointer rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("New board")}</button>
            <DocumentList label="Boards" documents={boards} ready={boardsReady} onOpen={selectBoard} />
          </div>
        </div>
      </div>
    </main>
  );
}
