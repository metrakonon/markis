const nameSelector = "[data-explorer-name]";

export function navigateTree(list: HTMLElement, target: Element, key: string, toggleGroup: (id: string) => void): boolean {
  const names = Array.from(list.querySelectorAll<HTMLElement>(nameSelector));
  const row = target.closest<HTMLElement>(".explorer-row");
  const index = names.findIndex((name) => row?.contains(name));
  const focus = (element?: HTMLElement | null) => {
    element?.focus();
    element?.scrollIntoView({ block: "nearest" });
  };

  if (key === "ArrowDown") focus(names[Math.min(index + 1, names.length - 1)]);
  else if (key === "ArrowUp") focus(names[index < 0 ? names.length - 1 : Math.max(0, index - 1)]);
  else if (key === "Home") focus(names[0]);
  else if (key === "End") focus(names.at(-1));
  else if ((key === "ArrowLeft" || key === "ArrowRight") && row) {
    const groupId = row.dataset.explorerGroupId;
    const expanded = row.querySelector("[aria-expanded]")?.getAttribute("aria-expanded") === "true";
    if (groupId && expanded === (key === "ArrowLeft")) toggleGroup(groupId);
    else if (key === "ArrowLeft") focus(row.closest(".explorer-children")?.previousElementSibling?.querySelector<HTMLElement>(nameSelector));
    else if (groupId) focus(row.nextElementSibling?.querySelector<HTMLElement>(nameSelector));
  } else return false;
  return true;
}
