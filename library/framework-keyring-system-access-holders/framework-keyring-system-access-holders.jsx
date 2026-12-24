import React from "react";
import {
  englishLabels,
  LegendItem, Pill, STATUS_TONES, StyleCard, StyleSolid, TYPE_SCALE, TextFitError, TextLines, anyBoxesOverlap, boxesOverlap, evenCeil, extrusionFaces, measureLegendItem,
  measurePill, mixHex, rampColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down at the table, squashing depth by squash and leaning each unit of depth shear px to the left.
const VIEW = Object.freeze({ squash: 0.56, shear: 0.18 });
// A key in its own frame, x outward from the ring: the hole the ring threads (radius hole) sits bowOffset inside the
// bow's center, the bow is a disc of radius bow, a collar collar wide and half collarHalf tall joins the blade of half
// width blade, which runs to the tip reach px from the hole and tapers over tip; it is thickness tall.
const KEY = Object.freeze({ hole: 6.5, bowOffset: 11, bow: 22, collar: 8, collarHalf: 11, blade: 8, tip: 9, thickness: 7, bowSamples: 14, holeSamples: 8 });
// Keys start reach px long and grow by step, up to longest, until no label card meets another or a key.
const REACH = Object.freeze({ start: 150, step: 10, longest: 260 });
// The bitting cut into each blade: cut depths along it, rotated per key so neighbouring keys differ.
const BITTING = Object.freeze([3, 6, 2, 5]);
// The steel ring: its band is band px each side of the centerline, thickness tall; it is sampled at samples points,
// never smaller than minRadius, and leaves bowGap between neighbouring bows.
const RING = Object.freeze({ band: 4.5, thickness: 5, samples: 36, minRadius: 60, bowGap: 10 });
// The summary card inside the ring stays inset px clear of the bows, its lines gap apart, its note at most note wide.
const SUMMARY = Object.freeze({ inset: 10, padX: 12, padY: 10, gap: 2, note: 120 });
// A key's label card: text at most text wide, padX/padY inside, the holder pill pillGap under the name; cards stand
// gap past the tip, pushed push px at a time until spacing clear of each other and of every key.
const LABEL = Object.freeze({ text: 132, padX: 10, padY: 8, pillGap: 6, gap: 10, spacing: 8, push: 2, pill: "sm" });
// The key legend sits gap below the drawing, its entries itemGap apart inside the card's padding.
const LEGEND = Object.freeze({ gap: 18, padX: 14, padY: 10, itemGap: 22, maxWidth: 120 });
// Holder counts are binned for the key colors: one holder, two to three, four or more; ramp faintest sets the palest.
const BINS = Object.freeze([{ min: 1, max: 1, label: "1 holder" }, { min: 2, max: 3, label: "2–3 holders" }, { min: 4, max: Infinity, label: "4+ holders" }]);
const RAMP = Object.freeze({ faintest: 0.78 });
const WARNING_ICON = "tabler:alert-triangle";

const binOf = (value) => BINS.findIndex((bin) => value >= bin.min && value <= bin.max);
const holderText = (value, localize) => localize(value === 1 ? "{0} holder" : "{0} holders", [value]);

const circle = (cx, cy, radius, samples) => Array.from({ length: samples }, (_, index) => {
  const turn = (2 * Math.PI * index) / samples;
  return [cx + radius * Math.cos(turn), cy + radius * Math.sin(turn)];
});

// A key's outline in its own frame: the bow's arc around the far side, the collar, the straight spine to the tip and
// the bitting cut back along the other edge.
function keyOutline(reach, index) {
  const joint = Math.asin(KEY.collarHalf / KEY.bow), jointX = KEY.bowOffset + KEY.bow * Math.cos(joint);
  const arc = Array.from({ length: KEY.bowSamples + 1 }, (_, step) => {
    const turn = joint + ((2 * Math.PI - 2 * joint) * step) / KEY.bowSamples;
    return [KEY.bowOffset + KEY.bow * Math.cos(turn), KEY.bow * Math.sin(turn)];
  });
  const collarEnd = jointX + KEY.collar, cutStart = collarEnd + 4, cutEnd = reach - KEY.tip - 4;
  const cut = (cutEnd - cutStart) / BITTING.length;
  const teeth = BITTING.map((_, at) => BITTING[(at + index * 2) % BITTING.length]).flatMap((depth, at) => {
    const from = cutEnd - at * cut;
    return [[from - cut * 0.3, KEY.blade - depth], [from - cut * 0.7, KEY.blade - depth], [from - cut, KEY.blade]];
  });
  return [
    ...arc,
    [collarEnd, -KEY.collarHalf], [collarEnd, -KEY.blade], [reach - KEY.tip, -KEY.blade], [reach, -2], [reach - KEY.tip, KEY.blade], [cutEnd, KEY.blade],
    ...teeth, [collarEnd, KEY.blade], [collarEnd, KEY.collarHalf],
  ];
}

const placeInFrame = (points, center, turn) => points.map(([x, y]) => [center[0] + x * Math.cos(turn) - y * Math.sin(turn), center[1] + x * Math.sin(turn) + y * Math.cos(turn)]);

function extentOf(points) {
  return {
    left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
    top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
  };
}

const solidPoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

// The radius a circle on the floor needs so its projection holds a width x height box centered on its center.
function clearRadiusFor(width, height) {
  return Math.max(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => {
    const x = (sx * width) / 2, y = (sy * height) / 2, v = y / VIEW.squash;
    return Math.hypot(x + v * VIEW.shear, v);
  }));
}

function measureLabels(systems, measureText, style, localize) {
  return systems.map((system) => {
    const name = wrapLines(system.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const single = system.value === 1;
    const pill = measurePill(holderText(system.value, localize), { size: LABEL.pill, ...(single ? { icon: WARNING_ICON } : { dot: true }), measureText });
    const width = Math.ceil(Math.max(name.width, pill.width)) + LABEL.padX * 2;
    return { name, pill, single, width, height: LABEL.padY * 2 + name.height + LABEL.pillGap + pill.height };
  });
}

function measureSummary(systems, measureText, localize) {
  const singles = systems.filter((system) => system.value === 1).length;
  const figure = wrapLines(localize("{0} of {1}", [singles, systems.length]), { style: TYPE_SCALE.display, maxWidth: SUMMARY.note, measureText });
  const note = wrapLines(singles === 1 ? localize("system has a single keyholder") : localize("systems have a single keyholder"), { style: TYPE_SCALE.small, maxWidth: SUMMARY.note, measureText });
  const width = Math.ceil(Math.max(figure.width, note.width)) + SUMMARY.padX * 2;
  return { singles, figure, note, width, height: SUMMARY.padY * 2 + figure.height + SUMMARY.gap + note.height };
}

function measureLegend(measureText, localize) {
  const items = BINS.map((bin) => measureLegendItem({ label: localize(bin.label) }, { maxWidth: LEGEND.maxWidth, measureText }));
  const height = Math.max(...items.map((item) => item.height)) + LEGEND.padY * 2;
  const width = items.reduce((sum, item) => sum + item.width, 0) + LEGEND.itemGap * (items.length - 1) + LEGEND.padX * 2;
  return { items, width: Math.ceil(width), height: Math.ceil(height) };
}

// The keys, ring and label cards around an origin at the ring's center, for keys reach long.
function arrangeKeyring(systems, labels, ring, reach) {
  const project = ([u, v, z]) => [roundCoordinate(u - v * VIEW.shear), roundCoordinate(v * VIEW.squash - z)];
  const keys = systems.map((system, index) => {
    const turn = -Math.PI / 2 + (2 * Math.PI * index) / systems.length;
    const hole = [ring * Math.cos(turn), ring * Math.sin(turn)];
    const outline = placeInFrame(keyOutline(reach, index), hole, turn), holeRing = circle(hole[0], hole[1], KEY.hole, KEY.holeSamples);
    const faces = extrusionFaces(project, [outline, holeRing], 0, KEY.thickness);
    const tip = project([(ring + reach) * Math.cos(turn), (ring + reach) * Math.sin(turn), KEY.thickness]);
    return { index, turn, faces, tip, depth: Math.sin(turn) };
  });
  const ringFaces = extrusionFaces(project, [circle(0, 0, ring + RING.band, RING.samples), circle(0, 0, ring - RING.band, RING.samples)], KEY.thickness, RING.thickness);
  const keyPoints = keys.flatMap((key) => solidPoints(key.faces));
  const cards = keys.map((key) => placeCard(key.tip, labels[key.index], keyPoints));
  return { keys, ringFaces, cards };
}

// A label card centered on the line from the ring's center through the key's drawn tip, pushed out along it until it
// stands spacing clear of every key.
function placeCard([x, y], { width, height }, keyPoints) {
  const length = Math.hypot(x, y), [dx, dy] = [x / length, y / length];
  const boxAt = (reach) => {
    const cx = x + dx * reach, cy = y + dy * reach;
    return { left: roundCoordinate(cx - width / 2), top: roundCoordinate(cy - height / 2), right: roundCoordinate(cx + width / 2), bottom: roundCoordinate(cy + height / 2) };
  };
  const clear = (box) => keyPoints.every(([px, py]) => !boxesOverlap(box, { left: px, right: px, top: py, bottom: py }, LABEL.spacing));
  let reach = LABEL.gap + Math.abs(dx) * (width / 2) + Math.abs(dy) * (height / 2);
  while (!clear(boxAt(reach))) reach += LABEL.push;
  return boxAt(reach);
}

export function layoutKeyring({ systems }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labels = measureLabels(systems, measureText, style, localize);
  const summary = measureSummary(systems, measureText, localize);
  const legend = measureLegend(measureText, localize);
  const bowRing = (KEY.bow + RING.bowGap / 2) / Math.sin(Math.PI / systems.length) - KEY.bowOffset;
  const summaryRing = clearRadiusFor(summary.width, summary.height) + SUMMARY.inset + KEY.bow - KEY.bowOffset;
  const ring = Math.ceil(Math.max(RING.minRadius, bowRing, summaryRing));

  let arranged;
  for (let reach = REACH.start; ; reach += REACH.step) {
    if (reach > REACH.longest) throw new TextFitError("The key labels are too long to stand around the keyring without meeting; shorten the system labels");
    arranged = arrangeKeyring(systems, labels, ring, reach);
    if (!anyBoxesOverlap(arranged.cards, LABEL.spacing)) break;
  }
  const { keys, ringFaces, cards } = arranged;
  const drawn = extentOf([...keys.flatMap((key) => solidPoints(key.faces)), ...solidPoints(ringFaces), ...cards.flatMap((card) => [[card.left, card.top], [card.right, card.bottom]])]);
  const drawingWidth = drawn.right - drawn.left;
  const bodyWidth = Math.max(drawingWidth, legend.width);
  const dx = padding - drawn.left + (bodyWidth - drawingWidth) / 2, dy = padding - drawn.top;
  const shift = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const shiftFaces = (faces) => ({ top: faces.top.map(shift), holes: faces.holes.map((hole) => hole.map(shift)), sides: faces.sides.map((side) => ({ facing: side.facing, points: side.points.map(shift) })) });
  const center = shift([0, -KEY.thickness]);
  const legendTop = drawn.bottom + dy + LEGEND.gap;
  const legendLeft = roundCoordinate(padding + (bodyWidth - legend.width) / 2);
  let itemX = legendLeft + LEGEND.padX;
  const legendItems = legend.items.map((item, bin) => {
    const placed = { bin, item, x: roundCoordinate(itemX), y: roundCoordinate(legendTop + (legend.height - item.height) / 2) };
    itemX += item.width + LEGEND.itemGap;
    return placed;
  });
  return {
    width: evenCeil(bodyWidth + padding * 2),
    height: evenCeil(legendTop + legend.height + padding),
    keys: [...keys].sort((a, b) => a.depth - b.depth).map((key) => ({ index: key.index, bin: binOf(systems[key.index].value), faces: shiftFaces(key.faces) })),
    ring: shiftFaces(ringFaces),
    cards: cards.map((card, index) => ({ index, label: labels[index], x: roundCoordinate(card.left + dx), y: roundCoordinate(card.top + dy) })),
    summary: { ...summary, x: roundCoordinate(center[0] - summary.width / 2), y: roundCoordinate(center[1] - summary.height / 2) },
    legend: { x: legendLeft, y: roundCoordinate(legendTop), width: legend.width, height: legend.height, items: legendItems },
  };
}

export function KeyringBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const binColors = rampColors(accent, BINS.length, { faintest: RAMP.faintest, theme }).reverse();
  const treatment = styleGeometry(options);
  const paint = { ...treatment, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const neutral = { ...treatment, options: { ...options, cardFill: "neutral" } };
  const steel = mixHex(theme.colors.muted, theme.colors.surface, 0.25);
  return <g>
    {layout.keys.map((key) => <StyleSolid key={key.index} faces={key.faces} color={binColors[key.bin]} treatment={paint} />)}
    <StyleSolid faces={layout.ring} color={steel} treatment={paint} />
    <StyleCard x={layout.summary.x} y={layout.summary.y} width={layout.summary.width} height={layout.summary.height} treatment={neutral}>
      <TextLines textLines={layout.summary.figure} x={layout.summary.x + layout.summary.width / 2} y={layout.summary.y + SUMMARY.padY} anchor="middle" textColor={STATUS_TONES.negative} />
      <TextLines textLines={layout.summary.note} x={layout.summary.x + layout.summary.width / 2} y={layout.summary.y + SUMMARY.padY + layout.summary.figure.height + SUMMARY.gap} anchor="middle" textColor={theme.colors.muted} />
    </StyleCard>
    {layout.cards.map((card) => <StyleCard key={card.index} x={card.x} y={card.y} width={card.label.width} height={card.label.height} treatment={neutral}>
      <TextLines textLines={card.label.name} x={card.x + LABEL.padX} y={card.y + LABEL.padY} textColor={theme.colors.strong} />
      <Pill pill={card.label.pill} x={card.x + LABEL.padX} y={card.y + LABEL.padY + card.label.name.height + LABEL.pillGap} variant="tint" color={card.label.single ? STATUS_TONES.negative : STATUS_TONES.neutral} />
    </StyleCard>)}
    <StyleCard x={layout.legend.x} y={layout.legend.y} width={layout.legend.width} height={layout.legend.height} treatment={neutral}>
      {layout.legend.items.map((entry) => <LegendItem key={entry.bin} legendItem={entry.item} x={entry.x} y={entry.y} color={binColors[entry.bin]} swatchBorder />)}
    </StyleCard>
  </g>;
}
