import React from "react";
import {
  englishLabels,
  Connector, Pill, offsetBand, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, boxFaces, castShadow, conceptLevels, contactShadow, evenCeil,
  flatFaceTransform, insidePolygon, isometricPaintOrder, isometricProjection, measureLines, measurePill, mixHex, rampColors, roundCoordinate, styleGeometry, styleText, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// One floor unit is one pixel of a label lying on a tablet, so the projection's horizontal step is cos 30 degrees.
const UNIT = Object.freeze({ x: 0.866, z: 1 });
// A concept tablet: how wide its label may run before wrapping, how far one long word may widen it, the room around the
// label on the top face, its thickness, the room between two tablets of a row, and how far its contact shadow spreads.
const TABLET = Object.freeze({ maxWidth: 124, wordCap: Infinity, paddingU: 16, paddingV: 12, thickness: 14, gap: 64, contact: 2 });
// The rows: the floor between one row and the next, where ribbons and their phrases lie.
const ROW = Object.freeze({ gap: 104 });
// A ribbon on the floor: its half width, its arrowhead's length and half width, the room between its ends and the
// tablets, the least floor between a ribbon and a tablet it does not join, the step between side lanes, how far a turn rounds and how finely, and the places along its longest run tried for its phrase.
const RIBBON = Object.freeze({ halfWidth: 4, head: 18, headHalfWidth: 10, clearance: 8, margin: 10, lane: 24, turn: 16, turnSamples: 6, places: Object.freeze([0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) });
// The floor slab: how far it runs past the tablets and its thickness; the room a phrase pill keeps from tablets and pills.
const FLOOR = Object.freeze({ margin: 24, thickness: 10, pillGap: 4 });
// The search for row orders: the cost of a link with no clear route, of two ribbons crossing, and of a link taking a
// side lane.
const SEARCH = Object.freeze({ passes: 3, fault: 100000, crossing: 500, lane: 300 });
// The faintest row's mix toward the surface; the key under the floor.
const PAINT = Object.freeze({ faintest: 0.72 });
const KEY = Object.freeze({ sample: 30, textGap: 8, itemGap: 24, gap: 14 });

const lerp = (first, second, t) => [first[0] + (second[0] - first[0]) * t, first[1] + (second[1] - first[1]) * t];
const boxesMeet = (first, second, gap = 0) => !(first.x + first.width + gap <= second.x || second.x + second.width + gap <= first.x || first.y + first.height + gap <= second.y || second.y + second.height + gap <= first.y);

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

const segmentsCross = ([a, b], [c, d]) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};

function exitPoint(box, toward, clearance) {
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, dx = toward[0] - cx, dy = toward[1] - cy, length = Math.hypot(dx, dy) || 1;
  const t = Math.min(dx ? box.width / 2 / Math.abs(dx) : Infinity, dy ? box.height / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * t + (dx / length) * clearance, cy + dy * t + (dy / length) * clearance];
}

// Whether a page box, grown by gap, touches any of a solid's projected faces.
function boxMeetsFaces(box, faces, gap) {
  const wide = { x: box.x - gap, y: box.y - gap, width: box.width + gap * 2, height: box.height + gap * 2 };
  const corners = [[wide.x, wide.y], [wide.x + wide.width, wide.y], [wide.x + wide.width, wide.y + wide.height], [wide.x, wide.y + wide.height]];
  return Object.values(faces).some((face) => corners.some((corner) => insidePolygon(corner, [face])) || face.some((point, index) => segmentMeetsBox(point, face[(index + 1) % face.length], wide)));
}

function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((entry, index) => permutations([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [entry, ...rest]));
}

// Floor footprints ({ x: u, y: v, width, height }) of every tablet for the given order of each row: rows run back to
// front along v, each centered on u = 0.
function footprints(rows, sizes, rowDepth, gap) {
  const boxes = new Map();
  rows.forEach((row, level) => {
    const span = row.reduce((sum, id) => sum + sizes.get(id).du, 0) + TABLET.gap * (row.length - 1);
    let cursor = -span / 2;
    for (const id of row) {
      const size = sizes.get(id);
      boxes.set(id, { x: cursor, y: level * (rowDepth + gap) + (rowDepth - size.dv) / 2, width: size.du, height: size.dv });
      cursor += size.du + TABLET.gap;
    }
  });
  return boxes;
}

const grown = (box, by) => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const clearOf = (points, boxes, ends) => ![...boxes].some(([id, box]) => !ends.includes(id) && points.slice(1).some((point, index) => segmentMeetsBox(points[index], point, grown(box, RIBBON.margin))));

// Every link's centerline on the floor. A link runs straight between the nearest edges of its two tablets when that
// passes no other tablet; otherwise it leaves its tablet sideways, runs along a lane outside the rows between, and
// enters its target from the side. Lanes on one side step outward in the order they are taken. Null when a link has
// neither.
function ribbons(edges, boxes) {
  const lanes = { left: 0, right: 0 }, links = [];
  for (const edge of edges) {
    const from = boxes.get(edge.from), to = boxes.get(edge.to), ends = [edge.from, edge.to];
    const fromCenter = [from.x + from.width / 2, from.y + from.height / 2], toCenter = [to.x + to.width / 2, to.y + to.height / 2];
    const straight = [exitPoint(from, toCenter, RIBBON.clearance), exitPoint(to, fromCenter, RIBBON.clearance)];
    if (clearOf(straight, boxes, ends)) {
      links.push({ from: edge.from, to: edge.to, points: straight, lane: false });
      continue;
    }
    const top = Math.min(from.y, to.y), bottom = Math.max(from.y + from.height, to.y + to.height);
    const between = [...boxes.values()].filter((box) => box.y + box.height >= top && box.y <= bottom);
    const routes = ["left", "right"].map((side) => {
      const sign = side === "left" ? -1 : 1;
      const edgeOf = (box) => (side === "left" ? box.x : box.x + box.width);
      const lane = (side === "left" ? Math.min(...between.map(edgeOf)) : Math.max(...between.map(edgeOf))) + sign * RIBBON.lane * (1 + lanes[side]);
      const points = [[edgeOf(from) + sign * RIBBON.clearance, fromCenter[1]], [lane, fromCenter[1]], [lane, toCenter[1]], [edgeOf(to) + sign * RIBBON.clearance, toCenter[1]]];
      return { side, points, travel: Math.abs(points[0][0] - lane) + Math.abs(points[3][0] - lane) };
    }).filter((route) => clearOf(route.points, boxes, ends)).sort((first, second) => first.travel - second.travel);
    if (!routes.length) return null;
    lanes[routes[0].side] += 1;
    links.push({ from: edge.from, to: edge.to, points: routes[0].points, lane: true });
  }
  return links;
}

const pathLengthOf = (points) => points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point[0] - points[index][0], point[1] - points[index][1]), 0);

function cost(edges, boxes) {
  const links = ribbons(edges, boxes);
  if (!links) return SEARCH.fault;
  let total = 0;
  links.forEach((link, index) => {
    total += pathLengthOf(link.points) + (link.lane ? SEARCH.lane : 0);
    if (pathLengthOf(link.points) < RIBBON.head * 2) total += SEARCH.fault;
    for (const other of links.slice(index + 1)) {
      if (link.points.slice(1).some((point, at) => other.points.slice(1).some((otherPoint, otherAt) => segmentsCross([link.points[at], point], [other.points[otherAt], otherPoint])))) total += SEARCH.crossing;
    }
  });
  return total;
}

// A centerline with each turn rounded by up to radius, sampled, and its end drawn back by the arrowhead's length.
function ribbonLine(points, radius) {
  const line = [points[0]];
  for (let index = 1; index < points.length - 1; index++) {
    const [before, corner, after] = [points[index - 1], points[index], points[index + 1]];
    const into = Math.hypot(corner[0] - before[0], corner[1] - before[1]), out = Math.hypot(after[0] - corner[0], after[1] - corner[1]);
    const cut = Math.min(radius, into / 2, out / 2), enter = lerp(corner, before, cut / into), leave = lerp(corner, after, cut / out);
    for (let step = 0; step <= RIBBON.turnSamples; step++) {
      const t = step / RIBBON.turnSamples;
      line.push(lerp(lerp(enter, corner, t), lerp(corner, leave, t), t));
    }
  }
  const end = points.at(-1), previous = points.at(-2), last = Math.hypot(end[0] - previous[0], end[1] - previous[1]);
  const direction = [(end[0] - previous[0]) / last, (end[1] - previous[1]) / last], base = [end[0] - direction[0] * RIBBON.head, end[1] - direction[1] * RIBBON.head];
  line.push(base);
  return { line, base, end, direction };
}

export function layoutIsometricConceptMap({ nodes, edges }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const levels = conceptLevels(nodes, edges), depth = Math.max(...levels.values()) + 1;
  const sizes = new Map(nodes.map((node) => {
    const label = wrapLines(node.label, { style: text.title, maxWidth: TABLET.maxWidth, wordCap: TABLET.wordCap, measureText });
    return [node.id, { label, du: evenCeil(label.width + TABLET.paddingU * 2), dv: evenCeil(label.height + TABLET.paddingV * 2) }];
  }));
  const phraseGap = Math.max(ROW.gap, ...edges.map(edge => measurePill(edge.label, { size: "sm", measureText }).width * 2));
  const rowDepth = Math.max(...[...sizes.values()].map((size) => size.dv));

  // Each row's order, refined row by row with the others held, so no ribbon runs under a tablet and few ribbons cross.
  const rows = Array.from({ length: depth }, (_, level) => nodes.filter((node) => levels.get(node.id) === level).map((node) => node.id));
  let current = cost(edges, footprints(rows, sizes, rowDepth, phraseGap));
  for (let pass = 0; pass < SEARCH.passes; pass++) {
    rows.forEach((row, level) => {
      for (const order of permutations(row)) {
        const kept = rows[level];
        rows[level] = order;
        const tried = cost(edges, footprints(rows, sizes, rowDepth, phraseGap));
        if (tried < current) current = tried;
        else rows[level] = kept;
      }
    });
  }
  if (current >= SEARCH.fault) throw new TextFitError("A link of this map would run under a concept it does not join; use fewer links that skip a level or run back, keeping every supplied relationship that remains");
  const boxes = footprints(rows, sizes, rowDepth, phraseGap), links = ribbons(edges, boxes);
  const pills = edges.map((edge) => measurePill(edge.label, { size: "sm", measureText }));

  const reached = [...[...boxes.values()].flatMap((box) => [[box.x, box.y], [box.x + box.width, box.y + box.height]]), ...links.flatMap((link) => link.points)];
  const floorBox = {
    u: Math.min(...reached.map(([u]) => u)) - FLOOR.margin, v: Math.min(...reached.map(([, v]) => v)) - FLOOR.margin,
    du: Math.max(...reached.map(([u]) => u)) - Math.min(...reached.map(([u]) => u)) + FLOOR.margin * 2,
    dv: Math.max(...reached.map(([, v]) => v)) - Math.min(...reached.map(([, v]) => v)) + FLOOR.margin * 2,
  };

  const build = (project) => {
    const floor = boxFaces(project, [floorBox.u, floorBox.v, -FLOOR.thickness], [floorBox.du, floorBox.dv, FLOOR.thickness]);
    const tablets = isometricPaintOrder(nodes.map((node) => {
      const box = boxes.get(node.id);
      return { id: node.id, at: [box.x, box.y, 0], size: [box.width, box.height, TABLET.thickness] };
    })).map((solid) => {
      const size = sizes.get(solid.id), footprint = [[solid.at[0], solid.at[1]], [solid.at[0] + solid.size[0], solid.at[1]], [solid.at[0] + solid.size[0], solid.at[1] + solid.size[1]], [solid.at[0], solid.at[1] + solid.size[1]]];
      const faces = boxFaces(project, solid.at, solid.size);
      return {
        level: levels.get(solid.id), faces, label: size.label,
        labelAt: flatFaceTransform(project, [solid.at[0] + solid.size[0] / 2, solid.at[1] + (solid.size[1] - size.label.height) / 2, TABLET.thickness]),
        cast: castShadow(project, footprint, 0, TABLET.thickness), contact: contactShadow(project, footprint, 0, TABLET.contact),
      };
    });
    const placedPills = [];
    const drawn = links.map((link, index) => {
      const { line, base, end, direction } = ribbonLine(link.points, RIBBON.turn);
      const band = offsetBand(line, RIBBON.halfWidth).points.map(([u, v]) => project([u, v, 0]));
      const head = [[base[0] - direction[1] * RIBBON.headHalfWidth, base[1] + direction[0] * RIBBON.headHalfWidth], end, [base[0] + direction[1] * RIBBON.headHalfWidth, base[1] - direction[0] * RIBBON.headHalfWidth]].map(([u, v]) => project([u, v, 0]));
      const runs = [...link.points.slice(0, -2).map((point, at) => [point, link.points[at + 1]]), [link.points.at(-2), base]];
      const longest = runs.reduce((chosen, run) => (pathLengthOf(run) > pathLengthOf(chosen) ? run : chosen));
      const pill = pills[index];
      const spot = RIBBON.places.map((at) => {
        const [x, y] = project([...lerp(longest[0], longest[1], at), 0]);
        return { x: roundCoordinate(x - pill.width / 2), y: roundCoordinate(y - pill.height / 2), width: pill.width, height: pill.height };
      }).find((box) => !tablets.some((tablet) => boxMeetsFaces(box, tablet.faces, FLOOR.pillGap)) && !placedPills.some((other) => boxesMeet(box, other, FLOOR.pillGap)));
      if (!spot) throw new TextFitError(`The linking phrase from ${link.from} to ${link.to} has no clear place on its ribbon; use shorter phrases or fewer links between neighboring concepts`);
      placedPills.push(spot);
      return { cross: levels.get(link.to) - levels.get(link.from) !== 1, band, head, pill, pillX: spot.x, pillY: spot.y };
    });
    return { floor, tablets, links: drawn };
  };

  const draft = build(isometricProjection({ x: 0, y: 0, unitX: UNIT.x, unitZ: UNIT.z }));
  const points = [
    ...Object.values(draft.floor).flat(),
    ...draft.tablets.flatMap((tablet) => [...Object.values(tablet.faces).flat(), ...tablet.cast]),
    ...draft.links.flatMap((link) => [...link.band, ...link.head, [link.pillX, link.pillY], [link.pillX + link.pill.width, link.pillY + link.pill.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  const hasCross = draft.links.some((link) => link.cross);
  const keyTexts = [localize("Proposition"), localize("Cross-link")].map((entry) => measureLines([entry], { style: TYPE_SCALE.small, measureText }));
  const keyY = roundCoordinate(maxY - minY + pad + KEY.gap);
  let keyX = pad;
  const key = hasCross ? keyTexts.map((textLines, index) => {
    const entry = { cross: index === 1, x: keyX, y: keyY, textLines };
    keyX += KEY.sample + KEY.textGap + Math.ceil(textLines.width) + KEY.itemGap;
    return entry;
  }) : [];
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2 + (hasCross ? KEY.gap + keyTexts[0].height : 0)),
    depth, key,
    ...build(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: UNIT.x, unitZ: UNIT.z })),
  };
}

export function IsometricConceptMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const fills = layout.depth > 1 ? rampColors(accent, layout.depth, { faintest: PAINT.faintest, theme }).reverse() : [accent];
  const ribbon = mixHex(theme.colors.muted, theme.colors.surface, 0.3), crossRibbon = mixHex(accent, theme.colors.surface, 0.15);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} />
    {layout.links.map((link, index) => <g key={index} className="concept-ribbon" fill={link.cross ? crossRibbon : ribbon}>
      <polygon points={link.band.map((point) => point.join(",")).join(" ")} />
      <polygon points={link.head.map((point) => point.join(",")).join(" ")} />
    </g>)}
    {layout.tablets.map((tablet, index) => <SolidShadow key={index} kind="cast" points={tablet.cast} />)}
    {layout.tablets.map((tablet, index) => <SolidShadow key={index} kind="contact" points={tablet.contact} />)}
    {layout.tablets.map((tablet, index) => (
      <StyleSolid key={index} faces={tablet.faces} color={fills[tablet.level]} treatment={paint}
        labels={{ top: <g transform={tablet.labelAt}><TextLines textLines={tablet.label} x={0} y={0} anchor="middle" /></g> }} />
    ))}
    {layout.links.map((link, index) => <Pill key={index} pill={link.pill} x={link.pillX} y={link.pillY} color={link.cross ? accent : theme.colors.muted} variant="outline" backdrop={theme.colors.soft} />)}
    {layout.key.map((entry, index) => {
      const middle = roundCoordinate(entry.y + entry.textLines.height / 2);
      return <g key={index}>
        <Connector x1={entry.x} y1={middle} x2={entry.x + KEY.sample} y2={middle} lineWidth={2} color={entry.cross ? crossRibbon : ribbon} head={{ length: 9, halfWidth: 5 }} />
        <TextLines textLines={entry.textLines} x={entry.x + KEY.sample + KEY.textGap} y={entry.y} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
