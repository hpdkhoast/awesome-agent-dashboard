import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ownWords, turnsBefore, workedFor } from "../web/src/chatTurns";
import { ChatTurn } from "../web/src/Talk";
import type { Run } from "../web/src/data";

const at = (s: number) => new Date(Date.UTC(2026, 11, 25, 1, 0, s)).toISOString();

describe("a session as a chat", () => {
  it("takes the bridge's blocks off your words, and keeps a message that is only blocks", () => {
    expect(ownWords("<run-scope>\nonly s2\n</run-scope>\n\nhello\n\n<project-map>\nkai\n</project-map>")).toEqual({
      own: "hello", added: "<run-scope>\nonly s2\n</run-scope>\n\n<project-map>\nkai\n</project-map>" });
    expect(ownWords("<run-scope>x</run-scope>")).toEqual({ own: "<run-scope>x</run-scope>", added: "" });
    expect(ownWords("a <b>word</b>")).toEqual({ own: "a <b>word</b>", added: "" });
  });
  it("says how long a turn worked, and nothing when the bridge did not send it", () => {
    expect([14, 134, 3780].map((s) => workedFor({ from: at(0), at: at(s) }))).toEqual(["14s", "2m 14s", "1h 3m"]);
    expect(workedFor({ at: at(5) })).toBe("");
  });
  it("leaves out only the turn of the run that is drawn live", () => {
    const turns = [0, 60].map((s, i) => ({ n: i + 1, from: at(s), at: at(s + 9), prompt: "p", text: "t" }));
    expect(turnsBefore(turns, { startedAt: at(59) } as Run)).toHaveLength(1);
    expect(turnsBefore(turns, { startedAt: at(100) } as Run)).toHaveLength(2);
    expect(turnsBefore(turns)).toHaveLength(2);
  });
  it("draws the message, the work folded, the reply and the changed files once each", () => {
    const out = renderToStaticMarkup(h(ChatTurn, { cwd: "/w", t: { n: 1, from: at(0), at: at(14), prompt: "fix it", text: "Fixed.",
      steps: [{ tool: "mcp__x__plan_get", what: "" }, { tool: "Edit", what: "/w/a.py", wrote: true }, { tool: "Edit", what: "/w/a.py", wrote: true }] } }));
    expect(out).toContain("Worked for 14s · 3 tool calls");
    expect(out).toContain("<b>plan_get</b>");
    expect(out).toMatch(/1 changed file: .*a\.py/);
    expect(out).not.toContain("<details open");
  });
});
