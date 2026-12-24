import React from "react";
import {
  englishLabels,
  Connector, LegendItem, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, countShareText, evenCeil, legendColumns, measureLegendItem,
  mixHex, rampColors, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, sumAmountProducts, uprightFaceTransform, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

export const SECTION_KINDS = Object.freeze(["stalls", "balcony"]);

// Page px one grid unit moves across the hall (u, straight right), toward the stage and the viewer (v, left and down)
// and up (z), so rows stay level on the page and the rake's stepped profile shows down the right side.
const VIEW = Object.freeze({ v: [-0.36, 0.5], z: 0.92 });
// One theater seat facing the stage, inside a slot pitch wide: a backrest back deep from backBottom to backTop, a cushion
// between the cushion heights, and a side standard either side up to standardTop, all width wide and depth deep.
const SEAT = Object.freeze({ pitch: 15, width: 13.4, depth: 15, back: 3.4, backBottom: 3, backTop: 19, cushion: [5.5, 9.5], standard: 1.7, standardTop: 11.5, inset: 0.6, shadow: 1.2 });
// A row's tread is pitch deep with rear clearance behind the backrests; side blocks sit an aisle apart from the center
// block, and each section's treads run margin past its widest row.
const ROW = Object.freeze({ pitch: 25, rear: 2.5, aisle: 14, margin: 12 });
// Tread heights: the first stalls row first above the floor, each later stalls row stalls higher, the first balcony row
// lift above the last stalls row on its fascia, each later balcony row balcony higher.
const RISE = Object.freeze({ first: 4, stalls: 6.5, lift: 26, balcony: 9 });
// The rail along the front of the balcony: depth deep and height tall above its first tread.
const PARAPET = Object.freeze({ depth: 3, height: 10 });
// The stage lip in front of the first row: gap ahead of it, depth deep, height tall, reaching reach past the first
// section's treads either side.
const STAGE = Object.freeze({ gap: 26, depth: 30, height: 20, reach: 26 });
// Neutral mixes from the theme's rule color toward its muted color: treads, parapet, stage, unsold seats, seat standards.
const NEUTRAL = Object.freeze({ tread: 0.04, parapet: 0.12, stage: 0.16, empty: 0.24, standard: 0.5 });
// Price class shades run from the accent to this far toward the surface, so the cheapest class still reads as tinted.
const RAMP = Object.freeze({ faintest: 0.58 });
// Readout columns start gap px right of the auditorium, width wide at most; text starts inset px right of its leader's
// end. Parts of a line sit partGap apart, lines lineGap apart, readouts blockGap apart, the price key keyGap below.
const READOUT = Object.freeze({ width: 170, gap: 26, inset: 6, partGap: 5, lineGap: 2, blockGap: 14, keyGap: 8, rowGap: 3, dot: 3 });

const project = ([u, v, z]) => [roundCoordinate(u + v * VIEW.v[0]), roundCoordinate(v * VIEW.v[1] - z * VIEW.z)];

const rowSeats = (row) => row.sideSeats * 2 + row.centerSeats;

// The left edge of every seat slot in a row, left to right, and the row's half width from its center line.
function rowSlots(row) {
  const half = (row.centerSeats * SEAT.pitch) / 2, side = row.sideSeats * SEAT.pitch;
  const slots = [
    ...Array.from({ length: row.sideSeats }, (_, index) => -half - ROW.aisle - side + index * SEAT.pitch),
    ...Array.from({ length: row.centerSeats }, (_, index) => -half + index * SEAT.pitch),
    ...Array.from({ length: row.sideSeats }, (_, index) => half + ROW.aisle + index * SEAT.pitch),
  ];
  return { slots, half: half + (row.sideSeats ? ROW.aisle + side : 0) };
}

// Which slots a row's sold seats take: the ones nearest the center line first, the left one first on a tie.
function soldSlots(slots, count) {
  const center = (left) => Math.abs(left + SEAT.pitch / 2);
  const order = slots.map((left, index) => index).sort((a, b) => center(slots[a]) - center(slots[b]) || a - b);
  return new Set(order.slice(0, count));
}

// The parts of one seat in paint order, its origin at the rear left corner of its footprint on the tread.
function seatParts() {
  const { width, depth, back, standard } = SEAT, [low, high] = SEAT.cushion;
  const box = (role, at, size) => ({ role, faces: boxFaces(project, at, size) });
  return {
    footprint: [[0, 0], [width, 0], [width, depth], [0, depth]],
    parts: [
      box("seat", [SEAT.inset, 0, SEAT.backBottom], [width - SEAT.inset * 2, back, SEAT.backTop - SEAT.backBottom]),
      box("standard", [0, back, 0], [standard, depth - back, SEAT.standardTop]),
      box("seat", [standard, back, low], [width - standard * 2, depth - back - SEAT.inset, high - low]),
      box("standard", [width - standard, back, 0], [standard, depth - back, SEAT.standardTop]),
    ],
  };
}

// Every row on its tread, front to back, with each section's treads as wide as its widest row and never narrower than
// the section in front of it.
function buildHall(parameters, colors) {
  const classes = new Map(parameters.classes.map((priceClass, index) => [priceClass.label, { ...priceClass, color: colors[index] }]));
  let height = 0;
  const rows = parameters.rows.map((row, index) => {
    const kind = parameters.sections.find((section) => section.name === row.section).kind;
    const before = parameters.rows[index - 1];
    const beforeKind = before && parameters.sections.find((section) => section.name === before.section).kind;
    height = !before ? RISE.first : kind === "balcony" ? height + (beforeKind === "stalls" ? RISE.lift : RISE.balcony) : height + RISE.stalls;
    const front = -index * ROW.pitch;
    return { ...row, ...rowSlots(row), kind, height, front, back: front - ROW.pitch, priceClass: classes.get(row.group) };
  });
  let reach = 0;
  const sections = parameters.sections.map((section) => {
    const own = rows.filter((row) => row.section === section.name);
    reach = Math.max(reach, ...own.map((row) => row.half + ROW.margin));
    const capacity = own.reduce((sum, row) => sum + rowSeats(row), 0), sold = own.reduce((sum, row) => sum + row.activeCount, 0);
    return { ...section, rows: own, reach, capacity, sold, revenue: sumAmountProducts(own.map((row) => [row.activeCount, row.priceClass.price])) };
  });
  const items = [];
  [...rows].reverse().forEach((row) => {
    const { reach: halfWidth } = sections.find((section) => section.name === row.section);
    items.push({ type: "tread", faces: boxFaces(project, [-halfWidth, row.back, 0], [halfWidth * 2, ROW.pitch, row.height]) });
    const sold = soldSlots(row.slots, row.activeCount);
    row.slots.forEach((left, index) => items.push({
      type: "seat",
      at: project([left + (SEAT.pitch - SEAT.width) / 2, row.back + ROW.rear, row.height]),
      color: sold.has(index) ? row.priceClass.color : null,
    }));
    const first = row.kind === "balcony" && rows[rows.indexOf(row) - 1]?.kind === "stalls";
    if (first) items.push({ type: "parapet", faces: boxFaces(project, [-halfWidth, row.front - PARAPET.depth, row.height], [halfWidth * 2, PARAPET.depth, PARAPET.height]) });
  });
  const stageReach = sections[0].reach + STAGE.reach;
  const stage = { faces: boxFaces(project, [-stageReach, STAGE.gap, 0], [stageReach * 2, STAGE.depth, STAGE.height]), corner: [-stageReach, STAGE.gap + STAGE.depth, STAGE.height], width: stageReach * 2 };
  return { rows, sections, items, stage };
}

function measureLine(parts, measureText) {
  const blocks = parts.map(({ text, style }) => wrapLines(text, { style, maxWidth: READOUT.width, wordCap: Infinity, measureText }));
  const height = Math.max(...blocks.map((block) => block.height));
  let x = 0;
  const placed = blocks.map((block, index) => {
    const at = x;
    x += block.width + READOUT.partGap;
    return { block, x: at, y: (height - block.height) / 2, tone: parts[index].tone };
  });
  return { parts: placed, width: x - READOUT.partGap, height };
}

// A readout: name, then figures as lines of parts.
function measureReadout({ name, lines }, style, measureText) {
  const title = wrapLines(name, { style: style.title, maxWidth: READOUT.width, wordCap: Infinity, measureText });
  let y = title.height + READOUT.lineGap;
  const figures = lines.map((parts) => {
    const line = measureLine(parts, measureText), top = y;
    y += line.height + READOUT.lineGap;
    return { ...line, top };
  });
  return { title, figures, width: Math.ceil(Math.max(title.width, ...figures.map((line) => line.width))), height: Math.ceil(y - READOUT.lineGap) };
}

// The price key: one swatch row per class with its price, then unsold seats with their count.
function measureKey(keys, measureText) {
  let y = 0;
  const items = keys.map((key) => {
    const item = measureLegendItem({ label: key.label, value: key.value }, { size: "sm", maxWidth: READOUT.width, wordCap: Infinity, measureText }), top = y;
    y += item.height + READOUT.rowGap;
    return { ...key, item, top };
  });
  const columns = legendColumns(items.map((key) => key.item));
  return { items, columns, width: Math.ceil(columns.width), height: Math.ceil(y - READOUT.rowGap) };
}

const bounds = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

export function layoutTheater(parameters, measureText, options, theme, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const order = parameters.classes.map((priceClass, index) => index).sort((a, b) => parameters.classes[b].price - parameters.classes[a].price || a - b);
  const shades = rampColors(options.accent ?? theme.colors.accent, order.length, { faintest: RAMP.faintest, theme });
  const colors = [];
  order.forEach((classIndex, rank) => { colors[classIndex] = shades[order.length - 1 - rank]; });
  const hall = buildHall(parameters, colors);
  const seat = seatParts();
  const seatBox = bounds(seat.parts.flatMap((part) => Object.values(part.faces).flat()));
  const points = [
    ...hall.items.flatMap((item) => item.type === "seat"
      ? [[item.at[0] + seatBox.minX, item.at[1] + seatBox.minY], [item.at[0] + seatBox.maxX, item.at[1] + seatBox.maxY]]
      : Object.values(item.faces).flat()),
    ...Object.values(hall.stage.faces).flat(),
  ];
  const extent = bounds(points);
  const offset = [Math.round(padding - extent.minX), Math.round(padding - extent.minY)];
  const shift = ([x, y]) => [x + offset[0], y + offset[1]];

  const stageLabel = wrapEyebrow(localize("Stage"), { maxWidth: hall.stage.width, measureText });
  const capacity = hall.sections.reduce((sum, section) => sum + section.capacity, 0), sold = hall.sections.reduce((sum, section) => sum + section.sold, 0);
  const total = sumAmountProducts(hall.rows.map((row) => [row.activeCount, row.priceClass.price]));
  const money = amountFormatter([...hall.sections.map((section) => section.revenue), total], { suffix: parameters.unit }, localize.language);
  const price = amountFormatter(parameters.classes.map((priceClass) => priceClass.price), { suffix: parameters.unit }, localize.language);
  const figures = (soldSeats, seats, revenue) => [
    [{ text: countShareText(soldSeats, seats, localize.language), style: TYPE_SCALE.bodyStrong, tone: "strong" }, { text: localize("sold"), style: TYPE_SCALE.small, tone: "muted" }],
    [{ text: localize("{0} of {1} seats", [soldSeats, seats]), style: TYPE_SCALE.small, tone: "body" }],
    [{ text: money(revenue), style: TYPE_SCALE.bodyStrong, tone: "strong" }, { text: localize("revenue"), style: TYPE_SCALE.small, tone: "muted" }],
  ];
  const left = roundCoordinate(extent.maxX + offset[0] + READOUT.gap);
  const readouts = [...hall.sections].reverse().map((section) => {
    const middle = section.rows[Math.floor(section.rows.length / 2)];
    const anchor = shift(project([section.reach, middle.front, middle.height]));
    return { anchor, ...measureReadout({ name: section.name, lines: figures(section.sold, section.capacity, section.revenue) }, style, measureText) };
  });
  const tops = spreadLabels(readouts.map((readout) => ({ center: readout.anchor[1], height: readout.height })), { top: padding, gap: READOUT.blockGap });
  const placed = readouts.map((readout, index) => ({
    ...readout, x: left + READOUT.inset, y: tops[index],
    leader: { from: readout.anchor, to: [left, roundCoordinate(tops[index] + readout.title.height / 2)] },
  }));
  const summary = {
    ...measureReadout({ name: localize("All sections"), lines: figures(sold, capacity, total) }, style, measureText),
    x: padding, y: roundCoordinate(extent.maxY + offset[1] + READOUT.blockGap * 2),
  };
  const key = {
    ...measureKey([
      ...parameters.classes.map((priceClass, index) => ({ label: priceClass.label, value: price(priceClass.price), color: colors[index] })),
      { label: localize("Unsold"), value: `${capacity - sold}`, color: null },
    ], measureText),
    x: summary.x + summary.width + READOUT.gap, y: summary.y + summary.title.height + READOUT.lineGap,
  };
  const right = Math.max(...placed.map((readout) => readout.x + readout.width), key.x + key.width);
  const bottom = Math.max(...placed.map((readout) => readout.y + readout.height), summary.y + summary.height, key.y + key.height);
  return { width: evenCeil(right + padding), height: evenCeil(bottom + padding), offset, hall, seat, stageLabel, readouts: placed, summary, key };
}

function Seat({ seat, color, standard, paint }) {
  return <g>
    <SolidShadow points={contactShadow(project, seat.footprint, 0, SEAT.shadow)} kind="contact" />
    {seat.parts.map((part, index) => <StyleSolid key={index} faces={part.faces} color={part.role === "standard" ? standard : color} treatment={paint} />)}
  </g>;
}

function Readout({ readout, colors }) {
  const tones = { strong: colors.strong, body: colors.body, muted: colors.muted };
  return <g>
    {readout.leader && <>
      <Connector x1={readout.leader.from[0]} y1={readout.leader.from[1]} x2={readout.leader.to[0]} y2={readout.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={readout.leader.from[0]} cy={readout.leader.from[1]} r={READOUT.dot} fill={colors.strong} />
    </>}
    <TextLines textLines={readout.title} x={readout.x} y={readout.y} textColor={colors.strong} />
    {readout.figures.map((line, index) => line.parts.map((part, partIndex) => (
      <TextLines key={`${index}-${partIndex}`} textLines={part.block} x={roundCoordinate(readout.x + part.x)} y={roundCoordinate(readout.y + line.top + part.y)} textColor={tones[part.tone]} />
    )))}
  </g>;
}

export function TheaterBody({ layout, options }) {
  const { colors } = useTheme();
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const neutral = (key) => mixHex(colors.rule, colors.muted, NEUTRAL[key]);
  const empty = neutral("empty"), standard = neutral("standard");
  const { hall, seat, stageLabel } = layout;
  const seatColors = [...new Set(hall.items.filter((item) => item.type === "seat").map((item) => item.color ?? empty))];
  const seatId = (color) => scopedId("theater-seat", [color, standard]);
  return <g>
    <defs>
      {seatColors.map((color) => <g key={color} id={seatId(color)}><Seat seat={seat} color={color} standard={standard} paint={paint} /></g>)}
    </defs>
    <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
      {hall.items.map((item, index) => {
        if (item.type === "seat") return <use key={index} href={`#${seatId(item.color ?? empty)}`} x={item.at[0]} y={item.at[1]} />;
        return <StyleSolid key={index} faces={item.faces} color={neutral(item.type === "parapet" ? "parapet" : "tread")} treatment={paint} />;
      })}
      <StyleSolid faces={hall.stage.faces} color={neutral("stage")} treatment={paint} labels={{
        left: <g transform={uprightFaceTransform(project, hall.stage.corner, [1, 0])}>
          <TextLines textLines={stageLabel} x={roundCoordinate(hall.stage.width / 2)} y={roundCoordinate((STAGE.height * VIEW.z - stageLabel.height) / 2)} anchor="middle" />
        </g>,
      }} />
    </g>
    {layout.readouts.map((readout, index) => <Readout key={index} readout={readout} colors={colors} />)}
    <Readout readout={layout.summary} colors={colors} />
    {layout.key.items.map((item, index) => (
      <LegendItem key={index} legendItem={item.item} x={layout.key.x} y={roundCoordinate(layout.key.y + item.top)} color={item.color ?? empty} swatchBorder columns={layout.key.columns} />
    ))}
  </g>;
}
