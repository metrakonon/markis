import { atom } from "jotai";

export const fullscreenActiveAtom = atom(false);
export const fullscreenBusyAtom = atom(false);

export const syncFullscreenAtom = atom(null, (_get, set) => {
  set(fullscreenActiveAtom, Boolean(document.fullscreenElement));
});

export const toggleFullscreenAtom = atom(null, async (get, set) => {
  if (get(fullscreenBusyAtom)) return;
  set(fullscreenBusyAtom, true);
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    return;
  } finally {
    set(syncFullscreenAtom);
    set(fullscreenBusyAtom, false);
  }
});
