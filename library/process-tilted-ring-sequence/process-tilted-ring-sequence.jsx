import React from "react";
import {
  Connector, Marker, SOLID_FACE_RADIUS, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, TitleBlock, anyBoxesOverlap, centeredBaseline, evenCeil,
  intersectParts, isometricProjection, itemColors, markerExtent, measureLines, mixHex, rampColors, roundCoordinate, scopedId, styleGeometry, useTheme,
  visibleParts, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// World coordinates are [across, depth, height]: across runs right on the page, depth toward the viewer, height up. The
// viewer looks down at tilt (page pixels of depth per unit), the kit's projection with its floor turned to face the page.
const VIEW = Object.freeze({ tilt: 0.42 });
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: VIEW.tilt * Math.SQRT1_2, unitZ: 1 });
// Every ring is the same hollow cylinder: outer and inner radius, and its depth along the axis.
const RING = Object.freeze({ outer: 94, inner: 46, depth: 56 });
// Rims are sampled every 5°, so each half turn between the silhouette lines is an exact run of samples.
const SAMPLES = 72;
// How far each ring turns its face to the right of the viewer, in degrees: the first ring most, the last least, so the
// row curves as it goes.
const TURN = Object.freeze({ first: 40, last: 16 });
// Neighbouring rings keep this much depth between their footprints, so each stands wholly in front of the next.
const STAGGER = Object.freeze({ clearance: 6 });
// The page distance between ring centers: searched upward from what the text needs, in steps, up to a ceiling.
const PITCH = Object.freeze({ min: 96, step: 4, max: 240 });
// The step number on each ring's face, pad px clear of its rims: tried at spots round the face's middle circle every step
// degrees from its lowest point on the page, up to reach degrees either way, so it sits where the slanted band is level.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, pad: 3, step: 5, reach: 70 });
// Step text: wrap width, the clear gap kept between text blocks on one side and around rings, and the least leader run.
const TEXT = Object.freeze({ maxWidth: 176, gap: 18, clear: 6, leader: 20 });
const MARKER = Object.freeze({ size: "sm" });
const PAD = 24;
// The shared light, from above and the +v side (front left), as the kit lights every projected solid: a face turned to it
// mixes up to lit toward the light role, a face turned away up to shaded toward the shade role, and a face lit like the
// kit's +v box face keeps the base color.
const LIGHT = unit3([-0.5, 0.5, 1]);
const SIDE_LIGHT = dot3([-Math.SQRT1_2, Math.SQRT1_2, 0], LIGHT);
const SHADE = Object.freeze({ lit: 0.35, shaded: 0.36 });
// How the default single-accent ramp runs from the first ring (faintest) to the last.
const RAMP = Object.freeze({ faintest: 0.4 });
const VIEWER = unit3([0, 1, VIEW.tilt]);
const UP = [0, 0, 1];
const FAR = 1e5;

function unit3(vector) {
  const length = Math.hypot(...vector);
  return vector.map((part) => part / length);
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

const add3 = (a, b, scale = 1) => a.map((part, index) => part + b[index] * scale);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const ringPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

const halfTurn = (from) => Array.from({ length: SAMPLES / 2 + 1 }, (_, step) => from + (Math.PI * step) / (SAMPLES / 2));
const fullTurn = Array.from({ length: SAMPLES }, (_, step) => (2 * Math.PI * step) / SAMPLES);

// The outward normal of a ring's wall at angle round its axis (0 along across, π/2 straight up).
const normalAt = (ring, angle) => add3(ring.across.map((part) => part * Math.cos(angle)), UP, Math.sin(angle));

// Floor outline of a ring standing at depth: the rectangle its cylinder covers seen from straight above, [across, depth].
function footprint(ring, depth) {
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([along, side]) => [
    ring.x + ring.axis[0] * along * RING.depth / 2 + ring.across[0] * side * RING.outer,
    depth + ring.axis[1] * along * RING.depth / 2 + ring.across[1] * side * RING.outer,
  ]);
}

function depthsAt(polygon, x) {
  const depths = polygon.flatMap((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    if (point[0] === x) return [point[1]];
    if (next[0] === point[0] || (point[0] - x) * (next[0] - x) > 0) return [];
    return [point[1] + (next[1] - point[1]) * (x - point[0]) / (next[0] - point[0])];
  });
  return [Math.min(...depths), Math.max(...depths)];
}

// How far forward a ring whose footprint at depth 0 is `behind` may stand and still lie wholly behind `front`: at every
// across position both cover, its nearest edge stays clearance behind front's farthest. Along any line of sight across is
// fixed and depth only falls, so front is always met first. Infinity when they share no across position.
function depthRoom(front, behind) {
  const xs = [front, behind].map((polygon) => polygon.map(([x]) => x));
  const low = Math.max(Math.min(...xs[0]), Math.min(...xs[1])), high = Math.min(Math.max(...xs[0]), Math.max(...xs[1]));
  if (low >= high) return Infinity;
  const probes = [low, high, ...xs.flat().filter((x) => x > low && x < high)];
  return Math.min(...probes.map((x) => depthsAt(front, x)[0] - depthsAt(behind, x)[1])) - STAGGER.clearance;
}

// What the viewer sees of one ring, as page polygons: the silhouette (back rim where the outer wall faces the viewer, front
// rim elsewhere), the face's outer and inner rims, the lens seen straight through both openings, the shading runs of the
// outer wall and the bore, and the lit rim where the face meets the visible outer wall.
function ringView(ring, page) {
  const center = [ring.x, ring.depth, VIEW.tilt * ring.depth];
  const rim = (side, radius, angle) => page(add3(add3(center, ring.axis, (side * RING.depth) / 2), normalAt(ring, angle), radius));
  const facing = Math.atan2(dot3(UP, VIEWER), dot3(ring.across, VIEWER));
  const wallSide = halfTurn(facing - Math.PI / 2), boreSide = halfTurn(facing + Math.PI / 2);
  const silhouette = withoutRepeats([...wallSide.map((angle) => rim(-1, RING.outer, angle)), ...boreSide.map((angle) => rim(1, RING.outer, angle))]);
  const face = fullTurn.map((angle) => rim(1, RING.outer, angle));
  const opening = fullTurn.map((angle) => rim(1, RING.inner, angle));
  const backOpening = fullTurn.map((angle) => rim(-1, RING.inner, angle));
  const lens = intersectParts(opening, backOpening)[0]?.[0] ?? null;

  // Wall shading runs across the ring, perpendicular to its axis on the page: every line along the wall keeps one normal.
  const [ax, ay] = page(add3(center, ring.axis)), [cx, cy] = page(center);
  const across = [-(ay - cy), ax - cx].map((part) => part / Math.hypot(ax - cx, ay - cy));
  const shading = (side, radius, angles, outward) => {
    const runs = angles.map((angle) => ({ along: dot3([...rim(side, radius, angle), 0], [...across, 0]), normal: normalAt(ring, angle).map((part) => part * outward) }));
    const low = Math.min(...runs.map((run) => run.along)), high = Math.max(...runs.map((run) => run.along));
    return {
      from: across.map((part) => roundCoordinate(part * low)),
      to: across.map((part) => roundCoordinate(part * high)),
      stops: runs.map((run) => ({ offset: roundCoordinate((run.along - low) / (high - low)), normal: run.normal })).sort((a, b) => a.offset - b.offset),
      middle: normalAt(ring, facing + (outward > 0 ? 0 : Math.PI)).map((part) => part * outward),
    };
  };
  const xs = silhouette.map(([x]) => x), ys = silhouette.map(([, y]) => y);
  return {
    silhouette, face, opening, lens,
    axis: ring.axis,
    wall: shading(-1, RING.outer, wallSide, 1),
    bore: shading(1, RING.inner, boreSide, -1),
    rim: wallSide.map((angle) => rim(1, RING.outer, angle)),
    numberSpots: numberSpots((angle) => rim(1, (RING.outer + RING.inner) / 2, angle)),
    box: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) },
  };
}

// Spots on the face's middle circle, from its lowest point on the page outward either way.
function numberSpots(middle) {
  const lowest = fullTurn.reduce((best, angle) => (middle(angle)[1] > middle(best)[1] ? angle : best), fullTurn[0]);
  const offsets = [0];
  for (let offset = NUMBER.step; offset <= NUMBER.reach; offset += NUMBER.step) offsets.push(offset, -offset);
  return offsets.map((offset) => middle(lowest + (offset * Math.PI) / 180));
}

const corners = (box) => [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
const covers = (polygon, box) => intersectParts(corners(box), polygon).length > 0;

// The highest (pick Math.min) or lowest (Math.max) page y any polygon reaches between left and right.
function stripReach(polygons, left, right, pick) {
  const strip = corners({ left, right, top: -FAR, bottom: FAR });
  const ys = polygons.flatMap((polygon) => intersectParts(polygon, strip).flatMap((rings) => rings[0].map(([, y]) => y)));
  return ys.length ? pick(...ys) : undefined;
}

function arrange(steps, pitch, blocks, numbers, page) {
  const count = steps.length;
  const rings = steps.map((_, index) => {
    const turn = ((TURN.first + ((TURN.last - TURN.first) * index) / (count - 1)) * Math.PI) / 180;
    return { index, x: index * pitch, axis: [Math.sin(turn), Math.cos(turn), 0], across: [Math.cos(turn), -Math.sin(turn), 0] };
  });
  rings.forEach((ring, index) => {
    const own = footprint(ring, 0);
    const rooms = rings.slice(0, index).map((front) => depthRoom(footprint(front, front.depth), own));
    ring.depth = index ? Math.min(rings[index - 1].depth, ...rooms) : 0;
  });
  const views = rings.map((ring) => ringView(ring, page));

  const capHeight = 2 * centeredBaseline(0, NUMBER.style) - NUMBER.style.lineSpacing;
  // Each number takes the first spot inside its face that no nearer ring (every earlier one) hides.
  const labels = views.map((view, index) => {
    const number = numbers[index];
    const fitting = view.numberSpots.map(([x, y]) => ({
      number, x: roundCoordinate(x), y: roundCoordinate(y - NUMBER.style.lineSpacing / 2),
      box: { left: x - number.width / 2 - NUMBER.pad, right: x + number.width / 2 + NUMBER.pad, top: y - capHeight / 2 - NUMBER.pad, bottom: y + capHeight / 2 + NUMBER.pad },
    })).filter((label) => !visibleParts(corners(label.box), [view.face]).length && !covers(view.opening, label.box));
    if (!fitting.length) throw new Error(`Step ${index + 1}'s number does not fit its ring's face`);
    return fitting.find((label) => views.slice(0, index).every((nearer) => !covers(nearer.silhouette, label.box))) ?? null;
  });
  if (labels.includes(null)) return null;

  const silhouettes = views.map((view) => view.silhouette);
  const texts = blocks.map((block, index) => {
    const side = index % 2 ? "above" : "below", view = views[index];
    const x = roundCoordinate((view.box.left + view.box.right) / 2);
    const left = x - block.width / 2, right = x + block.width / 2;
    const reach = stripReach(silhouettes, left - TEXT.clear, right + TEXT.clear, side === "above" ? Math.min : Math.max);
    const anchorY = stripReach([view.silhouette], x - 0.5, x + 0.5, side === "above" ? Math.min : Math.max);
    return { index, side, block, x, left, right, reach, anchorY };
  });
  const aboveLine = Math.min(...texts.filter((text) => text.side === "above").map((text) => text.reach)) - TEXT.leader;
  const belowLine = Math.max(...texts.filter((text) => text.side === "below").map((text) => text.reach)) + TEXT.leader;
  const markerReach = markerExtent(MARKER.size);
  const placed = texts.map((text) => {
    const top = text.side === "above" ? aboveLine - text.block.height : belowLine;
    const lineY = text.side === "above" ? aboveLine : belowLine;
    const anchorY = roundCoordinate(text.anchorY);
    const leaderEnd = roundCoordinate(text.side === "above" ? anchorY - markerReach : anchorY + markerReach);
    return { ...text, top: roundCoordinate(top), lineY: roundCoordinate(lineY), anchorY, leaderEnd, box: { left: text.left, right: text.right, top, bottom: top + text.block.height } };
  });
  for (const side of ["above", "below"]) {
    if (anyBoxesOverlap(placed.filter((text) => text.side === side).map((text) => text.box), TEXT.gap)) return null;
  }
  // Each leader runs clear of every other ring, and each marker sits on a part of its own ring no nearer ring hides.
  const clearLeaders = placed.every((text) => {
    const run = { left: text.x - 1, right: text.x + 1, top: Math.min(text.lineY, text.anchorY), bottom: Math.max(text.lineY, text.anchorY) };
    const marker = { left: text.x - markerReach, right: text.x + markerReach, top: text.anchorY - markerReach, bottom: text.anchorY + markerReach };
    return views.every((view, index) => index === text.index || (!covers(view.silhouette, run) && (index > text.index || !covers(view.silhouette, marker))));
  });
  if (!clearLeaders) return null;

  const ink = [...silhouettes.flat(), ...placed.flatMap((text) => corners(text.box)), ...placed.flatMap((text) => [[text.x - markerReach, text.anchorY - markerReach], [text.x + markerReach, text.anchorY + markerReach]])];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(maxX - minX + PAD * 2),
    height: evenCeil(maxY - minY + PAD * 2),
    origin: [roundCoordinate(PAD - minX), roundCoordinate(PAD - minY)],
    // Farthest first, so each nearer ring paints over the ones behind it.
    paintOrder: rings.map((ring) => ring.index).sort((a, b) => rings[a].depth - rings[b].depth || b - a),
    rings: views.map((view, index) => ({ ...view, label: labels[index] })),
    texts: placed,
  };
}

export function layoutTiltedRingSequence({ steps }, measureText) {
  const projection = isometricProjection({ x: 0, y: 0, ...UNIT });
  const page = ([x, depth, height]) => projection([(depth + x) * Math.SQRT1_2, (depth - x) * Math.SQRT1_2, height]);
  const blocks = steps.map((step) => wrapTitleBlock({ title: step.title, description: step.description }, { maxWidth: TEXT.maxWidth, wordCap: Infinity, measureText }));
  const numbers = steps.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText }));
  const needed = Math.ceil((Math.max(...blocks.map((block) => block.width)) + TEXT.gap) / 2);
  if (needed > PITCH.max) throw new TextFitError("A step's title or description has a word too long to set beside its neighbours; use shorter words");
  for (let pitch = Math.max(PITCH.min, needed); pitch <= PITCH.max; pitch += PITCH.step) {
    const layout = arrange(steps, pitch, blocks, numbers, page);
    if (layout) return layout;
  }
  throw new Error("No ring pitch keeps every step number and leader in view");
}

// A face's color where its outward normal points under the shared light.
function shadeColor(base, normal, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const lightness = dot3(normal, LIGHT);
  return lightness >= SIDE_LIGHT
    ? mixHex(base, light, SHADE.lit * Math.min(1, (lightness - SIDE_LIGHT) / (LIGHT[2] - SIDE_LIGHT)))
    : mixHex(base, shade, SHADE.shaded * Math.min(1, (SIDE_LIGHT - lightness) / (SIDE_LIGHT + LIGHT[2])));
}

// A curved wall shaded continuously across the ring: one gradient, a stop for every sampled normal.
function WallShade({ shading, base, box }) {
  const theme = useTheme();
  const stops = shading.stops.map((stop) => ({ offset: stop.offset, color: shadeColor(base, stop.normal, theme) }));
  const id = scopedId("ring-wall", [base, ...shading.from, ...shading.to, ...stops.map((stop) => `${stop.offset}${stop.color}`)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={shading.from[0]} y1={shading.from[1]} x2={shading.to[0]} y2={shading.to[1]}>
        {stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={box.left} y={box.top} width={box.right - box.left} height={box.bottom - box.top} fill={`url(#${id})`} />
  </g>;
}

// The step number reads its ink inside its face's own contrast context.
function FaceNumber({ label }) {
  const { colors } = useTheme();
  return <TextLines textLines={label.number} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />;
}

// One hollow ring: its outer wall, the face over it, the bore seen through the face's opening, and the lens straight through
// both openings cut away so whatever stands behind shows there.
function Ring({ ring, base, paint }) {
  const theme = useTheme(), lit = theme.mode !== "dark";
  const view = ringPath(ring.silhouette) + (ring.lens ? ringPath(ring.lens) : "");
  const clipId = scopedId("ring-view", [view]);
  return <g>
    <defs><clipPath id={clipId}><path d={view} clipRule="evenodd" /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <StyleShape points={ring.silhouette} color={shadeColor(base, ring.wall.middle, theme)} treatment={paint} radius={SOLID_FACE_RADIUS}>
        {lit && <WallShade shading={ring.wall} base={base} box={ring.box} />}
      </StyleShape>
      <StyleShape points={ring.face} color={shadeColor(base, ring.axis, theme)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
        <FaceNumber label={ring.label} />
      </StyleShape>
      <StyleShape points={ring.opening} color={shadeColor(base, ring.bore.middle, theme)} treatment={paint} radius={SOLID_FACE_RADIUS}>
        {lit && <WallShade shading={ring.bore} base={base} box={ring.box} />}
      </StyleShape>
      {lit && <polyline points={toPoints(ring.rim)} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  </g>;
}

export function TiltedRingSequenceBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.rings.length;
  const bases = options.colors === "palette"
    ? itemColors(count, { accent, colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: RAMP.faintest, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.paintOrder.map((index) => <Ring key={index} ring={layout.rings[index]} base={bases[index]} paint={paint} />)}
      {layout.texts.map((text) => <g key={text.index}>
        <Connector x1={text.x} y1={text.lineY} x2={text.x} y2={text.leaderEnd} />
        <Marker x={text.x} y={text.anchorY} size={MARKER.size} color={bases[text.index]} />
        <TitleBlock titleBlock={text.block} x={text.x} y={text.top} anchor="middle" />
      </g>)}
    </g>
  </g>;
}
