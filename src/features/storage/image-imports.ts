export type ImageImport = {
  promise: Promise<void>;
  failed: boolean;
  retry: () => Promise<void>;
};

const pending = new Set<ImageImport>();

export function trackImageImport(operation: () => Promise<void>): Promise<void> {
  const task: ImageImport = {
    promise: Promise.resolve(),
    failed: false,
    retry: () => {
      pending.add(task);
      task.failed = false;
      task.promise = Promise.resolve().then(operation);
      void task.promise.then(() => {
        pending.delete(task);
      }, () => {
        task.failed = true;
        pending.delete(task);
      });
      return task.promise;
    },
  };
  return task.retry();
}

export function getPendingImageImports(): ImageImport[] {
  return [...pending];
}
