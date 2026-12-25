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
      className="popup fixed m-auto p-5 text-sm"
    >
      {status.phase === "failed" ? (
        <>
          <p role="alert">{t(failure)}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={desktopClose.cancel} className="popup-button">{t("Cancel")}</button>
            {!isSwitchingProject() && (
              <button type="button" onClick={desktopClose.discard} className="popup-button">{t("Close without saving")}</button>
            )}
            <button ref={retry} type="button" onClick={() => { void desktopClose.request(); }} className="popup-button" data-tone="primary">{t("Retry")}</button>
          </div>
        </>
      ) : <p role="status">{t("Saving…")}</p>}
    </dialog>
  );
}
