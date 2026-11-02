import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { NodeSelection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

export type ImageRowTarget = { position: number; after: boolean };

function insertBesideImage(transaction: Transaction, images: ProseMirrorNode[], target: ImageRowTarget) {
  const image = transaction.doc.nodeAt(target.position);
  if (image?.type.name !== "noteImage") return false;
  const position = transaction.doc.resolve(target.position);
  if (position.parent.type.name === "imageRow") {
    const start = target.position + (target.after ? image.nodeSize : 0);
    transaction.insert(start, images);
    transaction.setSelection(NodeSelection.create(transaction.doc, start));
  } else {
    const content = target.after ? [image, ...images] : [...images, image];
    const row = transaction.doc.type.schema.nodes.imageRow.create(null, content);
    transaction.replaceWith(target.position, target.position + image.nodeSize, row);
    transaction.setSelection(NodeSelection.create(transaction.doc, target.position + 1 + (target.after ? image.nodeSize : 0)));
  }
  return true;
}

export function insertNoteImages(transaction: Transaction, images: ProseMirrorNode[], target?: ImageRowTarget) {
  if (!images.length) return false;
  if (target && insertBesideImage(transaction, images, target)) return true;
  const { selection } = transaction;
  if (selection instanceof NodeSelection && selection.node.type.name === "noteImage") {
    return insertBesideImage(transaction, images, { position: selection.from, after: true });
  }
  if (selection.$from.parent.type.name === "imageRow") {
    transaction.insert(selection.to, images);
    transaction.setSelection(NodeSelection.create(transaction.doc, selection.to));
    return true;
  }
  transaction.replaceSelectionWith(transaction.doc.type.schema.nodes.imageRow.create(null, images));
  if (transaction.doc.lastChild?.type.name === "imageRow") {
    const end = transaction.doc.content.size;
    transaction.insert(end, transaction.doc.type.schema.nodes.paragraph.create());
    transaction.setSelection(TextSelection.create(transaction.doc, end + 1));
  }
  return true;
}

export function moveNoteImage(state: EditorState, source: number, target: ImageRowTarget, copy = false) {
  const image = state.doc.nodeAt(source);
  if (image?.type.name !== "noteImage" || source === target.position) return null;
  if (state.doc.nodeAt(target.position)?.type.name !== "noteImage") return null;
  const transaction = state.tr;
  if (!copy) {
    const position = state.doc.resolve(source);
    if (position.parent.type.name === "imageRow" && position.parent.childCount === 1) {
      transaction.delete(position.before(), position.after());
    } else {
      transaction.delete(source, source + image.nodeSize);
    }
  }
  const mapped = { ...target, position: transaction.mapping.map(target.position) };
  if (!insertBesideImage(transaction, [image], mapped)) return null;
  return transaction;
}

export function findImageRowTarget(view: EditorView, x: number, y: number): ImageRowTarget | undefined {
  const element = document.elementFromPoint(x, y);
  if (!element || !view.dom.contains(element)) return;
  let image = element.closest<HTMLElement>(".note-image");
  if (!image) {
    const row = element.closest(".note-image-row");
    const images = Array.from(row?.querySelectorAll<HTMLElement>(".note-image") ?? []);
    image = images.reduce<HTMLElement | null>((nearest, candidate) => {
      const distance = (node: HTMLElement) => {
        const bounds = node.getBoundingClientRect();
        const dx = Math.max(bounds.left - x, 0, x - bounds.right);
        const dy = Math.max(bounds.top - y, 0, y - bounds.bottom);
        return Math.hypot(dx, dy);
      };
      return !nearest || distance(candidate) < distance(nearest) ? candidate : nearest;
    }, null);
  }
  if (!image) return;
  const position = view.posAtDOM(image, 0);
  if (view.state.doc.nodeAt(position)?.type.name !== "noteImage") return;
  const bounds = image.getBoundingClientRect();
  return { position, after: x >= bounds.left + bounds.width / 2 };
}
