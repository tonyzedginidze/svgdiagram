import React from "react";
import {
  englishLabels,
  Connector, LegendItem, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces,
  measureLegendItem, mixHex, paletteColor, pieCallouts, prismFaceFills, roundCoordinate, styleGeometry, styleText, sumAmounts, textOn, useTheme, valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// The watch lies face up and is seen from above and a little to its lower right: every unit of height lifts a point
// one px up the page and shear px to the left, so the case wall shows below and right of the face.
const VIEW = Object.freeze({ shear: 0.3 });
// The case is radius px round and thickness tall; the bezel ring is bezel px wide and stands rise above the case; the
// lap ring runs from inner to outer px on the dial and stands lapRise tall; curves are sampled every step degrees.
const WATCH = Object.freeze({ radius: 190, thickness: 26, bezel: 30, rise: 8, inner: 86, outer: 140, lapRise: 7, step: 6, steel: 0.55, contact: 5 });
// Scale ticks on the dial run inward from the bezel: majors major px long, minors minor px, quarter-steps apart; the
// scale aims for about ticks labeled values, a label is dropped when closer than labelClear degrees to the full turn.
const SCALE = Object.freeze({ ticks: 8, major: 12, minor: 6, inset: 4, labelClear: 16, minorParts: 4 });
// The hand reaches reach px past the lap ring, is width px at the pivot and counterweighted tail px back; it floats
// above the laps from lift to lift + depth; the pivot cap is cap px round.
const HAND = Object.freeze({ reach: 14, width: 4, tail: 34, tailWidth: 7, lift: 3, depth: 4, cap: 13, capRise: 6 });
// The crown stands on a stem at 12 o'clock with a bow ring above it; a pusher sits at pusherAngle degrees.
const CROWN = Object.freeze({ stem: 24, stemWidth: 26, width: 64, height: 26, low: 4, high: 22, grooves: 9, bowOuter: 34, bowInner: 22, pusherAngle: 42, pusherWidth: 28, pusherReach: 18 });
// The target tick crosses the lap ring overhang px past each side; overruns narrower than minArc px cannot be seen.
const TARGET = Object.freeze({ overhang: 6, width: 2, minArc: 3 });
// Lap labels sit gap px beyond the case, text px wide at most, spread apart at least spread px; overruns sit valueGap
// after the duration.
const LABEL = Object.freeze({ gap: 34, reach: 20, text: 160, wordCap: 220, spread: 12, valueGap: 8, titleGap: 2, dot: 3 });
// The readout and key sit below the watch, gap px under it and itemGap px apart.
const KEY = Object.freeze({ gap: 26, itemGap: 26, rowGap: 12 });
// Alternate laps are mixed this far toward the dial so neighbours separate.
const ALTERNATE = 0.42;

const radians = (angle) => ((angle - 90) * Math.PI) / 180;
const at = (radius, angle) => [roundCoordinate(radius * Math.cos(radians(angle))), roundCoordinate(radius * Math.sin(radians(angle)))];

function arcAngles(start, end) {
  const angles = [start];
  for (let angle = Math.floor(start / WATCH.step) * WATCH.step + WATCH.step; angle < end; angle += WATCH.step) angles.push(angle);
  angles.push(end);
  return angles;
}

const circle = (radius) => Array.from({ length: Math.round(360 / WATCH.step) }, (_, index) => at(radius, index * WATCH.step));
const annulusSector = (inner, outer, start, end) => {
  const angles = arcAngles(start, end);
  return [...angles.map((angle) => at(outer, angle)), ...[...angles].reverse().map((angle) => at(inner, angle))];
};
// A rectangle along a radius at angle: from near to far px out, width px across.
const radialRect = (angle, near, far, width) => {
  const out = [Math.sin((angle * Math.PI) / 180), -Math.cos((angle * Math.PI) / 180)], across = [-out[1], out[0]];
  return [[near, -width / 2], [far, -width / 2], [far, width / 2], [near, width / 2]]
    .map(([r, t]) => [roundCoordinate(out[0] * r + across[0] * t), roundCoordinate(out[1] * r + across[1] * t)]);
};

const viewDepth = ([u, v]) => u * VIEW.shear + v;

// The half of a round wall the viewer sees from z up height, shaded across its turn like a cylinder's side: an outer
// wall's near half, centered on the floor angle facing the view, or a hole's far half seen through it.
const facingAngle = 180 - (Math.atan(VIEW.shear) * 180) / Math.PI;
function roundWall(project, radius, z, height, hole = false) {
  const center = hole ? facingAngle + 180 : facingAngle;
  const angles = arcAngles(center - 90, center + 90);
  return {
    facing: "round",
    points: [...angles.map((angle) => project([...at(radius, angle), z])), ...[...angles].reverse().map((angle) => project([...at(radius, angle), z + height]))],
  };
}

export function layoutStopwatchLaps(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { stages, maximum, target, durationUnit } = parameters;
  const angleOf = (value) => (value / maximum) * 360;
  const total = sumAmounts(stages.map((stage) => stage.duration));
  const overs = stages.map((stage) => sumAmounts([stage.duration, -target]));
  const format = amountFormatter([...stages.map((stage) => stage.duration), ...overs, target, maximum, total], { suffix: durationUnit }, localize.language);

  // Laps clockwise from zero, each split at its target where it runs over.
  let elapsed = 0;
  const laps = stages.map((stage, index) => {
    const start = angleOf(elapsed);
    elapsed = sumAmounts([elapsed, stage.duration]);
    const end = angleOf(elapsed);
    if (((end - start) * Math.PI * WATCH.outer) / 180 < TARGET.minArc) {
      throw new TextFitError(`stages[${index}].duration is too short to draw on a dial of ${format(maximum)}`);
    }
    const over = overs[index] > 0 ? angleOf(target) + start : null;
    return { index, start, end, middle: (start + end) / 2, over };
  });

  const ticks = valueScale([0, maximum], { ticks: SCALE.ticks }).ticks.filter((tick) => tick < maximum);
  const tickStep = ticks[1] - ticks[0];
  const minors = [];
  for (let part = 1; part * (tickStep / SCALE.minorParts) < maximum; part++) {
    if (part % SCALE.minorParts) minors.push(angleOf((part * tickStep) / SCALE.minorParts));
  }
  const tickFormat = amountFormatter(ticks, undefined, localize.language);
  const numbers = ticks
    .filter((tick) => tick === 0 || 360 - angleOf(tick) >= SCALE.labelClear)
    .map((tick) => ({ angle: angleOf(tick), text: wrapLines(tickFormat(tick), { style: TYPE_SCALE.smallStrong, maxWidth: WATCH.bezel * 2, measureText }) }));
  numbers.forEach((number) => {
    if (number.text.width > WATCH.bezel - 2) throw new TextFitError(`The scale value ${number.text.lines[0].text} is too wide for the bezel`);
  });

  const texts = stages.map((stage, index) => {
    const title = wrapLines(stage.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const value = wrapLines(format(stage.duration), { style: TYPE_SCALE.small, maxWidth: LABEL.wordCap, wordCap: Infinity, measureText });
    const over = overs[index] > 0 ? wrapLines(`+${format(overs[index])}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.wordCap, wordCap: Infinity, measureText }) : null;
    const valueWidth = value.width + (over ? LABEL.valueGap + over.width : 0);
    return { title, value, over, valueWidth, width: Math.ceil(Math.max(title.width, valueWidth)), height: title.height + LABEL.titleGap + value.height };
  });

  // Page geometry with the watch center's floor at the origin; shifted onto the canvas at the end.
  const project = ([u, v, z]) => [roundCoordinate(u - z * VIEW.shear), roundCoordinate(v - z)];
  const dialZ = WATCH.thickness, lapTop = dialZ + WATCH.lapRise, handZ = lapTop + HAND.lift;
  const stemTop = -WATCH.radius - CROWN.stem, crownTop = stemTop - CROWN.height;
  const bowCenter = [0, crownTop - CROWN.bowInner + 4];
  const box = ([u0, v0], [u1, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const back = [
    { kind: "steel", faces: extrusionFaces(project, [circle(CROWN.bowOuter).map(([u, v]) => [u + bowCenter[0], v + bowCenter[1]]), circle(CROWN.bowInner).map(([u, v]) => [u + bowCenter[0], v + bowCenter[1]])], CROWN.low + 4, CROWN.high - CROWN.low - 8) },
    { kind: "steel", faces: extrusionFaces(project, [box([-CROWN.stemWidth / 2, stemTop], [CROWN.stemWidth / 2, -WATCH.radius + 8])], CROWN.low + 3, CROWN.high - CROWN.low - 6) },
    { kind: "crown", faces: extrusionFaces(project, [box([-CROWN.width / 2, crownTop], [CROWN.width / 2, stemTop])], CROWN.low, CROWN.high - CROWN.low) },
    { kind: "steel", faces: extrusionFaces(project, [radialRect(CROWN.pusherAngle, WATCH.radius - 8, WATCH.radius + CROWN.pusherReach, CROWN.pusherWidth)], CROWN.low + 2, CROWN.high - CROWN.low - 4) },
  ];
  const grooves = Array.from({ length: CROWN.grooves }, (_, index) => {
    const u = -CROWN.width / 2 + ((index + 1) * CROWN.width) / (CROWN.grooves + 1);
    return [project([u, crownTop + 3, CROWN.high]), project([u, stemTop - 3, CROWN.high])];
  });
  const contact = circle(WATCH.radius + WATCH.contact).map(([u, v]) => project([u, v, 0]));
  const caseFaces = { top: circle(WATCH.radius).map(([u, v]) => project([u, v, WATCH.thickness])), sides: [roundWall(project, WATCH.radius, 0, WATCH.thickness)] };
  const dialRadius = WATCH.radius - WATCH.bezel;
  const dial = circle(dialRadius).map(([u, v]) => project([u, v, dialZ]));
  const track = { outer: circle(WATCH.outer).map(([u, v]) => project([u, v, dialZ])), inner: circle(WATCH.inner).map(([u, v]) => project([u, v, dialZ])) };
  const bezelTopZ = dialZ + WATCH.rise;
  const bezelFaces = {
    top: circle(WATCH.radius).map(([u, v]) => project([u, v, bezelTopZ])), holes: [circle(dialRadius).map(([u, v]) => project([u, v, bezelTopZ]))],
    sides: [roundWall(project, dialRadius, dialZ, WATCH.rise, true), roundWall(project, WATCH.radius, dialZ, WATCH.rise)],
  };
  const tickLine = (angle, major) => ({
    major, from: project([...at(dialRadius - SCALE.inset, angle), dialZ]), to: project([...at(dialRadius - SCALE.inset - (major ? SCALE.major : SCALE.minor), angle), dialZ]),
  });
  const tickMarks = [...ticks.map((tick) => tickLine(angleOf(tick), true)), ...minors.map((angle) => tickLine(angle, false))];
  const scaleNumbers = numbers.map((number) => {
    const [x, y] = project([...at(WATCH.radius - WATCH.bezel / 2, number.angle), bezelTopZ]);
    return { text: number.text, x, y: roundCoordinate(y - number.text.height / 2) };
  });

  const pieces = laps.flatMap((lap) => {
    const split = lap.over ?? lap.end;
    const parts = [{ lap: lap.index, tone: "lap", start: lap.start, end: split }];
    if (lap.over !== null && lap.end > split) parts.push({ lap: lap.index, tone: "over", start: split, end: lap.end });
    return parts;
  }).map((piece) => {
    const ring = annulusSector(WATCH.inner, WATCH.outer, piece.start, piece.end);
    return { ...piece, depth: Math.max(...ring.map(viewDepth)), faces: extrusionFaces(project, [ring], dialZ, WATCH.lapRise) };
  }).sort((a, b) => a.depth - b.depth);
  const targetTicks = laps.filter((lap) => lap.over !== null).map((lap) => [
    project([...at(WATCH.inner - TARGET.overhang, lap.over), lapTop]), project([...at(WATCH.outer + TARGET.overhang, lap.over), lapTop]),
  ]);

  const handAngle = angleOf(total);
  const out = at(1, handAngle), across = [-out[1], out[0]];
  const handPoint = (r, t) => [roundCoordinate(out[0] * r + across[0] * t), roundCoordinate(out[1] * r + across[1] * t)];
  const hand = extrusionFaces(project, [[
    handPoint(WATCH.outer + HAND.reach, 0), handPoint(0, HAND.width), handPoint(-HAND.tail, HAND.tailWidth), handPoint(-HAND.tail - 5, 0), handPoint(-HAND.tail, -HAND.tailWidth), handPoint(0, -HAND.width),
  ]], handZ, HAND.depth);
  const cap = { top: circle(HAND.cap).map(([u, v]) => project([u, v, handZ + HAND.depth + HAND.capRise])), sides: [roundWall(project, HAND.cap, handZ, HAND.depth + HAND.capRise)] };

  // Callouts from each lap's outer edge, at the top of the lap ring, to labels beside the case.
  const center = project([0, 0, lapTop]);
  const caseRight = Math.max(...caseFaces.sides.flatMap((side) => side.points).map(([x]) => x));
  const caseLeft = Math.min(...caseFaces.top.map(([x]) => x));
  const reach = Math.max(caseRight - center[0], center[0] - caseLeft) - WATCH.outer + LABEL.reach;
  const callouts = pieCallouts(laps, texts, { cx: center[0], cy: center[1], radius: WATCH.outer, reach, gap: LABEL.gap - LABEL.reach, top: crownTop, bottom: Infinity });
  const labels = laps.map((lap, index) => {
    const callout = callouts[index], text = texts[index];
    const left = callout.side < 0;
    return {
      index, text, left, anchor: callout.anchor, bend: callout.bend,
      end: [roundCoordinate(callout.x - callout.side * (LABEL.gap - LABEL.reach - 4)), callout.center],
      x: callout.x, y: callout.y, valueX: left ? roundCoordinate(callout.x - text.valueWidth) : callout.x,
    };
  });

  const solidPoints = [
    ...back.flatMap((part) => [part.faces.top, ...part.faces.sides.map((side) => side.points)]),
    ...caseFaces.sides.map((side) => side.points), caseFaces.top, contact, hand.top, cap.top,
  ].flat();
  const labelBoxes = labels.flatMap((label) => [[label.left ? label.x - label.text.width : label.x, label.y], [label.left ? label.x : label.x + label.text.width, label.y + label.text.height]]);
  const top = Math.min(...[...solidPoints, ...labelBoxes].map(([, y]) => y));
  const watchBottom = Math.max(...solidPoints.map(([, y]) => y));

  // Readout of the derived total against the full dial, then the key.
  const readoutLabel = wrapLines(parameters.totalLabel, { style: TYPE_SCALE.small, maxWidth: LABEL.wordCap, wordCap: Infinity, measureText });
  const readoutValue = wrapLines(`${format(total)} / ${format(maximum)}`, { style: style.title, maxWidth: LABEL.wordCap * 2, measureText });
  const keyItems = [
    { tone: "lap", item: measureLegendItem({ label: parameters.belowLabel }, { maxWidth: LABEL.wordCap, wordCap: Infinity, measureText }) },
    { tone: "over", item: measureLegendItem({ label: parameters.aboveLabel }, { maxWidth: LABEL.wordCap, wordCap: Infinity, measureText }) },
    { tone: "target", item: measureLegendItem({ label: parameters.targetLabel, value: format(target) }, { shape: "line", maxWidth: LABEL.wordCap, wordCap: Infinity, measureText }) },
  ];
  const readoutWidth = readoutLabel.width + LABEL.valueGap + readoutValue.width;
  const keyWidth = keyItems.reduce((sum, { item }) => sum + item.width, 0) + KEY.itemGap * (keyItems.length - 1);
  const readoutTop = watchBottom + KEY.gap;
  const readoutHeight = Math.max(readoutLabel.height, readoutValue.height);
  const keyTop = readoutTop + readoutHeight + KEY.rowGap;
  const keyHeight = Math.max(...keyItems.map(({ item }) => item.height));

  const allX = [...solidPoints.map(([x]) => x), ...labelBoxes.map(([x]) => x), center[0] - Math.max(readoutWidth, keyWidth) / 2, center[0] + Math.max(readoutWidth, keyWidth) / 2];
  const left = Math.min(...allX), right = Math.max(...allX);
  let keyX = center[0] - keyWidth / 2;
  const key = keyItems.map(({ tone, item }) => {
    const placed = { tone, item, x: roundCoordinate(keyX), y: roundCoordinate(keyTop) };
    keyX += item.width + KEY.itemGap;
    return placed;
  });
  const readoutX = center[0] - readoutWidth / 2;
  const readout = {
    label: readoutLabel, value: readoutValue,
    labelX: roundCoordinate(readoutX), valueX: roundCoordinate(readoutX + readoutLabel.width + LABEL.valueGap),
    labelY: roundCoordinate(readoutTop + (readoutHeight - readoutLabel.height) / 2), valueY: roundCoordinate(readoutTop),
  };

  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(keyTop + keyHeight - top + padding * 2),
    shift: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    back, grooves, contact, caseFaces, dial, track, bezelFaces, tickMarks, scaleNumbers, pieces, targetTicks, hand, cap, labels, readout, key,
  };
}

const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");

export function StopwatchLapsBody({ layout, options, accent }) {
  const theme = useTheme();
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(paletteColor("slate"), theme.colors.surface, WATCH.steel);
  const crown = mixHex(paletteColor("slate"), theme.colors.surface, WATCH.steel - 0.15);
  const negative = STATUS_TONES.negative;
  const lapColor = (piece) => (piece.tone === "over" ? negative : piece.lap % 2 ? mixHex(accent, theme.colors.surface, ALTERNATE) : accent);
  const bezelInk = textOn(prismFaceFills(steel, theme).top);
  const swatch = { lap: accent, over: negative, target: theme.colors.strong };
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    {layout.back.map((part, index) => <StyleSolid key={index} faces={part.faces} color={part.kind === "crown" ? crown : steel} treatment={paint} />)}
    {layout.grooves.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={theme.colors.strong} lineOpacity={0.25} lineWidth={1.5} cap="round" />)}
    <SolidShadow points={layout.contact} kind="contact" />
    <StyleSolid faces={layout.caseFaces} color={steel} treatment={paint} />
    <polygon points={pointsOf(layout.dial)} fill={theme.colors.surface} />
    <path d={`M${pointsOf(layout.track.outer)}Z M${pointsOf([...layout.track.inner].reverse())}Z`} fill={theme.colors.rule} />
    {layout.tickMarks.map(({ major, from, to }, index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={theme.colors.muted} lineWidth={major ? 2 : 1} cap="round" />)}
    <StyleSolid faces={layout.bezelFaces} color={steel} treatment={paint} />
    {layout.scaleNumbers.map((number, index) => <TextLines key={index} textLines={number.text} x={number.x} y={number.y} anchor="middle" textColor={bezelInk} />)}
    {layout.pieces.map((piece, index) => <StyleSolid key={index} faces={piece.faces} color={lapColor(piece)} treatment={paint} />)}
    {layout.targetTicks.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={theme.colors.strong} lineWidth={TARGET.width} cap="round" />)}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.anchor[0]} y1={label.anchor[1]} x2={label.bend[0]} y2={label.bend[1]} color={theme.colors.muted} lineWidth={1} />
      <Connector x1={label.bend[0]} y1={label.bend[1]} x2={label.end[0]} y2={label.end[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={theme.colors.strong} />
    </g>)}
    <StyleSolid faces={layout.hand} color={theme.colors.strong} treatment={paint} />
    <StyleSolid faces={layout.cap} color={steel} treatment={paint} />
    {layout.labels.map((label) => {
      const { title, value, over } = label.text, valueY = label.y + title.height + LABEL.titleGap;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} anchor={label.left ? "end" : "start"} textColor={theme.colors.strong} />
        <TextLines textLines={value} x={label.valueX} y={valueY} anchor="start" textColor={theme.colors.muted} />
        {over && <TextLines textLines={over} x={roundCoordinate(label.valueX + value.width + LABEL.valueGap)} y={valueY} anchor="start" textColor={accentShade(negative, theme)} />}
      </g>;
    })}
    <TextLines textLines={layout.readout.label} x={layout.readout.labelX} y={layout.readout.labelY} anchor="start" textColor={theme.colors.muted} />
    <TextLines textLines={layout.readout.value} x={layout.readout.valueX} y={layout.readout.valueY} anchor="start" textColor={theme.colors.strong} />
    {layout.key.map(({ tone, item, x, y }) => <LegendItem key={tone} legendItem={item} x={x} y={y} color={swatch[tone]} />)}
  </g>;
}
