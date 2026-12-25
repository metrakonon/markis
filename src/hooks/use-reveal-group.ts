import { useAtomValue, useSetAtom } from "jotai";
import { getGroupPath } from "../features/search/search-utils";
import { expandedGroupIdsAtom, groupsAtom } from "../store/group-atoms";
import { activePanelAtom, vaultRevealGroupIdAtom } from "../store/layout-atoms";
import { searchQueryAtom } from "../store/search-atoms";

export function useRevealGroup() {
  const groups = useAtomValue(groupsAtom);
  const setExpanded = useSetAtom(expandedGroupIdsAtom);
  const setPanel = useSetAtom(activePanelAtom);
  const setReveal = useSetAtom(vaultRevealGroupIdAtom);
  const setQuery = useSetAtom(searchQueryAtom);

  return (groupId: string | null) => {
    if (groupId) setExpanded((ids) => [...new Set([...ids, ...getGroupPath(groupId, groups).map((group) => group.id)])]);
    setQuery("");
    setReveal(groupId);
    setPanel("vault");
  };
}
