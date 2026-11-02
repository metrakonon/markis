import { TextSelection, type Transaction } from "@tiptap/pm/state";

export function getYouTubeVideo(value: string) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be") {
      id = url.pathname.slice(1);
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) {
      id = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1] ?? null;
    }
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    const time = url.searchParams.get("t") ?? url.searchParams.get("start") ?? "";
    const parts = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    const start = /^\d+$/.test(time) ? Number(time) : parts ? Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0) : 0;
    const embed = new URL(`https://www.youtube.com/embed/${id}`);
    if (Number.isSafeInteger(start) && start > 0) embed.searchParams.set("start", String(start));
    return { url: url.href, embed: embed.href };
  } catch {
    return null;
  }
}

export function insertYouTubeVideo(transaction: Transaction, url: string) {
  transaction.replaceSelectionWith(transaction.doc.type.schema.nodes.youTubeVideo.create({ url }));
  if (transaction.doc.lastChild?.type.name === "youTubeVideo") {
    const end = transaction.doc.content.size;
    transaction.insert(end, transaction.doc.type.schema.nodes.paragraph.create());
    transaction.setSelection(TextSelection.create(transaction.doc, end + 1));
  }
  return transaction;
}
