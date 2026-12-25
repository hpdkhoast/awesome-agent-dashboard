// The keyboard side of things a mouse can press: one Tab stop each, the keys a button and a tab list have by the ARIA
// Authoring Practices (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
import { useEffect, useRef, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";

// words in a text that act as a button (a file name): focus, Enter and Space, as a real button
export const press = (run: () => void) => ({
  role: "button" as const,
  tabIndex: 0,
  onClick: (e: SyntheticEvent) => { e.preventDefault(); run(); },
  onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } },
});

// the pressable part of a list row; the click goes up to the row, so the whole row stays pressable
export const RowPick = ({ on, children }: { on?: boolean; children: ReactNode }) => (
  <button type="button" className="plan-row-pick" data-plan-pick aria-current={on ? "true" : undefined}>{children}</button>
);

// the tab an arrow, Home or End goes to from tab i of n (round at both ends), or null for another key
export function nextTab(key: string, i: number, n: number): number | null {
  if (i < 0 || !n) return null;
  return key === "ArrowDown" || key === "ArrowRight" ? (i + 1) % n
    : key === "ArrowUp" || key === "ArrowLeft" ? (i - 1 + n) % n
    : key === "Home" ? 0 : key === "End" ? n - 1 : null;
}

// onKeyDown of a role="tablist": only the picked tab is a Tab stop (tabIndex 0, the others -1); the arrows pick the next
export function tabKeys(e: KeyboardEvent<HTMLElement>) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const tabs = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")];
  const to = nextTab(e.key, tabs.indexOf(e.target as HTMLElement), tabs.length);
  if (to === null) return;
  e.preventDefault();
  tabs[to].focus();
  tabs[to].click();
}

// A list that stays on the page. one: it is one row of Tab stops, not every row's: the row you were on last, else the shown
// one; Up, Down, Home and End go from row to row, Tab goes on past the list. Without one (a popup) every row is a stop.
export function RowList({ one, children }: { one: boolean; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const picks = () => [...(list.current?.querySelectorAll<HTMLElement>(".plan-row-pick") ?? [])];
  const stopAt = (row?: Element | null) => {
    for (const li of list.current?.querySelectorAll("li.row") ?? [])
      li.querySelectorAll<HTMLElement>(".plan-row-pick, .more-btn, .pj-tag").forEach((b) => { b.tabIndex = !one || li === row ? 0 : -1; });
  };
  useEffect(() => { // after every draw: rows come and go with the data
    const at = document.activeElement?.closest("li.row");
    stopAt(at && list.current?.contains(at) ? at : list.current?.querySelector("li.row.on") ?? list.current?.querySelector("li.row"));
  });
  const keys = (e: KeyboardEvent) => {
    if (!one || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.key === "ArrowLeft" || e.key === "ArrowRight") return;
    const rows = picks(), to = nextTab(e.key, rows.indexOf(e.target as HTMLElement), rows.length);
    if (to === null) return;
    e.preventDefault();
    rows[to].focus();
  };
  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the rows' own buttons take the keys; this only listens
  return <ul className="list" ref={list} onKeyDown={keys} onFocus={(e) => one && stopAt(e.target.closest("li.row"))}>{children}</ul>;
}
