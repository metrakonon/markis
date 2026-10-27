type StorageIssue = {
  message: string;
  busy: boolean;
  retry: () => void;
};

export function StorageErrors({ issues }: { issues: StorageIssue[] }) {
  if (!issues.length) return null;

  return (
    <div className="z-40 shrink-0 border-b border-border bg-surface px-4 py-2 text-sm">
      {issues.map((issue) => (
        <div key={issue.message} className="flex items-center justify-between gap-3">
          <p role="alert">{issue.message}</p>
          <button
            type="button"
            disabled={issue.busy}
            onClick={issue.retry}
            className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-50"
          >
            {issue.busy ? "Retrying…" : "Retry"}
          </button>
        </div>
      ))}
    </div>
  );
}
