import type { Group } from "../../features/groups/types";
import { projectName } from "../../features/storage/desktop-storage";
import { useTranslation } from "../../hooks/use-translation";
import { DocumentPicker, type PickerDocument } from "../ui/DocumentPicker";
import { PickerDialog } from "../ui/PickerDialog";

type MoveItemsDialogProps = {
  groups: Group[];
  targets: (string | null)[];
  onMove: (targetId: string | null) => void;
  onClose: () => void;
};

export function MoveItemsDialog({ groups, targets, onMove, onClose }: MoveItemsDialogProps) {
  const t = useTranslation();
  const destinations: PickerDocument<string | null>[] = [
    ...(targets.includes(null) ? [{ id: null, title: projectName || t("Explorer"), parentGroupId: null, detail: t("Top level") }] : []),
    ...groups.filter((group) => targets.includes(group.id)).map(({ id, name, parentGroupId }) => ({ id, title: name, parentGroupId })),
  ];

  return (
    <PickerDialog title={t("Move to")} onClose={onClose}>
      <DocumentPicker type="group" documents={destinations} label={t("Search groups")} emptyText="No matches." onChoose={(id) => {
        onMove(id);
        onClose();
      }} />
    </PickerDialog>
  );
}
