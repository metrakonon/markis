import type { DrawingTool } from "../../features/boards/types";

const paths: Record<DrawingTool, string> = {
  select: "m5 3 14 9-7 1-3 7Z",
  pen: "m15 4 5 5M4 20l5-1L20 8a2.1 2.1 0 0 0-5-5L4 14Z",
  eraser: "m13 3 8 8-10 10H7l-5-5a2 2 0 0 1 0-3L12 3a1 1 0 0 1 1 0ZM6 9l9 9M11 21h10",
  rectangle: "M4 5h16v14H4Z",
  line: "M4 20 20 4",
};

export function DrawingToolIcon({ tool }: { tool: DrawingTool }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[tool]} />
    </svg>
  );
}
