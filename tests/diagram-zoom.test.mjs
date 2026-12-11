import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
import { JSDOM } from "jsdom";
import { renderMermaidDiagrams } from "../components/mermaid-diagrams.ts";

const source = await readFile(new URL("../components/diagram-zoom.ts", import.meta.url), "utf8");
const { code } = await transform(`${source}\ninstallDiagramZoom();`, {
  loader: "ts",
  format: "iife",
});

const page = (body) =>
  `<blume-mermaid class="not-prose [&amp;>div]:w-full" data-source="${body}"></blume-mermaid>`;

test("supported diagrams render to inline SVG inside an expandable figure", () => {
  const html = renderMermaidDiagrams(page("graph LR\n  A[&quot;Order &amp; pay&quot;] --&gt; B"));
  assert.match(
    html,
    /^<figure class="not-prose diagram" data-diagram><button[^>]+data-expand-diagram/,
  );
  assert.match(html, /<svg class="mermaid-diagram" role="img"/);
  assert.match(html, /Order &amp; pay/);
  assert.doesNotMatch(html, /blume-mermaid|@import|style="--bg/);
});

test("unsupported diagram types keep Blume's client-side element", () => {
  const element = page("architecture-beta\n  service db(database)[DB]");
  assert.equal(renderMermaidDiagrams(element).includes(element), true);
  assert.match(renderMermaidDiagrams(element), /data-diagram/);
});

test("diagrams whose syntax beautiful-mermaid silently skips fall back to the client", () => {
  // Spaced participant names are ignored by beautiful-mermaid, dropping every message.
  const element = page("sequenceDiagram\n  actor Staff User\n  Staff User-&gt;&gt;Saleor: Capture");
  assert.equal(renderMermaidDiagrams(element).includes(element), true);
});

function setup() {
  const svg = renderMermaidDiagrams(page("graph LR\n  A --&gt; B"));
  const dom = new JSDOM(`<p>text</p>${svg}`, { runScripts: "outside-only" });
  const { window } = dom;
  window.HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
    this.dispatchEvent(new window.Event("close"));
  };
  window.HTMLElement.prototype.setPointerCapture = () => {};
  window.crypto.randomUUID ??= () => "uuid";
  window.eval(code);
  const viewport = () => window.document.querySelector(".diagram-viewport");
  Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 800 });
  Object.defineProperty(window.HTMLElement.prototype, "clientHeight", { get: () => 600 });
  return { window, document: window.document, viewport };
}

test("clicking anywhere on the figure opens a canvas; clicks elsewhere do not", () => {
  const { window, document, viewport } = setup();
  try {
    document.querySelector("p").dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.equal(viewport(), null);
    document
      .querySelector("[data-diagram]")
      .dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(document.querySelector(".diagram-dialog").open);
    assert.ok(viewport().querySelector("svg.mermaid-diagram"));
  } finally {
    window.close();
  }
});

test("the canvas pans by dragging and zooms around the cursor", () => {
  const { window, document, viewport } = setup();
  try {
    document.querySelector("[data-expand-diagram]").click();
    const svg = viewport().querySelector("svg");
    const translate = () => svg.style.transform.match(/-?[\d.]+/g).map(Number);
    const [x, y] = translate();
    const pointer = (type, clientX, clientY) =>
      viewport().dispatchEvent(
        new window.PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY }),
      );
    pointer("pointerdown", 100, 100);
    pointer("pointermove", 130, 80);
    pointer("pointerup", 130, 80);
    assert.deepEqual(translate(), [x + 30, y - 20]);

    const zoom = document.querySelector(".diagram-toolbar output");
    const before = parseInt(zoom.textContent);
    viewport().dispatchEvent(
      new window.WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -100 }),
    );
    assert.ok(parseInt(zoom.textContent) > before);
    viewport().dispatchEvent(new window.KeyboardEvent("keydown", { key: "0", bubbles: true }));
    assert.equal(parseInt(zoom.textContent), before);

    document.querySelector(".diagram-close").click();
    assert.equal(document.querySelector(".diagram-dialog"), null);
  } finally {
    window.close();
  }
});
