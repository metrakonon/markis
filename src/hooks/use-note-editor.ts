import { useAtomValue, useSetAtom, useStore } from "jotai";
import { useEditor, type Editor } from "@tiptap/react";
import { useLayoutEffect, useRef } from "react";
import { Fragment, Slice } from "@tiptap/pm/model";
import { ReplaceStep } from "@tiptap/pm/transform";
import { createNoteExtensions, getNoteText } from "../features/notes/note-editor";
import { activeEditorNoteIdAtom } from "../store/editor-atoms";
import { activeDocumentAtom } from "../store/layout-atoms";
import { writingStyleAtom } from "../store/writing-style-atoms";
import { PersistentWritingStyle } from "../features/notes/writing-style";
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

  const editor = useEditor(
    {
      extensions: [
        ...createNoteExtensions(),
        PersistentWritingStyle.configure({ getStyle: () => store.get(writingStyleAtom) }),
      ],
      content: note?.richContent,
      coreExtensionOptions: {
        clipboardTextSerializer: { blockSeparator: "\n" },
      },
      editable: Boolean(note),
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: {
        clipboardTextParser: (text, context, _plain, view) => {
          const { schema } = view.state;
          const marks = context.marks();
          const paragraphs = text.split(/\r\n?|\n/).map((line) =>
            schema.nodes.paragraph.create(null, line ? schema.text(line, marks) : null),
          );
          return Slice.maxOpen(Fragment.fromArray(paragraphs));
        },
        attributes: {
          role: "textbox",
          "aria-label": t("Note content"),
          "aria-multiline": "true",
          class: "markis-editor",
        },
      },
      onUpdate: ({ editor, transaction }) => {
        if (!note) return;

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
      const doc = editor.schema.nodeFromJSON(richContent);
      if (!editor.state.doc.eq(doc)) editor.commands.setContent(doc, { emitUpdate: false });
      synced.current = { editor, content: richContent };
    };
    syncContent();
    return store.sub(notesAtom, syncContent);
  }, [editor, noteId, store]);

  return editor;
}
