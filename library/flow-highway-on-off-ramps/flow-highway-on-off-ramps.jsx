import React from "react";
import {
  englishLabels,
  LegendItem, STATUS_TONES, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, anyBoxesOverlap, evenCeil,
  extrusionFaces, intersectParts, measureLegendItem, measureLines, mixHex, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, sumAmounts,
  unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The road is laid out on a floor plan: u runs along the highway in the direction of travel, v across it toward the
// viewer. The page sees it from above and in front: v is foreshortened to squash of its length and leans shear of it to
// the left, so the slab's front and right-facing walls show, thickness px deep.
const VIEW = Object.freeze({ squash: 0.62, shear: 0.25, thickness: 9 });
// The highway is maxWidth plan px wide where it carries the most; every lane and ramp is drawn on that one scale.
const ROAD = Object.freeze({ maxWidth: 220, tail: 96 });
// Ramps meet the highway along a tangent arc of radius px past half their width, then run straight at angle degrees
// to it for at least minRun px before the frontage line where they are cut; stub px tuck under the highway. A ramp is at
// least minWidth px wide to read as a road.
const RAMP = Object.freeze({ minWidth: 11, angle: 50, radius: 36, minRun: 30, arcSteps: 14, stub: 2 });
// The smallest share of the busiest stretch a ramp or a stretch may carry, so it is at least RAMP.minWidth px wide.
export const MIN_SHARE = RAMP.minWidth / ROAD.maxWidth;
// The paved gore between a ramp and the highway ends in a blunt nose where they are nose px apart; its painted wedge
// is hatched every pitch px.
const GORE = Object.freeze({ nose: 12, pitch: 6, hatchWidth: 1.25 });
// Road paint: edge lines inset px inside each edge; lane lines stop gap px short of the road's ends.
const PAINT = Object.freeze({ inset: 3.5, width: 1.5, gap: 10, dash: "9 7", opacity: 0.92 });
// Junctions sit in the supplied order at least step px apart along the road, the first at least start px in (and an
// exit exitLead px more, so its lane runs before it leaves); when a
// ramp crowds its neighbor on the same side, it moves nudge px at a time until clearance px of ground separate them.
const ORDER = Object.freeze({ start: 28, exitLead: 64, step: 60, nudge: 2, clearance: 12, maxNudges: 2000 });
// Each ramp's value and label sit gap px beyond its cut end, the label wrapped to label px; text blocks in one row keep
// clearance px between them.
const LABEL = Object.freeze({ gap: 10, label: 118, clearance: 16 });
// The opening and closing totals sit gap px off the road's ends, names wrapped to name px.
const ENDS = Object.freeze({ gap: 16, name: 140, lineGap: 2, note: "Road widths to scale" });
// The key of each ramp class leads its row of labels.
const KEY = Object.freeze({ size: "sm", maxWidth: 140 });
// Asphalt: the theme's muted ink mixed share of the way to its strongest. Ramps are paved in their class's tone, mixed
// tint of the way from the asphalt.
const ASPHALT = Object.freeze({ mix: 0.35 });
const TINT = Object.freeze({ mix: 0.62 });
// The contact shadow under the slab, drop px below its foot.
const CONTACT = Object.freeze({ drop: 3 });

const THETA = (RAMP.angle * Math.PI) / 180, SIN = Math.sin(THETA), COS = Math.cos(THETA);
const BIG = 1e5;

const project = ([u, v, z]) => [roundCoordinate(u - VIEW.shear * v), roundCoordinate(VIEW.squash * v - z)];
const onTop = (point) => project([point[0], point[1], VIEW.thickness]);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function boxOf(left, top, width, height) {
  return { left, top, right: left + width, bottom: top + height };
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

function pageBox(points) {
  const xs = points.map((point) => point[0]), ys = points.map((point) => point[1]);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

// Ramp-local geometry: the junction's lane center at the origin, the highway on the -v side, the ramp leaving along +u
// and curving toward +v. An off-ramp is drawn as it is; an on-ramp is its half-turn about the junction, arriving from
// the far side. d offsets toward the highway: +half width is the ramp's highway-side edge.
function arcPoint(radius, d, phi) {
  return [(radius + d) * Math.sin(phi), radius - (radius + d) * Math.cos(phi)];
}

function straightPoint(radius, d, t) {
  const [u, v] = arcPoint(radius, d, THETA);
  return [u + t * COS, v + t * SIN];
}

function arcAngles(to) {
  return Array.from({ length: RAMP.arcSteps + 1 }, (_, index) => (to * index) / RAMP.arcSteps);
}

function rampEdge(radius, d, run) {
  return [...arcAngles(THETA).map((phi) => arcPoint(radius, d, phi)), straightPoint(radius, d, run)];
}

// A polyline whose v only grows, cut where it reaches limit.
function trimTo(points, limit) {
  const kept = [points[0]];
  for (let index = 1; index < points.length; index++) {
    const [from, to] = [points[index - 1], points[index]];
    if (to[1] <= limit) {
      kept.push(to);
      continue;
    }
    const share = (limit - from[1]) / (to[1] - from[1]);
    kept.push([from[0] + (to[0] - from[0]) * share, limit]);
    break;
  }
  return kept;
}

// Where the highway-side edge has drawn GORE.nose px away from the highway: on the arc, or on the straight past it.
function noseAngles(radius, halfWidth) {
  const reach = radius + halfWidth, arcGap = reach * (1 - COS);
  if (GORE.nose <= arcGap) return { angles: arcAngles(Math.acos(1 - GORE.nose / reach)), run: undefined };
  return { angles: arcAngles(THETA), run: (GORE.nose - arcGap) / SIN };
}

function edgeToNose(radius, d, nose) {
  const points = nose.angles.map((phi) => arcPoint(radius, d, phi));
  return nose.run === undefined ? points : [...points, straightPoint(radius, d, nose.run)];
}

// Every local shape of one ramp: its paved strip cut at the frontage line, the paved gore up to the nose, the hatched
// wedge between the two edge lines, both edge lines, and the center of its cut end.
function localRamp(width, cut) {
  const half = width / 2, radius = RAMP.radius + half;
  const run = (cut - radius + (radius + half) * COS) / SIN + width;
  const outer = [[-RAMP.stub, half], ...rampEdge(radius, -half, run)];
  const inner = [[-RAMP.stub, -half], ...rampEdge(radius, half, run)];
  const frontage = [[-BIG, -BIG], [BIG, -BIG], [BIG, cut], [-BIG, cut]];
  const strip = intersectParts([...outer, ...[...inner].reverse()], frontage)[0][0];
  const paved = intersectParts(strip, [[0, -BIG], [BIG, -BIG], [BIG, BIG], [0, BIG]])[0][0];
  const nose = noseAngles(radius, half);
  const noseTip = edgeToNose(radius, half, nose).at(-1);
  const gore = [[0, -half - 1], [noseTip[0], -half - 1], noseTip, ...edgeToNose(radius, half - 1, nose).reverse()];
  const rampLine = edgeToNose(radius, half - PAINT.inset, nose);
  const wedge = [[0, -half - PAINT.inset], [rampLine.at(-1)[0], -half - PAINT.inset], ...[...rampLine].reverse()];
  const lines = [half - PAINT.inset, -(half - PAINT.inset)].map((d) => trimTo(rampEdge(radius, d, run), cut));
  const centerRun = (cut - radius + radius * COS) / SIN;
  return { strip, paved, gore, wedge, lines, cutCenter: straightPoint(radius, 0, centerRun) };
}

// How far past the junction the frontage line must lie for a ramp of this width to finish its arc and a straight run.
function frontageNeed(width) {
  const half = width / 2, radius = RAMP.radius + half;
  return radius * (1 - COS) + half * COS + RAMP.minRun * SIN;
}

function placedRamp(local, direction, x, center) {
  const toPlan = direction === "out" ? ([u, v]) => [x + u, center + v] : ([u, v]) => [x - u, center - v];
  const map = (points) => points.map(toPlan);
  return {
    strip: map(local.strip), paved: map(local.paved), gore: map(local.gore), wedge: map(local.wedge),
    lines: local.lines.map(map), cutCenter: toPlan(local.cutCenter),
  };
}

const roundPlan = (points) => points.map((point) => point.map(roundCoordinate));

// A ramp's value over its wrapped label, centered on the ramp.
function rampText(label, value, style, measureText) {
  const amount = measureLines([value], { style, measureText });
  const text = wrapLines(label, { style: TYPE_SCALE.small, maxWidth: LABEL.label, wordCap: Infinity, measureText });
  return { amount, label: text, width: Math.max(amount.width, text.width), height: amount.height + text.height };
}

function endText({ name, value, note }, style, measureText) {
  const nameLines = wrapLines(name, { style, maxWidth: ENDS.name, wordCap: Infinity, measureText });
  const valueLines = measureLines([value], { style: TYPE_SCALE.display, measureText });
  const noteLines = note === undefined ? undefined : measureLines([note], { style: TYPE_SCALE.small, measureText });
  const parts = [nameLines, valueLines, ...(noteLines ? [noteLines] : [])];
  return {
    name: nameLines, value: valueLines, note: noteLines,
    width: Math.max(...parts.map((part) => part.width)),
    height: parts.reduce((sum, part) => sum + part.height, 0) + ENDS.lineGap * (parts.length - 1),
  };
}

export function layoutHighway({ startLabel, total, endLabel, unit, inLabel, outLabel, ramps }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const running = [total];
  ramps.forEach((ramp) => running.push(sumAmounts([running.at(-1), ramp.direction === "in" ? ramp.value : -ramp.value])));
  const closing = running.at(-1);
  const scale = ROAD.maxWidth / Math.max(...running);
  const plain = amountFormatter([...running, ...ramps.map((ramp) => ramp.value)], { suffix: unit }, localize.language);
  const signed = {
    in: amountFormatter(ramps.map((ramp) => ramp.value), { prefix: "+", suffix: unit }, localize.language),
    out: amountFormatter(ramps.map((ramp) => ramp.value), { prefix: "-", suffix: unit }, localize.language),
  };

  // On-ramps add lanes along the far edge, off-ramps take them from the near edge: each edge steps by exactly the
  // width that joins or leaves, so the road between junctions is as wide as the running total.
  let top = 0, bottom = total * scale;
  const opening = { top, bottom };
  const junctions = ramps.map((ramp) => {
    const width = ramp.value * scale;
    const before = { top, bottom };
    if (ramp.direction === "in") top -= width;
    else bottom -= width;
    const center = ramp.direction === "in" ? before.top - width / 2 : before.bottom - width / 2;
    return { ...ramp, width, before, after: { top, bottom }, center };
  });
  const frontage = {
    in: Math.min(...junctions.filter((j) => j.direction === "in").map((j) => j.center - frontageNeed(j.width))),
    out: Math.max(...junctions.filter((j) => j.direction === "out").map((j) => j.center + frontageNeed(j.width))),
  };
  const locals = junctions.map((j) => localRamp(j.width, j.direction === "in" ? j.center - frontage.in : frontage.out - j.center));

  const keys = {
    in: measureLegendItem({ label: inLabel }, { size: KEY.size, maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }),
    out: measureLegendItem({ label: outLabel }, { size: KEY.size, maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }),
  };
  const startText = endText({ name: startLabel, value: plain(total), note: localize(ENDS.note) }, titleStyle, measureText);
  const startRight = project([0, opening.bottom, 0])[0] - ENDS.gap;
  const startLeft = startRight - startText.width;
  const startMiddle = project([0, (opening.top + opening.bottom) / 2, VIEW.thickness / 2])[1];
  const start = { ...startText, left: roundCoordinate(startLeft), top: roundCoordinate(startMiddle - startText.height / 2) };
  start.box = boxOf(start.left, start.top, startText.width, startText.height);

  const rows = {
    in: project([0, frontage.in, VIEW.thickness])[1] - LABEL.gap,
    out: project([0, frontage.out, 0])[1] + LABEL.gap,
  };
  const keyBoxes = {
    in: boxOf(start.left, rows.in - keys.in.height, keys.in.width, keys.in.height),
    out: boxOf(start.left, rows.out, keys.out.width, keys.out.height),
  };

  // Place each junction along the road in order: a step past the one before, clear of the opening totals, with its ramp
  // clear of the previous ramp on its side and its centered text clear of that side's previous text (or the key).
  const sideRight = { in: keyBoxes.in.right, out: keyBoxes.out.right };
  const lastStrip = {};
  const placed = [];
  junctions.forEach((junction, index) => {
    const previous = placed.at(-1), text = rampText(junction.label, signed[junction.direction](junction.value), titleStyle, measureText);
    let x = Math.max(ORDER.start + (junction.direction === "out" ? ORDER.exitLead : 0), previous ? previous.x + ORDER.step : -Infinity);
    for (let nudges = 0; ; nudges++) {
      if (nudges > ORDER.maxNudges) throw new Error("A ramp could not be placed clear of its neighbors");
      const ramp = placedRamp(locals[index], junction.direction, x, junction.center);
      const labelCenter = onTop(ramp.cutCenter)[0];
      const crowded = (lastStrip[junction.direction] && intersectParts(ramp.strip.map(([u, v]) => [u - ORDER.clearance, v]), lastStrip[junction.direction]).length > 0)
        || labelCenter - text.width / 2 < sideRight[junction.direction] + LABEL.clearance
        || (junction.direction === "in" && Math.min(...ramp.strip.map(onTop).map((point) => point[0])) < 0);
      if (!crowded) {
        sideRight[junction.direction] = labelCenter + text.width / 2;
        lastStrip[junction.direction] = ramp.strip;
        placed.push({ ...junction, x, ramp, text, labelCenter });
        break;
      }
      x += ORDER.nudge;
    }
  });

  // The highway: its far edge steps out at each on-ramp, its near edge in at each off-ramp. Ramps and gores are unioned
  // onto it so the pavement is one slab.
  const closingEdges = { top, bottom };
  const closingText = endText({ name: endLabel, value: plain(closing) }, titleStyle, measureText);
  const rampOutlines = placed.map((entry) => entry.ramp.strip.map(onTop));
  let end = placed.at(-1).x + ROAD.tail, finish;
  for (;;) {
    const left = project([end, closingEdges.top, VIEW.thickness])[0] + ENDS.gap;
    const middle = project([end, (closingEdges.top + closingEdges.bottom) / 2, VIEW.thickness / 2])[1];
    finish = { ...closingText, left: roundCoordinate(left), top: roundCoordinate(middle - closingText.height / 2) };
    finish.box = boxOf(finish.left, finish.top, closingText.width, closingText.height);
    if (!rampOutlines.some((outline) => intersectParts(boxCorners(finish.box), outline).length > 0)) break;
    end += ORDER.nudge;
  }
  const topEdge = placed.filter((entry) => entry.direction === "in").flatMap((entry) => [[entry.x, entry.before.top], [entry.x, entry.after.top]]);
  const bottomEdge = placed.filter((entry) => entry.direction === "out").reverse().flatMap((entry) => [[entry.x, entry.after.bottom], [entry.x, entry.before.bottom]]);
  const mainline = [[0, opening.top], ...topEdge, [end, closingEdges.top], [end, closingEdges.bottom], ...bottomEdge, [0, opening.bottom]];
  const pavement = unionParts([mainline, ...placed.flatMap((entry) => [entry.ramp.strip, entry.ramp.gore])].map(roundPlan));
  if (pavement.length !== 1 || pavement[0].length !== 1) throw new Error("The highway's pavement must be one slab without holes");
  const ring = pavement[0][0];
  const faces = extrusionFaces(project, [ring], 0, VIEW.thickness);
  const contact = ring.map((point) => project([...point, 0])).map(([x, y]) => [x, roundCoordinate(y + CONTACT.drop)]);

  // Paint: edge lines along each stretch, lane lines where a ramp's lanes join or leave, and each ramp's own edge lines.
  const stretches = (direction) => {
    const xs = [0, ...placed.filter((entry) => entry.direction === direction).map((entry) => entry.x), end];
    const levels = [direction === "in" ? opening.top : opening.bottom, ...placed.filter((entry) => entry.direction === direction).map((entry) => (direction === "in" ? entry.after.top : entry.after.bottom))];
    const inset = direction === "in" ? PAINT.inset : -PAINT.inset;
    return levels.map((level, index) => [[xs[index], level + inset], [xs[index + 1], level + inset]]);
  };
  const edgeLines = [...stretches("in"), ...stretches("out")];
  // A merged ramp's lanes stay marked to the road's end, unless the near edge later rises to them; an exiting ramp's
  // lanes are marked from the road's start, or from where the far edge last stepped out past them.
  const laneLines = placed.map((entry, index) => {
    if (entry.direction === "in") {
      const level = entry.before.top;
      const closer = placed.slice(index + 1).find((later) => later.direction === "out" && later.after.bottom < level + PAINT.inset * 2);
      return [[entry.x, level], [closer ? closer.x : end - PAINT.gap, level]];
    }
    const level = entry.after.bottom;
    const opener = placed.slice(0, index).reverse().find((earlier) => earlier.direction === "in" && earlier.before.top > level - PAINT.inset * 2);
    return [[opener ? opener.x : PAINT.gap, level], [entry.x, level]];
  });
  const rampLines = placed.flatMap((entry) => entry.ramp.lines);

  const labels = placed.map((entry) => {
    const { text } = entry, top = entry.direction === "in" ? rows.in - text.height : rows.out;
    return { ...text, direction: entry.direction, center: roundCoordinate(entry.labelCenter), top: roundCoordinate(top), box: boxOf(entry.labelCenter - text.width / 2, top, text.width, text.height) };
  });
  const textBoxes = [...labels.map((label) => label.box), keyBoxes.in, keyBoxes.out, start.box, finish.box];
  if (anyBoxesOverlap(textBoxes, 0)) throw new Error("Highway text overlaps");

  const ink = [...faces.top, ...faces.sides.flatMap((side) => side.points), ...contact, ...textBoxes.flatMap(boxCorners)];
  const [left, topInk] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottomInk] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  const page = (points) => points.map(onTop);
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottomInk - topInk + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - topInk)],
    faces, contact,
    ramps: placed.map((entry) => ({ direction: entry.direction, paved: page(entry.ramp.paved), wedge: page(entry.ramp.wedge) })),
    edgeLines: edgeLines.map(page), laneLines: laneLines.map(page), rampLines: rampLines.map(page),
    labels, start, finish,
    keys: { in: { item: keys.in, box: keyBoxes.in }, out: { item: keys.out, box: keyBoxes.out } },
  };
}

function EndText({ block, colors }) {
  const valueTop = block.top + block.name.height + ENDS.lineGap;
  const noteTop = valueTop + block.value.height + ENDS.lineGap;
  return <g>
    <TextLines textLines={block.name} x={block.left} y={block.top} textColor={colors.body} />
    <TextLines textLines={block.value} x={block.left} y={roundCoordinate(valueTop)} textColor={colors.strong} />
    {block.note && <TextLines textLines={block.note} x={block.left} y={roundCoordinate(noteTop)} textColor={colors.muted} />}
  </g>;
}

function RampText({ label, colors }) {
  return <g>
    <TextLines textLines={label.amount} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={label.label} x={label.center} y={roundCoordinate(label.top + label.amount.height)} anchor="middle" textColor={colors.body} />
  </g>;
}

// The hatched paint of a gore: diagonal stripes clipped to the wedge between the two edge lines.
function GoreHatch({ wedge, color }) {
  const box = pageBox(wedge), height = box.bottom - box.top;
  const clipId = scopedId("highway-gore", wedge.flat());
  const stripes = [];
  for (let x = box.left - height; x <= box.right; x += GORE.pitch) stripes.push(x);
  return <g>
    <defs><clipPath id={clipId}><polygon points={toPoints(wedge)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {stripes.map((x) => <line key={x} x1={roundCoordinate(x)} y1={box.bottom} x2={roundCoordinate(x + height)} y2={box.top} stroke={color} strokeWidth={GORE.hatchWidth} />)}
    </g>
  </g>;
}

export function HighwayBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const asphalt = mixHex(colors.muted, colors.strong, ASPHALT.mix);
  const surfaceTop = prismFaceFills(asphalt, theme).top;
  const tones = { in: mixHex(surfaceTop, STATUS_TONES.positive, TINT.mix), out: mixHex(surfaceTop, STATUS_TONES.negative, TINT.mix) };
  const marking = colors.surface;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <SolidShadow points={layout.contact} kind="contact" />
      <StyleSolid faces={layout.faces} color={asphalt} treatment={paint} />
      {layout.ramps.map((ramp, index) => <StyleShape key={`ramp-${index}`} points={ramp.paved} color={tones[ramp.direction]} treatment={paint} radius={0} />)}
      <g opacity={PAINT.opacity}>
        {layout.ramps.map((ramp, index) => <GoreHatch key={`gore-${index}`} wedge={ramp.wedge} color={marking} />)}
        {[...layout.edgeLines, ...layout.rampLines].map((line, index) => (
          <polyline key={`edge-${index}`} points={toPoints(line)} fill="none" stroke={marking} strokeWidth={PAINT.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {layout.laneLines.map((line, index) => (
          <polyline key={`lane-${index}`} points={toPoints(line)} fill="none" stroke={marking} strokeWidth={PAINT.width} strokeDasharray={PAINT.dash} />
        ))}
      </g>
      {["in", "out"].map((direction) => (
        <LegendItem key={`key-${direction}`} legendItem={layout.keys[direction].item} x={layout.keys[direction].box.left} y={roundCoordinate(layout.keys[direction].box.top)} color={tones[direction]} />
      ))}
      {layout.labels.map((label, index) => <RampText key={`label-${index}`} label={label} colors={colors} />)}
      <EndText block={layout.start} colors={colors} />
      <EndText block={layout.finish} colors={colors} />
    </g>
  </g>;
}
