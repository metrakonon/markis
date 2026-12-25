import { useAtomValue, useSetAtom, useStore } from "jotai";
import { useEditor, type Editor } from "@tiptap/react";
import { useLayoutEffect, useRef, useState } from "react";
import { ReplaceStep } from "@tiptap/pm/transform";
import { createNoteExtensions, getNoteText } from "../features/notes/note-editor";
import { noteClipboard } from "../features/notes/note-clipboard";
import { activeEditorNoteIdAtom } from "../store/editor-atoms";
import { activeDocumentAtom } from "../store/layout-atoms";
import { writingStyleAtom } from "../store/writing-style-atoms";
import { WritingStyleMemory } from "../features/notes/writing-style";
import { useTranslation } from "./use-translation";
import {
  notesAtom,
  updateNoteAtom,
} from "../store/note-atoms";

export function useNoteEditor() {
  const t = useTranslation();
  const store = useStore();
  const notes = useAtomValue(notesAtom);
  const noteId = useAtomValue(activeEditorNoteIdAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const updateNote = useSetAtom(updateNoteAtom);

  const note = notes.find((item) => item.id === noteId);
  const synced = useRef<{ editor: Editor; content: NonNullable<typeof note>["richContent"] }>(undefined);
  const [invalidContentEditor, setInvalidContentEditor] = useState<Editor | null>(null);

  const editor = useEditor(
    {
      extensions: [
        ...createNoteExtensions(),
        WritingStyleMemory.configure({
          getStyle: () => store.get(writingStyleAtom),
          onChange: (style) => {
            const { font, size, color } = store.get(writingStyleAtom);
            if (style.font !== font || style.size !== size || style.color !== color) store.set(writingStyleAtom, style);
          },
        }),
      ],
      coreExtensionOptions: {
        clipboardTextSerializer: { blockSeparator: "\n" },
      },
      editable: Boolean(note),
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: {
        ...noteClipboard,
        attributes: {
          role: "textbox",
          "aria-label": t("Note content"),
          "aria-multiline": "true",
          class: "markis-editor",
        },
      },
      onUpdate: ({ editor, transaction }) => {
        if (!note || !editor.isEditable) return;

        const richContent = editor.getJSON();
        synced.current = { editor, content: richContent };
        const step = transaction.steps[0];
        const typing = transaction.steps.length === 1 && step instanceof ReplaceStep &&
          !transaction.getMeta("uiEvent") && step.to - step.from <= 1 &&
          transaction.before.resolve(step.from).sameParent(transaction.before.resolve(step.to)) &&
          transaction.before.resolve(step.from).parent.inlineContent &&
          (step.slice.size === 0 || (step.slice.content.childCount === 1 && step.slice.content.firstChild?.isText));
        updateNote(note.id, {
          content: getNoteText(editor.state.doc),
          richContent,
        }, typing ? {
          source: editor,
          from: step.from,
          to: step.to,
          end: step.from + step.slice.size,
          endsGroup: /\s$/.test(step.slice.content.firstChild?.text ?? ""),
        } : undefined);
      },
    },
    [note?.id, activeDocument],
  );

  useLayoutEffect(() => {
    if (!editor || !noteId) return;
    const syncContent = () => {
      if (editor.isDestroyed || store.get(activeEditorNoteIdAtom) !== noteId) return;
      const richContent = store.get(notesAtom).find((item) => item.id === noteId)?.richContent;
      if (!richContent || (synced.current?.editor === editor && synced.current.content === richContent)) return;
      synced.current = { editor, content: richContent };
      try {
        const doc = editor.schema.nodeFromJSON(richContent);
        doc.check();
        if (!editor.state.doc.eq(doc)) editor.commands.setContent(doc, { emitUpdate: false });
      } catch {
        editor.setEditable(false, false);
        setInvalidContentEditor(editor);
        return;
      }
      editor.setEditable(true, false);
      setInvalidContentEditor(null);
    };
    syncContent();
    return store.sub(notesAtom, syncContent);
  }, [editor, noteId, store]);

  return { editor, invalidContent: !!editor && invalidContentEditor === editor };
}
