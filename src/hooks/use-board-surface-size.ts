import { useEffect, useState } from "react";
import type { RefObject } from "react";

export function useBoardSurfaceSize(surface: RefObject<HTMLDivElement | null>, ready: boolean) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = surface.current;
    if (!ready || !element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [surface, ready]);
  return size;
}
