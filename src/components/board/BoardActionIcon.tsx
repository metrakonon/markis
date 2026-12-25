import type { ReactNode } from "react";

export function BoardActionIcon({ children }: { children: ReactNode }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

export function UngroupIcon() {
  return <BoardActionIcon><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></BoardActionIcon>;
}

export function LeaveGroupIcon() {
  return <BoardActionIcon><path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7M10 12h11M17 8l4 4-4 4" /></BoardActionIcon>;
}
