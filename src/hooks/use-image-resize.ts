import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";

export type ImageCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

type ResizeSession = {
  pointerId: number;
  x: number;
  y: number;
  width: number;
  ratio: number;
  scale: number;
  maxWidth: number;
  corner: ImageCorner;
  preview: number;
};

function getResizedImageWidth(
  width: number,
  ratio: number,
  deltaX: number,
  deltaY: number,
  corner: ImageCorner,
  maxWidth: number,
) {
  const horizontal = corner.endsWith("right") ? deltaX : -deltaX;
  const vertical = corner.startsWith("bottom") ? deltaY : -deltaY;
  const delta = (horizontal + vertical / ratio) / (1 + 1 / ratio ** 2);
  return Math.round(Math.min(maxWidth, Math.max(Math.min(64, maxWidth), width + delta)));
}

export function useImageResize(
  editor: Editor,
  updateAttributes: (attributes: Record<string, unknown>) => void,
) {
  const session = useRef<ResizeSession | null>(null);
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);

  const cancel = () => {
    session.current = null;
    setPreviewWidth(null);
  };

  const start = (event: PointerEvent<HTMLButtonElement>, corner: ImageCorner) => {
    if (event.button !== 0 || !editor.isEditable || session.current) return;

    const image = event.currentTarget.closest(".note-image");
    const parent = image?.closest(".note-image-row") ?? editor.view.dom;
    if (!(image instanceof HTMLElement) || !parent) return;

    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !image.offsetWidth) return;
    const scale = bounds.width / image.offsetWidth;
    const width = bounds.width / scale;

    const styles = window.getComputedStyle(parent);
    const maxWidth = parent.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
    if (maxWidth <= 0) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    session.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width,
      ratio: bounds.width / bounds.height,
      scale,
      maxWidth,
      corner,
      preview: width,
    };
    setPreviewWidth(width);
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const current = session.current;
    if (!current || current.pointerId !== event.pointerId) return;

    event.preventDefault();
    event.stopPropagation();
    current.preview = getResizedImageWidth(
      current.width,
      current.ratio,
      (event.clientX - current.x) / current.scale,
      (event.clientY - current.y) / current.scale,
      current.corner,
      current.maxWidth,
    );
    setPreviewWidth(current.preview);
  };

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    const current = session.current;
    if (!current || current.pointerId !== event.pointerId) return;

    event.preventDefault();
    event.stopPropagation();
    if (!editor.isDestroyed && current.preview !== current.width) {
      editor.view.dispatch(closeHistory(editor.state.tr));
      updateAttributes({ width: current.preview });
      editor.view.dispatch(closeHistory(editor.state.tr));
    }
    cancel();
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return { previewWidth, start, move, finish, cancel };
}
