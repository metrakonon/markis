import { useEffect, useRef } from "react";
import type { TextPlacement } from "../features/boards/types";

export function useBoardTextSize(placement: TextPlacement, measuring: boolean, onChange: (placement: TextPlacement) => void) {
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = content.current;
    if (!element || !measuring) return;
    let frame = 0;
    const measure = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const width = placement.autoWidth ? element.offsetWidth : placement.width;
        const height = element.offsetHeight;
        if (Math.abs(width - placement.width) > 1 || Math.abs(height - placement.height) > 1) onChange({ ...placement, width, height });
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [placement, measuring, onChange]);

  return content;
}
