export function showBrowserLoading(percent: number, label?: string) {
  const screen = document.getElementById("browser-loading");
  const progress = document.getElementById("browser-loading-progress");
  if (!screen || !progress) return;
  progress.textContent = `${percent}%`;
  progress.setAttribute("aria-valuenow", String(percent));
  if (label) progress.setAttribute("aria-label", label);
  screen.hidden = false;
}

export function hideBrowserLoading() {
  const screen = document.getElementById("browser-loading");
  if (screen) screen.hidden = true;
}
