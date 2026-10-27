import { isDesktop, loadDesktopImage, saveDesktopImage } from "../storage/desktop-storage";
import { openDatabase } from "../notes/notes-db";

type StoredImage = {
  id: string;
  blob: Blob;
  name: string;
};

export async function saveImage(file: File): Promise<string> {
  if (isDesktop) return saveDesktopImage(file);
  const database = await openDatabase();
  const image: StoredImage = {
    id: crypto.randomUUID(),
    blob: file,
    name: file.name,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction("images", "readwrite");
    transaction.objectStore("images").put(image);
    transaction.oncomplete = () => resolve(image.id);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function loadImage(id: string): Promise<Blob> {
  if (isDesktop) return loadDesktopImage(id);
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction("images", "readonly");
    const request = transaction.objectStore("images").get(id);

    request.onsuccess = () => {
      const image = request.result as StoredImage | undefined;

      if (image) resolve(image.blob);
      else reject(new Error("Image not found"));
    };
    request.onerror = () => reject(request.error);
  });
}

export async function validateImage(file: File): Promise<{ width: number; height: number }> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Invalid image dimensions");
    return { width: image.naturalWidth, height: image.naturalHeight };
  } catch {
    throw new Error("Could not read image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
