import { describe, expect, it } from "vitest";
import { withNow } from "../web/src/Talk";

const at = (s: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, s)).toISOString();
const turn = (n: number, s: number, prompt: string, text = "done") => ({ n, at: at(s), prompt, text });
const run = (x: object) => ({ id: "r1", action: "message", status: "running", prompt: "go on", ...x }) as Parameters<typeof withNow>[1];

describe("withNow: the chat with the run that goes on now", () => {
  it("keeps the turns as they are when nothing runs", () => {
    const turns = [turn(1, 0, "go on")];
    expect(withNow(turns)).toEqual({ turns, ask: "" });
  });
  it("shows a waiting message after the talk, also when the same words were sent before", () => {
    const turns = [turn(1, 0, "go on")];
    expect(withNow(turns, run({ status: "waiting" }))).toEqual({ turns, ask: "go on" });
  });
  it("shows a started message until the log has its turn", () => {
    const turns = [turn(1, 0, "go on")];
    expect(withNow(turns, run({ startedAt: at(60) })).ask).toBe("go on");
  });
  it("draws the running turn once, and leaves its half-written reply to the live text", () => {
    const got = withNow([turn(1, 0, "go on"), turn(2, 61, "go on", "half")], run({ startedAt: at(60) }));
    expect(got).toEqual({ turns: [turn(1, 0, "go on"), turn(2, 61, "go on", "")], ask: "" });
  });
  it("does not show a start's prompt as your words", () => {
    expect(withNow([], run({ action: "start", startedAt: at(60) })).ask).toBe("");
  });
});
