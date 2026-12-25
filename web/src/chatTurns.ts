// What a chat shows of a session's log (Talk.tsx), pure so the test reads it without the page.
import type { Run } from "./data";
import type { ThreadTurn } from "./personal";

// the blocks the bridge puts around a message (bridge planfrom.py, records.py, titles.py _BLOCKS): context, not your words
const ADDED = /<(beside-turn|run-scope|kb-records|project-map|system-reminder)>[\s\S]*?<\/\1>/g;
export function ownWords(prompt: string): { own: string; added: string } {
  const own = prompt.replace(ADDED, "").trim();
  return own ? { own, added: (prompt.match(ADDED) ?? []).join("\n\n") } : { own: prompt, added: "" };
}

/** a run's name in a list: the first line of your words without its markdown marks; a step's run by its step */
export const runName = (prompt = "") => (ownWords(prompt).own.split("\n").map((l) => l.replace(/^[\s>#*-]+|\*\*|`/g, "").trim()).find(Boolean) ?? "")
  .replace(/^Work on step (\S+): (.+?)\. The step: .*/, "$1 · $2").slice(0, 120);

/** how long a turn worked: "14s", "2m 14s", "1h 3m" */
export function workedFor(t: Pick<ThreadTurn, "from" | "at">): string {
  const s = t.from ? Math.round((Date.parse(t.at) - Date.parse(t.from)) / 1000) : NaN;
  if (!(s > 0)) return "";
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

// The turns to draw while a run goes: the run is drawn live at the end, so its own turn, half written in the log, is not.
export function turnsBefore(turns: ThreadTurn[], live?: Run): ThreadTurn[] {
  const last = turns.at(-1);
  return live?.startedAt && last?.from && Date.parse(last.from) >= Date.parse(live.startedAt) - 2000 ? turns.slice(0, -1) : turns;
}
