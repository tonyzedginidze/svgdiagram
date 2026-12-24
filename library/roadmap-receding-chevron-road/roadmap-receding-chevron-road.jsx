import React from "react";
import {
  englishLabels,
  Badge, Connector, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, badgeDimensions, boxesOverlap, evenCeil, intersectParts, itemColors,
  measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The road lies on the ground (y = 0) along +s, its width across t, seen by a pinhole camera standing in front of the road's
// near end and to its left, above it, aimed at a point down the road: eye and target are world [s, y, t] points and focal is
// page pixels per unit of depth. Every plate's size, spacing and foreshortened gap comes from this one projection.
const CAMERA = Object.freeze({ eye: [1, 15, 11], target: [14, 0, 0], focal: 760 });
// Each milestone plate is a chevron length units long from its notch corners to its head corners, width across, its head
// reaching notch units past the head corners and its tail notched as deep, with thickness units of real height; plates
// sit gap units apart along the road.
const PLATE = Object.freeze({ length: 4, gap: 1.1, width: 2.4, notch: 0.9, thickness: 0.32 });
// The ring marker lying on each plate's top: its outer and inner radius and the center dot, in world units, sampled at
// segments points.
const RING = Object.freeze({ outer: 0.52, inner: 0.34, dot: 0.1, segments: 48 });
// The destination: a round pad radius units across standing thickness high, one plate gap past the last head, sampled at
// segments points; its badge stands stem px above the pad on a pole, with the goal named gap px right of the badge.
const GOAL = Object.freeze({ radius: 1.1, segments: 96, badge: "lg", stem: 36, gap: 10 });
// How far the floor contact under each plate spreads past its footprint, in world units.
const CONTACT = Object.freeze({ spread: 0.08 });
// Milestone text: wrapped to width px, set gap px beside its vertical leader, the date pill pillGap px above the title.
// The leader reaches at least minReach px past its marker and grows by step px until the block keeps clearance px from
// every plate, block and leader; past maxReach px the layout has no room.
const LABEL = Object.freeze({ width: 196, gap: 10, pillGap: 6, minReach: 18, step: 4, clearance: 12, maxReach: 640 });
// The schematic note under the road, gap px below the lowest mark.
const NOTE = Object.freeze({ gap: 16, text: "Schematic road: plates show order, not elapsed time" });

const sub = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalized = (a) => a.map((value) => value / Math.hypot(...a));
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const boxPolygon = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const grown = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

// The camera's projection of a world [s, y, t] point to the page, before the body is moved into place.
function perspective({ eye, target, focal }) {
  const forward = normalized(sub(target, eye)), right = normalized(cross(forward, [0, 1, 0])), up = cross(right, forward);
  return (point) => {
    const offset = sub(point, eye), depth = dot(offset, forward);
    return [focal * dot(offset, right) / depth, -focal * dot(offset, up) / depth];
  };
}

// A plate's floor outline, clockwise seen from above: tail corners, notch, tail corner, head corners and the tip between.
function chevron(start, spread = 0) {
  const half = PLATE.width / 2 + spread, end = start + PLATE.length;
  return [[start - spread, -half], [start + PLATE.notch, 0], [start - spread, half], [end + spread, half], [end + PLATE.notch + spread, 0], [end + spread, -half]];
}

// Whether the camera sees the outside of an upright wall along the floor edge from a to b, given its outward normal.
const seesWall = (normal, [s, t]) => dot(normal, [CAMERA.eye[0] - s, CAMERA.eye[2] - t]) > 0;

// The visible faces of a plate standing on its outline: its top, and every wall the camera faces, far walls first. A wall
// turned more toward the camera's side of the road than toward the road's start is a long front face (the base color);
// the notch walls facing back down the road are shaded.
function plateFaces(project, outline) {
  const lift = PLATE.thickness, area = outline.reduce((sum, [s, t], index) => {
    const [nextS, nextT] = outline[(index + 1) % outline.length];
    return sum + s * nextT - nextS * t;
  }, 0);
  const sides = outline.flatMap(([s, t], index) => {
    const [nextS, nextT] = outline[(index + 1) % outline.length];
    const length = Math.hypot(nextS - s, nextT - t);
    const normal = [Math.sign(area) * (nextT - t) / length, -Math.sign(area) * (nextS - s) / length];
    const middle = [(s + nextS) / 2, (t + nextT) / 2];
    if (!seesWall(normal, middle)) return [];
    const distance = Math.hypot(CAMERA.eye[0] - middle[0], CAMERA.eye[2] - middle[1]);
    return [{ facing: normal[1] >= -normal[0] ? "left" : "right", distance, points: [[s, 0, t], [nextS, 0, nextT], [nextS, lift, nextT], [s, lift, t]].map(project) }];
  }).sort((a, b) => b.distance - a.distance).map(({ facing, points }) => ({ facing, points }));
  return { top: outline.map(([s, t]) => project([s, lift, t])), sides };
}

const circle = (project, [s, t], radius, height, segments) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return project([s + radius * Math.cos(angle), height, t + radius * Math.sin(angle)]);
});

// The destination pad: its top and the run of its round wall the camera sees.
function padFaces(project, center) {
  const angles = Array.from({ length: GOAL.segments }, (_, index) => (index * 2 * Math.PI) / GOAL.segments);
  const visible = angles.map((angle) => seesWall([Math.cos(angle), Math.sin(angle)], [center[0] + GOAL.radius * Math.cos(angle), center[1] + GOAL.radius * Math.sin(angle)]));
  const first = visible.findIndex((seen, index) => seen && !visible[(index + angles.length - 1) % angles.length]);
  const run = [];
  for (let index = first; visible[index % angles.length] && run.length < angles.length; index += 1) run.push(angles[index % angles.length]);
  const at = (angle, height) => project([center[0] + GOAL.radius * Math.cos(angle), height, center[1] + GOAL.radius * Math.sin(angle)]);
  return {
    top: circle(project, center, GOAL.radius, PLATE.thickness, GOAL.segments),
    sides: [{ facing: "round", points: [...run.map((angle) => at(angle, 0)), ...[...run].reverse().map((angle) => at(angle, PLATE.thickness))] }],
  };
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)),
});

const hitsAny = (box, polygons) => polygons.some((polygon) => intersectParts(boxPolygon(box), polygon).length > 0);

// A milestone's text block: its date pill over its wrapped title and description.
function measureBlock(milestone, measureText, options) {
  const geometry = styleGeometry(options), maxWidth = LABEL.width * geometry.textScale;
  const pill = measurePill(milestone.date, { size: "sm", measureText });
  const text = wrapTitleBlock({ title: milestone.title, description: milestone.description }, {
    maxWidth, wordCap: maxWidth * 1.4, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.small },
  });
  return { pill, text, width: Math.ceil(Math.max(pill.width, text.width)), height: pill.height + LABEL.pillGap + text.height };
}

// Places every label beside the road: its block on its own side of a vertical leader from the marker, the leader grown
// until the block clears every plate, the destination and the blocks and leaders already placed. Labels below the road
// are placed from the far end back, labels above it from the near end on, so each next block moves away from the last.
function placeLabels(markers, blocks, obstacles) {
  const placed = [];
  const order = [
    ...markers.filter((marker) => marker.side === "below").reverse(),
    ...markers.filter((marker) => marker.side === "above"),
  ];
  for (const marker of order) {
    const block = blocks[marker.index], below = marker.side === "below";
    let spot = null;
    for (let reach = LABEL.minReach; reach <= LABEL.maxReach && !spot; reach += LABEL.step) {
      const start = below ? marker.bottom + reach : marker.top - reach - block.height;
      const box = below
        ? { left: marker.x + LABEL.gap, right: marker.x + LABEL.gap + block.width, top: start, bottom: start + block.height }
        : { left: marker.x - LABEL.gap - block.width, right: marker.x - LABEL.gap, top: start, bottom: start + block.height };
      const leader = below ? { left: marker.x - 1, right: marker.x + 1, top: marker.bottom, bottom: box.bottom } : { left: marker.x - 1, right: marker.x + 1, top: box.top, bottom: marker.top };
      const others = obstacles.filter((obstacle) => obstacle.index !== marker.index).map((obstacle) => obstacle.polygon);
      const clear = !hitsAny(grown(box, LABEL.clearance), obstacles.map((obstacle) => obstacle.polygon))
        && !hitsAny(leader, others)
        && placed.every((other) => !boxesOverlap(box, other.box, LABEL.clearance) && !boxesOverlap(leader, other.box, LABEL.clearance) && !boxesOverlap(box, other.leader, LABEL.clearance));
      if (clear) spot = { box, leader };
    }
    if (!spot) throw new Error(`The road leaves no room for milestone ${marker.index + 1}'s label`);
    placed.push({ index: marker.index, side: marker.side, ...spot });
  }
  return placed.sort((a, b) => a.index - b.index);
}

export function layoutChevronRoad({ goal, icon, milestones }, measureText, options, localize = englishLabels) {
  const project = perspective(CAMERA);
  const pitch = PLATE.length + PLATE.gap;
  const plates = milestones.map((milestone, index) => {
    const start = index * pitch, center = [start + (PLATE.length + PLATE.notch) / 2, 0];
    const ring = {
      outer: circle(project, center, RING.outer, PLATE.thickness, RING.segments),
      inner: circle(project, center, RING.inner, PLATE.thickness, RING.segments),
      dot: circle(project, center, RING.dot, PLATE.thickness, RING.segments),
    };
    return {
      index,
      faces: plateFaces(project, chevron(start)),
      contact: chevron(start, CONTACT.spread).map(([s, t]) => project([s, 0, t])),
      ring,
      side: index % 2 === 0 ? "below" : "above",
    };
  });
  const lastHead = (milestones.length - 1) * pitch + PLATE.length + PLATE.notch;
  const padCenter = [lastHead + PLATE.gap + GOAL.radius, 0];
  const pad = padFaces(project, padCenter);
  const [poleX, poleY] = project([padCenter[0], PLATE.thickness, padCenter[1]]);
  const badgeSize = badgeDimensions(GOAL.badge).badgeSize;
  const badge = { left: roundCoordinate(poleX - badgeSize / 2), top: roundCoordinate(poleY - GOAL.stem - badgeSize) };
  const goalStyle = styleText(options).title;
  const goalLines = wrapLines(goal, { style: goalStyle, maxWidth: LABEL.width * styleGeometry(options).textScale, measureText });
  const goalText = { lines: goalLines, x: badge.left + badgeSize + GOAL.gap, y: roundCoordinate(badge.top + (badgeSize - goalLines.height) / 2) };
  const goalBox = { left: badge.left, top: Math.min(badge.top, goalText.y), right: goalText.x + goalLines.width, bottom: Math.max(badge.top + badgeSize, goalText.y + goalLines.height) };

  const silhouette = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];
  const obstacles = [
    ...plates.flatMap((plate) => silhouette(plate.faces).map((polygon) => ({ index: plate.index, polygon }))),
    ...silhouette(pad).map((polygon) => ({ index: -1, polygon })),
    { index: -1, polygon: boxPolygon(goalBox) },
    { index: -1, polygon: [[poleX - 1, poleY], [poleX + 1, poleY], [poleX + 1, badge.top + badgeSize], [poleX - 1, badge.top + badgeSize]] },
  ];
  const markers = plates.map((plate) => {
    const ring = boundsOf(plate.ring.outer), [x] = plate.ring.dot.reduce(([sx, sy], [px, py]) => [sx + px / RING.segments, sy + py / RING.segments], [0, 0]);
    return { index: plate.index, side: plate.side, x: roundCoordinate(x), top: ring.top, bottom: ring.bottom };
  });
  const blocks = milestones.map((milestone) => measureBlock(milestone, measureText, options));
  const labels = placeLabels(markers, blocks, obstacles);

  const ink = [
    ...obstacles.flatMap((obstacle) => obstacle.polygon),
    ...plates.flatMap((plate) => plate.contact),
    ...labels.flatMap((label) => boxPolygon(label.box)),
  ];
  const content = boundsOf(ink);
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: 400, measureText });
  const noteBox = { left: content.left, top: content.bottom + NOTE.gap, right: content.left + note.width, bottom: content.bottom + NOTE.gap + note.height };
  const all = { ...content, right: Math.max(content.right, noteBox.right), bottom: noteBox.bottom };
  const geometry = styleGeometry(options), pad2 = geometry.padding;
  const dx = pad2 - all.left, dy = pad2 - all.top;
  const move = (points) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
  const moveFaces = (faces) => ({ top: move(faces.top), sides: faces.sides.map((side) => ({ ...side, points: move(side.points) })) });

  return {
    width: evenCeil(all.right - all.left + pad2 * 2),
    height: evenCeil(all.bottom - all.top + pad2 * 2),
    geometry,
    icon,
    plates: [...plates].reverse().map((plate) => ({
      index: plate.index,
      faces: moveFaces(plate.faces),
      contact: move(plate.contact),
      ring: { outer: move(plate.ring.outer), inner: move(plate.ring.inner), dot: move(plate.ring.dot) },
    })),
    pad: { faces: moveFaces(pad), contact: move(circle(project, padCenter, GOAL.radius + CONTACT.spread, 0, GOAL.segments)) },
    pole: { x: roundCoordinate(poleX + dx), from: roundCoordinate(poleY + dy), to: roundCoordinate(badge.top + badgeSize + dy) },
    badge: { left: roundCoordinate(badge.left + dx), top: roundCoordinate(badge.top + dy) },
    goal: { lines: goalLines, x: roundCoordinate(goalText.x + dx), y: roundCoordinate(goalText.y + dy) },
    labels: labels.map((label) => {
      const marker = markers[label.index], block = blocks[label.index], below = label.side === "below";
      const box = { left: label.box.left + dx, top: label.box.top + dy, right: label.box.right + dx };
      return {
        index: label.index,
        block,
        anchor: below ? "start" : "end",
        x: roundCoordinate(below ? box.left : box.right),
        pillX: roundCoordinate(below ? box.left : box.right - block.pill.width),
        top: roundCoordinate(box.top),
        leader: { x: roundCoordinate(marker.x + dx), from: roundCoordinate((below ? marker.bottom : marker.top) + dy), to: roundCoordinate((below ? label.leader.bottom : label.leader.top) + dy) },
      };
    }),
    note: { lines: note, x: roundCoordinate(noteBox.left + dx), y: roundCoordinate(noteBox.top + dy) },
  };
}

// The ring lying on a plate's top: a surface-colored annulus with a dot at its center, both foreshortened by the camera.
function RingMarker({ ring }) {
  const { colors } = useTheme();
  const path = (points) => `M${points.map((point) => point.join(",")).join("L")}Z`;
  return <g>
    <path d={`${path(ring.outer)}${path([...ring.inner].reverse())}`} fill={colors.surface} fillRule="evenodd" />
    <polygon points={toPoints(ring.dot)} fill={colors.surface} />
  </g>;
}

export function ChevronRoadBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const count = layout.labels.length;
  const accents = itemColors(count, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const goalColor = accents[count - 1];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.pad.contact} />
    <StyleSolid faces={layout.pad.faces} color={goalColor} treatment={paint} />
    {layout.plates.map((plate) => <g key={plate.index}>
      <SolidShadow kind="contact" points={plate.contact} />
      <StyleSolid faces={plate.faces} color={accents[plate.index]} treatment={paint} />
      <RingMarker ring={plate.ring} />
    </g>)}
    <Connector x1={layout.pole.x} y1={layout.pole.from} x2={layout.pole.x} y2={layout.pole.to} lineWidth={2} />
    <Badge icon={layout.icon} size={GOAL.badge} x={layout.badge.left} y={layout.badge.top} color={goalColor} />
    <TextLines textLines={layout.goal.lines} x={layout.goal.x} y={layout.goal.y} textColor={colors.strong} />
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.x} y1={label.leader.from} x2={label.leader.x} y2={label.leader.to} />
      <Pill pill={label.block.pill} x={label.pillX} y={label.top} color={accents[label.index]} />
      <TitleBlock titleBlock={label.block.text} x={label.x} y={label.top + label.block.pill.height + LABEL.pillGap} anchor={label.anchor} />
    </g>)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
