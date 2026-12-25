import { useState } from "react";
import { useTranslation } from "../../hooks/use-translation";
import { TrashIcon } from "../ui/TrashIcon";

export function DeleteDropZone({ onDelete }: { onDelete: () => void }) {
  const t = useTranslation();
  const [active, setActive] = useState(false);

  return (
    <div className="explorer-delete-zone" data-active={active || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = "move";
        setActive(true);
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setActive(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDelete();
      }}>
      <TrashIcon />
      <span>{t("Drop to delete")}</span>
    </div>
  );
}
