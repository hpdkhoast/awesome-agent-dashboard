// The Sessions tab as a chat: the talk in the middle, what waits for you and what runs now at its end, the message box
// under it. What is about the session (folder, tokens, files, a plan from it) opens from Details.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BoxTag } from "./boxLook";
import { checkSession, newestFirst, sendMessage, stopRun, useMovedRuns, useSessionRuns, type Run, type RunWith, type InboxItem, type Session, type Tokens } from "./data";
import { num, usd } from "./Dashboard";
import { LiveText } from "./FileView";
import { IconButton } from "./IconButton";
import { KindTag } from "./Inbox";
import { Md } from "./Markdown";
import { LIVE, PlanFromSession, RunList, RunWithPicker } from "./Runs";
import { BarItem } from "./StatusBar";
import { ChatTurn, Said, Talk, useTalk } from "./Talk";
import { ago, dt, nf, tm } from "./fmt";
import { useKept } from "./kept";
import { forSession, QUOTE_EVENT, takeQuote } from "./quote";
import { onSendKey, sendKeyHint } from "./sendKey";
import { turnsBefore } from "./chatTurns";

function TokenTable({ t }: { t: Tokens }) {
  const rows: [string, number][] = [
    ["Input", t.input],
    ["Output", t.output],
    ["Cache write 5m", t.cacheWrite5m],
    ["Cache write 1h", t.cacheWrite1h],
    ["Cache read", t.cacheRead],
  ];
  return (
    <table>
      <tbody>
        {rows.map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{nf(v)}</td></tr>)}
        <tr className="sum"><td>Total</td><td className="num">{nf(t.total)} · {usd(t.costUsd)} est.</td></tr>
      </tbody>
    </table>
  );
}

function StatusLine({ check }: { check?: Run }) {
  const c = check?.check;
  if (!check) return <span className="muted">Status: not checked yet.</span>;
  if (!c) return <span className="muted">Status: asking the PC.</span>;
  const when = `checked ${ago(check.endedAt)}`;
  if (c.open === null) return <span>Status: the PC could not read its process list ({when}).</span>;
  const turn = c.turn ? "a turn is running" : "no turn running";
  const open = c.open
    ? `open in ${c.openIn === "app" ? "the app" : "a terminal"} since ${tm(c.openSince!)}: messages wait`
    : "closed: messages go now";
  return <span>Status: {open}, {turn} ({when}).</span>;
}

export const remoteUrl = (id: string) => `https://claude.ai/code/${id.replace(/^cse_/, "session_")}`;

function Composer({ s, live, check, onSent }: { s: Session; live?: Run; check?: Run; onSent: () => void }) {
  const [text, setText] = useKept(`session.${s.id}`);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // "Ask about this" on words of this session or of its runs (SelectAsk.tsx): the quote lands here
    const fill = () => {
      const q = takeQuote(forSession(s.id));
      if (!q) return;
      setText((t) => (t.trim() ? t.trimEnd() + "\n\n" : "") + q.text + "\n\n");
      setTimeout(() => {
        const el = box.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }, 0);
    };
    fill();
    window.addEventListener(QUOTE_EVENT, fill);
    return () => window.removeEventListener(QUOTE_EVENT, fill);
  }, [s.id]);
  const [w, setW] = useState<RunWith>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => setError(String((e as { code?: string }).code ?? e));

  async function send() {
    if (!text.trim()) return setError("Write a message first.");
    setBusy(true);
    try {
      await sendMessage(s.machine, s.id, s.cwd, text.trim(), w);
      setText("");
      onSent();
    } catch (e) {
      fail(e);
    }
    setBusy(false);
  }

  return (
    <div className="chat-foot">
      <div className="chat-box">
        <textarea ref={box} rows={2} value={text} aria-label="Message to this session" placeholder={`What should the session do next? (${sendKeyHint()})`}
          onKeyDown={onSendKey(send, busy)} onChange={(e) => (setText(e.target.value), setError(""))} />
        <div className="chat-row">
          <RunWithPicker box={s.machine} value={w} onChange={setW} compact fresh />
          {live && <IconButton kind="stop" label={live.status === "stopping" ? "Stopping" : "Stop this run"} disabled={live.status === "stopping"} onClick={() => stopRun(live.machine, live.id).catch(fail)} />}
          <IconButton kind="send" label="Send" title={sendKeyHint()} disabled={busy} onClick={send} />
        </div>
      </div>
      {error && <p className="bad small" role="alert">{error}</p>}
      <p className="small chat-status">
        <StatusLine check={check} />{" "}
        <button className="link" onClick={() => checkSession(s.machine, s.id)} disabled={check?.status === "new"}>{check?.status === "new" ? "Checking" : "Check now"}</button>
      </p>
    </div>
  );
}

// asks: the inbox items of this session that wait for you, card: how one is drawn; onOpen: opens another session
export function SessionChat({ s, runs: shared, asks, card, onOpen }: { s: Session; runs: Run[]; asks: InboxItem[]; card: (i: InboxItem) => ReactNode; onOpen: (id: string) => void }) {
  const [sent, setSent] = useState(0);
  const own = useSessionRuns(s.id), left = useMovedRuns(s.id);
  const runs = [...new Map([...shared, ...own].map((r) => [r.id, r] as const)).values()];
  const mine = newestFirst(runs.filter((r) => r.action === "message" && r.sessionId === s.id), "createdAt");
  const here = newestFirst(runs.filter((r) => r.sessionId === s.id && LIVE.has(r.status) && ["start", "message", "plan"].includes(r.action)), "createdAt").reverse();
  const live = here.find((r) => r.status === "running" || r.status === "stopping");
  const moved = newestFirst(left.filter((r) => r.sessionId && r.sessionId !== s.id), "createdAt")[0];
  const talk = useTalk(s.id, `${s.lastAt} ${mine.map((r) => r.status).join()} ${here.map((r) => r.id + r.status).join()}`);
  const got = talk && typeof talk === "object" ? talk : undefined;
  // your last message when it did not go through, with its Continue, until the talk goes on past it
  const last = mine[0], past = !!last && Date.parse(got?.turns.at(-1)?.at ?? "") > Date.parse(last.createdAt ?? "");
  const stuck = last && !past && (last.status === "failed" || last.status === "lost" || (last.status === "paused" && !last.continuedBy)) ? last : undefined;
  const files = (name: string, l: string[]) => l.length > 0 && <><dt>{name}</dt><dd><Md text={l.map((p) => `- \`${p}\``).join("\n")} cwd={s.cwd} /></dd></>;
  return (
    <article className="chat" data-quote-session={s.id}>
      <button className="skip" onClick={(e) => e.currentTarget.parentElement?.querySelector<HTMLElement>(".chat-box textarea")?.focus()}>Go to the message box</button>
      <header className="chat-head">
        <h1>{s.title}</h1>
        <p className="muted small">{s.workType} · <BoxTag name={s.machine} /> · {s.cwd} · {num(s.tokens.total)} tok · {usd(s.tokens.costUsd)}</p>
        <BarItem name="session" title="Details" label="Details">{() => <>
          <dl className="chat-facts">
            <dt>Session</dt><dd><code>{s.id}</code></dd>
            <dt>Started</dt><dd>{dt(s.startedAt)}, last {ago(s.lastAt)}</dd>
            <dt>Counts</dt><dd>{s.prompts} prompts · {s.messages} replies · {s.subagents} subagents</dd>
            <dt>Models</dt><dd>{Object.keys(s.models).join(", ")}</dd>
            {got && files("Files written", got.wrote)}
            {got && files("Files read", got.read)}
          </dl>
          <TokenTable t={s.tokens} />
          <PlanFromSession s={s} runs={runs} />
          {mine.length > 0 && <RunList runs={mine} title="Messages to this session" paged />}
          {s.remoteId && (
            <p className="small">
              <a href={remoteUrl(s.remoteId)} target="_blank" rel="noreferrer">Open this session in Remote Control</a>: what you type there shows in the
              open window and counts as you, approvals included. Needs Remote Control on in that window.
            </p>
          )}
          <p className="muted small">
            A message you send here runs in the background and the reply shows in this chat. It waits while the session is in a turn. A session last
            used in the app or a terminal may still be open there, so a message to it waits: use Remote Control instead.
          </p>
        </>}</BarItem>
      </header>
      <Talk key={s.id} label={`Chat of ${s.title}`} items={got ? turnsBefore(got.turns, live) : []} sent={sent} data-session-chat={s.id}
        row={(t) => <ChatTurn key={t.n} t={t} cwd={s.cwd} />}>
        {!got && <p className="muted small">{typeof talk === "string" ? talk : "Reading the chat from the PC"}</p>}
        {/* no log here (another PC, or deleted): what the synced record holds of it */}
        {typeof talk === "string" && <>{s.lastPrompt && <Said text={s.lastPrompt} cwd={s.cwd} />}{s.lastReply && <div className="talk-reply"><Md text={s.lastReply} cwd={s.cwd} /></div>}</>}
        {here.map((r) => (
          <div key={r.id} className="talk-in" data-chat-run={r.id}>
            <Said text={r.ownerText ?? r.prompt ?? ""} cwd={s.cwd} note={r.status === "running" ? "" : r.status === "waiting" ? "waits for its turn" : r.status} />
            {(r.status === "running" || r.status === "stopping") && <div className="talk-reply"><LiveText run={r.id} cwd={s.cwd} /></div>}
          </div>
        ))}
        {stuck && <RunList runs={[stuck]} title="Your last message" />}
        {moved && <p className="talk-moved small">Your message went on in a fresh session with a handoff. <button className="link" onClick={() => onOpen(moved.sessionId!)}>Open it</button></p>}
        {asks.map((i) => ( // a question or an approval stops the session, so it is open; a result to review is one line until you open it
          <details key={i.id} className="talk-ask" open={i.kind === "question" || i.kind === "approval"}
            onToggle={(e) => e.currentTarget.open && e.currentTarget.scrollIntoView({ block: "nearest" })}>
            <summary><KindTag item={i} />{i.title}</summary>
            {card(i)}
          </details>
        ))}
      </Talk>
      <Composer key={"box " + s.id} s={s} live={live} check={runs.find((r) => r.action === "check" && r.sessionId === s.id)} onSent={() => setSent((n) => n + 1)} />
    </article>
  );
}
