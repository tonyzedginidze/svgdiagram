import React from "react";
import {
  SOLID_FACE_RADIUS, SolidShadow, StableIcon, StyleShape, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, anyBoxesOverlap, castShadow, contactShadow,
  cylinderFaces, evenCeil, floorCirclePoint, intersectParts, isometricProjection, itemColors, measureLines, mixHex, prismFaceFills, ringSectorPaintOrder, roundCoordinate, styleGeometry,
  styleText, textOn, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The gear lies on the floor seen from well above: one floor unit is one page pixel across and a circle's page height is
// TILT times its width, so the face reads nearly round while the front walls and tooth flanks still show.
const TILT = 0.74;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The gear: its thickness; the fewest teeth a whole gear may have (each segment takes the fewest whole teeth that reach
// it, so every segment carries the same count); the stub tooth system in modules (addendum above and dedendum below the
// pitch circle) with its pressure angle in degrees; the hairline cut between segments; and the arc sampling step.
const GEAR = Object.freeze({ height: 22, minTeeth: 24, addendum: 0.8, dedendum: 1, pressureAngle: 20, cut: 3, arcStep: 4 });
// The rim each segment's icon stands on: the icon's size, the clear room kept around it inside the top face, and the
// least radial band width.
const RIM = Object.freeze({ icon: 22, pad: 10, minThickness: 56 });
// The raised hub boss carrying the cycle's name: its least radius, its least share of the ring's inner radius (so a
// large gear keeps a proportionate boss), how far it stands above the ring, the clear room around its label inside its
// top face, and its label's wrap width.
const HUB = Object.freeze({ minRadius: 50, share: 0.55, rise: 12, pad: 10, labelWidth: 120 });
// The web joining the hub to the ring, set below the ring's top: its least step out from the hub, how far it sits below
// the ring's top, the hairline between it and the ring, and the step the ring's inner radius grows by (up to maxInner)
// when icons or the stage labels around the teeth need a longer circumference.
const WEB = Object.freeze({ step: 14, recess: 10, gap: 2, grow: 4, maxInner: 440 });
// Stage labels: the title's wrap width, the gap between the number and the date, the gap between that line and the
// title, the clear room kept between a label and the gear's silhouette, the step a label moves outward by while it
// searches for that room, and the least gap between two labels.
const LABEL = Object.freeze({ titleWidth: 124, numberGap: 6, lineGap: 2, clearance: 10, step: 2, spacing: 10 });
// Labels within this many degrees of the top or bottom stand centered above or below their teeth; the rest beside them.
const CENTERED_SPAN = 15;
// How far a wall turned fully toward the light moves toward the theme's light role, and one turned fully away toward its
// shade role; walls facing the viewer straight on keep the base color.
const SHADE = Object.freeze({ lit: 0.12, shaded: 0.34 });
const CONTACT_SPREAD = 2;
const FACING_TOLERANCE = 1e-6;

const degrees = (radians) => (radians * 180) / Math.PI;
const floorPoint = (radius, angle) => floorCirclePoint([0, 0], radius, angle);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function distinctPoints(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

function arcAngles(from, to) {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / GEAR.arcStep));
  return Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
}

// The spur gear every segment is cut from: teeth per segment, module and the root, pitch and tip radii, from the inner
// radius of the ring and the rim's band width (root radius = pitch radius - dedendum × module, module = 2 × pitch / teeth).
function gearGeometry(count, inner, thickness) {
  const teethPerSegment = Math.ceil(GEAR.minTeeth / count), teeth = count * teethPerSegment;
  const root = inner + thickness;
  const pitch = (root * teeth) / (teeth - 2 * GEAR.dedendum);
  const module = (2 * pitch) / teeth;
  const tip = pitch + GEAR.addendum * module;
  const slope = Math.tan((GEAR.pressureAngle * Math.PI) / 180);
  // Half a tooth's width at radius: a quarter of the circular pitch on the pitch circle, the flanks leaning in at the
  // pressure angle above it and out below it, so every tooth is the same straight-flanked trapezoid.
  const halfWidth = (radius) => (Math.PI * module) / 4 - (radius - pitch) * slope;
  const toothAngle = (radius) => degrees(Math.asin(halfWidth(radius) / radius));
  const cutAngle = (radius) => degrees(Math.asin(GEAR.cut / 2 / radius));
  const toothPitch = 360 / teeth;
  if (toothPitch / 2 - toothAngle(root) <= cutAngle(root)) throw new Error("Gear teeth leave no root land for the segment cuts");
  return { teethPerSegment, teeth, inner, root, pitch, module, tip, toothAngle, cutAngle, toothPitch };
}

// One segment's floor outline from startAngle clockwise to endAngle, as runs that each become one wall: root lands,
// tooth flanks and tip lands on the outside, the cut faces at both joints, and the inner arc. Each run's points continue
// from the previous run's last point.
function segmentRuns(gear, startAngle, endAngle) {
  const { inner, root, tip, toothAngle, cutAngle, toothPitch, teethPerSegment } = gear;
  const arc = (radius, from, to) => arcAngles(from, to).map((angle) => floorPoint(radius, angle));
  const runs = [];
  let at = startAngle + cutAngle(root);
  for (let index = 0; index < teethPerSegment; index += 1) {
    const middle = startAngle + (index + 0.5) * toothPitch;
    const [rootStart, rootEnd, tipStart, tipEnd] = [middle - toothAngle(root), middle + toothAngle(root), middle - toothAngle(tip), middle + toothAngle(tip)];
    runs.push({ kind: "root", floor: arc(root, at, rootStart) });
    runs.push({ kind: "flank", floor: [floorPoint(root, rootStart), floorPoint(tip, tipStart)] });
    runs.push({ kind: "tip", floor: arc(tip, tipStart, tipEnd) });
    runs.push({ kind: "flank", floor: [floorPoint(tip, tipEnd), floorPoint(root, rootEnd)] });
    at = rootEnd;
  }
  runs.push({ kind: "root", floor: arc(root, at, endAngle - cutAngle(root)) });
  runs.push({ kind: "cut", floor: [floorPoint(root, endAngle - cutAngle(root)), floorPoint(inner, endAngle - cutAngle(inner))] });
  runs.push({ kind: "inner", floor: arc(inner, endAngle - cutAngle(inner), startAngle + cutAngle(inner)) });
  runs.push({ kind: "cut", floor: [floorPoint(inner, startAngle + cutAngle(inner)), floorPoint(root, startAngle + cutAngle(root))] });
  return runs;
}

// The walls a viewer sees: each run split where its edges turn toward or away from the viewer, each visible part with the
// outward floor normal of its middle edge and how near the viewer it stands.
function visibleWalls(runs, outline) {
  const area = outline.reduce((sum, [u, v], index) => {
    const [nextU, nextV] = outline[(index + 1) % outline.length];
    return sum + u * nextV - nextU * v;
  }, 0);
  const normalOf = ([u, v], [nextU, nextV]) => {
    const du = nextU - u, dv = nextV - v, length = Math.hypot(du, dv);
    return [(Math.sign(area) * dv) / length, (-Math.sign(area) * du) / length];
  };
  return runs.flatMap((run) => run.floor.slice(1).reduce((parts, point, index) => {
    const normal = normalOf(run.floor[index], point), visible = normal[0] + normal[1] > FACING_TOLERANCE, last = parts.at(-1);
    if (last && last.visible === visible) {
      last.floor.push(point);
      last.normals.push(normal);
    } else parts.push({ visible, floor: [run.floor[index], point], normals: [normal] });
    return parts;
  }, []).filter((part) => part.visible).map((part) => ({
    kind: run.kind,
    floor: part.floor,
    normal: part.normals[Math.floor(part.normals.length / 2)],
    nearness: part.floor.reduce((sum, [u, v]) => sum + u + v, 0) / part.floor.length,
  })));
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

function grownBox(box, by) {
  return { left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by };
}

function labelSide(angle) {
  const turn = ((angle % 360) + 360) % 360;
  if (turn <= CENTERED_SPAN || turn >= 360 - CENTERED_SPAN) return "top";
  if (Math.abs(turn - 180) <= CENTERED_SPAN) return "bottom";
  return turn < 180 ? "right" : "left";
}

// A stage's label: its number and optional date on one line over its wrapped title, measured as one block.
function measureLabel(stage, index, titleStyle, measureText) {
  const number = measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.smallStrong, measureText });
  const date = stage.date === undefined ? null : measureLines([stage.date], { style: TYPE_SCALE.small, measureText });
  const title = wrapLines(stage.title, { style: titleStyle, maxWidth: LABEL.titleWidth, wordCap: Infinity, measureText });
  const headWidth = number.width + (date ? LABEL.numberGap + date.width : 0);
  const headHeight = Math.max(number.height, date ? date.height : 0);
  return { number, date, title, headWidth, headHeight, width: Math.max(headWidth, title.width), height: headHeight + LABEL.lineGap + title.height };
}

// The label's box on its side of the anchor, reach away from it.
function labelBox(side, [x, y], reach, { width, height }) {
  if (side === "top") return { left: x - width / 2, right: x + width / 2, top: y - reach - height, bottom: y - reach };
  if (side === "bottom") return { left: x - width / 2, right: x + width / 2, top: y + reach, bottom: y + reach + height };
  const left = side === "right" ? x + reach : x - reach - width;
  return { left, right: left + width, top: y - height / 2, bottom: y + height / 2 };
}

// Where each part of a label is drawn inside its box: the head line and the title aligned to the side facing the gear's
// outside (start on the right, end on the left, centered above and below).
function labelParts(side, box, label) {
  const anchor = side === "right" ? "start" : side === "left" ? "end" : "middle";
  const edge = anchor === "start" ? box.left : anchor === "end" ? box.right : (box.left + box.right) / 2;
  const headLeft = anchor === "start" ? edge : anchor === "end" ? edge - label.headWidth : edge - label.headWidth / 2;
  return {
    anchor,
    number: { x: roundCoordinate(headLeft), y: roundCoordinate(box.top + (label.headHeight - label.number.height) / 2) },
    date: label.date && { x: roundCoordinate(headLeft + label.number.width + LABEL.numberGap), y: roundCoordinate(box.top + (label.headHeight - label.date.height) / 2) },
    title: { x: roundCoordinate(edge), y: roundCoordinate(box.top + label.headHeight + LABEL.lineGap) },
  };
}

function fitsFace(box, face) {
  return visibleParts(boxCorners(box), [face]).length === 0;
}

export function layoutSegmentedGear({ center, stages }, measureText, options) {
  const geometry = styleGeometry(options), titleStyle = styleText(options).title;
  const count = stages.length, sweep = 360 / count;
  const hubLabel = wrapLines(center, { style: titleStyle, maxWidth: HUB.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
  const hubLeast = Math.max(HUB.minRadius, Math.hypot(hubLabel.width / 2 + HUB.pad, (hubLabel.height / 2 + HUB.pad) / TILT));
  const thickness = Math.max(RIM.minThickness, (RIM.icon + RIM.pad * 2) / TILT);
  const labels = stages.map((stage, index) => measureLabel(stage, index, titleStyle, measureText));
  const ringHeight = GEAR.height, hubHeight = GEAR.height + HUB.rise, webHeight = GEAR.height - WEB.recess;

  const build = (inner, project) => {
    const gear = gearGeometry(count, inner, thickness);
    const segments = stages.map((stage, index) => {
      const startAngle = (index - 0.5) * sweep, endAngle = startAngle + sweep, middle = index * sweep;
      const runs = segmentRuns(gear, startAngle, endAngle);
      const outline = distinctPoints(runs.flatMap((run) => run.floor.slice(0, -1)));
      const top = distinctPoints(outline.map(([u, v]) => project([u, v, ringHeight])));
      const walls = visibleWalls(runs, outline).sort((a, b) => a.nearness - b.nearness).map((wall) => {
        const upper = wall.floor.map(([u, v]) => project([u, v, ringHeight]));
        const lower = wall.floor.map(([u, v]) => project([u, v, 0]));
        return { kind: wall.kind, normal: wall.normal, upper, points: distinctPoints([...upper, ...[...lower].reverse()]) };
      }).filter((wall) => wall.points.length >= 3);
      const [iconX, iconY] = project([...floorPoint((gear.inner + gear.root) / 2, middle), ringHeight]);
      const icon = { x: roundCoordinate(iconX - RIM.icon / 2), y: roundCoordinate(iconY - RIM.icon / 2) };
      const iconBox = grownBox({ left: icon.x, top: icon.y, right: icon.x + RIM.icon, bottom: icon.y + RIM.icon }, RIM.pad / 2);
      return { index, startAngle, endAngle, middle, outline, top, walls, icon, iconFits: fitsFace(iconBox, top) };
    });
    // Each segment casts its own shadow, so the floor stays clear in the cuts and around the gear rather than reading as
    // a plate under it.
    const shadows = segments.flatMap((segment) => [
      { kind: "cast", points: castShadow(project, segment.outline, 0, ringHeight) },
      { kind: "contact", points: contactShadow(project, segment.outline, 0, CONTACT_SPREAD) },
    ]);
    const hubFaces = cylinderFaces(project, [0, 0, 0], Math.max(hubLeast, inner * HUB.share), hubHeight);
    const webFaces = cylinderFaces(project, [0, 0, 0], inner - WEB.gap, webHeight);
    const [hubX, hubY] = project([0, 0, hubHeight]);
    const silhouette = unionParts([
      ...shadows.map((shadow) => shadow.points),
      ...segments.flatMap((segment) => [segment.top, ...segment.walls.map((wall) => wall.points)]),
      hubFaces.top, ...hubFaces.sides.map((side) => side.points), webFaces.top, ...webFaces.sides.map((side) => side.points),
    ]).map((rings) => rings[0]);
    const clearOfGear = (box) => silhouette.every((ring) => intersectParts(boxCorners(grownBox(box, LABEL.clearance)), ring).length === 0);
    const placed = segments.map((segment) => {
      const side = labelSide(segment.middle), label = labels[segment.index];
      const anchor = project([...floorPoint(gear.tip, segment.middle), ringHeight / 2]);
      let reach = 0, box = labelBox(side, anchor, reach, label);
      while (!clearOfGear(box)) {
        reach += LABEL.step;
        box = labelBox(side, anchor, reach, label);
      }
      box = { left: roundCoordinate(box.left), top: roundCoordinate(box.top), right: roundCoordinate(box.right), bottom: roundCoordinate(box.bottom) };
      return { index: segment.index, side, box, label, parts: labelParts(side, box, label) };
    });
    return {
      gear,
      shadows,
      segments: ringSectorPaintOrder(segments),
      web: webFaces,
      hub: { faces: hubFaces, label: hubLabel, x: hubX, y: roundCoordinate(hubY - hubLabel.height / 2) },
      labels: placed,
    };
  };

  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  let inner = hubLeast + WEB.step + WEB.gap, layout = build(inner, draft);
  // The web grows, carrying the ring outward, until every icon fits its rim and the labels stand apart around the teeth.
  while (layout.segments.some((segment) => !segment.iconFits) || anyBoxesOverlap(layout.labels.map((label) => label.box), LABEL.spacing)) {
    inner += WEB.grow;
    if (inner > WEB.maxInner) throw new TextFitError("The stage labels cannot stand apart around the gear; shorten the longest stage titles or dates");
    layout = build(inner, draft);
  }

  const points = [
    ...layout.shadows.flatMap((shadow) => shadow.points),
    ...layout.segments.flatMap((segment) => [...segment.top, ...segment.walls.flatMap((wall) => wall.points)]),
    ...layout.web.top, ...layout.web.sides.flatMap((side) => side.points),
    ...layout.hub.faces.top, ...layout.hub.faces.sides.flatMap((side) => side.points),
    ...layout.labels.flatMap((label) => boxCorners(label.box)),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  const final = build(inner, isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT }));
  // Sectors whose nearest point lies in the back half paint before the web and hub and the rest after them, so the web
  // and hub cover the inner walls seen behind them and the front segments cover their foot.
  const nearness = (segment) => {
    const span = ((180 - segment.startAngle) % 360 + 360) % 360 <= sweep;
    return span ? 1 : Math.max(-Math.cos((segment.startAngle * Math.PI) / 180), -Math.cos((segment.endAngle * Math.PI) / 180));
  };
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    shadows: final.shadows,
    backSegments: final.segments.filter((segment) => nearness(segment) <= 0),
    frontSegments: final.segments.filter((segment) => nearness(segment) > 0),
    web: final.web,
    hub: final.hub,
    labels: final.labels,
    icons: stages.map((stage) => stage.icon),
  };
}

// A wall's color where its outward floor normal points: lighter toward +v, where the light comes from, darker toward +u.
function wallColor(base, [normalU, normalV], theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const toLight = (normalV - normalU) / Math.SQRT2;
  return toLight >= 0 ? mixHex(base, light, SHADE.lit * toLight) : mixHex(base, shade, SHADE.shaded * -toLight);
}

function Segment({ segment, base, icon, paint, lit }) {
  const theme = useTheme(), topFill = prismFaceFills(base, theme).top;
  return <g>
    {segment.walls.map((wall, index) => (
      <StyleShape key={index} points={wall.points} color={wallColor(base, wall.normal, theme)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    ))}
    <StyleShape points={segment.top} color={topFill} treatment={paint} radius={SOLID_FACE_RADIUS}>
      <StableIcon icon={icon} x={segment.icon.x} y={segment.icon.y} size={RIM.icon} color={textOn(topFill)} />
    </StyleShape>
    {lit && segment.walls.map((wall, index) => (
      <polyline key={index} points={toPoints(wall.upper)} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </g>;
}

function StageLabel({ placed, color }) {
  const { colors } = useTheme();
  const { label, parts } = placed;
  return <g>
    <TextLines textLines={label.number} x={parts.number.x} y={parts.number.y} textColor={color} />
    {label.date && <TextLines textLines={label.date} x={parts.date.x} y={parts.date.y} textColor={colors.muted} />}
    <TextLines textLines={label.title} x={parts.title.x} y={parts.title.y} anchor={parts.anchor} textColor={colors.strong} />
  </g>;
}

export function SegmentedGearBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const count = layout.labels.length;
  const bases = itemColors(count, { accent: options.accent ?? colors.accent, colors: options.colors, palette: options.palette || colors.palette });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lit = theme.mode !== "dark";
  const icons = layout.icons;
  const segment = (item) => <Segment key={item.index} segment={item} base={bases[item.index]} icon={icons[item.index]} paint={paint} lit={lit} />;
  return <g>
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.backSegments.map(segment)}
    <StyleSolid faces={layout.web} color={colors.edge} treatment={paint} />
    <StyleSolid faces={layout.hub.faces} color={colors.edge} treatment={paint} labels={{ top: <TextLines textLines={layout.hub.label} x={layout.hub.x} y={layout.hub.y} anchor="middle" textColor={colors.strong} /> }} />
    {layout.frontSegments.map(segment)}
    {layout.labels.map((placed) => <StageLabel key={placed.index} placed={placed} color={accentShade(bases[placed.index], theme)} />)}
  </g>;
}
