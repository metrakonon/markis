import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { getYouTubeVideo } from "../../features/notes/youtube-utils";
import { openWebLink } from "../../features/notes/note-links";
import { TrashIcon } from "../ui/TrashIcon";
import { isDesktop } from "../../features/storage/desktop-storage";

export function NoteYouTube({ node, editor, selected, deleteNode }: ReactNodeViewProps) {
  const t = useTranslation();
  const [online, setOnline] = useState(() => navigator.onLine);
  const video = getYouTubeVideo(node.attrs.url);

  useEffect(() => {
    if (isDesktop) return;
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <NodeViewWrapper contentEditable={false} className={`note-youtube${selected ? " is-selected" : ""}`}>
      {editor.isEditable && <button
        type="button"
        className="note-youtube-remove"
        aria-label={t(isDesktop ? "Remove link" : "Remove video")}
        title={t(isDesktop ? "Remove link" : "Remove video")}
        onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); }}
        onClick={(event) => { event.stopPropagation(); deleteNode(); editor.commands.focus(); }}
      ><TrashIcon /></button>}
      {!isDesktop && online && video ? <iframe
        src={video.embed}
        title={t("YouTube video")}
        className="note-youtube-player"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      /> : <a
        href={video?.url ?? ""}
        target="_blank"
        rel="noopener noreferrer"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (video) openWebLink(video.url);
        }}
      >{node.attrs.url}</a>}
    </NodeViewWrapper>
  );
}
