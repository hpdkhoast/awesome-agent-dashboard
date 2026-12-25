// A chat, one look everywhere: a step's replies (StepChain.tsx), a session (SessionChat.tsx), a personal task
// (PersonalHome.tsx). Your message is a bubble on the right, the reply plain text on the left, its work one line to open.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { bridgePostAny } from "./bridge";
import { Clamp } from "./Clamp";
import { Md } from "./Markdown";
import { dt } from "./fmt";
import { ownWords, workedFor } from "./chatTurns";
import type { Thread, ThreadTurn } from "./personal";


// The box opens on the newest reply and stays with it while texts load, until you scroll up to read. sent: a new value
// brings it back to the end (you sent a message). page: the newest rows, that many more on a press. children: what comes after the last turn (a run going now, a question).
export function Talk<T>({ items, row, label, sent, page = 10, children, ...data }: {
  items: T[]; row: (x: T, i: number, shown: T[]) => ReactNode; label: string; sent?: unknown; page?: number; children?: ReactNode; [data: `data-${string}`]: string | number | undefined;
}) {
  const [most, setMost] = useState(page);
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), stay = useRef(true), was = useRef(0);
  const end = () => { if (stay.current && box.current) box.current.scrollTop = box.current.scrollHeight; };
  useLayoutEffect(() => {
    if (!inner.current || !box.current) return;
    const ro = new ResizeObserver(end);
    ro.observe(inner.current);
    ro.observe(box.current); // the message box under it grows as you type
    return () => ro.disconnect();
  }, []);
  useEffect(() => { stay.current = true; end(); }, [sent]);
  const look = () => {
    const el = box.current!;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 40) stay.current = true;
    else if (el.scrollTop < was.current) stay.current = false;
    was.current = el.scrollTop;
  };
  const shown = items.slice(-most);
  return (
    // a Tab stop, so the arrow and Page keys scroll it
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className="talk" ref={box} tabIndex={0} role="region" aria-label={label} onScroll={look} {...data}
      onClickCapture={(e) => { if ((e.target as Element).closest("summary")) stay.current = false; /* what you open stays where it is */ }}>
      <div className="talk-in" ref={inner}>
        {items.length > most && (
          <button className="chip talk-more" onClick={() => { stay.current = false; setMost(most + page); }}>Show {Math.min(page, items.length - most)} earlier of {items.length}</button>
        )}
        {shown.map(row)}
        {children}
      </div>
    </div>
  );
}

/** Your message: your own words; what the bridge added to them opens on a press. */
export function Said({ text, cwd, note }: { text: string; cwd: string; note?: ReactNode }) {
  const { own, added } = ownWords(text);
  return (
    <div className="talk-you">
      {note && <span className="talk-note">{note}</span>}
      <Clamp lines={8}><Md text={own} cwd={cwd} /></Clamp>
      {added && <details className="talk-work"><summary>Context the bridge added</summary><pre>{added}</pre></details>}
    </div>
  );
}

const fileLink = (p: string) => `[${p.split(/[\\/]/).at(-1)}](<${p}>)`;

export function ChatTurn({ t, cwd }: { t: ThreadTurn; cwd: string }) {
  const [copied, setCopied] = useState("");
  const steps = t.steps ?? [], calls = steps.filter((x) => x.tool).length, took = workedFor(t);
  const wrote = [...new Set(steps.filter((x) => x.wrote).map((x) => x.what))];
  return (
    <>
      <Said text={t.prompt} cwd={cwd} />
      <div className="talk-reply" data-turn={t.n}>
        {steps.length > 0 && (
          <details className="talk-work">
            <summary>{took ? `Worked for ${took}` : "Worked"} · {calls} tool {calls === 1 ? "call" : "calls"}</summary>
            <ol>{steps.map((x, i) => <li key={i}>{x.tool ? <><b>{x.tool.replace(/^mcp__.*__/, "")}</b> <span>{x.what}</span></> : <Md text={x.what} cwd={cwd} />}</li>)}</ol>
          </details>
        )}
        {t.text ? <Md text={t.text} cwd={cwd} /> : <p className="muted small">No reply in words.</p>}
        {wrote.length > 0 && <p className="talk-files small">{wrote.length} changed {wrote.length === 1 ? "file" : "files"}: <Md line text={wrote.map(fileLink).join(", ")} cwd={cwd} /></p>}
        <p className="talk-note">
          {t.at && dt(t.at)}
          {t.text && <button className="link" onClick={() => navigator.clipboard?.writeText(t.text).then(() => setCopied("Copied"), () => setCopied("Could not copy"))}>{copied || "Copy"}</button>}
        </p>
      </div>
    </>
  );
}

// A session's whole talk, read from its log on the PC and never stored. shape: read again when it changes; the talk shown
// stays until the new one is here. A text is why there is none.
export function useTalk(sessionId: string, shape: string, given?: Thread): Thread | string | null {
  const [got, setGot] = useState<Thread | string | null>(given ?? null);
  useEffect(() => {
    if (given) return setGot(given);
    if (!sessionId) return setGot("This task has no session yet: its first turn is starting.");
    let on = true;
    bridgePostAny<Thread>("/text", { thread: sessionId }).then((r) => on && setGot(r.answer), (e) => on && setGot((was) => (was && typeof was === "object" ? was : String(e.message ?? e))));
    return () => { on = false; };
  }, [sessionId, shape]);
  return got;
}
