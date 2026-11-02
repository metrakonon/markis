import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import { NoteYouTube } from "../../components/editor/NoteYouTube";
import { getYouTubeVideo, insertYouTubeVideo } from "./youtube-utils";
import { isDesktop } from "../storage/desktop-storage";

export const YouTubeExtension = Node.create({
  name: "youTubeVideo",
  priority: 1100,
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      url: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-youtube-url"),
        renderHTML: (attributes) => ({ "data-youtube-url": attributes.url }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-youtube-url]", getAttrs: (element) => getYouTubeVideo(element.getAttribute("data-youtube-url") ?? "") ? {} : false }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes), ["a", { href: getYouTubeVideo(node.attrs.url)?.url ?? "", target: "_blank", rel: "noopener noreferrer" }, node.attrs.url]];
  },

  renderText({ node }) {
    return node.attrs.url;
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteYouTube);
  },

  addProseMirrorPlugins() {
    if (isDesktop) return [];
    return [new Plugin({
      props: {
        handlePaste: (view, event) => {
          if (!this.editor.isEditable || event.clipboardData?.files.length) return false;
          const text = event.clipboardData?.getData("text/plain").trim() ?? "";
          if (/\s/.test(text)) return false;
          const video = getYouTubeVideo(text);
          if (!video) return false;
          event.preventDefault();
          view.dispatch(insertYouTubeVideo(view.state.tr, video.url).scrollIntoView());
          return true;
        },
      },
    })];
  },
});
