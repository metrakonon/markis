import { useEffect } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { writerModeAtom } from "../store/layout-atoms";
import { leaveWriterFullscreenAtom, syncWriterFullscreenAtom } from "../store/writer-fullscreen-atoms";

export function useWriterFullscreen() {
  const enabled = useAtomValue(writerModeAtom);
  const leaveFullscreen = useSetAtom(leaveWriterFullscreenAtom);
  const syncFullscreen = useSetAtom(syncWriterFullscreenAtom);

  useEffect(() => {
    if (!enabled) leaveFullscreen();
  }, [enabled, leaveFullscreen]);

  useEffect(() => {
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
    };
  }, [syncFullscreen]);
}
