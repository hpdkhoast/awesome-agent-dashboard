import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { looksChanged, OnBox } from "../web/src/boxLook";

it("a list row names its machine only when there are two or more, by the owner's shown name", () => {
  vi.stubGlobal("window", new EventTarget());
  const row = (name?: string) => renderToStaticMarkup(h(OnBox, { name }));
  looksChanged([{ name: "pc-1" }]);
  expect(row("pc-1")).toBe("");
  looksChanged([{ name: "pc-1", label: "Laptop" }, { name: "pc-2" }]);
  expect(row("pc-1")).toMatch(/^ · <span class="box-tag" data-box="pc-1".*Laptop<\/span>$/);
  expect(row("old-pc")).toContain("old-pc");
  expect(row(undefined)).toBe("");
  vi.unstubAllGlobals();
});
