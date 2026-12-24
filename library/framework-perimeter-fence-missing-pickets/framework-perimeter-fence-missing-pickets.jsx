import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, boxesOverlap, contactShadow, evenCeil, floorCirclePoint,
  intersectParts, isometricProjection, mixHex, paletteColor, prismFaces, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric: floor units recede unitY per unit across, heights rise unitZ per unit.
const VIEW = Object.freeze({ unitX: 0.866, unitY: 0.5, unitZ: 1 });
// The picket pitch in floor units: the whole fence aims at target units around, within min and max per picket.
const PITCH = Object.freeze({ target: 1000, min: 10, max: 20 });
// A picket: its width as a share of the pitch, board thickness, height to the shoulders, and its point as a share of
// its width.
const PICKET = Object.freeze({ width: 0.62, thickness: 2.5, height: 34, tip: 0.5 });
// Corner posts between sections: square side and height.
const POST = Object.freeze({ size: 7, height: 42 });
// Two rails behind the pickets: thickness, depth and the heights they run at.
const RAIL = Object.freeze({ thickness: 2, depth: 3, levels: [8, 24] });
// A fallen picket lies offset units past the fence line, turned turn degrees off square, alternating sides.
const FALLEN = Object.freeze({ offset: 3, turn: 12 });
// The ground slab reaches margin units past the fence and is height units thick.
const GROUND = Object.freeze({ margin: 46, height: 8 });
// Section labels: text columns up to maxText wide, gap px clear of the drawing, spread px apart, pushed out step px at a
// time; the anchor dot's radius and the gap between a label's lines.
const LABEL = Object.freeze({ maxText: 170, gap: 12, spread: 10, step: 2, dot: 3, lineGap: 2, centered: 22 });
// The key under the drawing: gap px below it, lines up to maxText wide.
const KEY = Object.freeze({ gap: 18, maxText: 420, lineGap: 3 });
// Material mixes: the ground slab from the edge role and the lawn from emerald toward the surface, pickets near the
// surface, posts and rails from the rule role.
const TONE = Object.freeze({ ground: 0.5, lawn: 0.78, picket: 0.06, post: 0.25 });

const SOLVE_STEPS = 80;
const PLACE_LIMIT = 400;

const add = (a, b, scale = 1) => [a[0] + b[0] * scale, a[1] + b[1] * scale];
const unit = ([u, v]) => [u / Math.hypot(u, v), v / Math.hypot(u, v)];
const facesViewer = ([u, v]) => u + v > 0;
const depthOf = ([u, v]) => u + v;
const degrees = (radians) => (radians * 180) / Math.PI;

// The central angles of a polygon inscribed in a circle whose sides are the given chords, in order: every chord's
// angle on the circle that closes them, found by bisection on the radius. When the longest chord is too long for the
// circle's center to lie inside the polygon, its angle is what the others leave of the full turn.
function inscribedSteps(chords) {
  const longest = Math.max(...chords), index = chords.indexOf(longest);
  const arcs = (radius) => chords.map((chord) => 2 * Math.asin(Math.min(1, chord / (2 * radius))));
  const others = (radius) => arcs(radius).reduce((sum, arc, at) => (at === index ? sum : sum + arc), 0);
  const centered = arcs(longest / 2).reduce((sum, arc) => sum + arc, 0) >= 2 * Math.PI;
  const miss = (radius) => (centered ? arcs(radius).reduce((sum, arc) => sum + arc, 0) - 2 * Math.PI : others(radius) - arcs(radius)[index]);
  let low = longest / 2, high = chords.reduce((sum, chord) => sum + chord, 0);
  const lowSign = Math.sign(miss(low));
  for (let step = 0; step < SOLVE_STEPS; step++) {
    const middle = (low + high) / 2;
    if (Math.sign(miss(middle)) === lowSign) low = middle;
    else high = middle;
  }
  const radius = (low + high) / 2, steps = arcs(radius);
  steps[index] = 2 * Math.PI - others(radius);
  return { radius, steps };
}

// A convex [u, v] polygon grown by margin on every side: each side moved out along its normal, corners where moved
// neighbours meet.
function grownPolygon(polygon, outward, margin) {
  const lines = polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return { point: add(point, outward[index], margin), direction: [next[0] - point[0], next[1] - point[1]] };
  });
  return lines.map((line, index) => {
    const previous = lines[(index + lines.length - 1) % lines.length];
    const cross = previous.direction[0] * line.direction[1] - previous.direction[1] * line.direction[0];
    const offset = [line.point[0] - previous.point[0], line.point[1] - previous.point[1]];
    const along = (offset[0] * line.direction[1] - offset[1] * line.direction[0]) / cross;
    return add(previous.point, previous.direction, along);
  });
}

// A standing picket centered on the floor origin: a board along `along`, thickness across `across`, its two broad faces
// running up into a point and the two slanted top faces joined into one lit top.
function standingFaces(project, along, across, width) {
  const half = width / 2, depth = PICKET.thickness / 2, rise = PICKET.height, peak = rise + width * PICKET.tip;
  const at = (s, r, z) => project([along[0] * s + across[0] * r, along[1] * s + across[1] * r, z]);
  const floor = (s, r) => [along[0] * s + across[0] * r, along[1] * s + across[1] * r];
  const footprint = [floor(-half, -depth), floor(half, -depth), floor(half, depth), floor(-half, depth)];
  const body = prismFaces(project, footprint, 0, rise);
  const broad = new Map([[at(-half, -depth, 0).join(","), -depth], [at(half, depth, 0).join(","), depth]]);
  const sides = body.sides.map((side) => {
    const r = broad.get(side.points[0].join(","));
    return r === undefined ? side : { ...side, points: [side.points[0], side.points[1], side.points[2], at(0, r, peak), side.points[3]] };
  });
  const top = [[-half, -depth, rise], [0, -depth, peak], [half, -depth, rise], [half, depth, rise], [0, depth, peak], [-half, depth, rise]].map(([s, r, z]) => at(s, r, z));
  return { top, sides };
}

// A picket lying flat on the floor, its foot offset past the fence line and its point toward `fall`, turned by turn
// degrees.
function fallenFaces(project, fall, width, turn) {
  const radians = (turn * Math.PI) / 180;
  const axis = [fall[0] * Math.cos(radians) - fall[1] * Math.sin(radians), fall[0] * Math.sin(radians) + fall[1] * Math.cos(radians)];
  const across = [-axis[1], axis[0]], half = width / 2, length = PICKET.height, peak = length + width * PICKET.tip;
  const point = (along, side) => add(add([0, 0], axis, along), across, side);
  const outline = [point(FALLEN.offset, -half), point(FALLEN.offset, half), point(FALLEN.offset + length, half), point(FALLEN.offset + peak, 0), point(FALLEN.offset + length, -half)];
  return prismFaces(project, outline, 0, PICKET.thickness);
}

// The fence: section corners on an inscribed polygon, pickets at one shared pitch, gaps spread evenly in each section.
function fenceGeometry(sections) {
  const total = sections.reduce((sum, section) => sum + section.plannedCount, 0);
  const pitch = Math.min(PITCH.max, Math.max(PITCH.min, PITCH.target / total));
  const { radius, steps } = inscribedSteps(sections.map((section) => section.plannedCount * pitch + POST.size));
  let angle = -degrees(steps[0]) / 2;
  const corners = steps.map((step) => {
    const point = floorCirclePoint([0, 0], radius, angle);
    angle += degrees(step);
    return point;
  });
  const area = corners.reduce((sum, [u, v], index) => {
    const [nextU, nextV] = corners[(index + 1) % corners.length];
    return sum + u * nextV - nextU * v;
  }, 0);
  const outward = corners.map((corner, index) => {
    const [du, dv] = unit([corners[(index + 1) % corners.length][0] - corner[0], corners[(index + 1) % corners.length][1] - corner[1]]);
    return area > 0 ? [dv, -du] : [-dv, du];
  });
  const fence = sections.map((section, index) => {
    const start = corners[index], end = corners[(index + 1) % corners.length];
    const along = unit([end[0] - start[0], end[1] - start[1]]), out = outward[index];
    const missing = section.plannedCount - section.actualCount;
    const gaps = new Set(Array.from({ length: missing }, (_, gap) => Math.floor(((gap + 0.5) * section.plannedCount) / missing)));
    const slots = Array.from({ length: section.plannedCount }, (_, slot) => ({ slot, at: add(start, along, POST.size / 2 + (slot + 0.5) * pitch), missing: gaps.has(slot) }));
    return { index, section, start, end, along, out, fall: facesViewer(out) ? out : [-out[0], -out[1]], slots, middle: add(start, along, Math.hypot(end[0] - start[0], end[1] - start[1]) / 2) };
  });
  return { pitch, corners, outward, fence };
}

// Every solid of the fence in paint order, back to front: each section's rails, pickets and fallen pickets (rails on the
// inside, so after the pickets where the inside faces the viewer), and each corner post once both its sections are down.
function fencePieces(project, prototypeProject, geometry) {
  const width = geometry.pitch * PICKET.width, prototypes = [], pieces = [];
  const painted = new Set(), count = geometry.fence.length;
  const order = [...geometry.fence].sort((a, b) => depthOf(a.middle) - depthOf(b.middle));
  const post = (index) => {
    const [u, v] = geometry.corners[index];
    pieces.push({ material: "post", faces: boxFaces(project, [u - POST.size / 2, v - POST.size / 2, 0], [POST.size, POST.size, POST.height]) });
  };
  for (const part of order) {
    const key = (kind) => [kind, part.index, ...part.along, ...part.fall].map((value) => (typeof value === "number" ? Math.round(value * 1e4) : value)).join("_") + `_${geometry.pitch}`;
    const standing = { key: key("standing"), material: "picket", faces: standingFaces(prototypeProject, part.along, part.out, width) };
    const fallen = [1, -1].map((side) => ({ key: key(`fallen${side}`), material: "picket", faces: fallenFaces(prototypeProject, part.fall, width, side * FALLEN.turn) }));
    prototypes.push(standing, ...fallen);
    const inside = [-part.out[0], -part.out[1]], reach = Math.hypot(part.end[0] - part.start[0], part.end[1] - part.start[1]) - POST.size;
    const rails = RAIL.levels.map((level) => {
      const near = add(add(part.start, part.along, POST.size / 2), inside, PICKET.thickness / 2), far = add(near, part.along, reach);
      const outline = [near, far, add(far, inside, RAIL.thickness), add(near, inside, RAIL.thickness)];
      return { material: "post", faces: prismFaces(project, outline, level, RAIL.depth) };
    });
    const standingPieces = part.slots.filter((slot) => !slot.missing).sort((a, b) => depthOf(a.at) - depthOf(b.at)).map((slot) => ({ use: standing.key, at: project([...slot.at, 0]) }));
    const fallenPieces = part.slots.filter((slot) => slot.missing).sort((a, b) => depthOf(a.at) - depthOf(b.at)).map((slot, order) => ({ use: fallen[order % 2].key, at: project([...slot.at, 0]) }));
    pieces.push(...(facesViewer(inside) ? [...standingPieces, ...rails] : [...rails, ...standingPieces]), ...fallenPieces);
    painted.add(part.index);
    [part.index, (part.index + 1) % count].forEach((corner) => {
      if (painted.has(corner) && painted.has((corner + count - 1) % count)) post(corner);
    });
  }
  return { prototypes, pieces };
}

const LABEL_SIDES = Object.freeze({
  top: { anchor: "middle", dx: 0, dy: -1 }, bottom: { anchor: "middle", dx: 0, dy: 1 },
  right: { anchor: "start", dx: 1, dy: 0 }, left: { anchor: "end", dx: -1, dy: 0 },
});

function labelSide([x, y], [cx, cy]) {
  const angle = degrees(Math.atan2(x - cx, cy - y));
  if (Math.abs(angle) <= LABEL.centered) return "top";
  if (Math.abs(angle) >= 180 - LABEL.centered) return "bottom";
  return angle > 0 ? "right" : "left";
}

function labelBox([x, y], side, reach, text) {
  const { anchor, dx, dy } = LABEL_SIDES[side];
  const textX = roundCoordinate(x + dx * reach);
  const left = anchor === "start" ? textX : anchor === "end" ? textX - text.width : textX - text.width / 2;
  const top = dy < 0 ? y - reach - text.height : dy > 0 ? y + reach : y - text.height / 2;
  return { side, anchor, textX, left: roundCoordinate(left), top: roundCoordinate(top), right: roundCoordinate(left + text.width), bottom: roundCoordinate(top + text.height) };
}

const ringOf = (box, gap) => [[box.left - gap, box.top - gap], [box.right + gap, box.top - gap], [box.right + gap, box.bottom + gap], [box.left - gap, box.bottom + gap]];

// The first box along the label's side, pushed out from its anchor, that clears the drawing and every label placed
// before it.
function placeLabel(anchor, side, text, obstacles, placed) {
  for (let step = 0; step < PLACE_LIMIT; step++) {
    const box = labelBox(anchor, side, LABEL.gap + step * LABEL.step, text);
    const clear = obstacles.every((obstacle) => !intersectParts(ringOf(box, LABEL.gap), obstacle).length) && placed.every((other) => !boxesOverlap(box, other, LABEL.spread));
    if (clear) return box;
  }
  throw new Error("A fence section's label found no clear place");
}

const leaderEnd = (box) => ({
  top: [box.textX, box.bottom + 2], bottom: [box.textX, box.top - 2],
  right: [box.left - 4, box.top + box.titleCenter], left: [box.right + 4, box.top + box.titleCenter],
})[box.side];

export function layoutPerimeterFence({ sections, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const geometry = fenceGeometry(sections);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const { prototypes, pieces } = fencePieces(project, project, geometry);
  const ground = grownPolygon(geometry.corners, geometry.outward, GROUND.margin);
  const lift = (polygon, z) => polygon.map(([u, v]) => project([u, v, z]));
  const obstacles = [lift(ground, 0), lift(ground, -GROUND.height), lift(geometry.corners, POST.height)];
  const centroid = geometry.corners.reduce((sum, corner) => add(sum, corner, 1 / geometry.corners.length), [0, 0]);
  const center = project([...centroid, PICKET.height / 2]);

  const placed = [];
  const labels = geometry.fence.map((part) => {
    const { section } = part, missing = section.plannedCount - section.actualCount;
    const title = wrapLines(section.label, { style: style.title, maxWidth: LABEL.maxText, wordCap: Infinity, measureText });
    const counts = wrapLines(localize("{0} of {1} in place, {2} missing", [section.actualCount, section.plannedCount, missing]), { style: TYPE_SCALE.small, maxWidth: LABEL.maxText, wordCap: Infinity, measureText });
    const text = { title, counts, width: Math.ceil(Math.max(title.width, counts.width)), height: title.height + LABEL.lineGap + counts.height };
    const anchor = project([...part.middle, PICKET.height]);
    const box = { ...placeLabel(anchor, labelSide(anchor, center), text, obstacles, placed), titleCenter: title.height / 2 };
    placed.push(box);
    return { index: part.index, text, box, anchor, leader: { from: anchor, to: leaderEnd(box) } };
  });

  const planned = sections.reduce((sum, section) => sum + section.plannedCount, 0), actual = sections.reduce((sum, section) => sum + section.actualCount, 0);
  const keyLines = [
    wrapLines(localize("{0}: {1} of {2} in place, {3} missing", [valueLabel, actual, planned, planned - actual]), { style: TYPE_SCALE.smallStrong, maxWidth: KEY.maxText, measureText }),
    wrapLines(localize("One picket per item; gaps are spaced evenly within each section"), { style: TYPE_SCALE.small, maxWidth: KEY.maxText, measureText }),
  ];

  const points = [...obstacles.flat(), ...placed.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]])];
  const left = Math.min(...points.map(([x]) => x)), right = Math.max(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y)), drawnBottom = Math.max(...points.map(([, y]) => y));
  const keyWidth = Math.max(...keyLines.map((lines) => lines.width)), keyTop = drawnBottom + KEY.gap;
  const keyHeight = keyLines[0].height + KEY.lineGap + keyLines[1].height;
  const shift = [Math.ceil(padding - Math.min(left, (left + right) / 2 - keyWidth / 2)), Math.ceil(padding - top)];
  const contentRight = Math.max(right, (left + right) / 2 + keyWidth / 2);

  return {
    width: evenCeil(contentRight + shift[0] + padding),
    height: evenCeil(keyTop + keyHeight + shift[1] + padding),
    shift,
    shadow: contactShadow(project, ground, -GROUND.height, 3),
    ground: prismFaces(project, ground, -GROUND.height, GROUND.height),
    lawn: lift(geometry.corners, 0),
    prototypes, pieces, labels,
    key: { x: roundCoordinate((left + right) / 2), lines: keyLines, tops: [keyTop, keyTop + keyLines[0].height + KEY.lineGap] },
  };
}

export function PerimeterFenceBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const materials = {
    picket: mixHex(colors.surface, colors.rule, TONE.picket),
    post: mixHex(colors.rule, colors.surface, TONE.post),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const prototypeId = (prototype) => scopedId("perimeter-fence", [prototype.key, materials[prototype.material]]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <defs>
        {layout.prototypes.map((prototype) => <g key={prototype.key} id={prototypeId(prototype)}>
          <StyleSolid faces={prototype.faces} color={materials[prototype.material]} treatment={paint} />
        </g>)}
      </defs>
      <SolidShadow points={layout.shadow} kind="contact" />
      <StyleSolid faces={layout.ground} color={mixHex(colors.edge, colors.surface, TONE.ground)} treatment={paint} />
      <StyleShape points={layout.lawn} color={mixHex(paletteColor("emerald"), colors.surface, TONE.lawn)} treatment={paint} radius={2} />
      {layout.pieces.map((piece, index) => (piece.use
        ? <use key={index} href={`#${prototypeId(layout.prototypes.find((prototype) => prototype.key === piece.use))}`} x={piece.at[0]} y={piece.at[1]} />
        : <StyleSolid key={index} faces={piece.faces} color={materials[piece.material]} treatment={paint} />))}
      {layout.labels.map((label) => <g key={label.index}>
        <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
        <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={accentShade(accent, theme)} />
        <TextLines textLines={label.text.title} x={label.box.textX} y={label.box.top} anchor={label.box.anchor} textColor={colors.strong} />
        <TextLines textLines={label.text.counts} x={label.box.textX} y={label.box.top + label.text.title.height + LABEL.lineGap} anchor={label.box.anchor} textColor={colors.body} />
      </g>)}
      <TextLines textLines={layout.key.lines[0]} x={layout.key.x} y={layout.key.tops[0]} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={layout.key.lines[1]} x={layout.key.x} y={layout.key.tops[1]} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
