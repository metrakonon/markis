import type { ImageImport } from "./image-imports.ts";

type CloseStatus = { phase: "idle" | "saving" | "failed"; visible: boolean };

type CloseOperations = {
  prepare: () => void;
  getImports: () => ImageImport[];
  flush: () => Promise<void>;
  finish: () => Promise<void>;
  delay?: number;
};

export function createCloseCoordinator(operations: CloseOperations) {
  let status: CloseStatus = { phase: "idle", visible: false };
  let running: Promise<void> | null = null;
  let imports: ImageImport[] = [];
  const listeners = new Set<() => void>();

  const update = (phase: CloseStatus["phase"], visible: boolean) => {
    status = { phase, visible };
    listeners.forEach((listener) => listener());
  };

  const request = (): Promise<void> => {
    if (running) return running;
    operations.prepare();
    imports = [...new Set([...imports, ...operations.getImports()])];
    update("saving", false);
    const timer = setTimeout(() => update("saving", true), operations.delay ?? 600);
    running = Promise.resolve().then(async () => {
      const results = await Promise.allSettled(imports.map((task) => task.failed ? task.retry() : task.promise));
      await operations.flush();
      if (results.some((result) => result.status === "rejected")) throw new Error("Image import failed");
      await operations.finish();
    }).catch(() => {
      update("failed", true);
    }).finally(() => {
      clearTimeout(timer);
      running = null;
    });
    return running;
  };

  return {
    request,
    cancel() {
      if (status.phase !== "failed") return;
      imports = [];
      update("idle", false);
    },
    discard() {
      if (status.phase !== "failed") return;
      update("saving", false);
      void operations.finish().catch(() => update("failed", true));
    },
    getSnapshot: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
