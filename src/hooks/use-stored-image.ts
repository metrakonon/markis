import { useEffect, useState } from "react";
import { loadImage } from "../features/images/images-db";

export function useStoredImage(imageId: string) {
  const [result, setResult] = useState<{ imageId: string; source?: string; failed?: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    loadImage(imageId).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setResult({ imageId, source: url });
    }).catch(() => {
      if (!cancelled) setResult({ imageId, failed: true });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageId]);

  return {
    source: result?.imageId === imageId ? result.source : undefined,
    failed: result?.imageId === imageId && result.failed,
    markFailed: () => setResult({ imageId, failed: true }),
  };
}
