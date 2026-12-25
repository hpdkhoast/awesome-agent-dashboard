// The Runs tab: the runs in one list, what runs now first, and the picked run beside it.
import { Panes } from "./Panes";
import { Section } from "./Section";
import { PersonalTag } from "./ViewSwitch";
import { MoreMenu } from "./MoreMenu";
import { OnBox } from "./boxLook";
import { runName } from "./chatTurns";
import { usd } from "./Dashboard";
import { ago } from "./fmt";
import { LIVE, RunBody, RunFlags, RunMeta, RunState, runRows } from "./Runs";
import type { Run } from "./data";

const KIND: Record<string, string> = { start: "new session", message: "message", plan: "plan", search: "web search", local: "local model" };

// known: the runs were read; before that an empty list does not mean none
export function RunPanes({ runs, known, onOpen }: { runs: Run[]; known: boolean; onOpen: (r: Run) => void }) {
  const all = runRows(runs), now = all.filter((r) => LIVE.has(r.status)), past = all.filter((r) => !LIVE.has(r.status));
  if (!all.length) return <p className="muted small">{known ? "No runs yet. Start one with + Start." : "Loading"}</p>;
  const ids = [...now, ...past].map((r) => "run." + r.id);
  const row = (r: Run) => (
    <Section key={r.id} id={"run." + r.id}
      title={<span className="run-line"><RunState r={r} /><PersonalTag x={r} /><span className="run-name">{runName(r.ownerText ?? r.prompt) || r.action}</span></span>}
      extra={<>{r.stepId ? `step ${r.stepId}` : KIND[r.action]}<OnBox name={r.machine} /> · {ago(r.startedAt ?? r.createdAt)}{r.costUsd != null && <> · {usd(r.costUsd)}</>}</>}
      tools={<>
        {(r.planId || (r.sessionId && !r.noSession)) && <button className="chip" onClick={() => onOpen(r)}>{r.planId ? "Open plan" : "Open session"}</button>}
        <MoreMenu path={`commands/${r.id}`} />
      </>}>
      <p className="muted small"><RunMeta r={r} /></p>
      <div className="run-head"><RunFlags r={r} /></div>
      <RunBody r={r} />
    </Section>
  );
  return (
    <div className="run-panes">
      <Panes id="runs" label="Runs" start={ids[0]} among={ids}>
        {now.length > 0 && <span className="pane-group">Going now ({now.length})</span>}
        {now.map(row)}
        {now.length > 0 && past.length > 0 && <span className="pane-group">Earlier</span>}
        {past.map(row)}
      </Panes>
    </div>
  );
}
