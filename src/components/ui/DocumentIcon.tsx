type Props = {
  type: "note" | "board" | "group";
  expanded?: boolean;
  create?: boolean;
  className?: string;
};

export function DocumentIcon({ type, expanded = false, create = false, className = "h-4 w-4 shrink-0 text-muted" }: Props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {type === "note" && (create ? <path d="M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5M12 3l5 5h-5zM7 13h5m-5 4h3M18 10h5m-2.5-2.5v5" /> : <>
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <path d="M14 3v6h6M8 13h8M8 17h6" />
      </>)}
      {type === "group" && (create ? <path d="M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2M3 11h11M3 11v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M19 10v8M15 14h8" /> : expanded ? <>
        <path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h6a2 2 0 0 1 2 2v2" />
        <path d="M3 20h15a2 2 0 0 0 1.9-1.4L22 12H7l-2.1 6.6A2 2 0 0 1 3 20z" />
      </> : <path d="M3 7V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />)}
      {type === "board" && (create ? <>
        <path d="M15 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-7M17 6h6m-3-3v6" />
        <rect x="6" y="9" width="4" height="5" rx="1" />
        <rect x="13" y="12" width="4" height="4" rx="1" />
      </> : <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <rect x="6.5" y="7" width="6" height="8" rx="1" />
        <rect x="14.5" y="12" width="3" height="5" rx="0.5" />
      </>)}
    </svg>
  );
}
