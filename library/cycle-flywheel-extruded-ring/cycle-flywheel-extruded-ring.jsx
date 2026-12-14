import React from "react";
import {
  Callout, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, castShadow, contactShadow,
  cylinderFaces, evenCeil, floorCirclePoint, isometricProjection, measureCallout, mixHex, prismFaceFills, ringSectorPaintOrder, roundCoordinate, scopedId,
  seriesColors, spreadLabels, styleGeometry, styleText, useTheme, visibleParts, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The floor seen from above at a fixed tilt: one floor unit is one page pixel across, and a circle's page height is tilt
// times its width, so the ring reads as a wheel lying flat rather than an isometric tile.
const TILT = 0.62;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The ring: its wall height, the band width the search starts from and may not pass (widened in step units until every
// name fits its segment's top face), the gap cut through the whole thickness at each joint, and how far each chevron's
// tip reaches ahead of its joint along the ring, as a share of the band width.
const RING = Object.freeze({ height: 30, minThickness: 60, maxThickness: 220, step: 4, gap: 7, chevron: 0.46 });
// Round walls are sampled every 7.5°, as the kit samples round solids.
const ARC_STEP = 7.5;
// The hub in the hole: its least radius, how far its top sits below the ring's top, the floor gap between it and the
// ring, the clear room around its label inside its top face, and its label's wrap width.
const HUB = Object.freeze({ minRadius: 46, recess: 8, clearance: 18, pad: 8, labelWidth: 120 });
// Segment names on the top faces: the wrap widths tried from widest to narrowest, and the clear room kept around a
// name inside the visible top face.
const NAME = Object.freeze({ maxWidth: 132, minWidth: 52, widthStep: 8, pad: 5 });
// Side notes: their wrap width, the gap between stacked notes, how far the column stands outside the ring, and how far
// a leader's anchor keeps from its segment's joints, in degrees.
const NOTE = Object.freeze({ maxWidth: 190, rowGap: 12, clearance: 18, inset: 14 });
// How far a wall turned fully toward the light moves toward the theme's light role, and one turned fully away toward its
// shade role; walls facing the viewer straight on keep the base color.
const SHADE = Object.freeze({ lit: 0.14, shaded: 0.22 });
const CONTACT_SPREAD = 2;
const FACING_TOLERANCE = 1e-6;

const add = (a, b, scale = 1) => [a[0] + b[0] * scale, a[1] + b[1] * scale];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const radiansAt = (angle) => ((angle + 225) * Math.PI) / 180;
const radialAt = (angle) => [Math.cos(radiansAt(angle)), Math.sin(radiansAt(angle))];
// The floor direction in which floor angles grow: clockwise round the ring on the page.
const tangentAt = (angle) => [-Math.sin(radiansAt(angle)), Math.cos(radiansAt(angle))];
const angleOf = ([u, v], near) => {
  const angle = (Math.atan2(v, u) * 180) / Math.PI - 225;
  return angle + 360 * Math.round((near - angle) / 360);
};
const facesViewer = ([u, v]) => (u + v) / Math.hypot(u, v) > FACING_TOLERANCE;
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function distinctPoints(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

function lineIntersection({ from: p, direction: d }, { from: q, direction: e }) {
  const cross = d[0] * e[1] - d[1] * e[0];
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / cross;
  return add(p, d, t);
}

// Where the line through point along direction meets the circle of radius about the floor's center, nearest point.
function onCircle(point, direction, radius) {
  const a = dot(direction, direction), b = 2 * dot(point, direction), c = dot(point, point) - radius * radius;
  const root = Math.sqrt(b * b - 4 * a * c);
  const near = [(-b + root) / (2 * a), (-b - root) / (2 * a)].sort((x, y) => Math.abs(x) - Math.abs(y))[0];
  return add(point, direction, near);
}

// One side of the chevron joint at angle: the joint runs from the inner circle to a tip ahead of the joint at the band's
// middle and back to the outer circle, and each side of the cut is that chevron moved half the gap off its line, ahead
// (side 1, the next segment's notch) or behind (side -1, the previous segment's head). Returns the floor angles where the
// cut meets each circle and its middle point.
function jointEdge(angle, side, inner, outer) {
  const radial = radialAt(angle), tangent = tangentAt(angle), depth = RING.chevron * (outer - inner);
  const points = [radial.map((part) => part * inner), add(radial.map((part) => part * (inner + outer) / 2), tangent, depth), radial.map((part) => part * outer)];
  const moved = (from, to) => {
    const direction = [to[0] - from[0], to[1] - from[1]], length = Math.hypot(...direction);
    let normal = [-direction[1] / length, direction[0] / length];
    if (dot(normal, tangent) < 0) normal = [-normal[0], -normal[1]];
    return { from: add(from, normal, (side * RING.gap) / 2), to: add(to, normal, (side * RING.gap) / 2), direction };
  };
  const toTip = moved(points[0], points[1]), fromTip = moved(points[1], points[2]);
  return {
    innerAngle: angleOf(onCircle(toTip.from, toTip.direction, inner), angle),
    outerAngle: angleOf(onCircle(fromTip.to, fromTip.direction, outer), angle),
    tip: lineIntersection(toTip, fromTip),
  };
}

function arcAngles(from, to) {
  const angles = [from];
  for (let index = Math.floor(from / ARC_STEP) + 1; index * ARC_STEP < to; index += 1) angles.push(index * ARC_STEP);
  return [...angles, to];
}

// One segment between its joints at startAngle and endAngle: its floor outline (outer arc, head, inner arc, notch) and
// every side a viewer sees, each with its outward floor normal (one per sample along a curved wall), its top edge and how
// near the viewer it stands.
function segmentSolid(startAngle, endAngle, inner, outer) {
  const start = jointEdge(startAngle, 1, inner, outer), end = jointEdge(endAngle, -1, inner, outer);
  const outerAngles = arcAngles(start.outerAngle, end.outerAngle), innerAngles = arcAngles(start.innerAngle, end.innerAngle);
  const at = (radius) => (angle) => floorCirclePoint([0, 0], radius, angle);
  const outline = [...outerAngles.map(at(outer)), end.tip, ...[...innerAngles].reverse().map(at(inner)), start.tip];
  const curved = (radius, angles, outward) => angles.slice(1).reduce((runs, angle, index) => {
    const middle = (angles[index] + angle) / 2;
    const visible = facesViewer(radialAt(middle).map((part) => part * outward)), last = runs.at(-1);
    if (last && last.visible === visible) last.angles.push(angle);
    else runs.push({ visible, angles: [angles[index], angle] });
    return runs;
  }, []).filter((run) => run.visible).map((run) => ({
    kind: "curved",
    floor: run.angles.map(at(radius)),
    normals: run.angles.map((angle) => radialAt(angle).map((part) => part * outward)),
  }));
  const straight = [[outerAngles.length - 1, outerAngles.length], [outerAngles.length, outerAngles.length + 1], [outline.length - 2, outline.length - 1], [outline.length - 1, 0]]
    .map(([from, to]) => {
      const [a, b] = [outline[from], outline[to]], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // The outline runs clockwise on the page, so its outward side is to the right of each edge in floor coordinates.
      const normal = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
      return { kind: "cut", floor: [a, b], normals: [normal, normal] };
    })
    .filter((side) => facesViewer(side.normals[0]));
  const sides = [...curved(inner, innerAngles, -1), ...straight, ...curved(outer, outerAngles, 1)]
    .map((side) => ({ ...side, nearness: side.floor.reduce((sum, [u, v]) => sum + u + v, 0) / side.floor.length }))
    .sort((a, b) => a.nearness - b.nearness);
  return { outline, sides };
}

function projectSides(project, sides) {
  return sides.map((side) => {
    const top = side.floor.map(([u, v]) => project([u, v, RING.height]));
    const base = side.floor.map(([u, v]) => project([u, v, 0]));
    return { ...side, top, points: distinctPoints([...top, ...[...base].reverse()]) };
  }).filter((side) => side.points.length >= 3);
}

function fitsFace(box, face) {
  const corners = [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
  return visibleParts(corners, [face]).length === 0;
}

// The widest name wrap that fits inside the segment's top face around its middle, or null.
function placeName(title, style, face, [x, y], measureText) {
  for (let maxWidth = NAME.maxWidth; maxWidth >= NAME.minWidth; maxWidth -= NAME.widthStep) {
    const lines = wrapLines(title, { style, maxWidth, wordCap: Infinity, measureText });
    const top = roundCoordinate(y - lines.height / 2);
    const box = { left: x - lines.width / 2 - NAME.pad, right: x + lines.width / 2 + NAME.pad, top: top - NAME.pad, bottom: top + lines.height + NAME.pad };
    if (fitsFace(box, face)) return { lines, x, y: top };
    if (lines.width < maxWidth - NAME.widthStep) maxWidth = lines.width + NAME.widthStep;
  }
  return null;
}

export function layoutFlywheelRing({ center, stages }, measureText, options) {
  const geometry = styleGeometry(options), nameStyle = styleText(options).title;
  const noteStyle = { ...TITLE_BLOCK_STYLE, title: TYPE_SCALE.body };
  const count = stages.length, sweep = 360 / count;
  const hubLabel = wrapLines(center, { style: nameStyle, maxWidth: HUB.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
  const hubRadius = Math.max(HUB.minRadius, Math.hypot(hubLabel.width / 2 + HUB.pad, (hubLabel.height / 2 + HUB.pad) / TILT));
  let inner = hubRadius + HUB.clearance;
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });

  const ringFor = (thickness) => {
    const outer = inner + thickness;
    return stages.map((stage, index) => {
      const startAngle = index * sweep, endAngle = (index + 1) * sweep, middle = (startAngle + endAngle) / 2;
      const solid = segmentSolid(startAngle, endAngle, inner, outer);
      const face = solid.outline.map(([u, v]) => draft([u, v, RING.height]));
      const name = placeName(stage.title, nameStyle, face, draft([...floorCirclePoint([0, 0], (inner + outer) / 2, middle), RING.height]), measureText);
      return { index, startAngle, endAngle, middle, solid, name };
    });
  };
  let thickness = RING.minThickness, segments = ringFor(thickness);
  while (segments.some((segment) => !segment.name)) {
    thickness += RING.step;
    if (thickness > RING.maxThickness) {
      // A shallow wedge also needs tangential space. Move the start of the wedge outward before giving up.
      inner += RING.minThickness / 2;
      if (inner > hubRadius + HUB.clearance + RING.maxThickness) {
        throw new TextFitError("Every stage title must fit on its segment of the ring; shorten the longest stage titles");
      }
      thickness = RING.minThickness;
    }
    segments = ringFor(thickness);
  }
  const outer = inner + thickness;
  const hubHeight = RING.height - HUB.recess;

  const notes = stages.map((stage) => {
    const maxWidth = NOTE.maxWidth * geometry.textScale;
    const wordCap = Math.max(maxWidth, wordFitWidth(stage.description, noteStyle.title, { maxWidth, wordCap: Infinity, measureText }));
    return measureCallout({ title: stage.description }, { maxWidth, wordCap, measureText, style: noteStyle });
  });
  const leaning = segments.map((segment) => (segment.middle < 180 ? "right" : segment.middle > 180 ? "left" : null));
  const sides = leaning.map((side) => side ?? (leaning.filter((other) => other === "right").length < leaning.filter((other) => other === "left").length ? "right" : "left"));

  const place = (project) => {
    const [centerX] = project([0, 0, 0]);
    const placed = segments.map((segment) => {
      const side = sides[segment.index];
      const anchorAngle = Math.min(Math.max(side === "right" ? 90 : 270, segment.startAngle + NOTE.inset), segment.endAngle - NOTE.inset);
      const [anchorX, anchorY] = project([...floorCirclePoint([0, 0], outer, anchorAngle), RING.height]);
      const [nameX, nameY] = project([...floorCirclePoint([0, 0], (inner + outer) / 2, segment.middle), RING.height]);
      return {
        index: segment.index,
        startAngle: segment.startAngle,
        endAngle: segment.endAngle,
        top: distinctPoints(segment.solid.outline.map(([u, v]) => project([u, v, RING.height]))),
        sides: projectSides(project, segment.solid.sides),
        name: { lines: segment.name.lines, x: nameX, y: roundCoordinate(nameY - segment.name.lines.height / 2) },
        side, anchorX, anchorY,
      };
    });
    const labels = [];
    for (const side of ["left", "right"]) {
      const members = placed.filter((segment) => segment.side === side);
      const tops = spreadLabels(members.map((segment) => ({
        center: segment.anchorY - notes[segment.index].lineY + notes[segment.index].height / 2,
        height: notes[segment.index].height,
      })), { top: -Infinity, gap: NOTE.rowGap });
      members.forEach((segment, order) => labels.push({
        index: segment.index, callout: notes[segment.index], side, y: tops[order], anchorX: segment.anchorX, anchorY: segment.anchorY,
        x: roundCoordinate(side === "right" ? centerX + outer + NOTE.clearance : centerX - outer - NOTE.clearance),
      }));
    }
    const rim = Array.from({ length: 360 / ARC_STEP }, (_, index) => floorCirclePoint([0, 0], outer, index * ARC_STEP));
    const hubLabelCenter = project([0, 0, hubHeight]);
    return {
      shadows: [
        { kind: "cast", points: castShadow(project, rim, 0, RING.height) },
        { kind: "contact", points: contactShadow(project, rim, 0, CONTACT_SPREAD) },
      ],
      segments: ringSectorPaintOrder(placed),
      hub: { faces: cylinderFaces(project, [0, 0, 0], hubRadius, hubHeight), label: hubLabel, x: hubLabelCenter[0], y: roundCoordinate(hubLabelCenter[1] - hubLabel.height / 2) },
      labels,
    };
  };

  const ink = (layout) => [
    ...layout.shadows.flatMap((shadow) => shadow.points),
    ...layout.segments.flatMap((segment) => [...segment.top, ...segment.sides.flatMap((side) => side.points)]),
    ...layout.labels.flatMap((label) => (label.side === "right"
      ? [[label.x, label.y], [label.x + label.callout.width, label.y + label.callout.height]]
      : [[label.x - label.callout.width, label.y], [label.x, label.y + label.callout.height]])),
  ];
  const points = ink(place(draft));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT })),
  };
}

// A wall's color where its outward floor normal points: lighter toward +v, where the light comes from, darker toward +u.
function wallColor(base, normal, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const toLight = (normal[1] - normal[0]) / Math.SQRT2;
  return toLight >= 0 ? mixHex(base, light, SHADE.lit * toLight) : mixHex(base, shade, SHADE.shaded * -toLight);
}

// A curved wall shaded continuously along its run: one gradient across the page, a stop at every sampled normal.
function WallLight({ side, base }) {
  const theme = useTheme();
  const xs = side.top.map(([x]) => x), left = Math.min(...xs), right = Math.max(...xs);
  if (right - left < 1) return null;
  const stops = side.top.map(([x], index) => ({ offset: roundCoordinate((x - left) / (right - left)), color: wallColor(base, side.normals[index], theme) }))
    .sort((a, b) => a.offset - b.offset);
  const ys = side.points.map(([, y]) => y), top = Math.min(...ys), bottom = Math.max(...ys);
  const id = scopedId("flywheel-wall", [base, left, right, ...stops.map((stop) => `${stop.offset}${stop.color}`)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={left} y1={0} x2={right} y2={0}>
        {stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={left} y={top} width={right - left} height={bottom - top} fill={`url(#${id})`} />
  </g>;
}

// Text on a face reads its ink inside that face's own contrast context.
function FaceLabel({ lines, x, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={x} y={y} anchor="middle" textColor={colors.strong} />;
}

export function FlywheelRingBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const bases = seriesColors(layout.segments.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lit = theme.mode !== "dark";
  const middleNormal = (side) => side.normals[Math.floor(side.normals.length / 2)];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    {layout.segments.map((segment) => segment.sides.map((side, index) => {
      const base = bases[segment.index];
      return <StyleShape key={`${segment.index}-${index}`} points={side.points} color={wallColor(base, middleNormal(side), theme)} treatment={paint} radius={SOLID_FACE_RADIUS}>
        {lit && side.kind === "curved" && <WallLight side={side} base={base} />}
      </StyleShape>;
    }))}
    <StyleSolid faces={layout.hub.faces} color={colors.edge} treatment={paint} labels={{ top: <FaceLabel lines={layout.hub.label} x={layout.hub.x} y={layout.hub.y} /> }} />
    {layout.segments.map((segment) => (
      <StyleShape key={segment.index} points={segment.top} color={prismFaceFills(bases[segment.index], theme).top} treatment={paint} radius={SOLID_FACE_RADIUS}>
        <FaceLabel lines={segment.name.lines} x={segment.name.x} y={segment.name.y} />
      </StyleShape>
    ))}
    {lit && layout.segments.flatMap((segment) => segment.sides.map((side, index) => (
      <polyline key={`${segment.index}-${index}`} points={toPoints(side.top)} fill="none" stroke={colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
    )))}
    {layout.labels.map((label) => (
      <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={label.anchorX} anchorY={label.anchorY} marker color={bases[label.index]} textColor={colors.body} />
    ))}
  </g>;
}
