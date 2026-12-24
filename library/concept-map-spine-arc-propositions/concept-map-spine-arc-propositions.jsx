import React from "react";
import {
  englishLabels,
  Connector, DASHES, Surface, TYPE_SCALE, TextLines, conceptLevels, evenCeil, measureLines, rampColors, roundCoordinate, styleGeometry, styleText, textOn,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A concept on the spine: how wide its label may run before wrapping, how far one long word may widen it, the room
// around the label, the narrowest capsule, its largest corner radius, and the room between neighbors.
const NODE = Object.freeze({ maxWidth: 150, wordCap: Infinity, paddingX: 18, paddingY: 9, minWidth: 124, radius: 16, gap: 22 });
// Where arcs leave and enter a capsule's side: the pitch between two ports and the least room above the first and
// below the last.
const PORT = Object.freeze({ pitch: 11, inset: 9 });
// An arc: the straight stub between a capsule and the arc (long enough for the arrowhead), the room between a link's end
// and its capsule, the least reach of an arc, how much further each nesting step reaches, the arrowhead, and the faintest
// level's mix toward the surface.
const ARC = Object.freeze({ stub: 18, clearance: 4, reach: 34, step: 22, head: Object.freeze({ length: 9, halfWidth: 5 }), faintest: 0.84 });
// A linking phrase at an arc's crest: the room its knockout keeps around the text, and between two phrases.
const PHRASE = Object.freeze({ paddingX: 5, paddingY: 2, gap: 5, style: TYPE_SCALE.smallStrong });
// The key under the map: its sample line, the room between sample and text, between entries, and above the key.
const KEY = Object.freeze({ sample: 30, textGap: 8, itemGap: 24, gap: 16 });

const boxesMeet = (first, second, gap) => !(first.x + first.width + gap <= second.x || second.x + second.width + gap <= first.x || first.y + first.height + gap <= second.y || second.y + second.height + gap <= first.y);

export function layoutArcConceptMap({ nodes, edges }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const levels = conceptLevels(nodes, edges);
  const ordered = nodes.map((node, index) => ({ ...node, index })).sort((first, second) => levels.get(first.id) - levels.get(second.id) || first.index - second.index);
  const rank = new Map(ordered.map((node, at) => [node.id, at]));
  const labels = ordered.map((node) => wrapLines(node.label, { style: text.title, maxWidth: NODE.maxWidth, wordCap: NODE.wordCap, measureText }));

  // Each side of a capsule holds one port per link there: arriving links first, nearest partner on top, then leaving
  // links, farthest partner on top, so a longer arc always wraps a shorter one instead of crossing it.
  const sides = { down: edges.map((edge, index) => ({ ...edge, index })).filter((edge) => rank.get(edge.to) > rank.get(edge.from)), up: edges.map((edge, index) => ({ ...edge, index })).filter((edge) => rank.get(edge.to) < rank.get(edge.from)) };
  const portOrder = (id, side) => {
    const at = rank.get(id), partners = side.filter((edge) => edge.from === id || edge.to === id).map((edge) => ({ edge, other: rank.get(edge.from === id ? edge.to : edge.from) }));
    return [
      ...partners.filter(({ other }) => other < at).sort((first, second) => second.other - first.other),
      ...partners.filter(({ other }) => other > at).sort((first, second) => second.other - first.other),
    ].map(({ edge }) => edge.index);
  };
  const ports = ordered.map((node) => ({ down: portOrder(node.id, sides.down), up: portOrder(node.id, sides.up) }));
  const mostPorts = Math.max(...ports.map((port) => Math.max(port.down.length, port.up.length)));
  const nodeHeight = evenCeil(Math.max(Math.max(...labels.map((label) => label.height)) + NODE.paddingY * 2, (mostPorts - 1) * PORT.pitch + PORT.inset * 2));
  const nodeWidth = evenCeil(Math.max(NODE.minWidth, ...labels.map((label) => label.width + NODE.paddingX * 2)));
  const pitch = nodeHeight + NODE.gap;
  const portY = (id, side, edgeIndex) => {
    const at = rank.get(id), list = ports[at][side];
    return at * pitch + nodeHeight / 2 + (list.indexOf(edgeIndex) - (list.length - 1) / 2) * PORT.pitch;
  };

  // Arcs on one side, shortest first: each reaches at least one step past every arc it wraps, and further still until
  // its phrase clears the phrases already placed.
  const arcsOn = (side, direction) => {
    const spans = sides[side].map((edge) => {
      const start = portY(edge.from, side, edge.index), end = portY(edge.to, side, edge.index);
      return { edge, start, end, top: Math.min(start, end), bottom: Math.max(start, end), phrase: measureLines([edge.label], { style: PHRASE.style, measureText }) };
    }).sort((first, second) => (first.bottom - first.top) - (second.bottom - second.top));
    const placed = [];
    for (const span of spans) {
      const wrapped = placed.filter((other) => span.top < other.top && other.bottom < span.bottom);
      const width = span.phrase.width + PHRASE.paddingX * 2, height = span.phrase.height + PHRASE.paddingY * 2;
      let reach = Math.max(ARC.reach, width / 2 - ARC.stub + PHRASE.gap, ...wrapped.map((other) => other.reach + ARC.step));
      const boxAt = (value) => ({ x: direction > 0 ? ARC.stub + value - width / 2 : -(ARC.stub + value) - width / 2, y: (span.top + span.bottom) / 2 - height / 2, width, height });
      while (placed.some((other) => boxesMeet(boxAt(reach), other.box, PHRASE.gap))) reach += ARC.step / 2;
      placed.push({ ...span, reach, box: boxAt(reach) });
    }
    return placed;
  };
  const down = arcsOn("down", 1), up = arcsOn("up", -1);
  const rightReach = Math.max(0, ...down.map((arc) => Math.max(ARC.stub + arc.reach, arc.box.x + arc.box.width)));
  const leftReach = Math.max(0, ...up.map((arc) => Math.max(ARC.stub + arc.reach, -arc.box.x)));

  const pad = geometry.padding, nodeX = evenCeil(pad + leftReach + 1), right = nodeX + nodeWidth;
  const drawArc = (arc, direction) => {
    const edgeX = direction > 0 ? right : nodeX, crest = edgeX + direction * ARC.stub;
    const ry = (arc.bottom - arc.top) / 2;
    return {
      back: direction < 0,
      path: `M${roundCoordinate(edgeX + direction * ARC.clearance)} ${roundCoordinate(pad + arc.start)}H${roundCoordinate(crest)}A${roundCoordinate(arc.reach)} ${roundCoordinate(ry)} 0 0 1 ${roundCoordinate(crest)} ${roundCoordinate(pad + arc.end)}`,
      tail: { x1: roundCoordinate(crest), x2: roundCoordinate(edgeX + direction * ARC.clearance), y: roundCoordinate(pad + arc.end) },
      box: { x: roundCoordinate(edgeX + arc.box.x), y: roundCoordinate(pad + arc.box.y), width: roundCoordinate(arc.box.width), height: roundCoordinate(arc.box.height) },
      phrase: { textLines: arc.phrase, x: roundCoordinate(edgeX + arc.box.x + arc.box.width / 2), y: roundCoordinate(pad + arc.box.y + PHRASE.paddingY) },
    };
  };
  const arcs = [...down.map((arc) => drawArc(arc, 1)), ...up.map((arc) => drawArc(arc, -1))];
  const depth = Math.max(...levels.values()) + 1;
  const placedNodes = ordered.map((node, at) => ({
    x: nodeX, y: pad + at * pitch, width: nodeWidth, height: nodeHeight, level: levels.get(node.id),
    label: { textLines: labels[at], x: roundCoordinate(nodeX + nodeWidth / 2), y: roundCoordinate(pad + at * pitch + (nodeHeight - labels[at].height) / 2) },
  }));

  const mapBottom = pad + ordered.length * pitch - NODE.gap;
  const keyTexts = [localize("Leads to"), localize("Links back")].map((entry) => measureLines([entry], { style: TYPE_SCALE.small, measureText }));
  let keyX = pad;
  const key = up.length ? keyTexts.map((textLines, index) => {
    const entry = { back: index === 1, x: keyX, y: mapBottom + KEY.gap, textLines };
    keyX += KEY.sample + KEY.textGap + Math.ceil(textLines.width) + KEY.itemGap;
    return entry;
  }) : [];
  return {
    width: evenCeil(Math.max(right + rightReach + pad + 1, keyX - KEY.itemGap + pad)),
    height: evenCeil(mapBottom + (up.length ? KEY.gap + keyTexts[0].height : 0) + pad),
    depth, arcs, nodes: placedNodes, key, lineWidth: geometry.lineWidth, dash: geometry.dash,
  };
}

export function ArcConceptMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const fills = layout.depth > 1 ? rampColors(accent, layout.depth, { faintest: ARC.faintest, theme }).reverse() : [accent];
  const strokeOf = (arc) => (arc.back ? accent : theme.colors.muted);
  const dashOf = (arc) => (arc.back ? DASHES.dashed : layout.dash && DASHES[layout.dash]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {layout.arcs.map((arc, index) => <g key={index}>
      <path className="concept-arc" d={arc.path} fill="none" stroke={strokeOf(arc)} strokeWidth={layout.lineWidth} strokeDasharray={dashOf(arc) || undefined} />
      <Connector x1={arc.tail.x1} y1={arc.tail.y} x2={arc.tail.x2} y2={arc.tail.y} lineWidth={layout.lineWidth} color={strokeOf(arc)} head={ARC.head} />
    </g>)}
    {layout.arcs.map((arc, index) => <g key={index}>
      <Surface x={arc.box.x} y={arc.box.y} width={arc.box.width} height={arc.box.height} radius={Math.min(arc.box.width, arc.box.height) / 2} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
      <TextLines textLines={arc.phrase.textLines} x={arc.phrase.x} y={arc.phrase.y} anchor="middle" textColor={theme.colors.body} />
    </g>)}
    {layout.nodes.map((node, index) => {
      const fill = fills[node.level];
      return <g key={index}>
        <Surface x={node.x} y={node.y} width={node.width} height={node.height} radius={Math.min(NODE.radius, node.height / 2)} fill={fill} border={false} lift={false} />
        <TextLines textLines={node.label.textLines} x={node.label.x} y={node.label.y} anchor="middle" textColor={textOn(fill)} />
      </g>;
    })}
    {layout.key.map((entry, index) => {
      const middle = roundCoordinate(entry.y + entry.textLines.height / 2);
      return <g key={index}>
        <Connector x1={entry.x} y1={middle} x2={entry.x + KEY.sample} y2={middle} lineWidth={layout.lineWidth} dash={entry.back ? DASHES.dashed : undefined} color={entry.back ? accent : undefined} head={ARC.head} />
        <TextLines textLines={entry.textLines} x={entry.x + KEY.sample + KEY.textGap} y={entry.y} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
