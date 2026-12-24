import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, cylinderFaces, diagonalFloorPoint, evenCeil, 
  isometricProjection, measureLines, mixHex, offsetBand, prismFaces, roundCoordinate, styleGeometry, styleText, sumAmounts, unionParts, useTheme, visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// The view: floor depth recedes unitY page pixels per unit; along and height are one pixel per unit.
const VIEW = Object.freeze({ unitY: 0.6 });
// Glass: inner radius, wall, solid base, inner height of the largest capacity, and the rim band's height.
const GLASS = Object.freeze({ radius: 26, wall: 2.5, base: 7, height: 132, rim: 2 });
// Streams: page width of the largest inflow, horizontal run from nozzle tip to glass center, the nozzle's default
// downward aim (drop per run), clearance inside the mouth where a stream enters, samples along an arc, the splash
// ring's radius as a multiple of the half width, and the highlight's offset as a share of the half width.
const STREAM = Object.freeze({ width: 22, run: 66, aim: 0.12, entry: 4, samples: 32, splash: 1.7, highlight: 0.35, highlightFrom: 2 });
// Nozzles, sized to their stream: tip height above the tallest rim; the tip wall as a share of the stream width (and its
// least); back radius over tip radius; coupling radius over back radius; cone length, fixed plus per back radius;
// coupling length over its radius; pipe radius over coupling radius; elbow reach, fixed plus per coupling radius;
// samples around a ring and along the elbow.
const NOZZLE = Object.freeze({
  lift: 40, lip: 0.12, minLip: 1.5, flare: 1.35, coupling: 1.2, length: 10, lengthPerRadius: 1.2, couplingLength: 0.7, pipe: 0.82, elbow: 8, elbowPerRadius: 1,
  ring: 24, samples: 20,
});
// The overflow sheet: how far its lip curls above the rim and how far down the glass the curl ends.
const SPILL = Object.freeze({ curl: 4, drop: 12, samples: 12 });
// Pool: mean radius of the largest overflow's puddle, its center offset from the glass center (along, depth), its
// stretch along the row, outline samples, the [frequency, amplitude, phase] lobes of its edge, and the
// bisection steps that size each puddle to its area.
const POOL = Object.freeze({
  radius: 52, offset: [20, 16], stretch: 1.15, samples: 48, lobes: [[3, 0.07, 0.4], [5, 0.05, 1.3], [7, 0.03, 2.1]], steps: 40,
});
// Tiles: margin around what stands on a tile, gap between tiles, label padding inside the front face, the gap between
// a row's heading and value, and between lines.
const TILE = Object.freeze({ margin: 10, gap: 16, padX: 12, padY: 10, valueGap: 12, lineGap: 2 });
// The scale key under the tiles: padding and the gap above it.
const KEY = Object.freeze({ padX: 12, padY: 7, gap: 14 });
// Material mixes from the theme's roles: tiles, metal, the coupling's darker band, glass, liquid, pool.
const TONE = Object.freeze({ tile: 0.55, metal: 0.3, coupling: 0.18, glass: 0.5, glassFront: 0.28, water: 0.35, waterEdge: 0.15, pool: 0.55 });
// Samples around every floor circle.
const ROUND = 48;

const SQRT2 = Math.sqrt(2);

const add = (point, vector, scale = 1) => point.map((value, axis) => value + vector[axis] * scale);
const unit = (vector) => {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length);
};
const cross = ([a1, a2, a3], [b1, b2, b3]) => [a2 * b3 - a3 * b2, a3 * b1 - a1 * b3, a1 * b2 - a2 * b1];
// The page direction of an [along, depth, height] vector.
const pageVector = ([along, depth, height]) => [along, VIEW.unitY * depth - height];
const floorUV = ([along, depth]) => diagonalFloorPoint([along, depth]);
const floorCircle = ([along, depth], radius, stretch = 1) => Array.from({ length: ROUND }, (_, step) => {
  const angle = (step * 2 * Math.PI) / ROUND;
  return [along + radius * stretch * Math.cos(angle), depth + radius * Math.sin(angle)];
});

function polygonArea(ring) {
  return Math.abs(ring.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    return sum + x * nextY - nextX * y;
  }, 0)) / 2;
}
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + polygonArea(outer) - holes.reduce((hole, ring) => hole + polygonArea(ring), 0), 0);

// The unit puddle outline around the origin, in [along, depth] floor units.
const PUDDLE = Array.from({ length: POOL.samples }, (_, step) => {
  const angle = (step * 2 * Math.PI) / POOL.samples;
  const radius = 1 + POOL.lobes.reduce((sum, [frequency, amplitude, phase]) => sum + amplitude * Math.sin(frequency * angle + phase), 0);
  return [radius * POOL.stretch * Math.cos(angle), radius * Math.sin(angle)];
});
const puddleAt = (center, scale) => PUDDLE.map(([along, depth]) => [center[0] + along * scale, center[1] + depth * scale]);

// The floor area a puddle of this scale leaves outside the glass standing in it.
function poolArea(scale) {
  return partsArea(visibleParts(puddleAt(POOL.offset, scale), [floorCircle([0, 0], GLASS.radius + GLASS.wall)]));
}

// The puddle scale whose area outside the glass is this share of the largest overflow's.
function poolScale(share) {
  const target = share * poolArea(POOL.radius);
  let low = 0, high = POOL.radius;
  for (let step = 0; step < POOL.steps; step += 1) {
    const middle = (low + high) / 2;
    if (poolArea(middle) < target) low = middle;
    else high = middle;
  }
  return high;
}

// The page half width of a tube of this radius whose axis runs along tangent: its widest ring offset across the
// tangent's page direction.
function tubeHalfWidth(tangent, radius) {
  const axis = unit(tangent), [px, py] = pageVector(axis), length = Math.hypot(px, py);
  const side = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), up = cross(axis, side);
  return radius * Math.max(...Array.from({ length: NOZZLE.ring }, (_, step) => {
    const angle = (step * 2 * Math.PI) / NOZZLE.ring;
    const [ox, oy] = pageVector(add(side.map((value) => value * Math.cos(angle)), up, Math.sin(angle)));
    return Math.abs(ox * py - oy * px) / length;
  }));
}

// The stream's arc from the tip, height = tip - slope * s - curve * s^2 over the horizontal run s, landing on the
// liquid's center. When the default aim would cross the rim outside the mouth, it passes through the mouth's near side.
function streamArc(tipZ, rimZ, levelZ, halfWidth) {
  const run = STREAM.run, toLevel = tipZ - levelZ, toRim = tipZ - rimZ;
  const entry = run - (GLASS.radius - halfWidth - STREAM.entry);
  let slope = STREAM.aim, curve = (toLevel - slope * run) / run ** 2;
  const crossing = (-slope + Math.sqrt(slope ** 2 + 4 * curve * toRim)) / (2 * curve);
  if (crossing < entry) {
    const determinant = entry * run * (run - entry);
    slope = (toRim * run ** 2 - toLevel * entry ** 2) / determinant;
    curve = (toLevel * entry - toRim * run) / determinant;
  }
  if (!(curve > 0)) throw new Error("A stream arc must curve downward into its glass");
  return { slope, curve };
}

function bezier(p0, p1, p2, p3, t) {
  const s = 1 - t;
  return p0.map((_, axis) => s ** 3 * p0[axis] + 3 * s * s * t * p1[axis] + 3 * s * t * t * p2[axis] + t ** 3 * p3[axis]);
}

// Every period's geometry in [along, depth, height] scene units, around a glass centered at along 0.
function periodPlan(period, scales) {
  const absorbed = Math.min(period.inflow, period.capacity), excess = Math.max(0, sumAmounts([period.inflow, -period.capacity]));
  const height = (GLASS.height * period.capacity) / scales.capacity;
  const rimZ = GLASS.base + height, levelZ = GLASS.base + (height * absorbed) / period.capacity;
  const width = (STREAM.width * period.inflow) / scales.inflow, spillWidth = (STREAM.width * excess) / scales.inflow;
  const tipZ = GLASS.base + GLASS.height + NOZZLE.lift;
  const arc = streamArc(tipZ, rimZ, levelZ, width / 2);
  const axis = unit([1, 0, -arc.slope]);
  const tipRadius = width / 2 + Math.max(NOZZLE.minLip, width * NOZZLE.lip), backRadius = tipRadius * NOZZLE.flare;
  const couplingRadius = backRadius * NOZZLE.coupling, pipeRadius = couplingRadius * NOZZLE.pipe;
  const tip = [-STREAM.run, 0, tipZ];
  const coneBack = add(tip, axis, -(NOZZLE.length + NOZZLE.lengthPerRadius * backRadius));
  const couplingBack = add(coneBack, axis, -NOZZLE.couplingLength * couplingRadius);
  const reach = NOZZLE.elbow + NOZZLE.elbowPerRadius * couplingRadius;
  const pipeTop = [couplingBack[0] - reach, 0, couplingBack[2] - reach];
  const poolScaleValue = excess > 0 ? poolScale(excess / scales.excess) : 0;
  return {
    ...period, absorbed, excess, height, rimZ, levelZ, width, spillWidth, arc, axis, tip, coneBack, couplingBack, pipeTop, reach,
    tipRadius, backRadius, couplingRadius, pipeRadius,
    puddle: excess > 0 ? puddleAt(POOL.offset, poolScaleValue) : null,
  };
}

// How far a period's parts reach from its glass center: [left, right] along, [back, front] depth.
function periodReach(plan) {
  const outer = GLASS.radius + GLASS.wall;
  const along = [plan.pipeTop[0] - plan.pipeRadius, plan.couplingBack[0] - plan.couplingRadius, -outer, outer + plan.spillWidth, ...(plan.puddle ?? []).map(([a]) => a)];
  const depth = [-outer, outer, -plan.couplingRadius, plan.couplingRadius, ...(plan.puddle ?? []).map(([, d]) => d)];
  return { left: -Math.min(...along), right: Math.max(...along), back: -Math.min(...depth), front: Math.max(...depth) };
}

// A tube part between two ring centers, as its page silhouette: the union of both rings and the band between them.
function frustumOutline(project, from, to, fromRadius, toRadius, axis) {
  const side = [0, 1, 0], up = cross(axis, side);
  const ring = (center, radius) => Array.from({ length: NOZZLE.ring }, (_, step) => {
    const angle = (step * 2 * Math.PI) / NOZZLE.ring;
    return project(add(add(center, side, radius * Math.cos(angle)), up, radius * Math.sin(angle)));
  });
  const a = ring(from, fromRadius), b = ring(to, toRadius);
  const quads = a.map((point, index) => [point, a[(index + 1) % a.length], b[(index + 1) % b.length], b[index]]);
  const [[outline]] = unionParts([a, b, ...quads]);
  const highlight = [project(add(from, up, fromRadius * 0.5)), project(add(to, up, toRadius * 0.5))];
  return { points: outline, highlight, width: Math.max(1, Math.min(fromRadius, toRadius) * 0.35) };
}

function tubeBand(project, centerline, radius) {
  const points = centerline.map(project);
  const halfWidths = centerline.map((point, index) => {
    const previous = centerline[Math.max(0, index - 1)], next = centerline[Math.min(centerline.length - 1, index + 1)];
    return tubeHalfWidth(next.map((value, axis) => value - previous[axis]), radius);
  });
  const band = offsetBand(points, halfWidths);
  return { points: band.points, highlight: offsetBand(points, halfWidths.map((half) => half * 0.45)).left, width: Math.max(1, radius * 0.3) };
}

function periodScene(place, plan, center) {
  const at = (point) => place([point[0] + center, point[1], point[2]]);
  const project = (point) => at(point);
  const uv = (point) => floorUV([point[0] + center, point[1]]);
  const outer = GLASS.radius + GLASS.wall;
  const glassFloor = uv([0, 0]);

  const pipeBase = [plan.pipeTop[0], 0, 0];
  const pipe = cylinderFaces(place.uvProject, [...uv(pipeBase), 0], plan.pipeRadius / SQRT2, plan.pipeTop[2]);
  const pipeShadow = contactShadow(place.uvProject, floorCircle(pipeBase, plan.pipeRadius).map(uv), 0, 2);
  const elbowLine = Array.from({ length: NOZZLE.samples + 1 }, (_, step) => bezier(
    plan.pipeTop, add(plan.pipeTop, [0, 0, 1], 0.55 * plan.reach), add(plan.couplingBack, plan.axis, -0.55 * plan.reach), plan.couplingBack, step / NOZZLE.samples,
  ));
  const elbow = tubeBand(project, elbowLine, plan.pipeRadius);
  const coupling = frustumOutline(project, plan.couplingBack, plan.coneBack, plan.couplingRadius, plan.couplingRadius, plan.axis);
  const cone = frustumOutline(project, plan.coneBack, plan.tip, plan.backRadius, plan.tipRadius, plan.axis);

  const streamLine = Array.from({ length: STREAM.samples + 1 }, (_, step) => {
    const s = (STREAM.run * step) / STREAM.samples;
    return project([plan.tip[0] + s, 0, plan.tip[2] - plan.arc.slope * s - plan.arc.curve * s * s]);
  });
  const stream = offsetBand(streamLine, plan.width / 2);
  const splashRadius = (plan.width / 2) * STREAM.splash;

  let spill = null;
  if (plan.excess > 0) {
    const fall = outer + plan.spillWidth / 2;
    const curl = Array.from({ length: SPILL.samples + 1 }, (_, step) => bezier(
      [GLASS.radius - plan.spillWidth / 2 - 1, 0, plan.rimZ], [fall, 0, plan.rimZ + SPILL.curl], [fall, 0, plan.rimZ - SPILL.drop / 2], [fall, 0, plan.rimZ - SPILL.drop], step / SPILL.samples,
    ));
    const line = [...curl, [fall, 0, 0]].map(project);
    const band = offsetBand(line, plan.spillWidth / 2);
    spill = { points: band.points, highlight: plan.spillWidth / 2 >= STREAM.highlightFrom ? offsetBand(line, (plan.spillWidth / 2) * STREAM.highlight).right : null };
  }

  const floorRing = (radius) => floorCircle([0, 0], radius).map(uv);
  return {
    pool: plan.puddle ? plan.puddle.map(([along, depth]) => project([along, depth, 0])) : null,
    glassShadow: contactShadow(place.uvProject, floorRing(outer), 0, 2),
    pipeShadow, pipe, elbow, coupling, cone,
    glassBase: cylinderFaces(place.uvProject, [...glassFloor, 0], outer / SQRT2, GLASS.base),
    glassBody: cylinderFaces(place.uvProject, [...glassFloor, 0], outer / SQRT2, plan.rimZ),
    opening: floorRing(GLASS.radius).map(([u, v]) => place.uvProject([u, v, plan.rimZ])),
    liquid: cylinderFaces(place.uvProject, [...glassFloor, GLASS.base], GLASS.radius / SQRT2, plan.levelZ - GLASS.base),
    rim: [outer, GLASS.radius].map((radius) => floorCircle([0, 0], radius).map(([along, depth]) => project([along, depth, plan.rimZ]))),
    glint: [[-outer * 0.62, GLASS.base + 4], [-outer * 0.44, GLASS.base + 4], [-outer * 0.44, plan.rimZ - 6], [-outer * 0.62, plan.rimZ - 6]]
      .map(([along, z]) => project([along, Math.sqrt(outer ** 2 - along ** 2), z])),
    stream: { points: stream.points, highlight: plan.width / 2 >= STREAM.highlightFrom ? offsetBand(streamLine, (plan.width / 2) * STREAM.highlight).left : null },
    splash: splashRadius < GLASS.radius - 3 ? floorCircle([0, 0], splashRadius).map(([along, depth]) => project([along, depth, plan.levelZ])) : null,
    spill,
  };
}

function scene(projectUV, plan) {
  const place = (point) => projectUV([...floorUV([point[0], point[1]]), point[2]]);
  place.uvProject = projectUV;
  const tiles = plan.tiles.map((tile) => {
    const corners = [[tile.left, plan.back], [tile.right, plan.back], [tile.right, plan.front], [tile.left, plan.front]].map(floorUV);
    return { faces: prismFaces(projectUV, corners, -plan.tileHeight, plan.tileHeight), front: place([tile.left, plan.front, 0]) };
  });
  const periods = plan.periods.map((period, index) => periodScene(place, period, plan.tiles[index].center));
  return { tiles, periods };
}

const scenePoints = (built) => [
  ...built.tiles.flatMap(({ faces }) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...built.periods.flatMap((period) => [
    ...period.pipe.top, ...period.pipe.sides.flatMap((side) => side.points), ...period.elbow.points, ...period.coupling.points, ...period.cone.points,
    ...period.stream.points, ...period.glassBody.top, ...period.glassBody.sides.flatMap((side) => side.points), ...(period.spill?.points ?? []),
  ]),
];

export function layoutFirehoseVessels({ inflowLabel, capacityLabel, excessLabel, unit: amountUnit, periods }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const excesses = periods.map((period) => Math.max(0, sumAmounts([period.inflow, -period.capacity])));
  const scales = {
    inflow: Math.max(...periods.map((period) => period.inflow)),
    capacity: Math.max(...periods.map((period) => period.capacity)),
    excess: Math.max(...excesses),
  };
  const format = amountFormatter(periods.flatMap((period, index) => [period.inflow, period.capacity, excesses[index]]), undefined, localize.language);
  const plans = periods.map((period) => periodPlan(period, scales));
  const reaches = plans.map(periodReach);
  const reach = Object.fromEntries(["left", "right", "back", "front"].map((key) => [key, Math.max(...reaches.map((item) => item[key]))]));

  const labels = plans.map((plan) => {
    const title = wrapLines(plan.label, { style: style.title, maxWidth: 180, wordCap: Infinity, measureText });
    const rows = [[inflowLabel, plan.inflow], [capacityLabel, plan.capacity], [excessLabel, plan.excess]].map(([heading, amount]) => ({
      heading: measureLines([heading], { style: TYPE_SCALE.small, measureText }),
      value: measureLines([format(amount)], { style: TYPE_SCALE.smallStrong, measureText }),
    }));
    const width = Math.max(title.width, ...rows.map((row) => row.heading.width + TILE.valueGap + row.value.width));
    return { title, rows, width, height: title.height + TILE.lineGap + rows.reduce((sum, row) => sum + row.heading.height, 0) };
  });
  const labelWidth = Math.max(...labels.map((label) => label.width)), labelHeight = Math.max(...labels.map((label) => label.height));
  const standing = reach.left + reach.right + 2 * TILE.margin;
  const pitch = Math.ceil(Math.max(standing, labelWidth + 2 * TILE.padX));
  const tiles = plans.map((_, index) => {
    const left = index * (pitch + TILE.gap);
    return { left, right: left + pitch, center: left + TILE.margin + reach.left + (pitch - standing) / 2 };
  });
  const plan = {
    periods: plans, tiles, tileHeight: Math.ceil(labelHeight + 2 * TILE.padY),
    back: -Math.ceil(reach.back + TILE.margin), front: Math.ceil(reach.front + TILE.margin),
  };

  const key = wrapLines(localize("In {0} · stream and overflow widths, glass heights and pool areas are each drawn to scale", [amountUnit]), {
    style: TYPE_SCALE.small, maxWidth: Math.max(240, tiles[tiles.length - 1].right - 2 * KEY.padX), measureText,
  });
  const keyWidth = evenCeil(key.width + 2 * KEY.padX), keyHeight = evenCeil(key.height + 2 * KEY.padY);

  const draft = scene(isometricProjection({ x: 0, y: 0, unitX: 1, unitY: VIEW.unitY, unitZ: 1 }), plan);
  const points = scenePoints(draft);
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const sceneWidth = Math.max(maxX - minX, keyWidth);
  const offsetX = padding - minX + (sceneWidth - (maxX - minX)) / 2;
  const built = scene(isometricProjection({ x: roundCoordinate(offsetX), y: roundCoordinate(padding - minY), unitX: 1, unitY: VIEW.unitY, unitZ: 1 }), plan);
  const bottom = maxY - minY + padding;

  return {
    width: evenCeil(sceneWidth + 2 * padding),
    height: evenCeil(bottom + KEY.gap + keyHeight + padding),
    ...built,
    plans,
    faces: built.tiles.map((tile, index) => ({ x: tile.front[0], y: tile.front[1], width: pitch, label: labels[index] })),
    key: { lines: key, x: roundCoordinate(padding + (sceneWidth - keyWidth) / 2), y: roundCoordinate(bottom + KEY.gap), width: keyWidth, height: keyHeight },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");
// The near half of a rim, from the right of the page round the front to its left: floorCircle's first half turn.
const frontHalf = ([outer, inner]) => [...outer.slice(0, ROUND / 2 + 1), ...inner.slice(0, ROUND / 2 + 1).reverse()];
const ringPath = (rings) => rings.map((ring) => `M${pointList(ring)}Z`).join("");

function Tube({ part, fill, colors }) {
  return <g>
    <polygon points={pointList(part.points)} fill={fill} stroke={colors.strong} strokeOpacity={0.18} strokeWidth={1} strokeLinejoin="round" />
    <polyline points={pointList(part.highlight)} fill="none" stroke={colors.surface} strokeOpacity={0.55} strokeWidth={part.width} strokeLinecap="round" strokeLinejoin="round" />
  </g>;
}

function FaceLabel({ face, colors, theme, accent }) {
  const { label } = face, left = face.x + TILE.padX, right = face.x + face.width - TILE.padX;
  let y = face.y + TILE.padY + label.title.height + TILE.lineGap;
  return <g>
    <TextLines textLines={label.title} x={left} y={face.y + TILE.padY} textColor={colors.strong} />
    {label.rows.map((row, index) => {
      const rowY = y;
      y += row.heading.height;
      const emphasis = index === 2 && face.excess > 0;
      return <g key={index}>
        <TextLines textLines={row.heading} x={left} y={rowY} textColor={colors.muted} />
        <TextLines textLines={row.value} x={right} y={rowY} anchor="end" textColor={emphasis ? accentShade(accent, theme) : colors.strong} />
      </g>;
    })}
  </g>;
}

export function FirehoseVesselBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tile = mixHex(colors.rule, colors.surface, TONE.tile);
  const metal = mixHex(colors.rule, colors.muted, TONE.metal);
  const couplingMetal = mixHex(metal, colors.strong, TONE.coupling);
  const glass = mixHex(colors.edge, colors.surface, TONE.glass);
  const water = mixHex(accent, colors.surface, TONE.water);
  const waterEdge = mixHex(accent, colors.strong, TONE.waterEdge);
  const pool = mixHex(accent, colors.surface, TONE.pool);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.tiles.map((item, index) => <StyleSolid key={index} faces={item.faces} color={tile} treatment={paint} />)}
    {layout.faces.map((face, index) => <FaceLabel key={index} face={{ ...face, excess: layout.plans[index].excess }} colors={colors} theme={theme} accent={accent} />)}
    {layout.periods.map((item, index) => <g key={index}>
      {item.pool && <polygon points={pointList(item.pool)} fill={pool} stroke={waterEdge} strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />}
      <SolidShadow points={item.glassShadow} kind="contact" />
      <SolidShadow points={item.pipeShadow} kind="contact" />
      <StyleSolid faces={item.pipe} color={metal} treatment={paint} />
      <Tube part={item.elbow} fill={metal} colors={colors} />
      <Tube part={item.coupling} fill={couplingMetal} colors={colors} />
      <Tube part={item.cone} fill={metal} colors={colors} />
      <polygon points={pointList(item.glassBody.sides[0].points)} fill={glass} fillOpacity={0.35} />
      <polygon points={pointList(item.glassBody.top)} fill={glass} fillOpacity={0.35} />
      <polygon points={pointList(item.opening)} fill={glass} fillOpacity={0.5} />
      <polygon points={pointList(item.glassBase.sides[0].points)} fill={glass} fillOpacity={0.6} />
      <StyleSolid faces={item.liquid} color={water} treatment={paint} />
      <path d={ringPath(item.rim)} fill={glass} fillRule="evenodd" stroke={colors.strong} strokeOpacity={0.22} strokeWidth={0.75} />
      <polygon points={pointList(item.stream.points)} fill={water} stroke={waterEdge} strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />
      {item.stream.highlight && <polyline points={pointList(item.stream.highlight)} fill="none" stroke={colors.surface} strokeOpacity={0.7} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />}
      {item.splash && <polygon points={pointList(item.splash)} fill="none" stroke={colors.surface} strokeOpacity={0.75} strokeWidth={1.25} />}
      <polygon points={pointList(item.glassBody.sides[0].points)} fill={colors.surface} fillOpacity={TONE.glassFront} stroke={colors.strong} strokeOpacity={0.22} strokeWidth={1} strokeLinejoin="round" />
      <polygon points={pointList(item.glint)} fill={colors.surface} fillOpacity={0.55} />
      <polygon points={pointList(frontHalf(item.rim))} fill={glass} stroke={colors.strong} strokeOpacity={0.22} strokeWidth={0.75} strokeLinejoin="round" />
      {item.spill && <g>
        <polygon points={pointList(item.spill.points)} fill={water} stroke={waterEdge} strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />
        {item.spill.highlight && <polyline points={pointList(item.spill.highlight)} fill="none" stroke={colors.surface} strokeOpacity={0.7} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />}
      </g>}
    </g>)}
    <Surface x={layout.key.x} y={layout.key.y} width={layout.key.width} height={layout.key.height} />
    <TextLines textLines={layout.key.lines} x={layout.key.x + layout.key.width / 2} y={layout.key.y + KEY.padY} anchor="middle" textColor={colors.muted} />
  </g>;
}
