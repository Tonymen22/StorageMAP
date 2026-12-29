// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { MockStorageProvider } from "../providers/mock";

import { analyze } from "../engine/analyze";
import { growth, intelligence } from "../engine/intelligence";
import type { Reply } from "../workers/protocol";

let root: Root;
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: (entries: unknown[]) => void) {}
      observe() {
        this.callback([{ contentRect: { width: 720, height: 460 } }]);
      }
      disconnect() {}
    },
  );
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById("root")!);
  const snapshot = await new MockStorageProvider().snapshot();
  act(() => root.render(createElement(App, { snapshot })));
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});
const get = (selector: string) =>
  document.querySelector<HTMLElement>(selector)!;
const click = (selector: string) => act(() => get(selector).click());
function set(label: string, value: string) {
  const el = get('[aria-label="' + label + '"]');
  act(() => {
    const prototype =
      el instanceof HTMLInputElement
        ? HTMLInputElement.prototype
        : HTMLSelectElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
function key(el: HTMLElement, key: string) {
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}
it("retains folder and filters across map, list and category ring", () => {
  expect(get(".demo").textContent).toContain("Demo Mode");
  const tile = get('.tile[aria-label*="Games"]');
  act(() => tile.focus());
  expect(get('[role="tooltip"]').textContent).toContain("78.2 GB");
  key(tile, "Escape");
  expect(get('[role="tooltip"]')).toBeNull();
  click('.tile[aria-label*="Games"]');
  set("Category", "Games");
  set("Extension", "pak");
  click(".modes button:nth-child(2)");
  expect(get(".scroll").textContent).toContain("Orbit Worlds.pak");
  click(".modes button:last-child");
  expect(get(".ring").textContent).toContain("78.2 GB");
  click(".modes button:first-child");
  expect(get(".crumbs [aria-current]").textContent).toBe("Games");
  expect(document.querySelectorAll(".tile")).toHaveLength(25);
  click(".crumbs button:nth-child(2)");
  expect(get(".crumbs [aria-current]").textContent).toContain("Local Disk");
});
it("finds Unicode, reports empty matches and reveals a zero-byte file", () => {
  key(document.body, "/");
  const input = get("input");
  expect(document.activeElement).toBe(input);
  set("Search files and folders", "no match");
  expect(get(".empty").textContent).toContain("No results");
  set("Search files and folders", "日本語");
  expect(get(".empty").textContent).toContain("No positive");
  click(".empty button");
  click(".row[data-index]");
  expect(get("dd").textContent).toBe("C:\\Users\\Demo\\Documents\\");
  click(".file-info button");
  expect(get(".crumbs [aria-current]").textContent).toBe("Documents");
  expect(get(".row[aria-pressed=true]").textContent).toContain("日本語");
});
it("windows large lists and supports keyboard access and ordering", () => {
  click(".app>aside nav button:nth-child(3)");
  expect(
    document.querySelectorAll('[role="listitem"]').length,
  ).toBeLessThanOrEqual(40);
  key(get(".row[data-index]"), "End");
  expect(document.activeElement?.textContent).toContain("0 B");
  set("Sort by", "Size ↑");
  expect(get(".row[data-index]").textContent).toContain("0 B");
  set("Sort by", "Modified ↓");
  expect(get(".row[data-index]").textContent).toContain("2025-03-31");
  set("Sort by", "Modified ↑");
  expect(get(".row[data-index]").textContent).toContain("2023-03-13");
});
it("resets the scope on a drive switch and keeps the theme in session", () => {
  click('.tile[aria-label*="Games"]');
  click(".theme");
  click(".app>aside .drives button:last-child");
  expect(get(".app").classList.contains("dark")).toBe(true);
  expect(get(".crumbs [aria-current]").textContent).toContain("USB Drive");
  expect(get(".status").textContent).toContain("20 GB");
  expect(get('.tile[aria-label*="Games"]')).toBeNull();
});

class TestWorker {
  static last: TestWorker;
  constructor() {
    TestWorker.last = this;
  }
  terminate = vi.fn();
  postMessage = vi.fn();
  onmessage?: (e: { data: Reply }) => void;
  onerror?: () => void;
  send(data: Reply) {
    act(() => this.onmessage?.({ data }));
  }
}
async function complete() {
  const snapshot = await new MockStorageProvider().snapshot();
  const a = analyze(snapshot.drives[0]);
  TestWorker.last.send({
    stage: "Complete",
    report: intelligence(a, snapshot.capturedAt),
    changes: growth(a, a),
  });
}
it("terminates cancelled jobs, drops stale messages and can retry errors", async () => {
  vi.stubGlobal("Worker", TestWorker);
  click(".app>aside .analysis-nav button");
  const first = TestWorker.last;
  expect(first.postMessage).toHaveBeenCalledWith({
    kind: "demo",
    letter: "C",
    date: "2025-04-01T00:00:00Z",
  });
  first.send({ stage: "Processing", percent: 45 });
  expect(get("progress").getAttribute("value")).toBe("45");
  click(".empty button");
  expect(first.terminate).toHaveBeenCalled();
  first.send({ stage: "Processing", percent: 70 });
  expect(get(".empty").textContent).toContain("Cancelled");
  click(".empty button");
  act(() => TestWorker.last.onerror?.());
  expect(get(".empty").textContent).toContain("Analysis unavailable");
  click(".empty button");
  await complete();
  click("button.finding");
  expect(document.querySelectorAll(".row[data-index]")).toHaveLength(7);
  expect(get(".status").textContent).toContain("Duplicate files");
  click(".modes button:nth-child(3)");
  expect(document.querySelectorAll(".sun path")).toHaveLength(7);
  click(".status button");
  expect(get(".status").textContent).not.toContain("Duplicate files");
});
it("uses the same selection and breadcrumbs for radial and rectangular maps", () => {
  click(".modes button:nth-child(3)");
  key(get('.sun path[aria-label*="Games"]'), "Enter");
  expect(get(".crumbs [aria-current]").textContent).toBe("Games");
  set("Extension", "pak");
  key(get(".sun path"), " ");
  click(".modes button:first-child");
  expect(get(".tile[aria-pressed=true]")).toBeTruthy();
  expect(get(".file-info").textContent).toContain("Orbit Worlds.pak");
});
it("warns for every copy, shows the selected size and reveals a file", async () => {
  vi.stubGlobal("Worker", TestWorker);
  click(".app>aside .analysis-nav button:nth-of-type(2)");
  await complete();
  click(".duplicate input");
  expect(get(".selection-bar").textContent).toContain("1 selected · 1.8 GB");
  expect(get('[role="alert"]')).toBeNull();
  click(".duplicate + .duplicate input");
  expect(get('[role="alert"]').textContent).toContain("All copies");
  click(".duplicate button");
  expect(get(".file-info").textContent).toContain("Coastline");
});
it("navigates from unknown modification dates to the exact file set", async () => {
  vi.stubGlobal("Worker", TestWorker);
  click(".app>aside .analysis-nav button:nth-of-type(3)");
  await complete();
  click("button.band:last-of-type");
  expect(get(".status").textContent).toContain("Unknown date");
  expect(get(".scroll").textContent).toContain("Portrait.jpg");
});
