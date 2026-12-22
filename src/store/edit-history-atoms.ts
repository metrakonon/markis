import { atom, type WritableAtom } from "jotai";

type Direction = "undo" | "redo";
type WriteParameters = Parameters<WritableAtom<unknown, [], void>["write"]>;
type Getter = WriteParameters[0];
type Setter = WriteParameters[1];

export type TypingGroup = { source: object; from: number; to: number; end: number; endsGroup?: boolean };

type Edit = {
  available: (get: Getter) => boolean;
  undo: (set: Setter) => void;
  redo: (set: Setter) => void;
};

type History = {
  past: Edit[];
  future: Edit[];
  typing?: TypingGroup & { noteId: string; time: number };
};

const historyAtom = atom<History>({ past: [], future: [] });

export const editHistoryStateAtom = atom((get) => {
  const { past, future } = get(historyAtom);
  return {
    canUndo: past.some((edit) => edit.available(get)),
    canRedo: future.some((edit) => edit.available(get)),
  };
});

export const recordEditAtom = atom(null, (get, set, edit: Edit, group?: TypingGroup & { noteId: string }) => {
  const { past, typing } = get(historyAtom);
  const time = Date.now();
  const previous = past.at(-1);
  const merge = previous && typing && group && typing.source === group.source && typing.noteId === group.noteId &&
    time - typing.time <= 500 && group.from <= typing.end && group.to >= typing.from;

  set(historyAtom, {
    past: merge ? [...past.slice(0, -1), { ...edit, undo: previous.undo }] : [...past, edit],
    future: [],
    typing: group && !group.endsGroup ? { ...group, time } : undefined,
  });
});

export const endTypingGroupAtom = atom(null, (get, set) => {
  const history = get(historyAtom);
  if (history.typing) set(historyAtom, { ...history, typing: undefined });
});

export const travelEditHistoryAtom = atom(null, (get, set, direction: Direction) => {
  const history = get(historyAtom);
  const source = direction === "undo" ? history.past : history.future;
  const index = source.findLastIndex((edit) => edit.available(get));
  const edit = source[index];
  if (!edit) return;
  set(historyAtom, direction === "undo"
    ? { past: source.slice(0, index), future: [...history.future, edit] }
    : { past: [...history.past, edit], future: source.slice(0, index) });
  edit[direction](set);
});
