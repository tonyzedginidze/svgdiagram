import React from "react";
import {
  englishLabels,
  LegendItem, SOLID_FACE_RADIUS, STATUS_TONES, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, TwistShade, amountFormatter, anyBoxesOverlap,
  evenCeil, extrudedWalls, measureLegendItem, measureLines, mixHex, prismFaceFills, rampColors, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The band starts height px tall for the total; every stream and the remainder are drawn on that one scale.
const BAND = Object.freeze({ height: 240 });
// The narrowest stream drawn, in px: a fold and an arrowhead need this much width to read.
const STREAM = Object.freeze({ minWidth: 12 });
// The smallest share of the total a stream may carry, so it is at least STREAM.minWidth px wide.
export const MIN_SHARE = STREAM.minWidth / BAND.height;
// Consecutive streams leave at least step px apart (and at least share of the earlier stream's width), so their order
// along the band reads even where an upward and a downward fold overlap.
const ORDER = Object.freeze({ step: 30, share: 0.6 });
// Arrows on one side keep gap px between their heads; every arrow's straight shaft runs at least shaft px past the
// band's original edge and its thickness before the head, and all heads on one side end on one line.
const ARM = Object.freeze({ gap: 14, shaft: 40 });
// An arrowhead flares share of the arrow's width past each edge (between min and max px), and is lengthShare of its
// half span long (at least minLength px).
const HEAD = Object.freeze({ share: 0.32, min: 6, max: 14, lengthShare: 0.95, minLength: 14 });
// The band runs run px past its last fold before its own head; its remainder text sits gap px past that head.
const END = Object.freeze({ run: 52, gap: 12 });
// Band and arrows are strips with thickness receding along offset (up and right, under the shared light): lit tops show
// along upward-facing edges, shaded sides along rightward-facing ones. A fold's crease grows no wall.
const WALL = Object.freeze({ offset: [4, -12] });
// The lit rim where a strip's front meets its top.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// The rounded crease of each fold catches a thin highlight.
const CREASE = Object.freeze({ width: 1.25, opacity: 0.6 });
// A folded flap lies on the band and casts a contact shadow reach px down and left onto the lane it left.
const FLAP_SHADOW = Object.freeze({ reach: 4 });
// The cut lines between the band's lanes, mixed share of the way from the band's face to the theme's strongest ink.
const SEAM = Object.freeze({ width: 1, mix: 0.2 });
// The band's face: the theme's edge role mixed share of the way to its muted ink, so the strip holds on the panel.
const BAND_FACE = Object.freeze({ mix: 0.3 });
// The source text sits pad px inside the band's start, its name wrapped to name px; the lanes split gap px after it.
const SOURCE = Object.freeze({ pad: 16, name: 150, gap: 16, lineGap: 2, note: "Widths to scale" });
// Each arrow's value and label are centered on its arrow gap px past the head (and its thickness), the label wrapped to
// label px; same-side text blocks keep clearance px between them.
const LABEL = Object.freeze({ gap: 8, label: 124, clearance: 14 });
// The key of each side's class leads its row of labels, wrapped to maxWidth px.
const KEY = Object.freeze({ size: "sm", maxWidth: 140 });
// Tone families: upward streams ramp from faintest of the way toward the surface to the positive tone; downward
// streams run from the warning tone to the negative tone.
const TONES = Object.freeze({ faintest: 0.45 });

const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const samePoint = (a, b) => a[0] === b[0] && a[1] === b[1];

function withoutRepeats(points) {
  return points.filter((point, index) => !samePoint(point, points[(index + 1) % points.length]));
}

// The index of the edge running from one point to the next in a closed polygon.
function edgeIndex(points, from, to) {
  const index = points.findIndex((point, at) => samePoint(point, from) && samePoint(points[(at + 1) % points.length], to));
  if (index < 0) throw new Error("A fold's crease is missing from the band outline");
  return index;
}

function headOf(width) {
  const flare = Math.min(HEAD.max, Math.max(HEAD.min, width * HEAD.share));
  return { flare, length: Math.max(HEAD.minLength, (width / 2 + flare) * HEAD.lengthShare) };
}

function boxOf(left, top, width, height) {
  return { left, top, right: left + width, bottom: top + height };
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

// A stream's value over its wrapped label, both centered on the arrow.
function streamText(text, value, style, measureText) {
  const amount = measureLines([value], { style, measureText });
  const label = wrapLines(text, { style: TYPE_SCALE.small, maxWidth: LABEL.label, wordCap: Infinity, measureText });
  return { amount, label, width: Math.max(amount.width, label.width), height: amount.height + label.height };
}

// One peeled stream: the lane it occupies at the band's edge (lane[0] the edge nearer the band's top), the folded flap
// and arm as one outline whose crease is the edge from crease[0] to crease[1], and the flap triangle the crease shades.
function peelShape({ direction, s, width, lane, tip, head }) {
  const [top, bottom] = lane, right = s + width, center = s + width / 2;
  if (direction === "up") {
    const shaftEnd = tip + head.length;
    const crease = [[right, top], [s, bottom]];
    const outline = [[s, bottom], [s, shaftEnd], [s - head.flare, shaftEnd], [center, tip], [right + head.flare, shaftEnd], [right, shaftEnd], [right, top]];
    return { outline, crease, flap: [[s, top], [right, top], [s, bottom]], corner: [s, top], cut: outline.length - 1, shadow: [[s, top], [s, bottom], [s - FLAP_SHADOW.reach, bottom], [s - FLAP_SHADOW.reach, top + FLAP_SHADOW.reach]] };
  }
  const shaftEnd = tip - head.length;
  const crease = [[s, top], [right, bottom]];
  const outline = [[s, top], [right, bottom], [right, shaftEnd], [right + head.flare, shaftEnd], [center, tip], [s - head.flare, shaftEnd], [s, shaftEnd]];
  return { outline, crease, flap: [[s, top], [right, bottom], [s, bottom]], corner: [s, bottom], cut: 0, shadow: [[s, top], [s, bottom], [s - FLAP_SHADOW.reach, bottom], [s - FLAP_SHADOW.reach, top + FLAP_SHADOW.reach]] };
}

export function layoutPeelBand({ sourceLabel, total, unit, upLabel, downLabel, remainingLabel, streams }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const scale = BAND.height / total;
  const remaining = sumAmounts([total, ...streams.map((stream) => -stream.value)]);
  const format = amountFormatter([total, ...streams.map((stream) => stream.value), remaining], { suffix: unit }, localize.language);

  const sourceName = wrapLines(sourceLabel, { style: titleStyle, maxWidth: SOURCE.name, wordCap: Infinity, measureText });
  const sourceValue = measureLines([format(total)], { style: TYPE_SCALE.display, measureText });
  const sourceNote = measureLines([localize(SOURCE.note)], { style: TYPE_SCALE.small, measureText });
  const sourceHeight = sourceName.height + SOURCE.lineGap + sourceValue.height + SOURCE.lineGap + sourceNote.height;
  if (sourceHeight > BAND.height - SOURCE.pad * 2) throw new TextFitError("The source name does not fit inside the band's start");
  const sourceWidth = Math.max(sourceName.width, sourceValue.width, sourceNote.width);
  const source = { name: sourceName, value: sourceValue, note: sourceNote, left: SOURCE.pad, top: roundCoordinate((BAND.height - sourceHeight) / 2) };
  const split = SOURCE.pad + sourceWidth + SOURCE.gap;

  const keys = {
    up: measureLegendItem({ label: upLabel }, { size: KEY.size, maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }),
    down: measureLegendItem({ label: downLabel }, { size: KEY.size, maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }),
  };

  // Lanes keep their place across the band: upward streams stack down from the top edge in order, downward streams up
  // from the bottom edge, so the band's edges step inward by exactly each width that leaves.
  const offsets = { up: 0, down: 0 };
  const lanes = streams.map((stream) => {
    const width = stream.value * scale;
    const lane = stream.direction === "up" ? [offsets.up, offsets.up + width] : [BAND.height - offsets.down - width, BAND.height - offsets.down];
    offsets[stream.direction] += width;
    return { direction: stream.direction, width, lane, head: headOf(width), text: streamText(stream.label, format(stream.value), titleStyle, measureText) };
  });
  const core = [offsets.up, BAND.height - offsets.down];

  // Place each stream along the band in order: after the source text, a step past the one before, clear of the previous
  // arrow on its side, and with its centered text clear of that side's previous text (or the side's key).
  const sideRight = { up: keys.up.width, down: keys.down.width };
  const lastArm = {};
  const placed = [];
  lanes.forEach((lane) => {
    const { direction, width, head, text } = lane, previous = placed.at(-1), same = lastArm[direction];
    const s = Math.max(
      split,
      previous ? previous.s + Math.max(ORDER.step, previous.width * ORDER.share) : split,
      same ? same.s + same.width + same.head.flare + head.flare + ARM.gap : split,
      sideRight[direction] + LABEL.clearance - width / 2 + text.width / 2,
    );
    const entry = { ...lane, s };
    sideRight[direction] = s + width / 2 + text.width / 2;
    lastArm[direction] = entry;
    placed.push(entry);
  });

  const wallRise = -WALL.offset[1];
  const reach = (direction) => ARM.shaft + Math.max(...placed.filter((entry) => entry.direction === direction).map((entry) => entry.head.length));
  const tips = { up: -wallRise - reach("up"), down: BAND.height + reach("down") };
  const peels = placed.map((entry) => ({ ...entry, ...peelShape({ ...entry, tip: tips[entry.direction] }) }));
  const arms = peels.map((peel) => ({ ...peel, outline: peel.outline.map(roundPoint), crease: peel.crease.map(roundPoint), flap: peel.flap.map(roundPoint), shadow: peel.shadow.map(roundPoint) }))
    .map((peel) => ({ ...peel, walls: extrudedWalls(peel.outline, WALL.offset, { cuts: [peel.cut] }) }));

  // The band's outline: its top edge steps down at every upward fold (keeping the flap's lane up to the crease), its
  // remainder runs on to a head, and its bottom edge steps up at every downward fold on the way back.
  const ups = arms.filter((arm) => arm.direction === "up"), downs = arms.filter((arm) => arm.direction === "down");
  const topEdge = ups.flatMap((arm) => [[arm.s, arm.lane[0]], arm.crease[0], arm.crease[1]]);
  const bottomEdge = [...downs].reverse().flatMap((arm) => [arm.crease[0], arm.crease[1], [arm.s, arm.lane[1]]]);
  let end;
  let tail;
  if (remaining > 0) {
    const remainderWidth = core[1] - core[0], head = headOf(remainderWidth), x = Math.max(...placed.map((entry) => entry.s + entry.width)) + END.run, middle = (core[0] + core[1]) / 2;
    end = { x, head, middle, tip: x + head.length };
    tail = [[x, core[0]], [x, core[0] - head.flare], [end.tip, middle], [x, core[1] + head.flare], [x, core[1]]];
  } else {
    const last = arms.at(-1);
    tail = [[last.s, last.direction === "up" ? last.lane[1] : last.lane[0]]];
  }
  const band = withoutRepeats([[0, 0], ...topEdge, ...tail, ...bottomEdge, [0, BAND.height]].map(roundPoint));
  const bandCuts = arms.map((arm) => edgeIndex(band, arm.crease[0], arm.crease[1]));
  const bandWalls = extrudedWalls(band, WALL.offset, { cuts: bandCuts });

  // The cut line under (or over) each lane, from where the lanes split to its fold, stopping where the lane already
  // meets the band's opposite edge.
  const seams = arms.map((arm) => {
    const y = arm.direction === "up" ? arm.lane[1] : arm.lane[0];
    const blocking = arms.filter((other) => other.direction !== arm.direction && other.s < arm.s && (arm.direction === "up" ? other.lane[0] <= y : other.lane[1] >= y));
    const stop = Math.min(arm.s, ...blocking.map((other) => other.s));
    return stop > split ? [[split, y], [stop, y]].map(roundPoint) : undefined;
  }).filter(Boolean);

  const labels = arms.map((arm) => {
    const { text } = arm, center = arm.s + arm.width / 2;
    const top = arm.direction === "up" ? tips.up - wallRise - LABEL.gap - text.height : tips.down + LABEL.gap;
    return { ...text, center: roundCoordinate(center), top: roundCoordinate(top), box: boxOf(center - text.width / 2, top, text.width, text.height) };
  });
  const upRowBottom = tips.up - wallRise - LABEL.gap;
  const keyBoxes = {
    up: boxOf(0, upRowBottom - keys.up.height, keys.up.width, keys.up.height),
    down: boxOf(0, tips.down + LABEL.gap, keys.down.width, keys.down.height),
  };

  let remainder;
  if (end) {
    const text = streamText(remainingLabel, format(remaining), titleStyle, measureText);
    const left = end.tip + WALL.offset[0] + END.gap, top = end.middle - text.height / 2;
    remainder = { ...text, left: roundCoordinate(left), top: roundCoordinate(top), box: boxOf(left, top, text.width, text.height) };
  }

  const textBoxes = [...labels.map((label) => label.box), keyBoxes.up, keyBoxes.down, ...(remainder ? [remainder.box] : [])];
  if (anyBoxesOverlap(textBoxes, 0)) throw new Error("Peel band text overlaps");

  const ink = [
    ...band, ...bandWalls.flatMap((wall) => wall.points),
    ...arms.flatMap((arm) => [...arm.outline, ...arm.walls.flatMap((wall) => wall.points)]),
    ...textBoxes.flatMap(boxCorners),
  ];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    band, bandWalls, seams, arms, labels, source, remainder,
    keys: { up: { item: keys.up, box: keyBoxes.up }, down: { item: keys.down, box: keyBoxes.down } },
  };
}

// The source's name, total and scale note on the band's face, in that face's own contrast context.
function SourceText({ source }) {
  const { colors } = useTheme();
  const valueTop = source.top + source.name.height + SOURCE.lineGap;
  const noteTop = valueTop + source.value.height + SOURCE.lineGap;
  return <g>
    <TextLines textLines={source.name} x={source.left} y={source.top} textColor={colors.strong} />
    <TextLines textLines={source.value} x={source.left} y={roundCoordinate(valueTop)} textColor={colors.strong} />
    <TextLines textLines={source.note} x={source.left} y={roundCoordinate(noteTop)} textColor={colors.muted} />
  </g>;
}

function TopRims({ walls, color }) {
  return walls.filter((wall) => wall.facing === "top").map((wall, index) => (
    <polyline key={index} points={toPoints(wall.points.slice(0, wall.points.length / 2))} fill="none" stroke={color} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
  ));
}

function Walls({ walls, fills, paint }) {
  return walls.map((wall, index) => (
    <StyleShape key={index} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
  ));
}

function StreamText({ text, center, top, colors }) {
  return <g>
    <TextLines textLines={text.amount} x={center} y={top} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={text.label} x={center} y={roundCoordinate(top + text.amount.height)} anchor="middle" textColor={colors.body} />
  </g>;
}

function toneFamilies(arms, theme) {
  const count = (direction) => arms.filter((arm) => arm.direction === direction).length;
  const upCount = count("up"), downCount = count("down");
  const up = upCount > 1 ? rampColors(STATUS_TONES.positive, upCount, { faintest: TONES.faintest, theme }) : [STATUS_TONES.positive];
  const down = Array.from({ length: downCount }, (_, index) => mixHex(STATUS_TONES.warning, STATUS_TONES.negative, downCount > 1 ? index / (downCount - 1) : 1));
  const next = { up: 0, down: 0 };
  return arms.map((arm) => (arm.direction === "up" ? up : down)[next[arm.direction]++]);
}

export function PeelBandBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const lit = theme.mode !== "dark";
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const bandFace = mixHex(colors.edge, colors.muted, BAND_FACE.mix);
  const seamColor = mixHex(bandFace, colors.strong, SEAM.mix);
  const tones = toneFamilies(layout.arms, theme);
  const keyColor = (direction) => tones[layout.arms.findIndex((arm) => arm.direction === direction)];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <Walls walls={layout.bandWalls} fills={prismFaceFills(bandFace, theme)} paint={paint} />
      <StyleShape points={layout.band} color={bandFace} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
        <SourceText source={layout.source} />
      </StyleShape>
      {layout.seams.map((seam, index) => (
        <line key={`seam-${index}`} x1={seam[0][0]} y1={seam[0][1]} x2={seam[1][0]} y2={seam[1][1]} stroke={seamColor} strokeWidth={SEAM.width} />
      ))}
      {lit && <TopRims walls={layout.bandWalls} color={colors.surface} />}
      {layout.arms.map((arm, index) => {
        const tone = tones[index], creaseMiddle = arm.crease[0].map((value, axis) => roundCoordinate((value + arm.crease[1][axis]) / 2));
        return <g key={`arm-${index}`}>
          <SolidShadow points={arm.shadow} kind="contact" />
          <Walls walls={arm.walls} fills={prismFaceFills(tone, theme)} paint={paint} />
          <StyleShape points={arm.outline} color={tone} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
          <TwistShade points={arm.flap} from={arm.corner} to={creaseMiddle} color={tone} />
          {lit && <line x1={arm.crease[0][0]} y1={arm.crease[0][1]} x2={arm.crease[1][0]} y2={arm.crease[1][1]} stroke={colors.surface} strokeOpacity={CREASE.opacity} strokeWidth={CREASE.width} strokeLinecap="round" />}
          {lit && <TopRims walls={arm.walls} color={colors.surface} />}
        </g>;
      })}
      {["up", "down"].map((direction) => (
        <LegendItem key={`key-${direction}`} legendItem={layout.keys[direction].item} x={layout.keys[direction].box.left} y={roundCoordinate(layout.keys[direction].box.top)} color={keyColor(direction)} />
      ))}
      {layout.labels.map((label, index) => <StreamText key={`label-${index}`} text={label} center={label.center} top={label.top} colors={colors} />)}
      {layout.remainder && <g>
        <TextLines textLines={layout.remainder.amount} x={layout.remainder.left} y={layout.remainder.top} textColor={colors.strong} />
        <TextLines textLines={layout.remainder.label} x={layout.remainder.left} y={roundCoordinate(layout.remainder.top + layout.remainder.amount.height)} textColor={colors.body} />
      </g>}
    </g>
  </g>;
}
