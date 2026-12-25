import { toSvg } from "html-to-image";

const EXPORT_SCALE = 2;
const MAX_EXPORT_SIDE = 8192;
const QUIET_FRAMES = 6;
const PENDING_CONTENT = '.board-image > [aria-busy="true"], .board-rich-preview:not(:has(.markis-editor))';
const EXCLUDED_CONTENT = [
  "dialog",
  ".board-note-resize",
  ".board-group-resize-controls",
  ".board-add-task",
  ".board-task button",
  ".board-label[data-empty]",
  ".board-group-tag:has(> .board-label[data-empty])",
].join(", ");
const SHAPE_STYLES = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity"];

const boardImages = (element: HTMLElement) => Array.from(element.querySelectorAll<HTMLImageElement>(".board-image-frame > img"));

async function waitForContent(element: HTMLElement, signal: AbortSignal) {
  let quietFrames = 0;
  const observer = new MutationObserver(() => { quietFrames = 0; });
  observer.observe(element, { attributes: true, characterData: true, childList: true, subtree: true });
  try {
    while (quietFrames < QUIET_FRAMES) {
      await new Promise(requestAnimationFrame);
      signal.throwIfAborted();
      const pending = document.fonts.status === "loading" || element.querySelector(PENDING_CONTENT)
        || boardImages(element).some((image) => !image.complete);
      quietFrames = pending ? 0 : quietFrames + 1;
    }
  } finally {
    observer.disconnect();
  }
}

async function inlineImages(element: HTMLElement, scale: number) {
  for (const image of boardImages(element)) {
    const { naturalWidth, naturalHeight, offsetWidth, offsetHeight } = image;
    const ratio = Math.min(1, Math.max(offsetWidth / naturalWidth, offsetHeight / naturalHeight) * scale);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.src = canvas.toDataURL("image/webp", 0.95);
    await image.decode();
  }
}

function inlineShapeStyles(element: HTMLElement) {
  for (const shape of element.querySelectorAll<SVGElement>("svg *")) {
    const styles = window.getComputedStyle(shape);
    for (const name of SHAPE_STYLES) shape.style.setProperty(name, styles.getPropertyValue(name));
  }
}

export async function renderBoardImage(element: HTMLElement, signal: AbortSignal): Promise<Blob> {
  await waitForContent(element, signal);
  const { offsetWidth: width, offsetHeight: height } = element;
  const scale = Math.min(EXPORT_SCALE, MAX_EXPORT_SIDE / Math.max(width, height));
  await inlineImages(element, scale);
  inlineShapeStyles(element);
  const source = await toSvg(element, { width, height, filter: (node) => !(node instanceof Element && node.matches(EXCLUDED_CONTENT)) });
  signal.throwIfAborted();

  const picture = new Image();
  picture.src = source;
  await picture.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not encode image")), "image/png");
  });
}
