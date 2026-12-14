/** Open any `[data-diagram]` figure in a full-screen canvas: click it, or its expand button. */
export function installDiagramZoom() {
  if (document.documentElement.dataset.diagramZoomInstalled) return;
  document.documentElement.dataset.diagramZoomInstalled = "true";
  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    const figure = target.closest<HTMLElement>("[data-diagram]");
    // Links inside a diagram (Mermaid `click` directives) keep working.
    if (!figure || target.closest("a")) return;
    const svg = figure.querySelector<SVGSVGElement>(
      "svg.mermaid-diagram, blume-mermaid svg:not([aria-hidden])",
    );
    if (!svg) return;
    openDiagram(svg, figure.querySelector<HTMLElement>("[data-expand-diagram]") ?? figure);
  });
}

const MIN_SCALE = 0.1;
const MAX_SCALE = 8;

function icon(path: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [name, value] of Object.entries({
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.75",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  }))
    svg.setAttribute(name, value);
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

/** Clone with unique IDs so markers and CSS keep pointing at the copy, not the inline original. */
function cloneDiagram(source: SVGSVGElement) {
  const svg = source.cloneNode(true) as SVGSVGElement;
  const elements = [svg, ...svg.querySelectorAll<SVGElement>("*")];
  const ids = [...new Set(elements.map((element) => element.id).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const prefix = `expanded-${crypto.randomUUID()}-`;
  // One pass, so a short id can't match inside an already-prefixed reference.
  const pattern = ids.length ? new RegExp(`#(${ids.join("|")})(?![\\w-])`, "g") : undefined;
  const rewrite = (value: string) => (pattern ? value.replace(pattern, `#${prefix}$1`) : value);
  for (const element of elements) {
    for (const attribute of [...element.attributes]) {
      if (attribute.name === "id") element.id = `${prefix}${attribute.value}`;
      else element.setAttribute(attribute.name, rewrite(attribute.value));
    }
    if (element.tagName.toLowerCase() === "style")
      element.textContent = rewrite(element.textContent ?? "");
  }
  return svg;
}

function openDiagram(source: SVGSVGElement, trigger: HTMLElement) {
  const dialog = document.createElement("dialog");
  dialog.className = "diagram-dialog";
  dialog.setAttribute("aria-label", "Expanded diagram");
  const toolbar = document.createElement("div");
  toolbar.className = "diagram-toolbar";
  const viewport = document.createElement("div");
  viewport.className = "diagram-viewport";
  viewport.tabIndex = 0;
  viewport.setAttribute(
    "aria-label",
    "Diagram. Drag or use arrow keys to pan, scroll or plus and minus to zoom.",
  );
  const svg = cloneDiagram(source);
  const box = source.viewBox.baseVal;
  const width = box?.width || source.getBoundingClientRect().width;
  const height = box?.height || source.getBoundingClientRect().height;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  viewport.append(svg);

  const status = document.createElement("output");
  status.setAttribute("aria-live", "polite");
  let scale = 1;
  let x = 0;
  let y = 0;
  const apply = () => {
    // Resize rather than CSS-scale so the browser redraws the vectors sharp at every zoom.
    svg.style.width = `${width * scale}px`;
    svg.style.height = `${height * scale}px`;
    svg.style.transform = `translate(${x}px, ${y}px)`;
    status.textContent = `${Math.round(scale * 100)}%`;
  };
  /** Zoom to `next`, keeping the viewport point (px, py) fixed under the cursor. */
  const zoomAt = (next: number, px = viewport.clientWidth / 2, py = viewport.clientHeight / 2) => {
    const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, next));
    x = px - ((px - x) * clamped) / scale;
    y = py - ((py - y) * clamped) / scale;
    scale = clamped;
    apply();
  };
  const fit = () => {
    const padding = 32;
    scale = Math.max(
      MIN_SCALE,
      Math.min(
        2,
        (viewport.clientWidth - padding) / width,
        (viewport.clientHeight - padding) / height,
      ),
    );
    x = (viewport.clientWidth - width * scale) / 2;
    y = (viewport.clientHeight - height * scale) / 2;
    apply();
  };

  const control = (label: string, path: string, action: () => void) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.append(icon(path));
    button.addEventListener("click", action);
    toolbar.append(button);
    return button;
  };
  control("Zoom out", "M5 12h14", () => zoomAt(scale / 1.25));
  control("Zoom in", "M5 12h14 M12 5v14", () => zoomAt(scale * 1.25));
  toolbar.append(status);
  control("Fit to screen", "M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5", fit);
  const hint = document.createElement("span");
  hint.className = "diagram-hint";
  hint.textContent = "Drag to move · scroll to zoom";
  toolbar.append(hint);
  control("Close diagram", "M6 6l12 12 M18 6 6 18", () => dialog.close()).className =
    "diagram-close";

  // Pointer panning, plus pinch-zoom when two touches are down.
  const pointers = new Map<number, { x: number; y: number }>();
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  viewport.addEventListener("pointerdown", (event) => {
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  viewport.addEventListener("pointermove", (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? spread() : undefined;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (before) {
      const after = spread();
      const rect = viewport.getBoundingClientRect();
      x += after.x - before.x;
      y += after.y - before.y;
      zoomAt((scale * after.distance) / before.distance, after.x - rect.left, after.y - rect.top);
    } else {
      x += event.clientX - last.x;
      y += event.clientY - last.y;
      apply();
    }
  });
  const release = (event: PointerEvent) => pointers.delete(event.pointerId);
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      // Trackpad pinch arrives as ctrl+wheel with small deltas; mouse wheels send large ones.
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      zoomAt(
        scale * Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.002)),
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
    },
    { passive: false },
  );
  viewport.addEventListener("keydown", (event) => {
    const step = 48;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => ((x += step), apply()),
      ArrowRight: () => ((x -= step), apply()),
      ArrowUp: () => ((y += step), apply()),
      ArrowDown: () => ((y -= step), apply()),
      "+": () => zoomAt(scale * 1.25),
      "=": () => zoomAt(scale * 1.25),
      "-": () => zoomAt(scale / 1.25),
      "0": fit,
    };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });
  // A click on the backdrop (outside the dialog box) closes it.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.append(toolbar, viewport);
  document.body.append(dialog);
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  const closeOnSwap = () => dialog.close();
  document.addEventListener("astro:before-swap", closeOnSwap, { once: true });
  dialog.addEventListener(
    "close",
    () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("astro:before-swap", closeOnSwap);
      dialog.remove();
      trigger.focus();
    },
    { once: true },
  );
  dialog.showModal();
  viewport.focus();
  fit();
}
