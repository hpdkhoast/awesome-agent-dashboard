// A list on the left, the picked one's content on the right: in place of a stack of folds. Each <Section> right inside
// is one tab of the list; its body is drawn in the panel, open (Section.tsx).
import { createContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { tabKeys } from "./a11y";
import { useWhereSlot } from "./Where";

export const Pane = createContext<{ picked: string; pick: (id: string) => void; bodyId: string; body: HTMLElement | null } | null>(null);

// the pick of each list, kept while the page is open (Work to Details and back). show: asked from outside the list, so the
// list comes into view, now or when it is drawn
type Pick = { to: string; show: boolean };
const last = new Map<string, Pick>();
const subs = new Set<() => void>();
export const setPick = (id: string, to: string, show = false) => { last.set(id, { to, show }); subs.forEach((f) => f()); };
const watch = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };

// among: the sections there are, when they come and go: a pick that is gone goes back to start
// id: names the list; start: the section picked at first; where: its sections by name, to show and change the pick in the top bar
export function Panes({ id, label, start, among, where, children }: { id: string; label: string; start: string; among?: string[]; where?: { id: string; text: string }[]; children: ReactNode }) {
  const [first] = useState(start); // a step that gets done must not move the page to the next one
  const kept = useSyncExternalStore(watch, () => last.get(id), () => last.get(id));
  const want = kept?.to ?? first;
  const picked = among && !among.includes(want) ? start : want;
  const slot = useWhereSlot();
  const [body, setBody] = useState<HTMLElement | null>(null);
  const bodyId = useId();
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(picked);
  const drawn = useRef(false);
  useEffect(() => {
    if (kept?.show) {
      kept.show = false; // once
      was.current = picked;
      const come = () => root.current?.scrollIntoView({ block: "start" });
      come();
      // just drawn: what is above it still loads, and a tab change puts the page at its top after this
      // shortcut: one fixed wait, a slower load leaves the list lower on the screen; watch its size if that shows
      if (!drawn.current) setTimeout(come, 700);
      drawn.current = true;
      return;
    }
    drawn.current = true;
    if (was.current === picked) return;
    was.current = picked;
    // picked from far down a long one: the new one shows from its start
    const el = root.current, top = el?.closest("main")?.getBoundingClientRect().top ?? 0;
    if (el && el.getBoundingClientRect().top < Math.max(0, top)) el.scrollIntoView({ block: "start" });
  }, [picked, kept]);
  const pick = (to: string) => setPick(id, to);
  return (
    <div className="panes" ref={root}>
      {where && slot && createPortal(
        <select aria-label={label} value={picked} onChange={(e) => setPick(id, e.target.value, true)}>
          {where.map((x) => <option key={x.id} value={x.id}>{x.text}</option>)}
        </select>, slot)}
      <div className="pane-list" role="tablist" aria-label={label} aria-orientation="vertical" onKeyDown={tabKeys}>
        <Pane.Provider value={{ picked, pick, bodyId, body }}>{children}</Pane.Provider>
      </div>
      {/* a Tab stop by the tabs pattern: a panel may hold only text */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="pane-body" role="tabpanel" id={bodyId} aria-labelledby={`${bodyId}-${picked}`} tabIndex={0} data-sec={picked} ref={setBody} />
    </div>
  );
}
