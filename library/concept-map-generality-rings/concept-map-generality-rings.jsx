import React from "react";
import {
  englishLabels,
  Connector, DASHES, Surface, TYPE_SCALE, TextFitError, TextLines, connectorLabelDimensions, evenCeil, measureLines, rampColors, roundCoordinate, scopedId,
  styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A concept capsule: how wide its label may run before wrapping, how far one long word may widen it, the room around
// the label, its largest corner radius, and the least room between two capsules.
const NODE = Object.freeze({ maxWidth: 104, wordCap: Infinity, paddingX: 13, paddingY: 8, radius: 14, gap: 10 });
// The rings: the least step from one to the next, how finely a ring's radius is searched, how far the search may grow
// it, the turns of the whole map that are compared, the room between the outermost capsules and the rim, and the tint range from the rim (faintest) to the core.
const RING = Object.freeze({ step: 70, search: 6, tries: 60, rim: 14, faintest: 0.94, deepest: 0.74, turns: Object.freeze([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]) });
// A link: the room between its ends and the capsules, its arrowhead, the least room between a link and a capsule it
// does not join, the room a phrase keeps from capsules and other phrases, the bows tried for a cross-link, and the places along a spoke tried for its phrase.
const LINK = Object.freeze({ clearance: 4, head: Object.freeze({ length: 9, halfWidth: 5 }), margin: 5, phraseGap: 3, bows: Object.freeze([0, 34, -34, 64, -64, 96, -96, 132, -132, 170, -170]), samples: 24, places: Object.freeze([0.5, 0.6, 0.4, 0.68, 0.32]) });
// How many orders of the concepts around the rings are compared before the supplied order is kept.
const ORDERS = 4000;
// The key under the rings: its sample line, the room between sample and text, between entries, and above the key.
const KEY = Object.freeze({ sample: 30, textGap: 8, itemGap: 24, gap: 14 });

const PHRASE_STYLE = TYPE_SCALE.smallStrong;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const lerp = (first, second, t) => [first[0] + (second[0] - first[0]) * t, first[1] + (second[1] - first[1]) * t];
const grow = (box, by) => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const boxesMeet = (first, second) => !(first.x + first.width <= second.x || second.x + second.width <= first.x || first.y + first.height <= second.y || second.y + second.height <= first.y);

function segmentMeetsBox([ax, ay], [bx, by], box) {
  let enter = 0, exit = 1;
  for (const [start, delta, low, high] of [[ax, bx - ax, box.x, box.x + box.width], [ay, by - ay, box.y, box.y + box.height]]) {
    if (!delta) {
      if (start < low || start > high) return false;
      continue;
    }
    const first = (low - start) / delta, second = (high - start) / delta;
    enter = Math.max(enter, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
  }
  return enter <= exit;
}

// Where a ray from a box's center toward a point leaves the box, pushed clearance further along it.
function exitPoint(box, toward, clearance) {
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, dx = toward[0] - cx, dy = toward[1] - cy, length = Math.hypot(dx, dy) || 1;
  const t = Math.min(dx ? box.width / 2 / Math.abs(dx) : Infinity, dy ? box.height / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * t + (dx / length) * clearance, cy + dy * t + (dy / length) * clearance];
}

function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((entry, index) => permutations([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [entry, ...rest]));
}

// Each concept's ring, the number of links between it and the first concept whichever way they point, and the link it
// was first reached by: its spoke.
export function conceptRings(nodes, edges) {
  const ring = new Map([[nodes[0].id, 0]]), parent = new Map(), queue = [nodes[0].id];
  while (queue.length) {
    const id = queue.shift();
    edges.forEach((edge, index) => {
      const other = edge.from === id ? edge.to : edge.to === id ? edge.from : null;
      if (other === null || ring.has(other)) return;
      ring.set(other, ring.get(id) + 1);
      parent.set(other, { id, edge: index });
      queue.push(other);
    });
  }
  return { ring, parent };
}

// The angle of every concept, clockwise from the top: each concept takes a wedge as wide as the outermost concepts it
// leads to, and stands at the wedge's middle.
function wedgeAngles(root, children) {
  const span = new Map(), angle = new Map();
  const measure = (id) => {
    const total = children.get(id).reduce((sum, child) => sum + measure(child), 0) || 1;
    span.set(id, total);
    return total;
  };
  const assign = (id, start, sweep) => {
    angle.set(id, start + sweep / 2);
    let cursor = start;
    for (const child of children.get(id)) {
      const share = (sweep * span.get(child)) / span.get(id);
      assign(child, cursor, share);
      cursor += share;
    }
  };
  measure(root);
  assign(root, 180, 360);
  return angle;
}

// The order of every concept's children that keeps cross-linked concepts nearest each other around the rings.
function nearestOrder(root, children, crossLinks) {
  const parents = [...children.keys()].filter((id) => children.get(id).length > 1);
  const combinations = parents.reduce((total, id) => total * [1, 1, 2, 6, 24, 120, 720, 5040][Math.min(7, children.get(id).length)], 1);
  if (!crossLinks.length || combinations > ORDERS) return children;
  let best = null;
  const walk = (at, current) => {
    if (at === parents.length) {
      const angle = wedgeAngles(root, current);
      const cost = crossLinks.reduce((sum, edge) => {
        if (edge.from === root || edge.to === root) return sum;
        const apart = Math.abs(angle.get(edge.from) - angle.get(edge.to)) % 360;
        return sum + Math.min(apart, 360 - apart);
      }, 0);
      if (!best || cost < best.cost) best = { cost, order: new Map(current) };
      return;
    }
    for (const order of permutations(children.get(parents[at]))) walk(at + 1, new Map(current).set(parents[at], order));
  };
  walk(0, children);
  return best.order;
}

// One attempt at the whole map with the rings turned by `turn` degrees: every ring's radius, every spoke with its
// phrase, every cross-link, or null when a ring or a cross-link finds no clear place.
function settle({ nodes, edges, ring, parent, spokes, angle, sizes, cuts, root, depth }, turn) {
  const radii = [0];
  const boxOf = (id) => {
    const radius = radii[ring.get(id)], size = sizes.get(id), around = toRadians(angle.get(id) + turn);
    const cx = ring.get(id) ? radius * Math.sin(around) : 0, cy = ring.get(id) ? -radius * Math.cos(around) : 0;
    return { x: cx - size.width / 2, y: cy - size.height / 2, width: size.width, height: size.height };
  };
  const center = (box) => [box.x + box.width / 2, box.y + box.height / 2];
  // A spoke with its phrase at the first place along it, the middle first, that clears every capsule and phrase so far.
  const spokeOf = (index, capsules, taken) => {
    const from = boxOf(edges[index].from), to = boxOf(edges[index].to), cut = cuts[index];
    const start = exitPoint(from, center(to), LINK.clearance), end = exitPoint(to, center(from), LINK.clearance);
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]), ux = Math.abs(end[0] - start[0]) / (length || 1), uy = Math.abs(end[1] - start[1]) / (length || 1);
    const along = Math.min(cut.width / Math.max(ux, 1e-6), cut.height / Math.max(uy, 1e-6));
    if (length < along + LINK.head.length * 2 + 8) return null;
    if (capsules.some(({ id, box }) => id !== edges[index].from && id !== edges[index].to && segmentMeetsBox(start, end, grow(box, LINK.margin)))) return null;
    const reach = (along / 2 + LINK.head.length + 4) / length;
    for (const at of LINK.places) {
      if (at < reach || at > 1 - reach) continue;
      const middle = lerp(start, end, at), box = { x: middle[0] - cut.width / 2, y: middle[1] - cut.height / 2, width: cut.width, height: cut.height };
      if (capsules.some((capsule) => boxesMeet(grow(box, LINK.phraseGap), capsule.box)) || taken.some((other) => boxesMeet(grow(box, LINK.phraseGap), other))) continue;
      return { index, start, end, control: lerp(start, end, 0.5), box };
    }
    return null;
  };

  let spokeLinks = [];
  for (let step = 1; step <= depth; step++) {
    const held = nodes.filter((node) => ring.get(node.id) <= step).map((node) => node.id);
    const reaching = [...parent].filter(([id]) => ring.get(id) <= step).map(([, entry]) => entry.edge);
    let settled = false;
    for (let attempt = 0; attempt < RING.tries && !settled; attempt++) {
      radii[step] = radii[step - 1] + RING.step + attempt * RING.search;
      const capsules = held.map((id) => ({ id, box: boxOf(id) }));
      if (capsules.some((first, index) => capsules.slice(index + 1).some((second) => boxesMeet(grow(first.box, NODE.gap / 2), grow(second.box, NODE.gap / 2))))) continue;
      const links = [];
      settled = reaching.every((index) => {
        const link = spokeOf(index, capsules, links.map((other) => other.box));
        if (link) links.push(link);
        return Boolean(link);
      });
      if (settled) spokeLinks = links;
    }
    if (!settled) return null;
  }

  const boxes = new Map(nodes.map((node) => [node.id, boxOf(node.id)]));
  const outer = Math.ceil(Math.max(...[...boxes.values()].map((box) => Math.hypot(Math.max(Math.abs(box.x), Math.abs(box.x + box.width)), Math.max(Math.abs(box.y), Math.abs(box.y + box.height))))) + RING.rim);
  const phraseBoxes = spokeLinks.map((link) => link.box);

  // A cross-link is a curve between its two capsules: straight when that is clear, otherwise the least bow, either way,
  // that passes no other capsule, stays inside the rim and leaves its phrase clear.
  const crossLinks = [];
  for (const [index, edge] of edges.entries()) {
    if (spokes.has(index)) continue;
    const from = boxes.get(edge.from), to = boxes.get(edge.to), first = center(from), last = center(to), cut = cuts[index];
    const length = Math.hypot(last[0] - first[0], last[1] - first[1]), normal = [-(last[1] - first[1]) / length, (last[0] - first[0]) / length];
    let drawn = null;
    for (const bow of LINK.bows) {
      const control = [(first[0] + last[0]) / 2 + normal[0] * bow * 2, (first[1] + last[1]) / 2 + normal[1] * bow * 2];
      const start = exitPoint(from, bow ? control : last, LINK.clearance), end = exitPoint(to, bow ? control : first, LINK.clearance);
      const at = (t) => lerp(lerp(start, control, t), lerp(control, end, t), t);
      const samples = Array.from({ length: LINK.samples + 1 }, (_, step) => at(step / LINK.samples));
      const middle = at(0.5), box = { x: middle[0] - cut.width / 2, y: middle[1] - cut.height / 2, width: cut.width, height: cut.height };
      const clear = samples.every(([x, y]) => Math.hypot(x, y) < outer - 4)
        && ![...boxes].some(([id, other]) => (id !== edge.from && id !== edge.to && samples.slice(1).some((point, step) => segmentMeetsBox(samples[step], point, grow(other, LINK.margin)))) || boxesMeet(grow(box, LINK.phraseGap), other))
        && !phraseBoxes.some((other) => boxesMeet(grow(box, LINK.phraseGap), other))
        && Math.hypot(end[0] - start[0], end[1] - start[1]) > cut.width + LINK.head.length * 2;
      if (!clear) continue;
      phraseBoxes.push(box);
      const split = 1 - (LINK.head.length + 3) / Math.max(length, LINK.head.length * 3);
      drawn = { index, start, control: lerp(start, control, split), shaft: at(split), end, box };
      break;
    }
    if (!drawn) return null;
    crossLinks.push(drawn);
  }
  const shafted = spokeLinks.map((link) => {
    const length = Math.hypot(link.end[0] - link.start[0], link.end[1] - link.start[1]), split = 1 - (LINK.head.length + 3) / length;
    return { ...link, control: lerp(link.start, link.end, split / 2), shaft: lerp(link.start, link.end, split) };
  });
  return { radii, boxes, outer, spokeLinks: shafted, crossLinks, coreBox: boxes.get(root) };
}

export function layoutRingConceptMap({ nodes, edges }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const { ring, parent } = conceptRings(nodes, edges);
  const root = nodes[0].id, depth = Math.max(...ring.values());
  const spokes = new Set([...parent.values()].map((entry) => entry.edge));
  const supplied = new Map(nodes.map((node) => [node.id, nodes.filter((other) => parent.get(other.id)?.id === node.id).map((other) => other.id)]));
  const children = nearestOrder(root, supplied, edges.filter((_, index) => !spokes.has(index)));
  const angle = wedgeAngles(root, children);
  const sizes = new Map(nodes.map((node) => {
    const label = wrapLines(node.label, { style: text.title, maxWidth: NODE.maxWidth, wordCap: NODE.wordCap, measureText });
    return [node.id, { label, width: evenCeil(label.width + NODE.paddingX * 2), height: evenCeil(label.height + NODE.paddingY * 2) }];
  }));
  const phrases = edges.map((edge) => wrapLines(edge.label, { style: PHRASE_STYLE, maxWidth: 240, measureText, maxLines: 1 }));
  const cuts = phrases.map((phrase) => connectorLabelDimensions(phrase));

  // The rings turn as one: of the turns that draw every link clearly, the most compact map wins.
  let best = null;
  for (const turn of RING.turns) {
    const attempt = settle({ nodes, edges, ring, parent, spokes, angle, sizes, cuts, root, depth }, turn);
    if (attempt && (!best || attempt.outer < best.outer)) best = attempt;
  }
  if (!best) throw new TextFitError("These concepts and links have no clear place on the rings; use shorter labels, fewer cross-links or fewer concepts the same number of links from the first, keeping every supplied relationship that remains");
  const { radii, boxes, outer, spokeLinks, crossLinks, coreBox } = best;

  const pad = geometry.padding, origin = pad + outer;
  const move = ([x, y]) => [roundCoordinate(x + origin), roundCoordinate(y + origin)];
  const moveBox = (box) => ({ x: roundCoordinate(box.x + origin), y: roundCoordinate(box.y + origin), width: roundCoordinate(box.width), height: roundCoordinate(box.height) });
  const core = Math.min(radii[1] - 24, Math.max(radii[1] / 2, Math.hypot(coreBox.width / 2, coreBox.height / 2) + 8));
  const bounds = [core, ...radii.slice(1, -1).map((radius, index) => (radius + radii[index + 2]) / 2), outer].map(roundCoordinate);
  const drawLink = (link) => {
    const box = moveBox(link.box), phrase = phrases[link.index];
    return {
      start: move(link.start), control: move(link.control), shaft: move(link.shaft), end: move(link.end), box,
      phrase: { textLines: phrase, x: roundCoordinate(box.x + box.width / 2), y: roundCoordinate(box.y + (box.height - phrase.height) / 2) },
    };
  };

  const keyTexts = [localize("Shortest way out"), localize("Cross-link")].map((entry) => measureLines([entry], { style: TYPE_SCALE.small, measureText }));
  const note = measureLines([localize("Core: most general. Rim: most specific.")], { style: TYPE_SCALE.small, measureText });
  const keyY = pad + outer * 2 + KEY.gap, rowHeight = keyTexts[0].height + 4;
  const entries = [{ cross: false, textLines: keyTexts[0] }, ...(crossLinks.length ? [{ cross: true, textLines: keyTexts[1] }] : [])];
  const entryWidth = (entry) => KEY.sample + KEY.textGap + Math.ceil(entry.textLines.width);
  const oneRow = entries.reduce((sum, entry) => sum + entryWidth(entry) + KEY.itemGap, 0) + note.width <= outer * 2;
  let keyX = pad;
  const key = entries.map((entry, index) => {
    const placed = { ...entry, x: oneRow ? keyX : pad, y: keyY + (oneRow ? 0 : index * rowHeight) };
    keyX += entryWidth(entry) + KEY.itemGap;
    return placed;
  });
  const rows = oneRow ? 1 : entries.length + 1;
  return {
    width: evenCeil(Math.max(pad * 2 + outer * 2, pad * 2 + note.width)),
    height: evenCeil(keyY + rows * rowHeight - 4 + pad),
    origin, bounds, lineWidth: geometry.lineWidth, dash: geometry.dash,
    nodes: nodes.map((node) => {
      const box = moveBox(boxes.get(node.id)), size = sizes.get(node.id);
      return { ...box, core: node.id === root, label: { textLines: size.label, x: roundCoordinate(box.x + box.width / 2), y: roundCoordinate(box.y + (box.height - size.label.height) / 2) } };
    }),
    spokes: spokeLinks.map(drawLink),
    crossLinks: crossLinks.map(drawLink),
    key, note: { textLines: note, x: oneRow ? keyX : pad, y: keyY + (oneRow ? 0 : entries.length * rowHeight) },
  };
}

// A link whose phrase sits in a cut of its line: the line to just short of its end, the arrowhead, and the phrase.
function PhrasedLink({ link, layout, color, dash }) {
  const theme = useTheme();
  const maskId = scopedId("concept-link", [link.box.x, link.box.y, link.box.width]);
  const reach = layout.origin * 2;
  return <g className="concept-link">
    <defs>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={reach} height={reach}>
        <rect x={0} y={0} width={reach} height={reach} fill="white" />
        <rect x={link.box.x} y={link.box.y} width={link.box.width} height={link.box.height} rx={6} fill="black" />
      </mask>
    </defs>
    <path d={`M${link.start[0]} ${link.start[1]}Q${link.control[0]} ${link.control[1]} ${link.shaft[0]} ${link.shaft[1]}`} fill="none" stroke={color} strokeWidth={layout.lineWidth} strokeDasharray={dash} mask={`url(#${maskId})`} />
    <Connector x1={link.shaft[0]} y1={link.shaft[1]} x2={link.end[0]} y2={link.end[1]} lineWidth={layout.lineWidth} color={color} head={LINK.head} />
    <TextLines textLines={link.phrase.textLines} x={link.phrase.x} y={link.phrase.y} anchor="middle" textColor={theme.colors.strong} />
  </g>;
}

export function RingConceptMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const tints = rampColors(accent, Math.max(2, layout.bounds.length), { faintest: RING.faintest, deepest: RING.deepest, theme }).slice(-layout.bounds.length);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {[...layout.bounds].reverse().map((radius, index) => <circle key={index} className="concept-ring" cx={layout.origin} cy={layout.origin} r={radius} fill={tints[index]} />)}
    {layout.spokes.map((link, index) => <PhrasedLink key={index} link={link} layout={layout} color={theme.colors.muted} dash={layout.dash ? DASHES[layout.dash] : undefined} />)}
    {layout.crossLinks.map((link, index) => <PhrasedLink key={index} link={link} layout={layout} color={accent} dash={DASHES.dashed} />)}
    {layout.nodes.map((node, index) => {
      const fill = node.core ? accent : theme.colors.surface;
      return <g key={index}>
        <Surface x={node.x} y={node.y} width={node.width} height={node.height} radius={Math.min(NODE.radius, node.height / 2)} fill={fill} border={node.core ? false : theme.colors.edge} lift={false} />
        <TextLines textLines={node.label.textLines} x={node.label.x} y={node.label.y} anchor="middle" textColor={node.core ? textOn(fill) : theme.colors.strong} />
      </g>;
    })}
    {layout.key.map((entry, index) => {
      const middle = roundCoordinate(entry.y + entry.textLines.height / 2);
      return <g key={index}>
        <Connector x1={entry.x} y1={middle} x2={entry.x + KEY.sample} y2={middle} lineWidth={layout.lineWidth} dash={entry.cross ? DASHES.dashed : undefined} color={entry.cross ? accent : theme.colors.muted} head={LINK.head} />
        <TextLines textLines={entry.textLines} x={entry.x + KEY.sample + KEY.textGap} y={entry.y} textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
