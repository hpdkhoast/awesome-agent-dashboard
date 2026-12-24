// Today's runs as a board: what waits, what an agent works on, what went wrong, what is done. A card opens the run's chat.
// The bridge moves the cards; they are not dragged.
import { useMemo, useState } from "react";
import { newestFirst, useRunsSince, type Run } from "./data";
import { ago } from "./fmt";

export type Column = "waiting" | "working" | "failed" | "done";
const COLUMNS: [Column, string][] = [["waiting", "Waiting"], ["working", "Working"], ["failed", "Failed"], ["done", "Done"]];
export const columnOf = (s: Run["status"]): Column =>
  s === "running" || s === "stopping" ? "working" : s === "new" || s === "waiting" || s === "paused" ? "waiting" : s === "failed" || s === "lost" ? "failed" : "done";

const JOBS = new Set<Run["action"]>(["start", "message", "plan", "search", "local", "continue"]); // the rest are orders to the bridge, not work
/** The runs that go on or wait, and every run started today: one ends on screen and does not vanish. */
export function useRunsToday(live: Run[]): Run[] {
  const [day] = useState(() => new Date(new Date().setHours(0, 0, 0, 0)).toISOString());
  const since = useRunsSince(day);
  return useMemo(() => newestFirst([...new Map([...live, ...(since ?? [])].map((r) => [r.id, r] as const)).values()].filter((r) => JOBS.has(r.action)), "createdAt"), [live, since]);
}
export const runTitle = (r: Run) => (r.prompt ?? "").split("\n")[0].slice(0, 90) || r.action;

const MOST = 6; // a column's newest; the lists under the board hold the rest
export function RunBoard({ runs, onSession }: { runs: Run[]; onSession: (id: string) => void }) {
  return (
    <section className="run-board" aria-label="Today's runs">
      {COLUMNS.map(([id, name]) => {
        const col = runs.filter((r) => columnOf(r.status) === id);
        return (
          <section key={id} className="run-col" data-col={id} data-empty={!col.length || undefined} aria-label={`${name}: ${col.length}`}>
            <h2>{name} <span>{col.length}</span></h2>
            <ul>
              {col.slice(0, MOST).map((r) => (
                <li key={r.id}>
                  <button className="run-card" disabled={!r.sessionId} title={r.sessionId ? "Open its chat" : "Its chat starts with the run"} onClick={() => onSession(r.sessionId!)}>
                    <b>{runTitle(r)}</b>
                    {id === "working" && r.headline?.now && <span>{r.headline.now}</span>}
                    {id === "failed" && r.error && <span className="bad">{r.error.slice(0, 80)}</span>}
                    <small>{r.workType ?? r.machine} · {ago(r.endedAt ?? r.startedAt ?? r.createdAt)}{["stopped", "cancelled", "paused", "stopping"].includes(r.status) && ` · ${r.status}`}</small>
                  </button>
                </li>
              ))}
            </ul>
            {!col.length && <p className="muted small">Nothing here.</p>}
            {col.length > MOST && <p className="muted small">{col.length - MOST} more today</p>}
          </section>
        );
      })}
    </section>
  );
}
