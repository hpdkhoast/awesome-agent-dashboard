// Send and Stop as round icon buttons, one look everywhere (as Present has); the label is its name and its tooltip.
import type { ButtonHTMLAttributes } from "react";

export function IconButton({ kind, label, title, ...rest }: { kind: "send" | "stop"; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={"icon-btn " + kind} aria-label={label} title={title ? `${label}: ${title}` : label}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {kind === "send" ? <path d="M12 19V5M5 12l7-7 7 7" /> : <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />}
      </svg>
    </button>
  );
}
