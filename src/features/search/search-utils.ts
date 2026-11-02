import type { Group } from "../groups/types";
import type { Note } from "../notes/types";
import type { Board } from "../boards/types";

export type SearchResult = {
  id: string;
  kind: "note" | "board" | "group";
  title: string;
  path: string;
  preview?: string;
};

export function createSearchPattern(query: string, global = false) {
  return new RegExp(
    query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    global ? "gi" : "i",
  );
}

export function getGroupPath(groupId: string | null, groups: Group[]) {
  const byId = new Map(groups.map((group) => [group.id, group]));
  const path: Group[] = [];
  const visited = new Set<string>();
  let currentId = groupId;

  while (currentId !== null && !visited.has(currentId)) {
    visited.add(currentId);

    const group = byId.get(currentId);

    if (!group) break;

    path.unshift(group);
    currentId = group.parentGroupId;
  }

  return path;
}

function createPreview(content: string, index: number, matchLength: number) {
  const start = Math.max(0, index - 40);
  const end = Math.min(content.length, index + matchLength + 80);
  const text = content.slice(start, end).replace(/\s/g, " ");

  return `${start > 0 ? "…" : ""}${text}${end < content.length ? "…" : ""}`;
}

export function searchVault(query: string, notes: Note[], groups: Group[], boards: Board[], labels: { vault: string; untitledNote: string; untitledBoard: string }) {
  const names: SearchResult[] = [];
  const content: SearchResult[] = [];
  const trimmed = query.trim();

  if (!trimmed) return { names, content };

  const pattern = createSearchPattern(trimmed);

  const getPath = (parentId: string | null) =>
    [
      labels.vault,
      ...getGroupPath(parentId, groups).map((group) => group.name),
    ].join(" / ");

  for (const group of groups) {
    if (pattern.test(group.name)) {
      names.push({
        id: group.id,
        kind: "group",
        title: group.name,
        path: getPath(group.parentGroupId),
      });
    }
  }

  for (const note of notes) {
    const result: SearchResult = {
      id: note.id,
      kind: "note",
      title: note.title || labels.untitledNote,
      path: getPath(note.parentGroupId),
    };

    if (pattern.test(note.title)) {
      names.push(result);
    }

    const match = pattern.exec(note.content);

    if (match) {
      content.push({
        ...result,
        preview: createPreview(note.content, match.index, match[0].length),
      });
    }
  }

  for (const board of boards) {
    if (pattern.test(board.title)) names.push({ id: board.id, kind: "board", title: board.title || labels.untitledBoard, path: getPath(board.parentGroupId) });
  }

  const compare = (a: SearchResult, b: SearchResult) =>
    a.title.localeCompare(b.title) ||
    a.path.localeCompare(b.path) ||
    a.id.localeCompare(b.id);

  const order = { group: 0, board: 1, note: 2 };
  names.sort((a, b) => order[a.kind] - order[b.kind] || compare(a, b));

  content.sort(compare);

  return { names, content };
}
