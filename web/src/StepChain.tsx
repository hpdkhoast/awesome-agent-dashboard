// A step's replies as a chat (plan page C): what was asked on the right, the reply on the left, the newest at the end.
// The owner (2026-12-14, review 878565e9): "I think the result in the step need to store the chain of reply like the
// session has"; pick "Chain, replaces 3 views"; "the chain should stays like the current last reply in the session
// section which can move back and forth with default is the latest page, I will need to have a input to move to exact
// page too". Since 2026-12-25 the pages are drawn under each other as a chat, the newest in view. One page is one reply: the step's own versions (each carries its result and run since 2026-11-30) and the
// runs on the step that post no step version (Ask, Change, an answer to a question on the step), oldest first.
// A run that posts on a step often carries no step id (a review answer, the session's own turn), so a page finds its run
// through the step version's result, never through the run's step id.
import { OnBox } from "./boxLook";
import type { ReactNode } from "react";
import { Talk } from "./Talk";
import { Section } from "./Section";
import { Md } from "./Markdown";
import { Clamp } from "./Clamp";
import { PcText } from "./FileView";
import { dt } from "./fmt";
import { RunCard, nextSteps } from "./StepResults";
import { useCommand, usePlanPuts, type Plan, type PlanCopy, type PlanMove, type PlanPut, type PlanResult, type PlanStep, type Run } from "./data";
import { askedBy, chainPages, type ChainPage } from "./chain";

const SHOWN = 5; // each reply reads its run's record: the newest first, the earlier ones on a press

type Shared = {
  plan: Plan; stepId: string; steps: { id: string; title: string }[]; needs: Record<string, string[] | null>; sv?: PlanStep;
  results: PlanResult[]; copies: PlanCopy[];
};

// the run's report with its Continue, Run again and Go back
const Card = ({ r, puts, plan, stepId, steps, needs, sv, results, copies }: Shared & { r: PlanResult; puts: PlanPut[] }) => (
  <RunCard plan={plan} r={r} shown={sv?.resultId === r.id} byOwner={sv?.chosenBy === "owner"}
    next={nextSteps(steps, needs, stepId)} all={results} copy={copies.find((c) => c.id === r.id)} puts={puts} />
);

// one reply with what asked for it. again: the reply before is of the same run, so its ask is not drawn twice
function Turn({ page, again, under, puts, quote, ...s }: Shared & {
  page: ChainPage; again: boolean; under: boolean; puts: PlanPut[]; quote: string; // under: its report shows under the chat
}) {
  const { plan } = s;
  const cmd = useCommand(page.runId) as (null | { prompt?: string; ownerText?: string; sessionId?: string });
  const full = page.run?.ownerText ?? page.run?.prompt ?? cmd?.ownerText ?? cmd?.prompt ?? "";
  const prompt = quote && full.startsWith(quote) ? full.slice(quote.length).trim() : full; // the step's own words are above the chat
  const session = page.result?.sessionId ?? page.run?.sessionId ?? cmd?.sessionId ?? "";
  const state = page.ver?.state ?? page.run?.status ?? "";
  return (
    <>
      {page.runId && !again && (
        <div className="talk-you">
          <span className="talk-note">asked by {askedBy(prompt)}</span>
          <Clamp lines={4}><Md text={prompt || (cmd ? "(no prompt kept)" : "reading")} cwd={plan.cwd} /></Clamp>
        </div>
      )}
      <div className="talk-reply" data-chain-run={page.runId || "none"}>
        <p className="talk-note">
          {state && <span className={"step-state " + state}>{state}</span>}
          {page.at ? dt(page.at) : ""}
          {page.runId ? <> · run <a href={`/?run=${page.runId}`}>{page.runId.slice(0, 8)}</a></> : " · before the link (2026-11-30): no run kept"}
          <OnBox name={page.run?.machine ?? page.result?.machine} />
          {session ? ` · session ${session.slice(0, 8)}` : ""}
          {page.ver?.by ? ` · by ${page.ver.by === "check" ? "the check" : page.ver.by}` : ""}
          {page.run?.kind ? ` · ${page.run.kind}` : ""}
        </p>
        {page.ver ? <Md text={page.ver.reply ?? ""} cwd={plan.cwd} />
          : page.run && (page.run.status === "done" || page.run.status === "lost") ? <PcText run={page.run.id} cwd={plan.cwd} />
          : page.run?.error ? <p className="bad small">{page.run.error}</p> : <p className="small muted">{page.run?.status ?? ""}</p>}
        {page.lastOfRun && page.result && !under && <details><summary className="small">Report and actions of run {page.result.run}</summary><Card {...s} r={page.result} puts={puts} /></details>}
        {page.runId && page.ver && page.lastOfRun && (
          <Section id={`plan.chain.full.${page.runId}`} title="Full reply of the run, from the PC" shut>
            <PcText run={page.runId} cwd={plan.cwd} />
          </Section>
        )}
      </div>
    </>
  );
}

// quote: the step's own words, which a message on the step starts with; box: the message box (PlanParts.tsx PlanMessage)
export function StepChain({ moves, runs, quote = "", box: say, ...s }: Shared & { moves: PlanMove[]; runs: Run[]; quote?: string; box?: ReactNode }) {
  const { plan, stepId, sv, results } = s;
  const pages = chainPages(stepId, sv, results, runs, plan.id);
  const puts = usePlanPuts(results.some((r) => r.stepId === stepId) ? plan.id : undefined);
  const back = moves.filter((m) => m.stepId === stepId);
  const report = pages.filter((p) => p.lastOfRun && p.result).at(-1); // the newest run's report
  return (
    <>
      <Talk items={pages} page={SHOWN} label={`Replies of step ${stepId}`} data-chain={stepId} data-pages={pages.length}
        row={(p, i, shown) => <Turn key={p.key} {...s} page={p} again={!!p.runId && shown[i - 1]?.runId === p.runId} under={p === report} puts={puts} quote={quote} />}>
        {!pages.length && <p className="small muted">No reply yet.</p>}
      </Talk>
      {say}
      {report?.result && <Card {...s} r={report.result} puts={puts} />}
      {back.length > 0 && (
        <Section id={`plan.moves.${plan.id}.${stepId}`} title="Your moves on this step" extra={back.length} open={false}>
          <ul className="small">
            {back.map((m) => (
              <li key={m.id} data-move={m.kind}>
                {dt(m.at)} · {m.kind === "back" ? "went back to" : m.kind === "again" ? "ran again from the start of" : "continued from"} run {m.run}
                {m.kind === "continue" && m.next ? `, to ${m.next}` : ""}
                {m.cleared.length ? ` · waiting for a run from here: ${m.cleared.join(", ")}; their runs are kept` : ""}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
