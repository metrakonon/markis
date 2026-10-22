import { useState } from "react";
import type { Note } from "../../features/notes/types";

export function BoardNotePicker({ notes, onAdd }: { notes: Note[]; onAdd: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const matches = notes.filter((note) => note.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="board-note-picker">
      <input autoFocus aria-label="Search notes" placeholder="Search..." value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="board-note-results">
        {matches.map((note) => <button type="button" key={note.id} onClick={() => onAdd(note.id)}>{note.title || "Untitled"}</button>)}
        {!matches.length && <p>{notes.length ? "No matches." : "No notes yet."}</p>}
      </div>
    </div>
  );
}
