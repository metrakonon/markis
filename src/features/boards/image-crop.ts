import type { ResizeDirection } from "./board-utils";
import type { SnapFrame } from "./snap-guides";
import type { ImageCrop, ImagePlacement } from "./types";

const MIN_CROP_SIZE = 24;
const wholeImage: ImageCrop = { x: 0, y: 0, width: 1, height: 1 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function wholeImageFrame({ crop = wholeImage, ...placement }: ImagePlacement): SnapFrame {
  const width = placement.width / crop.width;
  const height = placement.height / crop.height;
  return { x: placement.x - crop.x * width, y: placement.y - crop.y * height, width, height };
}

export function croppedImageStyle(crop: ImageCrop = wholeImage) {
  return {
    left: `${-crop.x / crop.width * 100}%`,
    top: `${-crop.y / crop.height * 100}%`,
    width: `${100 / crop.width}%`,
    height: `${100 / crop.height}%`,
  };
}

export function changeCropArea(area: SnapFrame, image: SnapFrame, dx: number, dy: number, direction: ResizeDirection | null): SnapFrame {
  const right = image.x + image.width;
  const bottom = image.y + image.height;
  if (!direction) return {
    ...area,
    x: clamp(area.x + dx, image.x, right - area.width),
    y: clamp(area.y + dy, image.y, bottom - area.height),
  };
  const minWidth = Math.min(MIN_CROP_SIZE, area.width);
  const minHeight = Math.min(MIN_CROP_SIZE, area.height);
  const areaRight = area.x + area.width;
  const areaBottom = area.y + area.height;
  const x = direction.includes("w") ? clamp(area.x + dx, image.x, areaRight - minWidth) : area.x;
  const y = direction.includes("n") ? clamp(area.y + dy, image.y, areaBottom - minHeight) : area.y;
  const nextRight = direction.includes("e") ? clamp(areaRight + dx, area.x + minWidth, right) : areaRight;
  const nextBottom = direction.includes("s") ? clamp(areaBottom + dy, area.y + minHeight, bottom) : areaBottom;
  return { x, y, width: nextRight - x, height: nextBottom - y };
}

export function cropImage(placement: ImagePlacement, image: SnapFrame, area: SnapFrame): ImagePlacement {
  const crop = {
    x: (area.x - image.x) / image.width,
    y: (area.y - image.y) / image.height,
    width: area.width / image.width,
    height: area.height / image.height,
  };
  const whole = crop.width > 0.999 && crop.height > 0.999;
  return { ...placement, ...(whole ? image : area), crop: whole ? undefined : crop };
}
