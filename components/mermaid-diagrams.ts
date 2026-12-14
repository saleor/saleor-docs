import { parseMermaid, renderMermaidSVG } from "beautiful-mermaid";

// Colors come from CSS (SaleorLayout.astro) so diagrams follow light/dark; these only satisfy the renderer.
const theme = { bg: "#fff", fg: "#000", font: "Geist Mono", transparent: true };

// Layout measures text as monospace (patches/beautiful-mermaid@1.1.3.patch), matching Geist Mono.
const themeCss = `
svg.mermaid-diagram text { font-family: var(--font-mono), ui-monospace, monospace; }
svg.mermaid-diagram :is(.node, .actor) text { font-weight: 400; }
svg.mermaid-diagram .edge-label rect { fill: var(--bg); stroke: none; }
/* Lifelines and frames pass behind labels: a halo in the surface color keeps text readable. */
svg.mermaid-diagram :is(.message, .block, .actor) text { paint-order: stroke; stroke: var(--bg); stroke-width: 4px; stroke-linejoin: round; }
/* Block headers sit on their own filled tab, drawn over the lifelines. */
svg.mermaid-diagram .block > text:first-of-type { stroke: none; }
`;

const expandButton = `<button type="button" class="diagram-expand" data-expand-diagram aria-label="Expand diagram" title="Expand diagram"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5 M3 3l6 6 M16 3h5v5 M21 3l-6 6 M21 16v5h-5 M21 21l-6-6 M8 21H3v-5 M3 21l6-6"/></svg></button>`;

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (value: string) =>
  value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, code: string) =>
    code[0] !== "#"
      ? entities[code.toLowerCase()]
      : String.fromCodePoint(
          code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : Number(code.slice(1)),
        ),
  );

// Mermaid syntax words that never appear as text in a diagram.
const KEYWORDS = new Set(
  "participant actor as note left right of over loop alt opt par critical break rect else and end state direction subgraph td tb lr rl bt".split(
    " ",
  ),
);

/**
 * beautiful-mermaid skips lines it can't parse instead of failing (participant names with spaces,
 * `box`, `create`, `autonumber`, ...), which silently drops nodes and messages. Treat a diagram as
 * unsupported when any word of its source is missing from the rendered SVG.
 */
function dropsContent(chart: string, svg: string) {
  const [, ...body] = chart
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("%%"));
  const words = body
    .filter((line) => !/^(classDef|class|style|linkStyle)\s/.test(line))
    .join(" ")
    .replace(/<br\s*\/?>/gi, " ")
    .match(/[\p{L}_][\p{L}\p{N}_]*/gu);
  const text = decode(svg).toLowerCase();
  return (words ?? []).some(
    (word) => !KEYWORDS.has(word.toLowerCase()) && !text.includes(word.toLowerCase()),
  );
}

/** Syntax beautiful-mermaid draws wrongly even though every word survives. */
function drawsWrongly(chart: string) {
  // Class diagrams swap `name: Type` and add arrowheads; `fa:fa-*` icons print as text.
  if (/^\s*classDiagram/m.test(chart) || /\bfa[bsrl]?:fa-/.test(chart)) return true;
  if (!/^\s*(graph|flowchart|stateDiagram)/m.test(chart)) return false;
  const graph = parseMermaid(chart);
  // Several node pairs linked both ways get routed into unreadable parallel bundles.
  const edges = new Set(graph.edges.map((edge) => `${edge.source}>${edge.target}`));
  const twoWay =
    graph.edges.filter((edge) => edges.has(`${edge.target}>${edge.source}`)).length / 2;
  if (twoWay >= 3) return true;
  // Edges to a subgraph turn into phantom nodes instead of linking the groups.
  const groups = new Set<string>();
  const collect = (list: typeof graph.subgraphs) =>
    list.forEach((group) => (groups.add(group.id).add(group.label), collect(group.children)));
  collect(graph.subgraphs);
  return [...graph.nodes.keys()].some((id) => groups.has(id));
}

function renderSvg(chart: string) {
  if (drawsWrongly(chart)) throw new Error("Diagram uses syntax beautiful-mermaid draws wrongly");
  const svg = renderMermaidSVG(chart, theme);
  if (dropsContent(chart, svg)) throw new Error("Diagram uses syntax beautiful-mermaid ignores");
  return (
    svg
      // The SVG's <style> is global once inlined: drop its Google Fonts import (the site ships
      // Geist Mono) and scope its rules to diagrams so they can't leak onto other SVGs.
      .replace(/@import url\([^)]*\);/, "")
      .replace(/text \{ font-family:[^}]*\}/, themeCss)
      .replace(/(\n\s*)svg \{/, "$1svg.mermaid-diagram {")
      .replace(/^<svg ([^>]*?) style="[^"]*"/, '<svg class="mermaid-diagram" role="img" $1')
      // Square nodes and actors get 3px corners; explicitly rounded shapes keep theirs.
      .replace(/ rx="[04]" ry="[04]"/g, ' rx="3" ry="3"')
  );
}

/**
 * Replaces Blume's client-rendered `<blume-mermaid>` elements with SVG rendered at build time by
 * beautiful-mermaid, so no Mermaid JS reaches the browser. Diagrams beautiful-mermaid can't draw
 * faithfully keep the `<blume-mermaid>` element and render on the client as before. Every diagram is
 * wrapped in a `[data-diagram]` figure that diagram-zoom.ts opens in a zoomable canvas.
 */
export function renderMermaidDiagrams(html: string) {
  return html.replace(
    /<blume-mermaid\b(?:"[^"]*"|[^">])*?\sdata-source="([^"]*)"(?:"[^"]*"|[^">])*><\/blume-mermaid>/g,
    (element, source: string) => {
      let content = element;
      try {
        content = renderSvg(decode(source));
      } catch {
        // Unsupported diagram or syntax (e.g. architecture-beta): leave it to Blume's Mermaid.
      }
      return `<figure class="not-prose diagram" data-diagram>${expandButton}${content}</figure>`;
    },
  );
}
