// The status bar at the foot of the page, as an editor has: the bridges, what runs now, today's spend. Each is one small
// button; a press opens what the right panel held (Bridge health, Spend by day, Usage check), so the body has the width.
import { useRef, useState, type ReactNode } from "react";
import { Popup } from "./Popup";
import { BoxTag, useLooks } from "./boxLook";
import { lookFor } from "./look";
import { barWord } from "./bridgeHealth";
import type { Bridges } from "./Health";
import type { Run } from "./data";
import { ago } from "./fmt";

export function BarItem({ name, title, tone = "", label, children }: { name: string; title: string; tone?: string; label: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <div className="bar-item" ref={box}>
      <button ref={btn} className={"bar-btn " + tone} data-bar={name} title={title} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{label}</button>
      {/* leave "control": a button inside that goes disabled while it works (Restart) drops the focus, and must not close it */}
      {open && (
        <Popup className="bar-pop" label={title} leave="control" outside="press" escape="page" within={box} returnTo={btn} onClose={() => setOpen(false)}>
          <h2>{title}</h2>
          {children(() => setOpen(false))}
        </Popup>
      )}
    </div>
  );
}

export function BridgeItem({ b, children }: { b: Bridges; children: ReactNode }) {
  const looks = useLooks();
  const w = barWord(b.list, b.states, (n) => lookFor(looks, n).label);
  return (
    <BarItem name="bridge" title="Bridge health" tone={w.tone} label={<><span className={"dot inline " + w.dot} aria-hidden="true" />{w.text}</>}>
      {() => children}
    </BarItem>
  );
}

// known: false while no bridge answers, so an empty list never reads as "nothing runs"
export function RunsItem({ runs, known, about, onOpen, onAll }: {
  runs: Run[]; known: boolean; about: (r: Run) => { title: string; project: string }; onOpen: (r: Run) => void; onAll: () => void;
}) {
  return (
    <BarItem name="runs" title="Running now" label={<><span className={runs.length ? "dot live inline" : "dot inline"} aria-hidden="true" />{known ? runs.length : "?"} running</>}>
      {(close) => (
        <>
          {!known && <p className="muted small">Not known: no bridge answers.</p>}
          {known && !runs.length && <p className="muted small">Nothing runs now.</p>}
          {runs.map((r) => {
            const a = about(r);
            return (
              <button key={r.id} className="bar-row" onClick={() => { close(); onOpen(r); }}>
                <b>{a.title}</b>
                <span className="muted small">{a.project && `${a.project} · `}{r.stepId && `step ${r.stepId} · `}<BoxTag name={r.machine} /> · {ago(r.startedAt ?? r.createdAt)}</span>
              </button>
            );
          })}
          <button className="link" onClick={() => { close(); onAll(); }}>All runs</button>
        </>
      )}
    </BarItem>
  );
}
