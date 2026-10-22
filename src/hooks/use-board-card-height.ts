import { useEffect, useRef } from "react";
import type { NotePlacement } from "../features/boards/types";
import { compactCardHeight } from "../features/boards/board-utils";

export function useBoardCardHeight(placement: NotePlacement, editing: boolean, measuring: boolean, onChange: (placement: NotePlacement) => void) {
  const card = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = card.current;
    const document = content.current;
    if (!element || !document || placement.autoHeight === false || !measuring) return;
    let frame = 0;
    const measure = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const styles = window.getComputedStyle(element);
        const container = document.parentElement;
        if (!container) return;
        const contentStyles = window.getComputedStyle(container);
        const title = element.querySelector<HTMLElement>(".board-card-titlebar");
        const frameHeight = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom) +
          parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth) +
          parseFloat(contentStyles.paddingTop) + parseFloat(contentStyles.paddingBottom) +
          (title ? title.offsetHeight + parseFloat(styles.rowGap) : 0);
        const height = compactCardHeight(document.offsetHeight, frameHeight);
        if (Math.abs(height - placement.height) > 1) onChange({ ...placement, height });
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document);
    measure();
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [placement, editing, measuring, onChange]);

  return { card, content };
}
