import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { runName } from "../web/src/chatTurns";
import type { Run } from "../web/src/data";

// the page's modules read the address and the browser when they load
let RunPanes: typeof import("../web/src/RunPanes").RunPanes;
beforeAll(async () => {
  vi.stubGlobal("window", Object.assign(new EventTarget(), { location: { search: "", pathname: "/" } }));
  ({ RunPanes } = await import("../web/src/RunPanes"));
});

const run = (id: string, status: string, at: string, more: Partial<Run> = {}) =>
  ({ id, action: "message", status, machine: "pc", prompt: `task ${id}`, createdAt: at, ...more }) as Run;
const draw = (runs: Run[], known = true) => renderToStaticMarkup(h(RunPanes, { runs, known, onOpen: () => undefined }));
const ids = (html: string) => [...html.matchAll(/role="presentation"[^>]* data-sec="run\.([^"]+)"/g)].map((m) => m[1]);

describe("the runs in one list", () => {
  const html = () => draw([run("old", "done", "2026-12-01T00:00:00Z"), run("live", "running", "2026-12-02T00:00:00Z"), run("new", "failed", "2026-12-03T00:00:00Z"),
    run("check", "done", "2026-12-04T00:00:00Z", { action: "check" as Run["action"] })]);
  it("has what runs now first, then the newest, and no commands that are not runs", () => {
    expect(ids(html())).toEqual(["live", "new", "old"]);
    expect(html()).toContain("Going now (1)");
  });
  it("opens on the first one", () => {
    expect(/<button[^>]*aria-selected="true"[^>]*>.*?<\/button>/.exec(html())![0]).toContain("task live");
  });
  it("does not say none before the runs are read", () => {
    expect(draw([], false)).toContain("Loading");
    expect(draw([])).toContain("No runs yet");
  });
});

describe("runName", () => {
  it("is the first line of your words, without the bridge's blocks and the markdown marks", () => {
    expect(runName("<run-scope>\nonly s1\n</run-scope>\n\n> **s1 · Write it**\n> more")).toBe("s1 · Write it");
    expect(runName("fix `a.ts`\nnow")).toBe("fix a.ts");
    expect(runName("Work on step s1: Write a.py. The step: Create a.py. Its check: it runs.")).toBe("s1 · Write a.py");
    expect(runName()).toBe("");
  });
});
