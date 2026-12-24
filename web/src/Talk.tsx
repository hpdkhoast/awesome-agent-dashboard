// A session's talk as a chat: your asks on the right, Claude's replies on the left, what runs now at the end. The Sessions
// tab and a Personal task's thread both draw it. The words are read from the PC (bridge texts.py thread), never stored.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import "./chat.css";
import { bridgePostAny } from "./bridge";
import type { Run } from "./data";
import { CopyButton } from "./ApprovalCall";
import { Clamp } from "./Clamp";
import { LiveText, Typing } from "./FileView";
import { Md } from "./Markdown";
import { ago, dt } from "./fmt";
import type { Thread, ThreadTurn } from "./personal";

// moved: anything that changes when the talk goes on (its newest run, its last time): the talk is then read again
export function useTalk(sessionId: string, moved: string, given?: Thread): Thread | string | null {
  const [got, setGot] = useState<Thread | string | null>(null);
  useEffect(() => {
    if (given) return setGot(given);
    if (!sessionId) return setGot("This task has no session yet: its first turn is starting.");
    let on = true;
    bridgePostAny<Thread>("/text", { thread: sessionId }).then((r) => on && setGot(r.answer), (e) => on && setGot(String(e.message ?? e)));
    return () => { on = false; };
  }, [sessionId, moved]);
  return got;
}

type Now = Pick<Run, "id" | "action" | "status" | "prompt" | "startedAt" | "waitReason">;

/** The turns to draw with the run that goes on now. Until its run starts, a message is not in the log: it is drawn as the
 *  ask on its way. From then on the last turn is this run's, and its half-written reply gives way to the live text. */
export function withNow(turns: ThreadTurn[], now?: Now): { turns: ThreadTurn[]; ask: string } {
  const last = turns.at(-1);
  if (now?.startedAt && last && Date.parse(last.at) >= Date.parse(now.startedAt) - 2000) return { turns: [...turns.slice(0, -1), { ...last, text: "" }], ask: "" };
  // the prompt of a start holds the bridge's own words too: only a message is shown as your ask
  return { turns, ask: now?.action === "message" ? now.prompt?.trim() ?? "" : "" };
}

export const Spark = () => (
  <span className="tk-av" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z" /></svg></span>
);

const Mine = ({ text, cwd, note }: { text: string; cwd: string; note?: string }) => (
  <div className="tk-you"><span className="sr-only">You: </span><Clamp lines={6}><Md text={text} cwd={cwd} /></Clamp>{note && <span className="tk-note">{note}</span>}</div>
);
const Claude = ({ children }: { children: ReactNode }) => (
  <div className="tk-claude"><Spark /><div className="tk-body"><span className="sr-only">Claude: </span>{children}</div></div>
);

const PAGE = 20; // a long session has hundreds of turns: the newest first, the rest on a press
const wait = (r: Now) => `${r.status === "new" ? "sent" : r.status}${r.waitReason ? ` (${r.waitReason})` : ""}`;
// now: the run that goes on; queue: messages sent while it goes on, which wait for their turn
export function Talk({ thread, now, queue = [], cwd, fallback }: { thread: Thread | string | null; now?: Now; queue?: Now[]; cwd: string; fallback?: ReactNode }) {
  const [most, setMost] = useState(PAGE);
  const all = typeof thread === "object" && thread ? thread.turns : [];
  const { turns, ask } = withNow(all, now);
  const shown = turns.slice(-most);
  const going = now?.status === "running" || now?.status === "stopping";
  return (
    <div className="tk" data-mark="talk">
      {thread === null && <Claude><Typing label="Reading the talk from the PC" /></Claude>}
      {typeof thread === "string" && <>{fallback}<p className="muted small tk-said">{thread}</p></>}
      {turns.length > most && <button className="chip tk-more" onClick={() => setMost(most + PAGE)}>Show {Math.min(PAGE, turns.length - most)} earlier</button>}
      {shown.map((x, i) => (
        <div key={x.n} className="tk-turn">
          <Mine text={x.prompt} cwd={cwd} />
          {x.text && (
            <Claude>
              {i === shown.length - 1 ? <Md text={x.text} cwd={cwd} /> : <Clamp lines={12}><Md text={x.text} cwd={cwd} /></Clamp>}
              <div className="tk-foot"><CopyButton text={x.text} what="the reply" />{x.at && <span className="tk-note" title={dt(x.at)}>{ago(x.at)}</span>}</div>
            </Claude>
          )}
        </div>
      ))}
      {ask && <Mine text={ask} cwd={cwd} note={going ? undefined : wait(now!)} />}
      {going && <Claude><LiveText run={now!.id} cwd={cwd} /></Claude>}
      {queue.map((r) => <Mine key={r.id} text={r.prompt ?? ""} cwd={cwd} note={wait(r)} />)}
    </div>
  );
}

/** The talk's own scroll box: it opens on the newest words and stays with them, until you scroll up to read. */
export function TalkScroll({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const stay = useRef(true), was = useRef(0);
  const [away, setAway] = useState(false);
  const end = (behavior: ScrollBehavior = "auto") => box.current?.scrollTo({ top: box.current.scrollHeight, behavior });
  useLayoutEffect(() => {
    if (!inner.current) return;
    const ro = new ResizeObserver(() => { if (stay.current) end(); }); // a reply, a picture or live text made it taller
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  const look = () => {
    const el = box.current!;
    // only a scroll up lets go: words that arrive between a scroll and its event also leave the end out of sight
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (near) stay.current = true;
    else if (el.scrollTop < was.current) stay.current = false;
    was.current = el.scrollTop;
    setAway(!stay.current);
  };
  return (
    <div className="tk-wrap">
      {/* the box takes the focus, so the arrow and Page keys scroll it */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div ref={box} className="tk-scroll" tabIndex={0} role="region" aria-label="Conversation" onScroll={look}><div ref={inner}>{children}</div></div>
      {away && <button className="chip tk-latest" onClick={() => end("smooth")}>↓ Latest</button>}
    </div>
  );
}
