import { useEffect, useState, type RefObject } from "react";

export function useBoardSpacePan(surface: RefObject<HTMLDivElement | null>) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const release = () => setHeld(false);
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      const board = surface.current;
      if (!board || !(target instanceof Element)) return;
      if (target.closest("input, textarea, select, [contenteditable=true], [role=textbox], dialog, [role=menu]")) return;
      if (!board.contains(target) && !board.matches(":hover")) return;
      if (target.closest("button, a") && !board.matches(":hover")) return;
      event.preventDefault();
      setHeld(true);
    };
    const up = (event: KeyboardEvent) => { if (event.code === "Space") release(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [surface]);

  return held;
}
