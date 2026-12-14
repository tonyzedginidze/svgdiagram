import React from "react";
import {
  Connector,
  Marker,
  Surface,
  TextFitError,
  TextLines,
  TYPE_SCALE,
  boxesOverlap,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The year axis widths tried: the one whose cards need the fewest rows wins, the narrowest among equals.
const AXIS = Object.freeze({ widths: [640, 760, 880, 1000, 1120] });
// An era's header strip: inner padding, the gap between its name and year range, its name's text column, and the seam
// left between neighbouring bands.
const HEADER = Object.freeze({ padding: 10, gap: 2, maxWidth: 160, seam: 2 });
// One event's card: its text column, inner padding, line gap, gap to neighbouring cards, and how far inside its edges
// its leader must meet it.
const CARD = Object.freeze({ maxWidth: 150, minWidth: 92, padding: 8, lineGap: 1, gap: 10, inset: 14 });
// Card rows on each side of the line: the nearest row's distance from the line, the gap between rows, and how many rows
// a side may stack.
const LANE = Object.freeze({ reach: 20, rowGap: 10, rows: 3 });
// The year ruler under the bands: its gap below the last card row, tick length, label gap and the clearance between labels.
const RULER = Object.freeze({ gap: 14, tick: 4, labelGap: 3, labelClearance: 8 });
const MARKER = "sm";
// Band and header tints, alternating so neighbouring eras stay distinct in one accent: how far each mixes toward the card
// surface; and the corner radius of a band, whose header strip keeps square lower corners.
const TINT = Object.freeze({ band: [0.9, 0.83], header: [0.8, 0.7], radius: 6 });

const rangeText = ({ start, end }) => (start === end ? start : `${start}–${end}`);
const boxOf = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });

function measureHeader(phase, measureText, scale) {
  const title = wrapLines(phase.title, { style: TYPE_SCALE.smallStrong, maxWidth: HEADER.maxWidth * scale, wordCap: Infinity, measureText });
  const range = measureLines([rangeText(phase)], { style: TYPE_SCALE.small, measureText });
  return { title, range, width: Math.max(title.width, range.width), height: title.height + HEADER.gap + range.height, years: Number(phase.end) - Number(phase.start) + 1 };
}

function measureCard(event, style, measureText, scale) {
  const wrap = { maxWidth: CARD.maxWidth * scale, wordCap: Infinity, measureText };
  const year = measureLines([event.year], { style: TYPE_SCALE.smallStrong, measureText });
  const title = wrapLines(event.title, { ...wrap, style: style.title });
  const description = event.description === undefined ? null : wrapLines(event.description, { ...wrap, style: TYPE_SCALE.small });
  const parts = [year, title, description].filter(Boolean);
  return {
    year, title, description,
    width: Math.max(CARD.minWidth, Math.ceil(Math.max(...parts.map((part) => part.width)) + CARD.padding * 2)),
    height: Math.ceil(parts.reduce((sum, part) => sum + part.height, 0) + CARD.lineGap * (parts.length - 1) + CARD.padding * 2),
  };
}

// Where a card may sit in a row: centred on its marker, else slid to its era's or the axis's edge or just clear of a card
// in the row or a leader passing through it, as long as its leader still meets it CARD.inset inside its edges. Places inside its own era's band
// come first, so a card reads as part of its era, then nearest the centre.
function slides({ x, card, band }, row, leaders, left, right) {
  const centred = x - card.width / 2;
  const inside = (start) => (band ? start >= band.left && start + card.width <= band.right : true);
  const xs = [centred, left, right - card.width, ...(band ? [band.left, band.right - card.width] : []), ...[...row, ...leaders].flatMap((box) => [box.right + CARD.gap, box.left - CARD.gap - card.width])];
  return [...new Set(xs)]
    .filter((start) => start >= left && start + card.width <= right && x >= start + CARD.inset && x <= start + card.width - CARD.inset)
    .sort((a, b) => Number(inside(b)) - Number(inside(a)) || Math.abs(a - centred) - Math.abs(b - centred));
}

// Places one side's cards relative to the line at y 0 (direction -1 above, 1 below): each in a row and slide where it
// clears every card and leader already placed. A depth-first search in date order, nearest rows first, so a later card
// may take the row nearest the line while an earlier one rises over it. Null when no arrangement fits.
function placeSide(items, direction, left, right) {
  if (!items.length) return [];
  const rowHeight = Math.max(...items.map(({ card }) => card.height));
  const extent = markerExtent(MARKER);
  const leaderOf = (x, box) => (direction < 0 ? boxOf(x - 1, box.bottom, 2, -extent - box.bottom) : boxOf(x - 1, extent, 2, box.top - extent));
  const place = (index, placed) => {
    if (index === items.length) return placed;
    const item = items[index];
    for (let row = 0; row < LANE.rows; row += 1) {
      const near = LANE.reach + row * (rowHeight + LANE.rowGap);
      const top = direction < 0 ? -near - item.card.height : near;
      const sameRow = placed.filter((other) => other.row === row).map(({ box }) => box);
      for (const x of slides(item, sameRow, placed.map(({ leader }) => leader), left, right)) {
        const box = boxOf(x, top, item.card.width, item.card.height);
        const leader = leaderOf(item.x, box);
        const clear = placed.every((other) => !boxesOverlap(box, other.box, CARD.gap / 2) && !boxesOverlap(box, other.leader, CARD.gap / 2) && !boxesOverlap(leader, other.box, CARD.gap / 2));
        if (!clear) continue;
        const found = place(index + 1, [...placed, { ...item, row, box, leader }]);
        if (found) return found;
      }
    }
    return null;
  };
  return place(0, []);
}

// Labels every step years, the smallest step whose labels clear each other at this slot width.
function yearRuler(first, last, slot, xOfYear, measureText) {
  const years = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const widest = Math.max(...years.map((year) => measureLines([String(year)], { style: TYPE_SCALE.small, measureText }).width));
  const step = [1, 2, 5, 10, 20].find((candidate) => candidate * slot >= widest + RULER.labelClearance) ?? 20;
  return years.filter((year) => year % step === 0).map((year) => ({ x: xOfYear(year), text: measureLines([String(year)], { style: TYPE_SCALE.small, measureText }) }));
}

export function layoutEraBands({ phases, events }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale, { padding, gap } = treatment;
  const first = Number(phases[0].start), last = Number(phases.at(-1).end), years = last - first + 1;
  const headers = phases.map((phase) => measureHeader(phase, measureText, scale));
  const headerHeight = HEADER.padding * 2 + Math.max(...headers.map(({ height }) => height));
  const minSlot = Math.max(...headers.map((header) => (header.width + HEADER.padding * 2 + HEADER.seam) / header.years));
  const cards = events.map((event) => measureCard(event, style, measureText, scale));
  const eraOf = (year) => phases.findIndex(({ start, end }) => year >= Number(start) && year <= Number(end));
  const cardGutter = Math.max(...cards.map(card => card.width)) / 2;
  const axisLeft = padding + cardGutter;
  const widths = AXIS.widths.map((base) => base * scale).filter((width) => width / years >= minSlot);
  if (!widths.length) throw new TextFitError("An era is too short for its name at any supported width; shorten its title or merge it with a neighbour");
  const fits = widths.map((axisWidth) => {
    const slot = axisWidth / years;
    const axisRight = axisLeft + axisWidth;
    const xOfYear = (year) => roundCoordinate(axisLeft + (year - first + 0.5) * slot);
    const bandX = (year) => roundCoordinate(axisLeft + (year - first) * slot);
    const bands = phases.map((phase, index) => ({
      left: bandX(Number(phase.start)) + (index > 0 && Number(phase.start) === Number(phases[index - 1].end) + 1 ? HEADER.seam / 2 : 0),
      right: bandX(Number(phase.end) + 1) - (index < phases.length - 1 && Number(phases[index + 1].start) === Number(phase.end) + 1 ? HEADER.seam / 2 : 0),
      header: headers[index],
    }));
    const items = events.map((event, index) => {
      const era = eraOf(Number(event.year));
      return { index, x: xOfYear(Number(event.year)), card: cards[index], era, band: bands[era] };
    });
    const above = placeSide(items.filter(({ index }) => index % 2 === 0), -1, axisLeft - cardGutter, axisRight + cardGutter);
    const below = placeSide(items.filter(({ index }) => index % 2 === 1), 1, axisLeft - cardGutter, axisRight + cardGutter);
    if (!above || !below) return null;
    const reachAbove = Math.max(LANE.reach, ...above.map(({ box }) => -box.top));
    const reachBelow = Math.max(LANE.reach, ...below.map(({ box }) => box.bottom));
    const bandTop = padding;
    const lineY = bandTop + headerHeight + gap + reachAbove;
    const bandBottom = lineY + reachBelow + RULER.gap;
    const ruler = yearRuler(first, last, slot, xOfYear, measureText);
    const labelTop = bandBottom + RULER.tick + RULER.labelGap;
    const bottom = labelTop + Math.max(...ruler.map(({ text }) => text.height));
    const rows = new Set(above.map(({ row }) => row)).size + new Set(below.map(({ row }) => row)).size;
    return {
      rows,
      width: evenCeil(axisRight + cardGutter + padding),
      height: evenCeil(bottom + padding),
      axisLeft, axisRight, lineY, bandTop, bandBottom, headerHeight, labelTop, ruler,
      bands,
      events: [...above, ...below].sort((a, b) => a.index - b.index).map((item) => ({ ...item, box: { ...item.box, top: item.box.top + lineY, bottom: item.box.bottom + lineY }, above: item.index % 2 === 0 })),
    };
  }).filter(Boolean);
  if (fits.length) return fits.reduce((best, fit) => (fit.rows < best.rows ? fit : best));
  throw new TextFitError("Event cards cannot each find a place near their year, even stacked three rows deep, at any supported width; shorten titles or descriptions, or leave out events that crowd one stretch of years");
}

function EventCard({ card, box }) {
  const theme = useTheme();
  let top = box.top + CARD.padding;
  const line = (block, color) => {
    const node = <TextLines textLines={block} x={box.left + CARD.padding} y={top} textColor={color} />;
    top += block.height + CARD.lineGap;
    return node;
  };
  return (
    <g>
      <Surface x={box.left} y={box.top} width={card.width} height={card.height} />
      {line(card.year, theme.colors.muted)}
      {line(card.title, theme.colors.strong)}
      {card.description ? line(card.description, theme.colors.muted) : null}
    </g>
  );
}

export function EraBandsBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = itemColors(l.bands.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const extent = markerExtent(MARKER);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.bands.map((band, index) => (
        <g key={index}>
          <Surface x={band.left} y={l.bandTop} width={band.right - band.left} height={l.bandBottom - l.bandTop} radius={TINT.radius} fill={mixHex(colors[index], theme.colors.surface, TINT.band[index % 2])} border={false} finish="flat" lift={false} />
          <Surface x={band.left} y={l.bandTop} width={band.right - band.left} height={l.headerHeight} radius={TINT.radius} fill={mixHex(colors[index], theme.colors.surface, TINT.header[index % 2])} border={false} finish="flat" lift={false} />
          <Surface x={band.left} y={l.bandTop + l.headerHeight - TINT.radius} width={band.right - band.left} height={TINT.radius} radius={0} fill={mixHex(colors[index], theme.colors.surface, TINT.header[index % 2])} border={false} finish="flat" lift={false} />
          <TextLines textLines={band.header.title} x={band.left + HEADER.padding} y={l.bandTop + HEADER.padding} textColor={theme.colors.strong} />
          <TextLines textLines={band.header.range} x={band.left + HEADER.padding} y={l.bandTop + HEADER.padding + band.header.title.height + HEADER.gap} textColor={theme.colors.body} />
        </g>
      ))}
      <Connector x1={l.axisLeft} y1={l.lineY} x2={l.axisRight} y2={l.lineY} cap="round" />
      <Connector x1={l.axisLeft} y1={l.bandBottom} x2={l.axisRight} y2={l.bandBottom} lineWidth={1} />
      {l.ruler.map(({ x, text }, index) => (
        <g key={index}>
          <Connector x1={x} y1={l.bandBottom} x2={x} y2={l.bandBottom + RULER.tick} lineWidth={1} />
          <TextLines textLines={text} x={x} y={l.labelTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.events.map((event) => {
        const color = event.era < 0 ? theme.colors.muted : colors[event.era];
        return (
          <g key={event.index}>
            <Connector x1={event.x} y1={event.above ? event.box.bottom : l.lineY + extent} x2={event.x} y2={event.above ? l.lineY - extent : event.box.top} lineWidth={1} />
            <Marker x={event.x} y={l.lineY} size={MARKER} color={color} backdrop={event.era < 0 ? theme.colors.soft : mixHex(colors[event.era], theme.colors.surface, TINT.band[event.era % 2])} />
            <EventCard card={event.card} box={event.box} />
          </g>
        );
      })}
    </g>
  );
}
