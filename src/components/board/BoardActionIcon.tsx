import type { ReactNode } from "react";
import type { Arrangement } from "../../features/boards/arrange";

export function BoardActionIcon({ children }: { children: ReactNode }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

export function ExportIcon() {
  return <BoardActionIcon><path d="M12 15V4M8 8l4-4 4 4M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></BoardActionIcon>;
}

export function UngroupIcon() {
  return <BoardActionIcon><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></BoardActionIcon>;
}

export function LeaveGroupIcon() {
  return <BoardActionIcon><path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7M10 12h11M17 8l4 4-4 4" /></BoardActionIcon>;
}

const arrangementPaths: Record<Arrangement, string> = {
  tidy: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  left: "M4 3v18M8 6h12v4H8zM8 14h7v4H8z",
  center: "M12 3v3M12 10v4M12 18v3M5 6h14v4H5zM8 14h8v4H8z",
  top: "M3 4h18M6 8h4v12H6zM14 8h4v7h-4z",
};

export function ArrangeIcon({ arrangement }: { arrangement: Arrangement }) {
  return <BoardActionIcon><path d={arrangementPaths[arrangement]} /></BoardActionIcon>;
}
