import React from "react";
import {
  englishLabels,
  Connector, LegendItem, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, castShadow, contactShadow, evenCeil, isometricProjection, measureLegendItem,
  mixHex, prismFaces, roundCoordinate, spreadLabels, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const PIN_KINDS = Object.freeze(["won", "targeted", "later"]);

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.62, unitZ: 1 });
// The lane recedes turn degrees right of straight up the page: a base slab base high, a wooden bed bed high and
// margin wider than every pin it holds, gutters gutter wide and kerbs kerb wide beside it; it runs back past the
// last pin's reach and starts front units ahead of the ball, with the foul line foul units in and boards dividing the bed.
const LANE = Object.freeze({ turn: 14, base: 8, bed: 10, gutter: 16, kerb: 7, margin: 16, back: 22, front: 34, foul: 22, boards: 12 });
// Pins are height tall on a triangular lattice spacing apart (rows rowDepth deep); a targeted pin leans tilt degrees,
// and a moving pin turns in steps of the lattice's open corridors until it clears every other pin by clearance.
const PIN = Object.freeze({ height: 84, spacing: 70, rowDepth: 61, tilt: 12, clearance: 6, ringPoints: 40, capFacing: 0.02 });
// A tenpin's turned profile as [height, radius] fractions of its height, from its foot to the cap on its crown.
const PROFILE = Object.freeze([
  [0, 0.118], [0.04, 0.135], [0.12, 0.152], [0.22, 0.16], [0.32, 0.157], [0.41, 0.143], [0.49, 0.118], [0.56, 0.09], [0.62, 0.071],
  [0.67, 0.064], [0.72, 0.068], [0.78, 0.08], [0.84, 0.086], [0.89, 0.083], [0.93, 0.072], [0.965, 0.054], [0.985, 0.034], [1, 0.012],
]);
// The two neck bands, as height fractions, and where on the head the label leader starts.
const STRIPES = Object.freeze([[0.575, 0.605], [0.64, 0.67]]);
const HEAD_AT = 0.86;
// The ball's radius and distance from the head pin, the finger holes' radius, how many rings it is turned from, and
// how much lower than wide it is, so the projection's full-height z still draws it round on the page.
const BALL = Object.freeze({ radius: 18, gap: 130, hole: 2.6, rings: 12, squash: 0.8 });
// The ball's dashed approach stops gap short of the head pin; links between pins bow bulge of their length.
const TRACK = Object.freeze({ gap: 10, head: { length: 8, halfWidth: 5 } });
const ARC = Object.freeze({ bulge: 0.22, gap: 6, width: 1.5, head: { length: 7, halfWidth: 4 }, samples: 12 });
// Labels stand gap beyond the lane in columns text wide, the state kindGap under the name, spread apart.
const LABEL = Object.freeze({ gap: 30, text: 170, kindGap: 1, spread: 12, dot: 2.5 });
// The key sits gap under the lane, its entries itemGap apart, ending with the note on what position means.
const KEY = Object.freeze({ gap: 24, itemGap: 24, maxWidth: 160, note: "Pin positions show order only" });

const add = (a, b) => a.map((value, index) => value + b[index]);
const scale = (a, k) => a.map((value) => value * k);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (a) => scale(a, 1 / Math.hypot(...a));
const radians = (degrees) => (degrees * Math.PI) / 180;
const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// The convex hull of 2D points, counter-clockwise.
function convexHull(points) {
  const sorted = [...points].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((hull, point) => {
    while (hull.length >= 2 && turn(hull[hull.length - 2], hull[hull.length - 1], point) <= 0) hull.pop();
    return [...hull, point];
  }, []);
  return [...chain(sorted).slice(0, -1), ...chain([...sorted].reverse()).slice(0, -1)];
}

// The direction toward the viewer of a parallel projection that shows the floor from above, in [u, v, z].
function viewDirection(project) {
  const origin = project([0, 0, 0]);
  const [du, dv, dz] = [[100, 0, 0], [0, 100, 0], [0, 0, 100]].map((point) => project(point).map((value, axis) => value - origin[axis]));
  const view = [dv[0] * dz[1] - dz[0] * dv[1], dz[0] * du[1] - du[0] * dz[1], du[0] * dv[1] - dv[0] * du[1]];
  return normalize(scale(view, Math.sign(view[2])));
}

// Two unit vectors that span the plane square to axis.
function crossSection(axis) {
  const first = normalize(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  return [first, cross(axis, first)];
}

const circlePoint = (center, [first, second], radius, angle) => add(center, add(scale(first, radius * Math.cos(angle)), scale(second, radius * Math.sin(angle))));

function ringPoints(project, center, axis, radius, count = PIN.ringPoints) {
  const section = crossSection(axis);
  return Array.from({ length: count }, (_, index) => project(circlePoint(center, section, radius, (index * 2 * Math.PI) / count)));
}

// A solid turned about axis from base through [distance, radius] stations: its silhouette is the union of the hulls
// of each pair of neighbouring rings (exact for the straight frustum between them), shaded as one round side; the end
// discs that face the viewer show, the crown's as its lit top.
function turnedSolid(project, view, base, axis, stations) {
  const rings = stations.map(([distance, radius]) => ringPoints(project, add(base, scale(axis, distance)), axis, Math.max(radius, 0.4)));
  const parts = unionParts(rings.slice(1).map((ring, index) => convexHull([...rings[index], ...ring])));
  const outline = parts.map((part) => part[0]).reduce((largest, ring) => (area(ring) > area(largest) ? ring : largest)).map((point) => point.map(roundCoordinate));
  const caps = [{ ring: rings.at(-1), facing: dot(axis, view) }, { ring: rings[0], facing: -dot(axis, view) }].filter((cap) => cap.facing > PIN.capFacing);
  return {
    top: caps[0]?.ring ?? rings.at(-1),
    sides: [{ facing: "round", points: outline }, ...caps.slice(1).map((cap) => ({ facing: "left", points: cap.ring }))],
  };
}

function profileRadius(fraction) {
  const index = PROFILE.findIndex(([at]) => at >= fraction);
  if (index <= 0) return PROFILE[0][1];
  const [[s0, r0], [s1, r1]] = [PROFILE[index - 1], PROFILE[index]];
  return r0 + ((r1 - r0) * (fraction - s0)) / (s1 - s0);
}

// The half of a band around the pin between two height fractions that faces the viewer.
function stripePoints(project, view, base, axis, [from, to]) {
  const section = crossSection(axis), facing = Math.atan2(dot(view, section[1]), dot(view, section[0]));
  const arc = (fraction) => Array.from({ length: 13 }, (_, index) => {
    const angle = facing - Math.PI / 2 + (index * Math.PI) / 12;
    return project(circlePoint(add(base, scale(axis, fraction * PIN.height)), section, profileRadius(fraction) * PIN.height + 0.3, angle));
  });
  return [...arc(from), ...arc(to).reverse()];
}

// Lane coordinates [along, across] (along away from the ball, across to the right) on the [u, v] floor.
function laneFrame() {
  const turn = radians(LANE.turn), back = [-Math.SQRT1_2, -Math.SQRT1_2], right = [Math.SQRT1_2, -Math.SQRT1_2];
  const along = add(scale(back, Math.cos(turn)), scale(right, Math.sin(turn))), across = add(scale(back, -Math.sin(turn)), scale(right, Math.cos(turn)));
  const floor = ([a, b]) => add(scale(along, a), scale(across, b));
  const direction = (angle) => floor([Math.cos(radians(angle)), Math.sin(radians(angle))]);
  return { floor, direction };
}

// Pins fill the triangle row by row from the head pin, each row one wider and centered.
function slotsOf(count) {
  const slots = [];
  for (let row = 0; slots.length < count; row++) {
    const members = Math.min(row + 1, count - slots.length);
    for (let place = 0; place < members; place++) slots.push({ row, along: row * PIN.rowDepth, across: (place - (members - 1) / 2) * PIN.spacing });
  }
  return slots;
}

function segmentDistance([p1, p2], [q1, q2]) {
  const d1 = [p2[0] - p1[0], p2[1] - p1[1]], d2 = [q2[0] - q1[0], q2[1] - q1[1]], r = [p1[0] - q1[0], p1[1] - q1[1]];
  const a = d1[0] ** 2 + d1[1] ** 2, e = d2[0] ** 2 + d2[1] ** 2, f = d2[0] * r[0] + d2[1] * r[1];
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let s = 0, t = 0;
  if (a === 0 && e === 0) return Math.hypot(...r);
  if (a === 0) t = clamp(f / e);
  else {
    const c = d1[0] * r[0] + d1[1] * r[1];
    if (e === 0) s = clamp(-c / a);
    else {
      const b = d1[0] * d2[0] + d1[1] * d2[1], denominator = a * e - b * b;
      s = denominator ? clamp((b * f - c * e) / denominator) : 0;
      t = (b * s + f) / e;
      if (t < 0) [t, s] = [0, clamp(-c / a)];
      else if (t > 1) [t, s] = [1, clamp((b - c) / a)];
    }
  }
  return Math.hypot(r[0] + d1[0] * s - d2[0] * t, r[1] + d1[1] * s - d2[1] * t);
}

// How far along the lane floor a pin in this state reaches from its slot: a fallen pin its whole length, a tilted one
// its lean.
const reachOf = (kind) => (kind === "won" ? PIN.height : kind === "targeted" ? PIN.height * Math.sin(radians(PIN.tilt)) : 0);

// Each moving pin turns toward the first open direction (back and outward, so a fallen pin shows its length, then
// straight back, inward and forward along the lattice's corridors) whose floor capsule clears every other pin's slot and every pin already turned.
function poses(segments, slots) {
  const radius = Math.max(...PROFILE.map(([, r]) => r)) * PIN.height, needed = 2 * radius + PIN.clearance;
  const capsule = (slot, angle, reach) => [[slot.along, slot.across], [slot.along + reach * Math.cos(radians(angle)), slot.across + reach * Math.sin(radians(angle))]];
  const placed = slots.map((slot) => capsule(slot, 0, 0));
  return segments.map((segment, index) => {
    const reach = reachOf(segment.kind), slot = slots[index];
    if (!reach) return { angle: 0, capsule: placed[index] };
    const outward = slot.across < 0 ? -1 : 1;
    const candidates = [60 * outward, 0, -60 * outward, 120 * outward, -120 * outward, 180];
    const angle = candidates.find((candidate) => {
      const swept = capsule(slot, candidate, reach);
      return placed.every((other, at) => at === index || segmentDistance(swept, other) >= needed);
    });
    if (angle === undefined) throw new Error(`Pin ${index + 1} has no open direction to ${segment.kind === "won" ? "fall" : "lean"}`);
    placed[index] = capsule(slot, angle, reach);
    return { angle, capsule: placed[index] };
  });
}

const floorCircle = (center, radius, count = 24) => Array.from({ length: count }, (_, index) => {
  const angle = (index * 2 * Math.PI) / count;
  return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
});

// A page arc bowing toward side (-1 page left, 1 right) from start to end, as a Connector arc with its head at end.
function bowedArc(start, end, side) {
  const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], chord = Math.hypot(end[0] - start[0], end[1] - start[1]);
  let normal = [-(end[1] - start[1]) / chord, (end[0] - start[0]) / chord];
  if (Math.sign(normal[0] || 1) !== side) normal = scale(normal, -1);
  const sagitta = chord * ARC.bulge, radius = (chord ** 2 / 4 + sagitta ** 2) / (2 * sagitta);
  const center = add(middle, scale(normal, sagitta - radius));
  const angleOf = ([x, y]) => (((Math.atan2(x - center[0], -(y - center[1])) * 180) / Math.PI) + 360) % 360;
  const from = angleOf(start), to = angleOf(end), bow = angleOf(add(middle, scale(normal, sagitta)));
  const sweep = (a, b) => (((b - a) % 360) + 360) % 360;
  const clockwise = sweep(from, bow) < sweep(from, to);
  const [first, second] = clockwise ? [from, to] : [to, from];
  const arc = { cx: roundCoordinate(center[0]), cy: roundCoordinate(center[1]), radius: roundCoordinate(radius), start: roundCoordinate(first), end: roundCoordinate(first + sweep(first, second)) };
  const points = Array.from({ length: ARC.samples + 1 }, (_, index) => {
    const angle = radians(arc.start + ((arc.end - arc.start) * index) / ARC.samples);
    return [arc.cx + arc.radius * Math.sin(angle), arc.cy - arc.radius * Math.cos(angle)];
  });
  return { arc, headAtEnd: clockwise, points };
}

function measureLabel(segment, kindName, measureText, style) {
  const name = wrapLines(segment.name, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const kind = wrapLines(kindName, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  return { name, kind, width: Math.ceil(Math.max(name.width, kind.width)), height: name.height + LABEL.kindGap + kind.height };
}

export function layoutBowlingAlley({ segments, kinds, edges }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const kindNames = Object.fromEntries(kinds.map((record) => [record.kind, record.name]));
  const frame = laneFrame(), slots = slotsOf(segments.length), turns = poses(segments, slots);
  const pinRadius = Math.max(...PROFILE.map(([, r]) => r)) * PIN.height;
  const headAlong = LANE.front + BALL.gap;
  const reachPoints = turns.flatMap((turn) => turn.capsule);
  const halfBed = Math.max(...reachPoints.map(([, across]) => Math.abs(across))) + pinRadius + LANE.margin;
  const laneEnd = headAlong + Math.max(...reachPoints.map(([along]) => along)) + pinRadius + LANE.back;
  const bedTop = LANE.base + LANE.bed, outer = halfBed + LANE.gutter + LANE.kerb;
  const texts = segments.map((segment) => measureLabel(segment, kindNames[segment.kind], measureText, style));

  const scene = (project) => {
    const view = viewDirection(project);
    const floor = (along, across, z) => [...frame.floor([along, across]), z];
    const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(frame.floor);
    const lane = [
      { faces: prismFaces(project, rect(0, laneEnd, -outer, outer), 0, LANE.base), role: "frame" },
      { faces: prismFaces(project, rect(0, laneEnd, -outer, -outer + LANE.kerb), LANE.base, LANE.bed), role: "frame" },
      { faces: prismFaces(project, rect(0, laneEnd, -halfBed, halfBed), LANE.base, LANE.bed), role: "bed" },
      { faces: prismFaces(project, rect(0, laneEnd, outer - LANE.kerb, outer), LANE.base, LANE.bed), role: "frame" },
    ];
    const boards = Array.from({ length: LANE.boards - 1 }, (_, index) => {
      const across = -halfBed + ((index + 1) * 2 * halfBed) / LANE.boards;
      return [project(floor(0, across, bedTop)), project(floor(laneEnd, across, bedTop))];
    });
    const foul = [project(floor(LANE.foul, -halfBed, bedTop)), project(floor(LANE.foul, halfBed, bedTop))];

    const pins = segments.map((segment, index) => {
      const slot = slots[index], turn = turns[index], kind = segment.kind;
      const direction = frame.direction(turn.angle), slotFloor = frame.floor([headAlong + slot.along, slot.across]);
      const tilt = kind === "won" ? 90 : kind === "targeted" ? PIN.tilt : 0;
      const axis = normalize([direction[0] * Math.sin(radians(tilt)), direction[1] * Math.sin(radians(tilt)), Math.cos(radians(tilt))]);
      const lift = kind === "won" ? pinRadius : PROFILE[0][1] * PIN.height * Math.sin(radians(tilt));
      const base = [...slotFloor, bedTop + lift];
      const faces = turnedSolid(project, view, base, axis, PROFILE.map(([at, r]) => [at * PIN.height, r * PIN.height]));
      const footprint = kind === "won"
        ? convexHull([...floorCircle(slotFloor, pinRadius * 0.8), ...floorCircle(add(slotFloor, scale(direction, PIN.height * 0.92)), pinRadius * 0.55)])
        : floorCircle(slotFloor, PROFILE[0][1] * PIN.height);
      const shadows = kind === "won"
        ? [{ kind: "cast", points: castShadow(project, footprint, bedTop, pinRadius * 2) }, { kind: "contact", points: contactShadow(project, footprint, bedTop, 1) }]
        : [{ kind: "cast", points: castShadow(project, floorCircle(slotFloor, pinRadius), bedTop, PIN.height * Math.cos(radians(tilt))) }, { kind: "contact", points: contactShadow(project, footprint, bedTop, 1.5) }];
      return {
        index, kind, faces, shadows, slotFloor,
        stripes: STRIPES.map((band) => stripePoints(project, view, base, axis, band)),
        anchor: project(add(base, scale(axis, HEAD_AT * PIN.height))),
        depth: dot(add(base, scale(axis, PIN.height / 2)), view),
      };
    });

    const ballFloor = frame.floor([LANE.front, 0]), ballCenter = [...ballFloor, bedTop + BALL.radius * BALL.squash];
    const ballStations = Array.from({ length: BALL.rings + 1 }, (_, step) => {
      const angle = (step * Math.PI) / BALL.rings;
      return [BALL.radius * BALL.squash * (1 - Math.cos(angle)), BALL.radius * Math.sin(angle)];
    });
    const grip = normalize(add(view, [0, 0, 0.5])), side = normalize(cross([0, 0, 1], view)), up = normalize(cross(side, grip));
    const holes = [add(scale(side, 0.2), scale(up, 0.16)), add(scale(side, -0.2), scale(up, 0.16)), scale(up, -0.3)]
      .map((offset) => normalize(add(grip, offset)))
      .map((direction) => ringPoints(project, add(ballCenter, [direction[0] * BALL.radius, direction[1] * BALL.radius, direction[2] * BALL.radius * BALL.squash]), direction, BALL.hole, 16));
    const ball = {
      faces: turnedSolid(project, view, [...ballFloor, bedTop], [0, 0, 1], ballStations), holes,
      shadows: [
        { kind: "cast", points: castShadow(project, floorCircle(ballFloor, BALL.radius), bedTop, BALL.radius * 2) },
        { kind: "contact", points: contactShadow(project, floorCircle(ballFloor, BALL.radius * 0.45), bedTop, 1) },
      ],
      depth: dot(ballCenter, view),
    };
    const track = [project(floor(LANE.front + BALL.radius + TRACK.gap, 0, bedTop)), project(floor(headAlong - pinRadius - TRACK.gap, 0, bedTop))];

    const indexOf = new Map(segments.map((segment, index) => [segment.name, index]));
    const links = edges.map((edge) => {
      const from = slots[indexOf.get(edge.from)], to = slots[indexOf.get(edge.to)];
      const at = (slot) => [headAlong + slot.along, slot.across];
      const [fa, fb] = at(from), [ta, tb] = at(to), length = Math.hypot(ta - fa, tb - fb), unit = [(ta - fa) / length, (tb - fb) / length];
      const trim = pinRadius + ARC.gap;
      const start = project(floor(fa + unit[0] * trim, fb + unit[1] * trim, bedTop)), end = project(floor(ta - unit[0] * trim, tb - unit[1] * trim, bedTop));
      const middleAcross = (fb + tb) / 2;
      return { key: `${edge.from}\u0000${edge.to}`, ...bowedArc(start, end, middleAcross > 0 ? 1 : -1) };
    });

    const solids = [...pins.map((pin) => ({ pin, depth: pin.depth })), { ball, depth: ball.depth }].sort((a, b) => a.depth - b.depth);
    const points = [
      ...lane.flatMap((solid) => [solid.faces.top, ...solid.faces.sides.map((part) => part.points)]).flat(),
      ...pins.flatMap((pin) => [...pin.faces.sides.flatMap((part) => part.points), ...pin.shadows.flatMap((shadow) => shadow.points)]),
      ...ball.faces.sides.flatMap((part) => part.points), ...ball.shadows.flatMap((shadow) => shadow.points),
      ...links.flatMap((link) => link.points),
    ];
    const bounds = {
      minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
      minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
    };
    return { lane, boards, foul, pins, ball, track, links, solids, bounds };
  };

  const draft = scene(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const sides = sideOf(segments, slots);
  const columnWidth = (sign) => {
    const widths = texts.filter((_, index) => sides[index] === sign).map((text) => text.width);
    return widths.length ? Math.max(...widths) + LABEL.gap : 0;
  };
  const leftWidth = columnWidth(-1), rightWidth = columnWidth(1);
  const project = isometricProjection({ x: padding + leftWidth - draft.bounds.minX, y: padding - draft.bounds.minY, ...VIEW });
  const drawn = scene(project);

  const labels = [-1, 1].flatMap((sign) => {
    const members = drawn.pins.filter((pin) => sides[pin.index] === sign);
    const tops = spreadLabels(members.map((pin) => ({ center: pin.anchor[1], height: texts[pin.index].height })), { top: padding, gap: LABEL.spread });
    return members.map((pin, order) => {
      const text = texts[pin.index], top = tops[order];
      const x = sign < 0 ? drawn.bounds.minX - LABEL.gap : drawn.bounds.maxX + LABEL.gap;
      const leaderY = top + text.name.style.lineSpacing / 2;
      return {
        index: pin.index, text, anchor: sign < 0 ? "end" : "start", x: roundCoordinate(x), top: roundCoordinate(top),
        leader: { from: pin.anchor, to: [roundCoordinate(x + (sign < 0 ? 4 : -4)), roundCoordinate(leaderY)] }, bottom: top + text.height,
      };
    });
  });

  const keyItems = PIN_KINDS.map((kind) => ({ kind, item: measureLegendItem({ label: kindNames[kind] }, { maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }) }));
  const note = wrapLines(localize(KEY.note), { style: TYPE_SCALE.small, maxWidth: 240, measureText });
  const keyWidth = keyItems.reduce((sum, entry) => sum + entry.item.width + KEY.itemGap, 0) + note.width;
  const contentRight = drawn.bounds.maxX + rightWidth;
  const keyTop = Math.max(drawn.bounds.maxY, ...labels.map((label) => label.bottom)) + KEY.gap;
  const keyHeight = Math.max(note.height, ...keyItems.map((entry) => entry.item.height));
  const contentWidth = Math.max(contentRight - padding, keyWidth);
  let keyX = padding + (contentWidth - keyWidth) / 2;
  const key = keyItems.map((entry) => {
    const placed = { ...entry, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyHeight - entry.item.height) / 2) };
    keyX += entry.item.width + KEY.itemGap;
    return placed;
  });
  return {
    width: evenCeil(padding + contentWidth + padding), height: evenCeil(keyTop + keyHeight + padding),
    ...drawn, labels, key, note: { lines: note, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyHeight - note.height) / 2) },
  };
}

// Which column labels each pin: its own side of the lane, and pins on the center line to whichever side has fewer.
function sideOf(segments, slots) {
  const sides = slots.map((slot) => Math.sign(slot.across));
  slots.forEach((slot, index) => {
    if (slot.across !== 0) return;
    const left = sides.filter((side) => side < 0).length, right = sides.filter((side) => side > 0).length;
    sides[index] = right < left ? 1 : -1;
  });
  return sides;
}

export function BowlingAlleyBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const bodies = { won: accent, targeted: mixHex(accent, theme.colors.surface, 0.55), later: mixHex(theme.colors.edge, theme.colors.surface, 0.25) };
  const stripes = { won: theme.colors.surface, targeted: theme.colors.surface, later: accent };
  const inks = { won: accentShade(accent, theme), targeted: accentShade(accent, theme), later: theme.colors.muted };
  const laneColors = { frame: theme.colors.line, bed: mixHex(theme.colors.edge, theme.colors.surface, 0.35) };
  const ballColor = accentShade(accent, theme);
  const kindOf = (index) => layout.pins[index].kind;
  return <g>
    {layout.lane.map((solid, index) => <StyleSolid key={index} faces={solid.faces} color={laneColors[solid.role]} treatment={paint} />)}
    {layout.boards.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={theme.colors.line} lineWidth={0.75} />)}
    <Connector x1={layout.foul[0][0]} y1={layout.foul[0][1]} x2={layout.foul[1][0]} y2={layout.foul[1][1]} color={theme.colors.muted} lineWidth={1.5} />
    {[...layout.pins.flatMap((pin) => pin.shadows), ...layout.ball.shadows].map((shadow, index) => <SolidShadow key={index} points={shadow.points} kind={shadow.kind} />)}
    {layout.links.map((link) => <Connector key={link.key} route="arc" arc={link.arc} color={theme.colors.muted} lineWidth={ARC.width} {...(link.headAtEnd ? { head: ARC.head } : { startHead: ARC.head })} />)}
    <Connector x1={layout.track[0][0]} y1={layout.track[0][1]} x2={layout.track[1][0]} y2={layout.track[1][1]} color={theme.colors.muted} lineWidth={1.5} dash="dashed" head={TRACK.head} />
    {layout.solids.map(({ pin, ball }) => (pin
      ? <g key={`pin-${pin.index}`}>
        <StyleSolid faces={pin.faces} color={bodies[pin.kind]} treatment={paint} />
        {pin.stripes.map((points, index) => <polygon key={index} points={points.join(" ")} fill={stripes[pin.kind]} />)}
      </g>
      : <g key="ball">
        <StyleSolid faces={ball.faces} color={ballColor} treatment={paint} />
        {ball.holes.map((points, index) => <polygon key={index} points={points.join(" ")} fill={mixHex(ballColor, theme.colors.strong, 0.6)} />)}
      </g>))}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.strong} />
      <TextLines textLines={label.text.name} x={label.x} y={label.top} anchor={label.anchor} textColor={theme.colors.strong} />
      <TextLines textLines={label.text.kind} x={label.x} y={label.top + label.text.name.height + LABEL.kindGap} anchor={label.anchor} textColor={inks[kindOf(label.index)]} />
    </g>)}
    {layout.key.map((entry) => <LegendItem key={entry.kind} legendItem={entry.item} x={entry.x} y={entry.y} color={bodies[entry.kind]} swatchBorder />)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
