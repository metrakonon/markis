import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { desktopClose, isSwitchingProject } from "../../features/storage/desktop-close";

export function DesktopCloseNotice() {
  const t = useTranslation();
  const status = useSyncExternalStore(desktopClose.subscribe, desktopClose.getSnapshot);
  const failure = isSwitchingProject() ? "Could not switch folders." : "Could not save.";
  const dialog = useRef<HTMLDialogElement>(null);
  const retry = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (status.visible && !element.open) element.showModal();
    if (!status.visible && element.open) element.close();
    if (status.phase === "failed") retry.current?.focus();
  }, [status]);

  return (
    <dialog
      ref={dialog}
      aria-label={t(status.phase === "failed" ? "Could not save" : "Saving")}
      onCancel={(event) => { event.preventDefault(); desktopClose.cancel(); }}
      className="fixed m-auto rounded-lg border border-border bg-surface p-5 text-sm text-foreground shadow-lg backdrop:bg-black/40"
    >
      {status.phase === "failed" ? (
        <>
          <p role="alert">{t(failure)}</p>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={desktopClose.cancel} className="cursor-pointer rounded-md px-3 py-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary">{t("Cancel")}</button>
            <button ref={retry} type="button" onClick={() => { void desktopClose.request(); }} className="cursor-pointer rounded-md px-3 py-2 text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary">{t("Retry")}</button>
          </div>
        </>
      ) : <p role="status">{t("Saving…")}</p>}
    </dialog>
  );
}
