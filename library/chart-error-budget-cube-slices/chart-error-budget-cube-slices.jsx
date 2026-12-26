import React from "react";
import {
  englishLabels,
  Connector, Pill, STATUS_TONES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, boxFaces, castShadow, contactShadow,
  decimalIntegerGrid, evenCeil, isometricPaintOrder, measurePill, rationalNumber, roundCoordinate, scopedId, shadowFootprint, styleGeometry, styleText, sumAmountProducts,
  sumAmounts, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per window day along the time axis (right and slightly down), per cube of depth (toward the viewer, down and
// left) and per cube of height.
const VIEW = Object.freeze({ day: [21, 5], depth: [-12, 9], rise: 19 });
// Each cube is inset this share of its cell on every side, and stacked cubes leave this share of a cube between them.
const CUBE = Object.freeze({ inset: 0.08, gap: 0.1 });
// The floor slab is height cubes thick and reaches margin cells past the slices and their shadows.
const PLINTH = Object.freeze({ height: 0.45, margin: 0.6 });
// Contact shadows spread this many cells around each slice.
const SHADOW = Object.freeze({ contact: 0.06 });
// Hollow (spent) cubes: their wash opacity and dash.
const SPENT = Object.freeze({ wash: 0.55, dash: "3 2" });
// The even-pace line's width and dash.
const PACE = Object.freeze({ width: 1.5, dash: "6 4" });
// Labels above the block wrap at width px, keep gap px apart side by side and rowGap px between rows, and end drop px
// above the block; a lineGap separates heading and amount, unitGap the number and its unit; leaders end in a dot.
const LABEL = Object.freeze({ width: 170, gap: 12, rowGap: 8, drop: 22, lineGap: 2, unitGap: 4, dot: 3 });
// Day ticks and the today block hang gap px below the floor's front edge, ticks keeping tickGap px apart.
const AXIS = Object.freeze({ gap: 8, tickGap: 10, step: 5 });
// The key sits gap px below everything, its entries itemGap apart, a swatch swatchGap before its text; the pace swatch
// is lineLength px long.
const KEY = Object.freeze({ gap: 16, itemGap: 20, swatchGap: 8, lineLength: 26 });
// Minutes in one day, divided by 100 so a percentage gap times days times this is the budget in minutes.
const MINUTES_PER_DAY_PERCENT = 14.4;

const UNIT = "min";

// The budget, what each incident leaves before and after it, what stands at the end of each elapsed day, and the burn
// rate against an even pace, all in exact decimal arithmetic.
export function budgetLedger({ target, horizonLength, elapsed, events }, unit = UNIT, language) {
  const budget = sumAmountProducts([[100, horizonLength, MINUTES_PER_DAY_PERCENT], [-target, horizonLength, MINUTES_PER_DAY_PERCENT]]);
  const spentThrough = (count) => sumAmounts([budget, ...events.slice(0, count).map((event) => -event.value)]);
  const steps = events.map((event, index) => ({ ...event, before: spentThrough(index), after: spentThrough(index + 1) }));
  const days = Array.from({ length: elapsed + 1 }, (_, day) => spentThrough(events.filter((event) => event.start <= day).length));
  const consumed = sumAmounts(events.map((event) => event.value)), remaining = spentThrough(events.length);
  const format = amountFormatter([budget, consumed, remaining, ...days, ...events.map((event) => event.value)], undefined, language);
  const { values: [spent, whole] } = decimalIntegerGrid([consumed, budget]);
  const numerator = spent * BigInt(horizonLength) * 100n, denominator = whole * BigInt(elapsed);
  const rate = rationalNumber(spent * BigInt(horizonLength), denominator);
  return {
    budget, steps, days, consumed, remaining, format,
    burn: { text: `${rate.toFixed(2)}×`, exact: numerator % denominator === 0n },
    chips: steps.map((step) => `${step.label} · ${format(step.value)} ${unit}`),
  };
}

function viewProjection(x, y) {
  return ([s, v, z]) => [roundCoordinate(x + s * VIEW.day[0] + v * VIEW.depth[0]), roundCoordinate(y + s * VIEW.day[1] + v * VIEW.depth[1] - z * VIEW.rise)];
}

// Drawn heights leave a gap above every cube: a value inside cube k sits that share lower.
const drawnBottom = (z) => { const k = Math.floor(z); return k + (z - k) * (1 - CUBE.gap); };
const drawnTop = (z) => { if (z <= 0) return 0; const k = Math.ceil(z) - 1; return k + (z - k) * (1 - CUBE.gap); };

const cell = (s) => ({ s0: s + CUBE.inset, s1: s + 1 - CUBE.inset, v0: CUBE.inset, v1: 1 - CUBE.inset });
const pieceBox = (s, z0, z1) => { const c = cell(s); return { at: [c.s0, c.v0, drawnBottom(z0)], size: [c.s1 - c.s0, c.v1 - c.v0, drawnTop(z1) - drawnBottom(z0)] }; };
const footprint = (s) => { const c = cell(s); return [[c.s0, c.v0], [c.s1, c.v0], [c.s1, c.v1], [c.s0, c.v1]]; };

// Cube-sized pieces from z0 up to z1 (in cubes), split at every whole cube.
function pieces(z0, z1) {
  const cuts = [z0];
  for (let k = Math.floor(z0) + 1; k < z1; k++) cuts.push(k);
  cuts.push(z1);
  return cuts.slice(1).map((top, index) => [cuts[index], top]);
}

function buildScene({ horizonLength, elapsed, markValue }, ledger) {
  const slices = ledger.days.map((minutes, day) => ({ day, units: minutes / markValue }));
  const cubes = slices.flatMap(({ day, units }) => pieces(0, units).map(([z0, z1]) => ({ ...pieceBox(day, z0, z1), slice: day })));
  const spent = ledger.steps.map((step, index) => ({
    index, day: step.start, top: drawnTop(step.before / markValue),
    boxes: pieces(step.after / markValue, step.before / markValue).map(([z0, z1]) => pieceBox(step.start, z0, z1)),
  }));
  const future = Array.from({ length: horizonLength - elapsed }, (_, index) => footprint(elapsed + 1 + index));
  return { slices, cubes, spent, future, budgetUnits: ledger.budget / markValue, horizonLength, elapsed };
}

const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function projectScene(scene, project) {
  const standing = scene.slices.filter(({ units }) => units > 0).map(({ day, units }) => ({ points: footprint(day), height: drawnTop(units) }));
  const shadowBack = Math.min(0, ...standing.flatMap(({ points, height }) => shadowFootprint(project, points, height).map(([, v]) => v)));
  const front = 1 + PLINTH.margin;
  const plinth = boxFaces(project, [-PLINTH.margin, shadowBack - PLINTH.margin, -PLINTH.height], [scene.horizonLength + 1 + PLINTH.margin * 2, front - shadowBack + PLINTH.margin, PLINTH.height]);
  const cast = unionParts(standing.map(({ points, height }) => castShadow(project, points, 0, height))).map((rings) => rings[0]);
  const contact = standing.map(({ points }) => contactShadow(project, points, 0, SHADOW.contact));
  const ordered = isometricPaintOrder(scene.cubes.map((cube) => ({ ...cube })));
  const prototypes = new Map();
  ordered.forEach((box) => { if (!prototypes.has(box.size[2])) prototypes.set(box.size[2], boxFaces(viewProjection(0, 0), [0, 0, 0], box.size)); });
  const cubes = ordered.map((box) => ({ height: box.size[2], origin: project(box.at), faces: boxFaces(project, box.at, box.size) }));
  const spent = scene.spent.map((part) => ({
    ...part, faces: part.boxes.map((box) => boxFaces(project, box.at, box.size)), anchor: project([part.day + 0.5, 0.5, part.top]),
  }));
  const future = scene.future.map((points) => points.map(([s, v]) => project([s, v, 0])));
  const paceFace = 1 - CUBE.inset;
  const pace = { from: project([1, paceFace, scene.budgetUnits]), to: project([scene.horizonLength + 1, paceFace, 0]) };
  const floorEdge = (s) => project([s, front, -PLINTH.height]);
  const budgetAnchor = project([0.5, 0.5, drawnTop(scene.budgetUnits)]);
  const extent = extentOf([...facePoints(plinth), ...cubes.flatMap((cube) => facePoints(cube.faces)), ...spent.flatMap((part) => part.faces.flatMap(facePoints)), ...cast.flat()]);
  return { plinth, cast, contact, cubes, prototypes: [...prototypes].map(([height, faces]) => ({ height, faces })), spent, future, pace, floorEdge, budgetAnchor, extent };
}

function measureBlock({ title, number, unit, note }, style, measureText) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const heading = wrap(title, style.title), value = wrap(number, TYPE_SCALE.bodyStrong), units = wrap(unit, TYPE_SCALE.body);
  const remark = note ? wrap(note, TYPE_SCALE.small) : null;
  const countWidth = value.width + LABEL.unitGap + units.width;
  const countHeight = Math.max(value.height, units.height);
  return {
    kind: "block", heading, value, units, remark, countWidth,
    width: Math.ceil(Math.max(heading.width, countWidth, remark?.width ?? 0)),
    height: heading.height + LABEL.lineGap + countHeight + (remark ? remark.height : 0),
  };
}

// Keep each label clear of the next day's leader. A label extending over an earlier
// anchor goes above its label, so no vertical leader passes through a label.
function stackLabels(labels) {
  const placed = [];
  for (const [index, label] of labels.entries()) {
    const next = labels[index + 1];
    const centered = label.anchor[0] - label.width / 2;
    const left = next ? Math.min(centered, next.anchor[0] - LABEL.gap - label.width) : centered;
    const row = placed.reduce((lowest, other) =>
      left < other.left + other.width + LABEL.gap ? Math.max(lowest, other.row + 1) : lowest, 0);
    placed.push({ ...label, left, row });
  }
  return placed;
}

function layoutAt(parameters, ledger, scene, measureText, options, origin, localize) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { horizonLength, elapsed, markValue, target } = parameters;
  const { format } = ledger;
  const project = viewProjection(...origin);
  const solids = projectScene(scene, project);

  const budget = { ...measureBlock({ title: localize("Budget"), number: format(ledger.budget), unit: localize(UNIT), note: localize("{0}% over {1} days", [localize.decimal(target), horizonLength]) }, style, measureText), key: "budget", anchor: solids.budgetAnchor };
  const chips = ledger.chips.map((text, index) => {
    const pill = measurePill(text, { size: "sm", dot: true, measureText });
    return { kind: "chip", key: `event-${index}`, pill, width: pill.width, height: pill.height, anchor: solids.spent[index].anchor };
  });
  const stacked = stackLabels([budget, ...chips]);
  const rows = Math.max(...stacked.map((label) => label.row)) + 1;
  const rowHeights = Array.from({ length: rows }, (_, row) => Math.max(...stacked.filter((label) => label.row === row).map((label) => label.height)));
  const rowBottoms = [];
  rowHeights.forEach((height, row) => rowBottoms.push(row ? rowBottoms[row - 1] - rowHeights[row - 1] - LABEL.rowGap : solids.extent.minY - LABEL.drop));
  const labels = stacked.map((label) => ({
    ...label, left: roundCoordinate(label.left), top: roundCoordinate(rowBottoms[label.row] - label.height), center: roundCoordinate(label.left + label.width / 2),
    bottom: rowBottoms[label.row],
  }));

  const remaining = format(ledger.remaining);
  const today = measureBlock({ title: localize("Day {0} of {1}", [elapsed, horizonLength]), number: remaining, unit: localize("{0} left", [localize(UNIT)]), note: localize(ledger.burn.exact ? "{0} the even pace" : "About {0} the even pace", [localize.decimal(ledger.burn.text)]) }, style, measureText);
  const todayEdge = solids.floorEdge(elapsed + 0.5);
  const todayBlock = { ...today, left: roundCoordinate(todayEdge[0] - today.width / 2), top: roundCoordinate(todayEdge[1] + AXIS.gap * 2), edge: todayEdge };
  todayBlock.center = roundCoordinate(todayBlock.left + today.width / 2);

  const tickStyle = TYPE_SCALE.small;
  const candidates = [...new Set([1, ...Array.from({ length: Math.floor(horizonLength / AXIS.step) }, (_, index) => (index + 1) * AXIS.step), horizonLength])].filter((day) => day !== elapsed);
  const ticks = [];
  const clearOf = (box, other) => box.left + box.width + AXIS.tickGap <= other.left || other.left + other.width + AXIS.tickGap <= box.left;
  for (const day of [horizonLength, ...candidates.filter((day) => day !== horizonLength)]) {
    const lines = wrapLines(day === 1 ? localize("Day 1") : String(day), { style: tickStyle, maxWidth: 80, wordCap: Infinity, measureText });
    const [x, y] = solids.floorEdge(day + 0.5);
    const tick = { day, lines, left: roundCoordinate(x - lines.width / 2), width: lines.width, top: roundCoordinate(y + AXIS.gap), x: roundCoordinate(x) };
    if (clearOf(tick, todayBlock) && ticks.every((other) => clearOf(tick, other))) ticks.push(tick);
  }

  const keyStyle = TYPE_SCALE.small;
  const partial = ledger.days.some((minutes) => minutes % markValue !== 0) || ledger.steps.some((step) => step.value % markValue !== 0);
  const keyTexts = [
    localize("= {0} {1} of budget", [format(markValue), localize(UNIT)]),
    localize("Spent by an incident"),
    localize("Even pace to zero on day {0}", [horizonLength]),
    ...(partial ? [localize("Shorter cube = part of {0} {1}", [format(markValue), localize(UNIT)])] : []),
  ].map((text) => wrapLines(text, { style: keyStyle, maxWidth: 400, wordCap: Infinity, measureText }));
  const swatchBox = pieceBox(0, 0, 1);
  const swatchExtent = extentOf(facePoints(boxFaces(viewProjection(0, 0), swatchBox.at, swatchBox.size)));
  const swatchWidth = swatchExtent.maxX - swatchExtent.minX, swatchHeight = swatchExtent.maxY - swatchExtent.minY;
  const keyTop = Math.max(solids.extent.maxY, todayBlock.top + today.height, ...ticks.map((tick) => tick.top + tick.lines.height)) + KEY.gap;
  const rowHeight = Math.max(swatchHeight, keyStyle.lineSpacing);
  let keyX = Math.min(solids.extent.minX, ...labels.map((label) => label.left));
  const swatchAt = (x) => viewProjection(x - swatchExtent.minX, keyTop + (rowHeight - swatchHeight) / 2 - swatchExtent.minY);
  const entries = keyTexts.map((lines, index) => {
    const swatch = index === 2 ? { kind: "pace", x1: roundCoordinate(keyX), x2: roundCoordinate(keyX + KEY.lineLength), y: roundCoordinate(keyTop + rowHeight / 2) }
      : index < 2 ? { kind: index === 0 ? "cube" : "spent", faces: boxFaces(swatchAt(keyX), swatchBox.at, swatchBox.size) } : null;
    if (swatch) keyX += (swatch.kind === "pace" ? KEY.lineLength : swatchWidth) + KEY.swatchGap;
    const entry = { lines, swatch, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });

  const minX = Math.min(solids.extent.minX, ...labels.map((label) => label.left), todayBlock.left, ...ticks.map((tick) => tick.left));
  const minY = Math.min(...labels.map((label) => label.top));
  const maxX = Math.max(solids.extent.maxX, ...labels.map((label) => label.left + label.width), todayBlock.left + today.width, ...ticks.map((tick) => tick.left + tick.width), keyX - KEY.itemGap);
  return { padding, solids, labels, today: todayBlock, ticks, key: entries, bounds: { minX, minY, maxX, maxY: keyTop + rowHeight } };
}

export function layoutErrorBudgetSlices(parameters, measureText, options, localize = englishLabels) {
  const ledger = budgetLedger(parameters, localize(UNIT), localize.language);
  const scene = buildScene(parameters, ledger);
  const draft = layoutAt(parameters, ledger, scene, measureText, options, [0, 0], localize);
  const layout = layoutAt(parameters, ledger, scene, measureText, options, [draft.padding - draft.bounds.minX, draft.padding - draft.bounds.minY], localize);
  return { ...layout, width: evenCeil(layout.bounds.maxX + layout.padding), height: evenCeil(layout.bounds.maxY + layout.padding) };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function SpentBox({ faces, tone, theme }) {
  const wash = accentTint(tone, theme);
  return <g>
    {[faces.left, faces.right, faces.top].map((points, index) => (
      <polygon key={index} points={pointList(points)} fill={wash} fillOpacity={SPENT.wash} stroke={tone} strokeWidth={1} strokeDasharray={SPENT.dash} strokeLinejoin="round" />
    ))}
  </g>;
}

function LabelBlock({ block, center, top, accent, theme }) {
  const { colors } = theme;
  const countLeft = roundCoordinate(center - block.countWidth / 2), countTop = top + block.heading.height + LABEL.lineGap;
  return <g>
    <TextLines textLines={block.heading} x={center} y={top} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={block.value} x={countLeft} y={countTop} textColor={accentShade(accent, theme)} />
    <TextLines textLines={block.units} x={roundCoordinate(countLeft + block.value.width + LABEL.unitGap)} y={countTop} textColor={colors.muted} />
    {block.remark && <TextLines textLines={block.remark} x={center} y={countTop + Math.max(block.value.height, block.units.height)} anchor="middle" textColor={colors.muted} />}
  </g>;
}

export function ErrorBudgetSlicesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, tone = STATUS_TONES.negative;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, labels, today, ticks, key } = layout;
  const prototypeIds = new Map(solids.prototypes.map(({ height, faces }) => [height, scopedId("budget-cube", [accent, theme.mode, ...faces.top.flat(), ...faces.left.flat()])]));
  return <g>
    <defs>{solids.prototypes.map(({ height, faces }) => <g key={height} id={prototypeIds.get(height)}><StyleSolid faces={faces} color={accent} treatment={paint} /></g>)}</defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={solids.plinth} color={colors.surface} treatment={paint} />
    {solids.cast.map((points, index) => <SolidShadow key={`cast-${index}`} points={points} kind="cast" />)}
    {solids.contact.map((points, index) => <SolidShadow key={`contact-${index}`} points={points} kind="contact" />)}
    {solids.future.map((points, index) => <polygon key={`future-${index}`} points={pointList(points)} fill="none" stroke={colors.line} strokeWidth={1} strokeDasharray={SPENT.dash} strokeLinejoin="round" />)}
    {solids.cubes.map(({ height, origin: [x, y] }, index) => <use key={index} href={`#${prototypeIds.get(height)}`} x={x} y={y} />)}
    {solids.spent.flatMap((part) => part.faces.map((faces, index) => <SpentBox key={`${part.index}-${index}`} faces={faces} tone={tone} theme={theme} />))}
    <Connector x1={solids.pace.from[0]} y1={solids.pace.from[1]} x2={solids.pace.to[0]} y2={solids.pace.to[1]} color={colors.strong} lineWidth={PACE.width} dash={PACE.dash} />
    {labels.map((label) => <g key={label.key}>
      <Connector x1={label.anchor[0]} y1={label.bottom + LABEL.dot} x2={label.anchor[0]} y2={label.anchor[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={label.kind === "chip" ? tone : colors.strong} />
      {label.kind === "chip"
        ? <Pill pill={label.pill} x={label.left} y={label.top} color={tone} />
        : <LabelBlock block={label} center={label.center} top={label.top} accent={accent} theme={theme} />}
    </g>)}
    <Connector x1={today.edge[0]} y1={today.edge[1]} x2={today.edge[0]} y2={today.top - LABEL.dot} color={colors.muted} lineWidth={1} />
    <LabelBlock block={today} center={today.center} top={today.top} accent={accent} theme={theme} />
    {ticks.map((tick) => <TextLines key={tick.day} textLines={tick.lines} x={tick.x} y={tick.top} anchor="middle" textColor={colors.muted} />)}
    {key.map((entry, index) => <g key={index}>
      {entry.swatch?.kind === "cube" && <StyleSolid faces={entry.swatch.faces} color={accent} treatment={paint} />}
      {entry.swatch?.kind === "spent" && <SpentBox faces={entry.swatch.faces} tone={tone} theme={theme} />}
      {entry.swatch?.kind === "pace" && <Connector x1={entry.swatch.x1} y1={entry.swatch.y} x2={entry.swatch.x2} y2={entry.swatch.y} color={colors.strong} lineWidth={PACE.width} dash={PACE.dash} />}
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
