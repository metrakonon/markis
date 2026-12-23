import { useEffect, useRef } from "react";
import type { ChecklistPlacement, NotePlacement } from "../features/boards/types";
import { compactCardHeight } from "../features/boards/board-utils";

export function useBoardCardHeight<T extends NotePlacement | ChecklistPlacement>(placement: T, editing: boolean, measuring: boolean, onChange: (placement: T) => void, drawingExtent = 0) {
  const card = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = card.current;
    const document = content.current;
    const note = document?.querySelector<HTMLElement>(".board-card-note");
    if (!element || !document || !note || !placement.autoHeight || !measuring) return;
    let frame = 0;
    const measure = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const styles = window.getComputedStyle(element);
        const container = document.parentElement;
        if (!container) return;
        const contentStyles = window.getComputedStyle(container);
        const documentStyles = window.getComputedStyle(document);
        const frameHeight = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom) +
          parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth) +
          parseFloat(contentStyles.paddingTop) + parseFloat(contentStyles.paddingBottom);
        const noteHeight = note.offsetHeight + parseFloat(documentStyles.paddingTop) + parseFloat(documentStyles.paddingBottom);
        const drawingHeight = parseFloat(documentStyles.getPropertyValue("--drawing-min-height")) || 0;
        const height = compactCardHeight(Math.max(noteHeight, drawingHeight), frameHeight);
        if (Math.abs(height - placement.height) > 1) onChange({ ...placement, height });
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document);
    observer.observe(note);
    measure();
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [placement, editing, measuring, onChange, drawingExtent]);

  return { card, content };
}
