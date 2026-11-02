import { useEffect } from "react";
import { useSetAtom } from "jotai";
import { syncFullscreenAtom } from "../store/fullscreen-atoms";

export function useFullscreen() {
  const syncFullscreen = useSetAtom(syncFullscreenAtom);

  useEffect(() => {
    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
    };
  }, [syncFullscreen]);
}
