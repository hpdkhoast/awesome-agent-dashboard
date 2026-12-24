// The dashboard around the inbox on a wide page: a greeting and today's numbers over it, who works now and what
// finished today under it. It only draws what the page has already read.
import { PageHead } from "./PageHead";
import type { ReactNode } from "react";
import type { Run, Usage } from "./data";
import { columnOf, runTitle } from "./RunBoard";
import { Spark } from "./Talk";
import type { TabId } from "./prefs";
import { ago } from "./fmt";
import { usd2 } from "./projectData";

const hello = (h: number) => (h < 5 || h >= 18 ? "Good evening" : h < 12 ? "Good morning" : "Good afternoon");
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export function Overview({ waiting, runs, today, onTab, onSession, tokens, children }: {
  waiting: number; runs: Run[]; today?: Usage;
  onTab: (t: TabId) => void; onSession: (id: string) => void; tokens: (n: number) => string; children: ReactNode;
}) {
  const going = runs.filter((r) => r.status === "running"), ended = runs.filter((r) => ["failed", "done"].includes(columnOf(r.status)));
  return (
    <>
      <section className="ov" aria-label="Overview">
        <PageHead title={hello(new Date().getHours())} note={<>{waiting ? `${many(waiting, "item waits", "items wait")} for you` : "Nothing waits for you"}{going.length ? `, ${many(going.length, "agent is", "agents are")} at work.` : "."}</>} />
        <div className="ov-stats">
          <button className="ov-stat" data-tone={going.length ? "live" : undefined} onClick={() => onTab("runs")}><b>{going.length}</b><span>working now</span></button>
          <button className="ov-stat" onClick={() => onTab("sessions")}><b>{today?.sessionCount ?? 0}</b><span>sessions today</span></button>
          <button className="ov-stat" onClick={() => onTab("report")}><b>{tokens(today?.total ?? 0)}</b><span>tokens today</span></button>
          <button className="ov-stat" title="List-price estimate; your plan is a subscription, not this bill" onClick={() => onTab("report")}>
            <b>{usd2(today?.costUsd)}</b><span>estimated today</span></button>
        </div>
      </section>
      {children}
      <div className="ov-more">
        <section>
          <h2>Working now</h2>
          <ul className="ov-list">
            {going.slice(0, 5).map((r) => (
              <li key={r.id}><button className="ov-row" onClick={() => (r.sessionId ? onSession(r.sessionId) : onTab("runs"))}>
                <Spark /><span><b>{runTitle(r)}</b><small><span className="dot live inline" /> {r.headline?.now || "Working"} · {ago(r.startedAt ?? r.createdAt)}</small></span>
              </button></li>
            ))}
            {!going.length && <li className="muted small">No agent is working. + Start gives one a job.</li>}
          </ul>
        </section>
        <section>
          <h2>Finished today</h2>
          <ul className="ov-list">
            {ended.slice(0, 4).map((r) => (
              <li key={r.id}><button className="ov-row" onClick={() => (r.sessionId ? onSession(r.sessionId) : onTab("runs"))}>
                <span className={columnOf(r.status) === "failed" ? "ov-end bad" : "ov-end"} aria-hidden="true">{columnOf(r.status) === "failed" ? "!" : "✓"}</span>
                <span><b>{runTitle(r)}</b><small>{r.status} · {ago(r.endedAt ?? r.createdAt)}</small></span>
              </button></li>
            ))}
            {!ended.length && <li className="muted small">Nothing has finished yet today.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
