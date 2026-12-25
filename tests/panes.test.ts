import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { nextTab } from "../web/src/a11y";
import { Panes, setPick } from "../web/src/Panes";
import { Section } from "../web/src/Section";

const sec = (id: string) => h(Section, { key: id, id, title: id, children: "body of " + id });

describe("a list with a panel", () => {
  const html = renderToStaticMarkup(h(Panes, { id: "t", label: "Parts", start: "b", children: ["a", "b", "c"].map(sec) }));
  it("has one Tab stop in the list: the picked tab, named by its panel", () => {
    const tabs = [...html.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map((m) => m[0]);
    expect(tabs.map((t) => /aria-selected="true"/.test(t))).toEqual([false, true, false]);
    expect(tabs.map((t) => /tabindex="0"/.test(t))).toEqual([false, true, false]);
    const id = /id="([^"]+)"/.exec(tabs[1])![1], panel = /<div class="pane-body"[^>]*>/.exec(html)![0];
    expect(panel).toContain(`aria-labelledby="${id}"`);
    expect(panel).toContain(`id="${/aria-controls="([^"]+)"/.exec(tabs[1])![1]}"`);
  });
  it("opens on the pick set from outside (the top bar, the running list) before it was drawn", () => {
    setPick("t2", "c", true);
    const out = renderToStaticMarkup(h(Panes, { id: "t2", label: "Parts", start: "a", children: ["a", "b", "c"].map(sec) }));
    expect(out).toMatch(/data-sec="c"[^>]*><\/div><\/div>$/);
  });
  it("goes back to the start when the picked one is gone", () => {
    setPick("t3", "gone");
    const out = renderToStaticMarkup(h(Panes, { id: "t3", label: "Parts", start: "a", among: ["a", "b"], children: ["a", "b"].map(sec) }));
    expect(out).toMatch(/data-sec="a"[^>]*><\/div><\/div>$/);
  });
  it("moves with the arrows, round at both ends, and Home and End; any other key is not its own", () => {
    expect(["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End", "Enter"].map((k) => nextTab(k, 2, 3))).toEqual([0, 0, 1, 1, 0, 2, null]);
    expect(nextTab("ArrowUp", 0, 3)).toBe(2);
    expect(nextTab("ArrowDown", -1, 3)).toBeNull();
  });
});
