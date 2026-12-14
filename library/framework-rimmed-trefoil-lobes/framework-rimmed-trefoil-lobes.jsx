import React from "react";
import {
  Badge, Connector, LINE_WIDTHS, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, badgeDimensions,
  boxesOverlap, castShadow, contactShadow, cylinderFaces, evenCeil, insidePolygon, interiorLabelPoint, intersectParts, isometricProjection, markerExtent, mixHex,
  prismFaceFills, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The floor seen from above at a fixed tilt, page-aligned: one floor unit is one page pixel across, and a floor depth of
// one unit is TILT pixels down the page, so the solid reads as a slab lying flat rather than an isometric tile.
const TILT = 0.72;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The rounded triangle at scale 1, in floor units: how far each corner circle's center stands from the middle, that
// circle's radius, and the radius of the convex arc each side bulges along. The layout scales the three together, in
// steps, until every pillar's badge and label fit its lobe.
const FRAME = Object.freeze({ cornerDistance: 120, cornerRadius: 40, sideRadius: 300, maxScale: 3.2, scaleStep: 0.05 });
// Corner 0 stands at the back-left; the sides between consecutive corners hold the lobes, side k facing 120k degrees
// clockwise from the back of the floor, so pillar 0 sits at the back and the others follow clockwise.
const FIRST_CORNER = 300;
// The rim band: its width on the floor, the bevel cut along both its edges, and the height of its top.
const RIM = Object.freeze({ width: 18, bevel: 4, height: 30 });
// The lobes: their top height (below the rim's), the tray floor the seams open onto, the seam gap between neighbouring
// lobes, the channel between the lobes and the rim, and the fillet that softens each lobe's corners.
const LOBE = Object.freeze({ height: 24, floor: 14, gap: 8, channel: 7, fillet: 8 });
// Pinwheel seams: how far round each one sweeps from the hub to its corner, the floor step it is sampled at, and the
// turn (radians) above which a lobe corner counts as sharp and takes the fillet.
const SEAM = Object.freeze({ sweep: 52, step: 6, sharpTurn: 0.45 });
// The hub where the seams meet: its least radius, the room around its label, how far it rises above the rim, and its
// label's wrap width.
const HUB = Object.freeze({ minRadius: 22, pad: 8, rise: 6, labelWidth: 96 });
// A lobe's badge and label: the badge size, the gap between them, the clear room kept around the pair inside the visible
// lobe face, the label's wrap width, and the page step of the placement search.
const CONTENT = Object.freeze({ badge: "md", gap: 8, pad: 6, labelWidth: 118, searchStep: 4 });
// The leader's marker on its lobe: its size, the room kept round it inside the face and between it and the content, and
// the floor step it moves inward by until it is fully visible.
const ANCHOR = Object.freeze({ size: "sm", pad: 4, clearance: 6, step: 3 });
// Side notes: their wrap width, inner padding, and the gap between the solid and each card.
const CARD = Object.freeze({ width: 184, padX: 12, padY: 10, gap: 34 });
// Arcs are sampled every this many degrees of turn, and full circles in this many steps.
const ARC_STEP = 6;
const CIRCLE_STEPS = 48;
// How far a wall turned fully toward the light moves toward the theme's light role and one turned fully away toward its
// shade role, and how far a bevel moves from its wall's color toward the top it rounds into.
const SHADE = Object.freeze({ lit: 0.16, shaded: 0.26, bevel: 0.45 });
// The neutral rim material between the theme's edge and muted roles, and the deeper tray floor seen down the seams.
const TONE = Object.freeze({ rim: 0.45, floor: 0.35 });
const CONTACT_SPREAD = 2;
const FACING_TOLERANCE = 1e-6;

const add = (a, b, scale = 1) => [a[0] + b[0] * scale, a[1] + b[1] * scale];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const scaled = ([p, q], k) => [p * k, q * k];
const unit = (vector) => {
  const length = Math.hypot(vector[0], vector[1]);
  return [vector[0] / length, vector[1] / length];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
// Floor direction at an angle in degrees clockwise from the back of the floor (the page's top); q runs toward the viewer.
const directionAt = (angle) => [Math.sin((angle * Math.PI) / 180), -Math.cos((angle * Math.PI) / 180)];
const headingOf = ([p, q]) => Math.atan2(q, p);
const toFloorUV = ([p, q]) => [(p + q) * Math.SQRT1_2, (q - p) * Math.SQRT1_2];
// Clipping inputs on the coordinate grid, consecutive repeats dropped, so the polygon library meets no float noise.
const roundedRing = (ring) => distinctPoints(ring.map((point) => point.map(roundCoordinate)));
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function distinctPoints(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

function ringArea(ring) {
  return ring.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    return sum + x * nextY - nextX * y;
  }, 0) / 2;
}

function projector(x, y) {
  const iso = isometricProjection({ x, y, ...UNIT });
  return { iso, project: ([p, q, z]) => iso([...toFloorUV([p, q]), z]) };
}

// The rounded triangle at a scale: corner circle centers, side arc centers (each side's arc is internally tangent to its
// two corner circles), and how far a side's middle and a corner's tip reach from the center.
function frameAt(scale) {
  const cornerDistance = FRAME.cornerDistance * scale, cornerRadius = FRAME.cornerRadius * scale, sideRadius = FRAME.sideRadius * scale;
  const reach = sideRadius - cornerRadius;
  const sideOffset = (-cornerDistance + Math.sqrt(4 * reach * reach - 3 * cornerDistance * cornerDistance)) / 2;
  return {
    scale,
    corners: [0, 1, 2].map((k) => scaled(directionAt(FIRST_CORNER + 120 * k), cornerDistance)),
    sides: [0, 1, 2].map((k) => scaled(directionAt(120 * k), -sideOffset)),
    cornerDistance, cornerRadius, sideRadius,
    sideReach: sideRadius - sideOffset,
    cornerReach: cornerDistance + cornerRadius,
  };
}

// The outline moved inward by offset, sampled clockwise with its outward normals: corner arc, side arc, three times.
// Sample counts come from the unmoved outline, so outlines at every offset share indices and bands join point to point.
function outline(frame, offset) {
  const points = [], normals = [];
  const arc = (center, radius, from, to) => {
    while (to <= from) to += 2 * Math.PI;
    const steps = Math.max(2, Math.ceil(((to - from) * 180) / Math.PI / ARC_STEP));
    for (let index = 0; index < steps; index += 1) {
      const angle = from + ((to - from) * index) / steps, normal = [Math.cos(angle), Math.sin(angle)];
      points.push(add(center, normal, radius - offset));
      normals.push(normal);
    }
  };
  frame.corners.forEach((corner, k) => {
    const previousSide = frame.sides[(k + 2) % 3], side = frame.sides[k], nextCorner = frame.corners[(k + 1) % 3];
    arc(corner, frame.cornerRadius, headingOf(sub(corner, previousSide)), headingOf(sub(corner, side)));
    arc(side, frame.sideRadius, headingOf(sub(corner, side)), headingOf(sub(nextCorner, side)));
  });
  return { points, normals };
}

// Index runs of consecutive outline samples that face the viewer, each widened by one sample at both ends so a wall
// reaches the silhouette where it turns edge-on.
function facingRuns(normals, sign) {
  const count = normals.length, facing = normals.map((normal) => sign * normal[1] > FACING_TOLERANCE);
  const start = facing.indexOf(false);
  if (start < 0) throw new Error("A closed outline cannot face the viewer all the way round");
  const runs = [];
  let run = null;
  for (let step = 1; step <= count; step += 1) {
    const index = (start + step) % count;
    if (facing[index]) {
      run ??= [(index + count - 1) % count];
      run.push(index);
    } else if (run) {
      run.push(index);
      runs.push(run);
      run = null;
    }
  }
  return runs;
}

// The faces a viewer sees of a band joining two outlines sharing indices: walls (same outline, two heights) or bevels
// (two outlines, two heights). Each face keeps its top edge and the normals the light shades it by.
function bandFaces(project, upper, lower, sign) {
  return facingRuns(upper.normals, sign).map((run) => {
    const top = run.map((index) => project([...upper.points[index], upper.z]));
    const base = run.map((index) => project([...lower.points[index], lower.z]));
    return { top, points: distinctPoints([...top, ...[...base].reverse()]), normals: run.map((index) => scaled(upper.normals[index], sign)) };
  }).filter((face) => face.points.length >= 3);
}

// One pinwheel seam as a band gap wide: it leaves the hub swept back by SEAM.sweep and straightens as it reaches its
// corner, running past the rim so the cut is complete.
function seamBand(frame, k, start) {
  const corner = FIRST_CORNER + 120 * k, end = frame.cornerReach + LOBE.gap;
  const at = (radius) => {
    const share = Math.min(1, radius / frame.cornerDistance);
    return scaled(directionAt(corner - SEAM.sweep * (1 - share) ** 2), radius);
  };
  const centerline = [];
  for (let radius = start; radius < frame.cornerDistance; radius += SEAM.step) centerline.push(at(radius));
  centerline.push(at(frame.cornerDistance), at(end));
  const sides = centerline.map((point, index) => {
    const tangent = unit(sub(centerline[Math.min(index + 1, centerline.length - 1)], centerline[Math.max(index - 1, 0)]));
    const normal = [-tangent[1], tangent[0]];
    return [add(point, normal, LOBE.gap / 2), add(point, normal, -LOBE.gap / 2)];
  });
  return roundedRing([...sides.map(([left]) => left), ...sides.map(([, right]) => right).reverse()]);
}

function circlePoints(radius) {
  const steps = CIRCLE_STEPS;
  return roundedRing(Array.from({ length: steps }, (_, index) => scaled([Math.cos((2 * Math.PI * index) / steps), Math.sin((2 * Math.PI * index) / steps)], radius)));
}

// Softens the sharp corners where a seam meets the rim channel or the hub: each corner turning more than SEAM.sharpTurn
// becomes a quadratic curve from radius back along the outline to radius forward.
function filletCorners(ring, radius) {
  const count = ring.length;
  const turn = (index) => {
    const before = unit(sub(ring[index], ring[(index + count - 1) % count])), after = unit(sub(ring[(index + 1) % count], ring[index]));
    return Math.acos(Math.max(-1, Math.min(1, dot(before, after))));
  };
  const walk = (index, direction) => {
    let current = ring[index], at = index, remaining = radius;
    const passed = [];
    for (;;) {
      const next = (at + direction + count) % count, length = Math.hypot(...sub(ring[next], current));
      if (length >= remaining) return { point: add(current, sub(ring[next], current), remaining / length), passed };
      remaining -= length;
      current = ring[next];
      at = next;
      passed.push(at);
    }
  };
  const removed = new Set(), replaced = new Map();
  ring.forEach((corner, index) => {
    if (turn(index) <= SEAM.sharpTurn) return;
    const enter = walk(index, -1), leave = walk(index, 1);
    [...enter.passed, ...leave.passed].forEach((passed) => removed.add(passed));
    replaced.set(index, Array.from({ length: 7 }, (_, step) => {
      const t = step / 6;
      return add(add(scaled(enter.point, (1 - t) ** 2), corner, 2 * t * (1 - t)), leave.point, t * t);
    }));
  });
  return ring.flatMap((point, index) => replaced.get(index) ?? (removed.has(index) ? [] : [point]));
}

// Outward unit normals at each vertex of a closed ring, averaged from its two edges.
function ringNormals(ring) {
  const sign = Math.sign(ringArea(ring)), count = ring.length;
  const edges = ring.map((point, index) => {
    const [dp, dq] = sub(ring[(index + 1) % count], point);
    return unit(sign > 0 ? [dq, -dp] : [-dq, dp]);
  });
  return ring.map((_, index) => unit(add(edges[(index + count - 1) % count], edges[index])));
}

const largestPolygon = (polygons) => polygons.reduce((largest, polygon) => (Math.abs(ringArea(polygon[0])) > Math.abs(ringArea(largest[0])) ? polygon : largest));
const boxRing = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const insideRegion = (box, region) => boxRing(box).every((corner) => insidePolygon(corner, region)) && visibleParts(boxRing(box), [region[0]]).length === 0;

// The anchor for a lobe's leader: from the lobe's outer edge along its side's direction, inward until the marker and its
// padding are wholly visible on the lobe face.
function placeAnchor(region, project, lobeRing, k, markerRadius) {
  const direction = directionAt(120 * k);
  const outermost = Math.max(...lobeRing.map((point) => dot(point, direction)));
  const reach = markerRadius + ANCHOR.pad;
  for (let distance = outermost; distance > 0; distance -= ANCHOR.step) {
    const [x, y] = project([...scaled(direction, distance), LOBE.height]);
    if (insideRegion({ left: x - reach, top: y - reach, right: x + reach, bottom: y + reach }, region)) return { x, y };
  }
  return null;
}

// The box a pillar's leader keeps clear on its lobe: from the marker outward to the face's edge, toward its card.
function leaderBox(side, anchor, markerRadius) {
  const reach = markerRadius + ANCHOR.clearance;
  if (side === "top") return { left: anchor.x - reach, right: anchor.x + reach, top: -Infinity, bottom: anchor.y + reach };
  return side === "right"
    ? { left: anchor.x - reach, right: Infinity, top: anchor.y - reach, bottom: anchor.y + reach }
    : { left: -Infinity, right: anchor.x + reach, top: anchor.y - reach, bottom: anchor.y + reach };
}

// The badge-and-label pair's center nearest the face's roomiest point where the padded pair lies wholly on the visible
// face and clear of the leader, or null.
function placeContent(region, size, keepClear) {
  const start = interiorLabelPoint([region]);
  const xs = region[0].map(([x]) => x), ys = region[0].map(([, y]) => y);
  const half = [size.width / 2 + CONTENT.pad, size.height / 2 + CONTENT.pad];
  const candidates = [];
  for (let x = Math.min(...xs) + half[0]; x <= Math.max(...xs) - half[0]; x += CONTENT.searchStep) {
    for (let y = Math.min(...ys) + half[1]; y <= Math.max(...ys) - half[1]; y += CONTENT.searchStep) candidates.push([x, y]);
  }
  candidates.sort((a, b) => Math.hypot(a[0] - start.x, a[1] - start.y) - Math.hypot(b[0] - start.x, b[1] - start.y));
  for (const [x, y] of candidates) {
    const box = { left: x - half[0], top: y - half[1], right: x + half[0], bottom: y + half[1] };
    if (!boxesOverlap(box, keepClear) && insideRegion(box, region)) return { x: roundCoordinate(x), y: roundCoordinate(y) };
  }
  return null;
}

const SIDES = Object.freeze(["top", "right", "left"]);

function buildTrefoil(frame, { pillars, contents, hubRadius, hubLabel }, project, iso) {
  const markerRadius = markerExtent(ANCHOR.size, "ring");
  const level = (offset, z) => ({ ...outline(frame, offset), z });
  const base = level(0, 0), shoulder = level(0, RIM.height - RIM.bevel), rimTop = level(RIM.bevel, RIM.height);
  const opening = level(RIM.width - RIM.bevel, RIM.height), wellShoulder = level(RIM.width, RIM.height - RIM.bevel), wellFloor = level(RIM.width, LOBE.floor);
  const hubTop = RIM.height + HUB.rise;
  const hub = cylinderFaces(iso, [0, 0, LOBE.floor], hubRadius, hubTop - LOBE.floor);
  const hubCovers = [hub.top, ...hub.sides.map((side) => side.points)];
  const openingPage = opening.points.map((point) => project([...point, RIM.height]));

  const seamStart = hubRadius / 2;
  const pieces = visibleParts(roundedRing(outline(frame, RIM.width + LOBE.channel).points), [0, 1, 2].map((k) => seamBand(frame, k, seamStart)).concat([circlePoints(hubRadius + LOBE.gap)]));
  if (pieces.length !== 3) throw new Error(`The pinwheel seams should cut the tray into three lobes, not ${pieces.length}`);
  const probeRadius = (hubRadius + LOBE.gap + frame.sideReach - RIM.width - LOBE.channel) / 2;

  const lobes = pillars.map((pillar, k) => {
    const piece = pieces.find((polygon) => insidePolygon(scaled(directionAt(120 * k), probeRadius), polygon));
    if (!piece) throw new Error(`No lobe holds side ${k}'s middle`);
    const ring = filletCorners(piece[0], LOBE.fillet * Math.min(frame.scale, 1.5));
    const surface = { points: ring, normals: ringNormals(ring) };
    const top = distinctPoints(ring.map((point) => project([...point, LOBE.height])));
    const visible = intersectParts(top, openingPage).flatMap((polygon) => visibleParts(polygon[0], hubCovers));
    if (!visible.length) return null;
    const region = largestPolygon(visible);
    const side = SIDES[k];
    const anchor = placeAnchor(region, project, ring, k, markerRadius);
    if (!anchor) return null;
    const center = placeContent(region, contents[k], leaderBox(side, anchor, markerRadius));
    if (!center) return null;
    return {
      index: k, side, top, anchor, center,
      walls: bandFaces(project, { ...surface, z: LOBE.height }, { ...surface, z: LOBE.floor }, 1),
    };
  });
  if (lobes.some((lobe) => !lobe)) return null;

  const hubLabelCenter = iso([0, 0, hubTop]);
  return {
    base: base.points.map((point) => toFloorUV(point)),
    outerWalls: bandFaces(project, shoulder, base, 1),
    outerBevels: bandFaces(project, rimTop, shoulder, 1),
    rimTop: distinctPoints(rimTop.points.map((point) => project([...point, RIM.height]))),
    opening: distinctPoints(openingPage),
    wellFloor: distinctPoints(wellFloor.points.map((point) => project([...point, LOBE.floor]))),
    innerBevels: bandFaces(project, opening, wellShoulder, -1),
    innerWalls: bandFaces(project, wellShoulder, wellFloor, -1),
    lobes,
    hub: { faces: hub, label: hubLabel && { lines: hubLabel, x: hubLabelCenter[0], y: roundCoordinate(hubLabelCenter[1] - hubLabel.height / 2) } },
  };
}

export function layoutRimmedTrefoil({ center, pillars }, measureText, options) {
  const geometry = styleGeometry(options), nameStyle = styleText(options).title;
  const badgeSize = badgeDimensions(CONTENT.badge).badgeSize;
  const labels = pillars.map((pillar) => wrapLines(pillar.label, { style: nameStyle, maxWidth: CONTENT.labelWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const contents = labels.map((label) => ({ width: badgeSize + CONTENT.gap + label.width, height: Math.max(badgeSize, label.height) }));
  const hubLabel = center === undefined ? null : wrapLines(center, { style: nameStyle, maxWidth: HUB.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
  const hubRadius = hubLabel ? Math.max(HUB.minRadius, Math.hypot(hubLabel.width / 2 + HUB.pad, (hubLabel.height / 2 + HUB.pad) / TILT)) : HUB.minRadius;
  const parts = { pillars, contents, hubRadius, hubLabel };
  const notes = pillars.map((pillar) => wrapLines(pillar.description, { style: TYPE_SCALE.body, maxWidth: CARD.width * geometry.textScale, wordCap: Infinity, measureText }));

  const draft = projector(0, 0);
  let frame = null, built = null;
  for (let scale = 1; scale <= FRAME.maxScale + 1e-9; scale = roundCoordinate(scale + FRAME.scaleStep)) {
    const candidate = frameAt(scale);
    if (candidate.sideReach - RIM.width - LOBE.channel <= hubRadius + LOBE.gap * 2) continue;
    built = buildTrefoil(candidate, parts, draft.project, draft.iso);
    if (built) {
      frame = candidate;
      break;
    }
  }
  if (!built) throw new TextFitError("Every pillar's icon and label must fit on its lobe; shorten the longest pillar labels or the center label");

  const place = ({ project, iso }) => {
    const solid = buildTrefoil(frame, parts, project, iso);
    if (!solid) throw new Error("The placed trefoil must keep the fit its draft found");
    const silhouette = [...solid.rimTop, ...solid.outerWalls.flatMap((face) => face.points)];
    const [left, right] = [Math.min(...silhouette.map(([x]) => x)), Math.max(...silhouette.map(([x]) => x))];
    const top = Math.min(...silhouette.map(([, y]) => y));
    const cards = solid.lobes.map((lobe) => {
      const text = notes[lobe.index], width = evenCeil(text.width + CARD.padX * 2), height = evenCeil(text.height + CARD.padY * 2);
      const x = lobe.side === "top" ? roundCoordinate(lobe.anchor.x - width / 2) : lobe.side === "right" ? roundCoordinate(right + CARD.gap) : roundCoordinate(left - CARD.gap - width);
      const y = lobe.side === "top" ? roundCoordinate(top - CARD.gap - height) : roundCoordinate(lobe.anchor.y - height / 2);
      return { index: lobe.index, side: lobe.side, text, x, y, width, height };
    });
    const shadows = [
      { kind: "cast", points: castShadow(iso, solid.base, 0, RIM.height) },
      { kind: "contact", points: contactShadow(iso, solid.base, 0, CONTACT_SPREAD) },
    ];
    return { ...solid, shadows, cards };
  };

  const ink = (layout) => [
    ...layout.shadows.flatMap((shadow) => shadow.points),
    ...layout.rimTop,
    ...layout.outerWalls.flatMap((face) => face.points),
    ...layout.hub.faces.top,
    ...layout.cards.flatMap((card) => [[card.x, card.y], [card.x + card.width, card.y + card.height]]),
  ];
  const points = ink(place(draft));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    badgeSize,
    labels,
    icons: pillars.map((pillar) => pillar.icon),
    ...place(projector(Math.round(pad - minX), Math.round(pad - minY))),
  };
}

function lightRoles(theme) {
  return theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
}

// A wall's color where its outward floor normal points: lighter as it turns left toward the light, darker as it turns
// right away from it; a wall facing the viewer straight on keeps the base color.
function wallColor(base, normal, theme) {
  const [light, shade] = lightRoles(theme), toLight = -normal[0] / Math.hypot(normal[0], normal[1]);
  return toLight >= 0 ? mixHex(base, light, SHADE.lit * toLight) : mixHex(base, shade, SHADE.shaded * -toLight);
}

// A bevel rounds a wall into its top, so it sits between the two.
const bevelColor = (base, normal, theme) => mixHex(wallColor(base, normal, theme), prismFaceFills(base, theme).top, SHADE.bevel);

// A curved face shaded continuously along its run: one gradient across the page, a stop at every sampled normal.
function FaceLight({ face, base, shadeAt }) {
  const theme = useTheme();
  const xs = face.top.map(([x]) => x), left = Math.min(...xs), right = Math.max(...xs);
  if (right - left < 1) return null;
  const stops = face.top.map(([x], index) => ({ offset: roundCoordinate((x - left) / (right - left)), color: shadeAt(base, face.normals[index], theme) }))
    .sort((a, b) => a.offset - b.offset);
  const ys = face.points.map(([, y]) => y), top = Math.min(...ys), bottom = Math.max(...ys);
  const id = scopedId("trefoil-face", [base, left, right, top, bottom, stops.length]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={left} y1={0} x2={right} y2={0}>
        {stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={left} y={top} width={right - left} height={bottom - top} fill={`url(#${id})`} />
  </g>;
}

function ShadedFace({ face, base, shadeAt, treatment }) {
  const theme = useTheme();
  const middle = face.normals[Math.floor(face.normals.length / 2)];
  return <StyleShape points={face.points} color={shadeAt(base, middle, theme)} treatment={treatment} radius={SOLID_FACE_RADIUS}>
    {theme.mode !== "dark" && <FaceLight face={face} base={base} shadeAt={shadeAt} />}
  </StyleShape>;
}

// Text on a face reads its ink inside that face's own contrast context.
function FaceLabel({ lines, x, y, anchor = "middle" }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={x} y={y} anchor={anchor} textColor={colors.strong} />;
}

function LitEdge({ points }) {
  const { colors } = useTheme();
  return <polyline points={toPoints(points)} fill="none" stroke={colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />;
}

function Leader({ lobe, card, color }) {
  const reach = markerExtent(ANCHOR.size, "ring"), { x, y } = lobe.anchor;
  const end = card.side === "top" ? [x, card.y + card.height] : card.side === "right" ? [card.x, y] : [card.x + card.width, y];
  const start = card.side === "top" ? [x, y - reach] : card.side === "right" ? [x + reach, y] : [x - reach, y];
  return <g>
    <Connector x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} lineWidth={LINE_WIDTHS.light} />
    <Marker x={x} y={y} size={ANCHOR.size} kind="ring" color={color} />
  </g>;
}

export function RimmedTrefoilBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const bases = seriesColors(layout.lobes.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lit = theme.mode !== "dark";
  const rim = mixHex(colors.edge, colors.muted, TONE.rim);
  const floor = mixHex(colors.muted, colors.strong, TONE.floor);
  const wellId = scopedId("trefoil-well", [layout.width, layout.height, ...layout.opening[0], layout.opening.length]);
  return <g>
    {layout.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    {layout.outerWalls.map((face, index) => <ShadedFace key={`wall-${index}`} face={face} base={rim} shadeAt={wallColor} treatment={paint} />)}
    {layout.outerBevels.map((face, index) => <ShadedFace key={`bevel-${index}`} face={face} base={rim} shadeAt={bevelColor} treatment={paint} />)}
    <StyleShape points={layout.rimTop} color={prismFaceFills(rim, theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />
    <defs><clipPath id={wellId}><polygon points={toPoints(layout.opening)} /></clipPath></defs>
    <g clipPath={`url(#${wellId})`}>
      <StyleShape points={layout.wellFloor} color={floor} treatment={paint} radius={0} />
      {layout.innerWalls.map((face, index) => <ShadedFace key={`inner-wall-${index}`} face={face} base={rim} shadeAt={wallColor} treatment={paint} />)}
      {layout.innerBevels.map((face, index) => <ShadedFace key={`inner-bevel-${index}`} face={face} base={rim} shadeAt={bevelColor} treatment={paint} />)}
      {layout.lobes.map((lobe) => lobe.walls.map((face, index) => (
        <ShadedFace key={`lobe-${lobe.index}-${index}`} face={face} base={bases[lobe.index]} shadeAt={wallColor} treatment={paint} />
      )))}
      {layout.lobes.map((lobe) => {
        const label = layout.labels[lobe.index];
        const left = roundCoordinate(lobe.center.x - (layout.badgeSize + CONTENT.gap + label.width) / 2);
        return <StyleShape key={`lobe-top-${lobe.index}`} points={lobe.top} color={prismFaceFills(bases[lobe.index], theme).top} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <Badge icon={layout.icons[lobe.index]} x={left} y={roundCoordinate(lobe.center.y - layout.badgeSize / 2)} size={CONTENT.badge} color={bases[lobe.index]} shell />
          <FaceLabel lines={label} x={roundCoordinate(left + layout.badgeSize + CONTENT.gap)} y={roundCoordinate(lobe.center.y - label.height / 2)} anchor="start" />
        </StyleShape>;
      })}
      {lit && layout.lobes.flatMap((lobe) => lobe.walls.map((face, index) => <LitEdge key={`lobe-edge-${lobe.index}-${index}`} points={face.top} />))}
    </g>
    {lit && [...layout.outerBevels, ...layout.innerBevels].map((face, index) => <LitEdge key={`rim-edge-${index}`} points={face.top} />)}
    <StyleSolid faces={layout.hub.faces} color={rim} treatment={paint} labels={layout.hub.label ? { top: <FaceLabel lines={layout.hub.label.lines} x={layout.hub.label.x} y={layout.hub.label.y} /> } : {}} />
    {layout.cards.map((card) => <g key={`card-${card.index}`}>
      <Leader lobe={layout.lobes[card.index]} card={card} color={bases[card.index]} />
      <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
      <TextLines textLines={card.text} x={card.x + CARD.padX} y={card.y + CARD.padY} textColor={colors.body} />
    </g>)}
  </g>;
}
