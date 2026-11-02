import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { invoke, isTauri } from "@tauri-apps/api/core";

export function openWebLink(url: string) {
  if (!/^https?:\/\//i.test(url)) return;
  if (isTauri()) {
    void invoke("open_web_link", { url }).catch(() => window.alert("Could not open link."));
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function openLink(event: Event) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link) return false;
  event.preventDefault();
  event.stopPropagation();
  openWebLink(link.href);
  return true;
}

export const NoteLinks = Extension.create({
  name: "noteLinks",
  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        handleDOMEvents: {
          pointerdown: (_view, event) => {
            if (event.target instanceof Element && event.target.closest("a[href]")) event.stopPropagation();
            return false;
          },
          click: (_view, event) => event.button === 0 && openLink(event),
          keydown: (_view, event) => event.key === "Enter" && openLink(event),
        },
      },
    })];
  },
});
