import { useTranslation } from "../../hooks/use-translation";
import { useDeleteItem } from "../../hooks/use-delete-item";
import { DeleteItemDialog } from "./DeleteItemDialog";
import { TrashIcon } from "./TrashIcon";

type Props = { id: string; type: "note" | "board"; className?: string };

export function DeleteDocumentButton({ id, type, className }: Props) {
  const t = useTranslation();
  const deletion = useDeleteItem();
  const label = type === "note" ? "Delete note" : "Delete board";

  return (
    <>
      <button type="button" aria-label={t(label)} title={t(label)} className={className}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => deletion.requestDelete({ id, type })}
      ><TrashIcon /></button>
      <DeleteItemDialog item={deletion.itemToDelete} name={deletion.deleteTargetName} onConfirm={deletion.confirmDelete} onCancel={deletion.cancelDelete} />
    </>
  );
}
