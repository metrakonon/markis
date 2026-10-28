import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { isDesktop } from "../storage/desktop-storage";
import { isDesktopClosing } from "../storage/desktop-close";

export type ImageDrop = {
  loadFiles: () => Promise<File[]>;
  x: number;
  y: number;
};

type NativeDrop = {
  files: { token: string; name: string; mime: string }[];
  x: number;
  y: number;
};

let initialized = false;

export async function initializeNativeFileDrop(): Promise<void> {
  if (!isDesktop || initialized || !await invoke<boolean>("native_file_drop_enabled")) return;
  await listen<NativeDrop>("markis-file-drop", ({ payload }) => {
    if (isDesktopClosing()) return;
    const target = document.elementFromPoint(payload.x, payload.y);
    if (!target || target.closest('[role="dialog"], [inert]')) return;
    let files: Promise<File[]> | undefined;
    const detail: ImageDrop = {
      x: payload.x,
      y: payload.y,
      loadFiles: () => {
        if (!payload.files.length) return Promise.reject(new Error("Choose a PNG, JPEG, or WebP image."));
        return files ??= Promise.all(payload.files.map(async (file) => {
          const bytes = await invoke<ArrayBuffer>("read_dropped_image", { token: file.token });
          return new File([bytes], file.name, { type: file.mime });
        }));
      },
    };
    target.dispatchEvent(new CustomEvent("markis-image-drop", { bubbles: true, detail }));
  });
  initialized = true;
}
