import { useTranslation } from "../../hooks/use-translation";
import { useState } from "react";
import { openVaultFolder } from "../../features/storage/desktop-storage";

export function OpenVaultFolderButton() {
  const t = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const openFolder = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await openVaultFolder();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        aria-label={t("Open vault folder")}
        title={t("Open vault folder")}
        disabled={busy}
        onClick={openFolder}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-50"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
          <path d="M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2Z" />
        </svg>
      </button>
      {failed && <p role="alert" className="absolute top-full right-0 z-50 mt-2 w-40 rounded-md border border-border bg-surface p-2 text-xs text-foreground shadow-md">{t("Could not open vault folder.")}</p>}
    </div>
  );
}
