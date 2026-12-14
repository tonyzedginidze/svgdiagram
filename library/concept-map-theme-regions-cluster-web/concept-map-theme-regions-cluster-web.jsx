import React from "react";
import {
  Connector, Pill, Surface, TYPE_SCALE, TextFitError, TextLines, connectorLabelDimensions, evenCeil, measurePill, mixHex, roundCoordinate, seriesColors,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A concept bubble: how wide its label may run before wrapping, how far one long word may widen it, the room between the
// label's corners and the rim, the smallest bubble, and the rim's width.
const BUBBLE = Object.freeze({ maxWidth: 80, wordCap: Infinity, inset: 5, minRadius: 28, rimWidth: 2 });
// A theme's region: how far it reaches past each of its bubbles, the half width of the neck joining two neighboring
// bubbles, and how far its tint is mixed toward the surface.
const REGION = Object.freeze({ reach: 11, neck: 15, tint: 0.8 });
// A link: the room between its ends and the bubbles' rims, its arrowhead, the least room between a link and a bubble it
// does not join, and the room a linking phrase needs beside its own cut between two bubbles of one theme and of two themes.
const LINK = Object.freeze({ clearance: 5, head: Object.freeze({ length: 9, halfWidth: 5 }), margin: 5, memberSlack: 16, themeSlack: 24 });
// A theme's name: the room between its pill and its region.
const CAPTION = Object.freeze({ gap: 6 });
// The search for a clear web: how many turns each cluster tries, how many passes refine the clusters in turn, the cost
// of a link or phrase meeting a bubble it does not join, of two links crossing, and of a link running through a region
// it does not join.
const SEARCH = Object.freeze({ turns: 12, passes: 3, fault: 100000, crossing: 400, trespass: 150, tie: 1e-7 });

const PHRASE_STYLE = TYPE_SCALE.smallStrong;
const TAU = Math.PI * 2;

const segmentDistance = ([px, py], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

const segmentsCross = ([a, b], [c, d]) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};

const boxMeetsDisc = (box, [cx, cy], radius) => Math.hypot(cx - Math.max(box.x, Math.min(cx, box.x + box.width)), cy - Math.max(box.y, Math.min(cy, box.y + box.height))) < radius;

const boxesMeet = (first, second) => !(first.x + first.width <= second.x || second.x + second.width <= first.x || first.y + first.height <= second.y || second.y + second.height <= first.y);

function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((entry, index) => permutations([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [entry, ...rest]));
}

// The orders a cluster's members may take around its ring: every order that keeps the first member first, since turning
// the ring covers the rest.
const ringOrders = (members) => permutations(members.slice(1)).map((rest) => [members[0], ...rest]);

// Where each concept sits: every cluster's members evenly around its ring, in its order, turned by its number of steps.
function place(clusters, state) {
  const points = new Map();
  clusters.forEach((cluster, index) => {
    const [cx, cy] = state.centers[state.slots[index]], { order, turn } = state.rings[index];
    order.forEach((member, at) => {
      const angle = TAU * (at / order.length + turn / SEARCH.turns) - Math.PI / 2;
      points.set(member, order.length === 1 ? [cx, cy] : [cx + cluster.ring * Math.cos(angle), cy + cluster.ring * Math.sin(angle)]);
    });
  });
  return points;
}

function drawLinks(edges, points, radii, cuts) {
  return edges.map((edge, index) => {
    const from = points.get(edge.from), to = points.get(edge.to);
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / length, uy = (to[1] - from[1]) / length;
    const start = [from[0] + ux * (radii.get(edge.from) + LINK.clearance), from[1] + uy * (radii.get(edge.from) + LINK.clearance)];
    const end = [to[0] - ux * (radii.get(edge.to) + LINK.clearance), to[1] - uy * (radii.get(edge.to) + LINK.clearance)];
    const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], cut = cuts[index];
    // The phrase's cut needs the run of the line it interrupts, measured along the link's own direction.
    const along = Math.min(cut.width / Math.max(Math.abs(ux), 1e-6), cut.height / Math.max(Math.abs(uy), 1e-6));
    return {
      from: edge.from, to: edge.to, start, end, length,
      box: { x: middle[0] - cut.width / 2, y: middle[1] - cut.height / 2, width: cut.width, height: cut.height },
      tight: Math.hypot(end[0] - start[0], end[1] - start[1]) < along + LINK.head.length * 2 + 8,
    };
  });
}

function cost(clusters, state, edges, radii, cuts, groupOf) {
  const points = place(clusters, state), links = drawLinks(edges, points, radii, cuts);
  let total = 0;
  links.forEach((link, index) => {
    total += link.length;
    if (link.tight) total += SEARCH.fault;
    for (const [id, point] of points) {
      if (id === link.from || id === link.to) continue;
      if (segmentDistance(point, link.start, link.end) < radii.get(id) + LINK.margin) total += SEARCH.fault;
      if (boxMeetsDisc(link.box, point, radii.get(id) + LINK.margin)) total += SEARCH.fault;
    }
    clusters.forEach((cluster, at) => {
      if (groupOf.get(link.from) === at || groupOf.get(link.to) === at) return;
      if (segmentDistance(state.centers[state.slots[at]], link.start, link.end) < cluster.extent) total += SEARCH.trespass;
    });
    for (const other of links.slice(index + 1)) {
      if (boxesMeet(link.box, other.box)) total += SEARCH.fault;
      if (segmentsCross([link.start, link.end], [other.start, other.end])) total += SEARCH.crossing;
      if (segmentDistance([link.box.x + link.box.width / 2, link.box.y + link.box.height / 2], other.start, other.end) < Math.min(link.box.width, link.box.height) / 2 + 2) total += SEARCH.fault;
      if (segmentDistance([other.box.x + other.box.width / 2, other.box.y + other.box.height / 2], link.start, link.end) < Math.min(other.box.width, other.box.height) / 2 + 2) total += SEARCH.fault;
    }
  });
  return total;
}

export function layoutClusterConceptMap({ nodes, edges }, measureText, options) {
  const geometry = styleGeometry(options), text = styleText(options);
  const labels = new Map(nodes.map((node) => [node.id, wrapLines(node.label, { style: text.title, maxWidth: BUBBLE.maxWidth, wordCap: BUBBLE.wordCap, measureText })]));
  const radii = new Map(nodes.map((node) => {
    const label = labels.get(node.id);
    return [node.id, Math.max(BUBBLE.minRadius, Math.ceil(Math.hypot(label.width / 2, label.height / 2)) + BUBBLE.inset)];
  }));
  const phrases = edges.map((edge) => wrapLines(edge.label, { style: PHRASE_STYLE, maxWidth: 240, measureText, maxLines: 1 }));
  const cuts = phrases.map((phrase) => connectorLabelDimensions(phrase));
  const widestCut = Math.max(...cuts.map((cut) => cut.width)), widestBubble = Math.max(...radii.values());

  const names = [...new Set(nodes.map((node) => node.group))];
  const groupOf = new Map(nodes.map((node) => [node.id, names.indexOf(node.group)]));
  const clusters = names.map((name) => {
    const members = nodes.filter((node) => node.group === name).map((node) => node.id);
    const largest = members.map((member) => radii.get(member)).sort((first, second) => second - first);
    const apart = largest[0] + (largest[1] ?? 0) + widestCut + LINK.memberSlack + LINK.clearance * 2 + LINK.head.length * 2 + 8;
    const ring = members.length === 1 ? 0 : members.length === 2 ? apart / 2 : apart / (2 * Math.sin(Math.PI / members.length));
    return { name, members, ring, extent: ring + largest[0] + REGION.reach };
  });
  const reach = Math.max(...clusters.map((cluster) => cluster.extent));
  const spread = reach * 2 + widestCut + LINK.themeSlack + LINK.clearance * 2 + LINK.head.length * 2 + 8;
  const orbit = clusters.length === 2 ? spread / 2 : spread / (2 * Math.sin(Math.PI / clusters.length));
  const first = clusters.length === 2 ? Math.PI : clusters.length === 4 ? -Math.PI * 0.75 : -Math.PI / 2;
  const centers = clusters
    .map((_, index) => [orbit * Math.cos(first + (TAU * index) / clusters.length), orbit * Math.sin(first + (TAU * index) / clusters.length)])
    .sort(([ax, ay], [bx, by]) => roundCoordinate(ay) - roundCoordinate(by) || ax - bx);

  // Every way to seat the themes around the map that keeps the first theme in the first seat, each refined cluster by
  // cluster: the order of its members and its turn that cost least with the others held.
  let best = null;
  for (const seats of permutations(clusters.map((_, index) => index).slice(1)).map((rest) => [0, ...rest])) {
    const state = { centers, slots: seats, rings: clusters.map((cluster) => ({ order: cluster.members, turn: 0 })) };
    let current = cost(clusters, state, edges, radii, cuts, groupOf);
    for (let pass = 0; pass < SEARCH.passes; pass++) {
      clusters.forEach((cluster, index) => {
        for (const order of ringOrders(cluster.members)) for (let turn = 0; turn < (cluster.members.length === 1 ? 1 : SEARCH.turns); turn++) {
          const kept = state.rings[index];
          state.rings[index] = { order, turn };
          const tried = cost(clusters, state, edges, radii, cuts, groupOf);
          if (tried + SEARCH.tie < current) current = tried;
          else state.rings[index] = kept;
        }
      });
    }
    if (!best || current + SEARCH.tie < best.cost) best = { cost: current, state: { centers, slots: [...seats], rings: state.rings.map((ring) => ({ ...ring })) } };
  }
  if (best.cost >= SEARCH.fault) throw new TextFitError("These concepts and links have no clear web: a link or its phrase would run through a concept it does not join. Use fewer links between themes or shorter linking phrases, keeping every supplied relationship that remains");

  const points = place(clusters, best.state), links = drawLinks(edges, points, radii, cuts);
  const middleY = 0;
  const captions = clusters.map((cluster, index) => {
    const pill = measurePill(cluster.name, { measureText }), [cx, cy] = best.state.centers[best.state.slots[index]];
    const ring = best.state.rings[index].order.map((member) => ({ point: points.get(member), radius: radii.get(member) }));
    const top = Math.min(...ring.map(({ point, radius }) => point[1] - radius)) - REGION.reach, bottom = Math.max(...ring.map(({ point, radius }) => point[1] + radius)) + REGION.reach;
    const above = cy <= middleY;
    const anchor = ring.reduce((chosen, entry) => ((above ? entry.point[1] - entry.radius < chosen.point[1] - chosen.radius : entry.point[1] + entry.radius > chosen.point[1] + chosen.radius) ? entry : chosen));
    return { pill, x: (cluster.members.length > 2 ? anchor.point[0] : cx) - pill.width / 2, y: above ? top - CAPTION.gap - pill.height : bottom + CAPTION.gap };
  });

  const edge = REGION.reach + 1;
  const extents = [
    ...[...points].map(([id, [x, y]]) => [x - radii.get(id) - edge, y - radii.get(id) - edge, x + radii.get(id) + edge, y + radii.get(id) + edge]),
    ...links.map((link) => [link.box.x, link.box.y, link.box.x + link.box.width, link.box.y + link.box.height]),
    ...captions.map((caption) => [caption.x, caption.y, caption.x + caption.pill.width, caption.y + caption.pill.height]),
  ];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([, , x]) => x)), bottom = Math.max(...extents.map(([, , , y]) => y));
  const pad = geometry.padding;
  const move = ([x, y]) => [roundCoordinate(x - left + pad), roundCoordinate(y - top + pad)];
  return {
    width: evenCeil(right - left + pad * 2),
    height: evenCeil(bottom - top + pad * 2),
    lineWidth: geometry.lineWidth, dash: geometry.dash,
    groups: clusters.map((cluster, index) => ({
      name: cluster.name,
      outline: best.state.rings[index].order.map((member) => move(points.get(member))),
      caption: { pill: captions[index].pill, x: move([captions[index].x, 0])[0], y: move([0, captions[index].y])[1] },
    })),
    nodes: nodes.map((node) => {
      const [x, y] = move(points.get(node.id)), label = labels.get(node.id);
      return { x, y, radius: radii.get(node.id), group: groupOf.get(node.id), label, labelY: roundCoordinate(y - label.height / 2) };
    }),
    links: links.map((link, index) => ({ start: move(link.start), end: move(link.end), phrase: phrases[index] })),
  };
}

// One theme's region: the padded discs of its bubbles joined through the ring they sit on, in one flat tint so the
// parts merge into a single continuous shape.
function Region({ outline, members, tint }) {
  const ring = outline.map((point) => point.join(",")).join(" ");
  return <g className="concept-region">
    {outline.length > 2 && <polygon points={ring} fill={tint} stroke={tint} strokeWidth={REGION.neck * 2} strokeLinejoin="round" />}
    {outline.length === 2 && <line x1={outline[0][0]} y1={outline[0][1]} x2={outline[1][0]} y2={outline[1][1]} stroke={tint} strokeWidth={REGION.neck * 2} strokeLinecap="round" />}
    {members.map((node, index) => <circle key={index} cx={node.x} cy={node.y} r={node.radius + REGION.reach} fill={tint} />)}
  </g>;
}

export function ClusterConceptMapBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.groups.length, { palette: options.palette || theme.colors.palette, theme });
  const tints = colors.map((color) => mixHex(color, theme.colors.surface, REGION.tint));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {layout.groups.map((group, index) => <Region key={group.name} outline={group.outline} members={layout.nodes.filter((node) => node.group === index)} tint={tints[index]} />)}
    {layout.links.map((link, index) => (
      <Connector key={index} x1={link.start[0]} y1={link.start[1]} x2={link.end[0]} y2={link.end[1]} lineWidth={layout.lineWidth} dash={layout.dash}
        color={theme.colors.muted} head={LINK.head} label={link.phrase} textColor={theme.colors.strong} />
    ))}
    {layout.nodes.map((node, index) => <g key={index}>
      <Surface x={node.x - node.radius} y={node.y - node.radius} width={node.radius * 2} height={node.radius * 2} radius="full" fill={theme.colors.surface}
        border={colors[node.group]} borderWidth={BUBBLE.rimWidth} lift={false} />
      <TextLines textLines={node.label} x={node.x} y={node.labelY} anchor="middle" textColor={theme.colors.strong} />
    </g>)}
    {layout.groups.map((group, index) => <Pill key={group.name} pill={group.caption.pill} x={group.caption.x} y={group.caption.y} color={colors[index]} variant="solid" backdrop={theme.colors.soft} />)}
  </g>;
}
