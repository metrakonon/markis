import { useLayoutEffect } from "react";
import type { RefObject } from "react";
import type { ImageDrop } from "../features/images/native-file-drop";

export function useNativeImageDrop(target: RefObject<HTMLElement | null>, onDrop: (drop: ImageDrop) => void, active = true) {
  useLayoutEffect(() => {
    const element = target.current;
    if (!element || !active) return;
    const drop = (event: Event) => {
      event.stopPropagation();
      onDrop((event as CustomEvent<ImageDrop>).detail);
    };
    element.addEventListener("markis-image-drop", drop);
    return () => element.removeEventListener("markis-image-drop", drop);
  });
}
