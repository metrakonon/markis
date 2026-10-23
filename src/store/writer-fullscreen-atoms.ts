import { atom } from "jotai";
import { writerModeAtom } from "./layout-atoms";

type FullscreenSession = { element: HTMLElement; phase: "pending" | "active" | "exiting" };
const fullscreenSessionAtom = atom<FullscreenSession | null>(null);

export const leaveWriterFullscreenAtom = atom(null, (get, set) => {
  const session = get(fullscreenSessionAtom);
  if (!session || session.phase !== "active") return;
  if (document.fullscreenElement !== session.element || typeof document.exitFullscreen !== "function") {
    set(fullscreenSessionAtom, null);
    return;
  }
  const exiting: FullscreenSession = { element: session.element, phase: "exiting" };
  set(fullscreenSessionAtom, exiting);
  const finish = () => {
    if (get(fullscreenSessionAtom) === exiting) set(fullscreenSessionAtom, null);
  };
  try {
    void document.exitFullscreen().then(finish, finish);
  } catch {
    finish();
  }
});

export const requestWriterFullscreenAtom = atom(null, (get, set) => {
  if (!get(writerModeAtom) || get(fullscreenSessionAtom) || document.fullscreenElement) return;
  const element = document.documentElement;
  if (typeof element.requestFullscreen !== "function") return;
  const session: FullscreenSession = { element, phase: "pending" };
  set(fullscreenSessionAtom, session);
  const failed = () => {
    if (get(fullscreenSessionAtom) === session) set(fullscreenSessionAtom, null);
  };
  try {
    void element.requestFullscreen().then(() => {
      if (get(fullscreenSessionAtom) !== session) return;
      if (document.fullscreenElement !== element) {
        set(fullscreenSessionAtom, null);
        set(writerModeAtom, false);
        return;
      }
      set(fullscreenSessionAtom, { element, phase: "active" });
      if (!get(writerModeAtom)) set(leaveWriterFullscreenAtom);
    }, failed);
  } catch {
    failed();
  }
});

export const syncWriterFullscreenAtom = atom(null, (get, set) => {
  const session = get(fullscreenSessionAtom);
  if (!session || session.phase === "pending" || document.fullscreenElement === session.element) return;
  set(fullscreenSessionAtom, null);
  if (session.phase === "active") set(writerModeAtom, false);
});
