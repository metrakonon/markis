import { useTranslation } from "../../hooks/use-translation";
type StorageIssue = {
  message: string;
  busy: boolean;
  retry: () => void;
};

export function StorageErrors({ issues }: { issues: StorageIssue[] }) {
  const t = useTranslation();
  if (!issues.length) return null;

  return (
    <div className="z-40 shrink-0 border-b border-border bg-surface px-4 py-2 text-sm">
      {issues.map((issue) => (
        <div key={t(issue.message)} className="flex items-center justify-between gap-3">
          <p role="alert">{t(issue.message)}</p>
          <button
            type="button"
            disabled={issue.busy}
            onClick={issue.retry}
            className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-50"
          >
            {issue.busy ? t("Retrying…") : t("Retry")}
          </button>
        </div>
      ))}
    </div>
  );
}
