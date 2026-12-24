import React from "react";
import {
  englishLabels,
  Connector, Pill, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, itemColors, measureLines, measurePill,
  mixHex, roundCoordinate, shareTexts, styleGeometry, sumAmounts, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// dot is a seat's diameter and pitch the distance between neighboring seats, along a row and between rows; holeRatio
// sets the empty middle as a share of the rows' depth, so the arc keeps one proportion from twenty seats to two hundred;
// centerPad keeps the total and its label off the innermost row.
const SEATS = Object.freeze({ dot: 12, pitch: 17, holeRatio: 0.8, maxRows: 24, centerPad: 10 });
// The total's figure and the label naming the whole, set inside the hole on the arc's flat side.
const CENTER = Object.freeze({ labelWidth: 150, wordCap: 220, lineGap: 2 });
// Key rows beside the arc: swatch the size of a seat, name, then exact count and rounded share.
const KEY = Object.freeze({ nameWidth: 190, wordCap: 300, swatchGap: 10, rowGap: 12, lineGap: 3 });
// The target line runs past the outer row by reach, its pill pillGap beyond it.
const TARGET = Object.freeze({ reach: 8, pillGap: 6, lineWidth: 1.5 });
// Groups step evenly from the accent deepened toward the theme's contrast to the accent paled toward its card surface,
// so neighboring blocks stay apart even with eight groups in one hue and the palest still reads as a seat.
const RAMP = Object.freeze({ deepest: 0.4, faintest: 0.72 });
// The note under the arc wraps no narrower than this, so a small hemicycle does not stack it into a tall column.
const NOTE_MIN_WIDTH = 320;

// Rows from the innermost out, each holding as many seats as fit at the pitch along its half circle.
function rowsFor(count, innerRadius) {
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    const radius = innerRadius + index * SEATS.pitch;
    rows.push({ radius, capacity: Math.floor((Math.PI * radius) / SEATS.pitch) + 1 });
  }
  return rows;
}

// The fewest rows whose seats hold the whole, with the hole growing with the rows and never smaller than the centre text.
function chooseRows(total, minimumHole) {
  for (let count = 1; count <= SEATS.maxRows; count += 1) {
    const rows = rowsFor(count, Math.max(count * SEATS.pitch * SEATS.holeRatio, minimumHole));
    if (rows.reduce((sum, { capacity }) => sum + capacity, 0) >= total) return rows;
  }
  throw new Error(`No hemicycle of up to ${SEATS.maxRows} rows holds ${total} seats`);
}

// Seats shared out over the rows in proportion to each row's length (largest remainder), never past a row's capacity.
function seatsPerRow(rows, total) {
  const length = rows.reduce((sum, { radius }) => sum + radius, 0);
  const exact = rows.map(({ radius }) => (total * radius) / length);
  const seats = exact.map((value, index) => Math.min(Math.floor(value), rows[index].capacity));
  const order = exact.map((value, index) => ({ index, remainder: value - Math.floor(value) })).sort((a, b) => b.remainder - a.remainder || b.index - a.index);
  let missing = total - seats.reduce((sum, value) => sum + value, 0);
  while (missing > 0) {
    const open = order.find(({ index }) => seats[index] < rows[index].capacity);
    seats[open.index] += 1;
    open.remainder = -1;
    order.sort((a, b) => b.remainder - a.remainder || b.index - a.index);
    missing -= 1;
  }
  return seats;
}

// Every seat on its row, read from the left end of the arc to the right; seats at one angle go inner row first. Taking
// them in this order and handing them to the groups in supplied order gives each group one wedge-like block.
function seatPositions(rows, total) {
  const counts = seatsPerRow(rows, total);
  const seats = rows.flatMap(({ radius }, row) => Array.from({ length: counts[row] }, (_, index) => ({
    row, radius, angle: counts[row] === 1 ? 90 : 180 - (index * 180) / (counts[row] - 1),
  })));
  return seats.sort((a, b) => b.angle - a.angle || a.row - b.row);
}

const RADIANS = Math.PI / 180;

export function layoutHemicycle({ segments, totalLabel, unit, referenceLine }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap, textScale } = treatment;
  const counts = segments.map(({ count }) => count);
  const total = sumAmounts(counts);
  const format = amountFormatter(counts, undefined, localize.language);

  const figure = measureLines([format(total)], { style: TYPE_SCALE.display, measureText });
  const centerLabel = wrapLines(totalLabel, { style: TYPE_SCALE.small, maxWidth: CENTER.labelWidth * textScale, wordCap: CENTER.wordCap * textScale, measureText });
  const centerHeight = figure.height + CENTER.lineGap + centerLabel.height;
  const centerWidth = Math.max(figure.width, centerLabel.width);
  // The hole must clear the centre block's top corners, not only its top edge.
  const minimumHole = Math.hypot(centerWidth / 2, centerHeight) + SEATS.centerPad + SEATS.dot / 2;
  const rows = chooseRows(total, minimumHole);
  const outer = rows.at(-1).radius;
  const seats = seatPositions(rows, total);
  let start = 0;
  for (const [group, count] of counts.entries()) {
    for (const seat of seats.slice(start, start + count)) seat.group = group;
    start += count;
  }

  // The target sits between the target-th seat and the next in reading order, so it splits seats exactly as counted.
  const target = referenceLine?.value;
  const targetLabel = referenceLine?.label;
  const targetPill = target === undefined ? undefined : measurePill(`${targetLabel} · ${format(target)}`, { size: "sm", measureText });
  const targetAngle = target === undefined ? undefined : target === total ? 0 : (seats[target - 1].angle + seats[target].angle) / 2;
  const reach = outer + SEATS.dot / 2;
  const targetPlacement = targetPill && placeTarget(targetAngle, targetPill, rows[0].radius - SEATS.dot, reach);

  // Everything is placed around the arc's centre first, then the body is fitted to its bounds.
  const left = Math.min(-reach, targetPlacement ? targetPlacement.pillX : -reach);
  const top = Math.min(-reach, targetPlacement ? targetPlacement.pillY : -reach);
  const arcRight = Math.max(reach, targetPlacement ? targetPlacement.pillX + targetPill.width : reach);
  const cx = roundCoordinate(padding - left);
  const cy = roundCoordinate(padding - top);
  const at = (x, y) => [roundCoordinate(cx + x), roundCoordinate(cy + y)];
  for (const seat of seats) [seat.x, seat.y] = at(seat.radius * Math.cos(seat.angle * RADIANS), -seat.radius * Math.sin(seat.angle * RADIANS));

  const shares = shareTexts(counts, localize.language);
  const key = segments.map(({ label, count }, index) => ({
    name: wrapLines(label, { style: style.title, maxWidth: KEY.nameWidth * textScale, wordCap: KEY.wordCap * textScale, measureText }),
    value: measureLines([`${format(count)} · ${shares[index]}`], { style: style.description, measureText }),
  }));
  const keyLeft = roundCoordinate(cx + arcRight + gap * 2);
  const keyContentLeft = keyLeft + SEATS.dot + KEY.swatchGap;
  const keyHeight = key.reduce((sum, row) => sum + row.name.height + KEY.lineGap + row.value.height, 0) + KEY.rowGap * (key.length - 1);
  const arcBottom = cy + SEATS.dot / 2;
  let y = roundCoordinate(padding + Math.max(0, (arcBottom - padding - keyHeight) / 2));
  for (const row of key) {
    row.y = y;
    y += row.name.height + KEY.lineGap + row.value.height + KEY.rowGap;
  }

  const note = wrapLines(localize("Each dot is one of {0} {1}, filled left to right in key order; shares are rounded.", [format(total), unit ?? localize("units")]), {
    style: TYPE_SCALE.small, maxWidth: Math.max(2 * reach, NOTE_MIN_WIDTH), wordCap: KEY.wordCap * textScale, measureText,
  });
  const noteY = roundCoordinate(Math.max(arcBottom, y - KEY.rowGap) + gap);
  const contentRight = keyContentLeft + Math.max(...key.map((row) => Math.max(row.name.width, row.value.width)));
  let targetLine;
  if (targetPlacement) {
    const [x1, y1] = at(...targetPlacement.from);
    const [x2, y2] = at(...targetPlacement.to);
    const [pillX, pillY] = at(targetPlacement.pillX, targetPlacement.pillY);
    targetLine = { x1, y1, x2, y2, pillX, pillY };
  }
  return {
    width: evenCeil(Math.max(contentRight, padding + note.width) + padding),
    height: evenCeil(noteY + note.height + padding),
    treatment,
    figure, centerLabel, centerHeight,
    cx, cy,
    seats,
    targetPill,
    targetLine,
    key, keyLeft, keyContentLeft,
    note, noteX: padding, noteY,
  };
}

// The target's dashed line runs along its angle from inside the innermost row to just short of its pill, and the pill
// sits on that angle at the nearest distance where none of its box comes within pillGap of the outer row. Positions
// are relative to the arc's centre.
function placeTarget(angle, pill, innerRadius, reach) {
  const ux = Math.cos(angle * RADIANS);
  const uy = -Math.sin(angle * RADIANS);
  const halfWidth = pill.width / 2;
  const halfHeight = pill.height / 2;
  const clear = reach + TARGET.reach + TARGET.pillGap;
  const nearest = (distance) => Math.hypot(Math.max(Math.abs(distance * ux) - halfWidth, 0), Math.max(Math.abs(distance * uy) - halfHeight, 0));
  let distance = clear;
  while (nearest(distance) < clear) distance += 1;
  const boundary = Math.min(Math.abs(ux) > 1e-9 ? halfWidth / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-9 ? halfHeight / Math.abs(uy) : Infinity);
  const end = distance - boundary - TARGET.pillGap;
  return {
    from: [innerRadius * ux, innerRadius * uy],
    to: [end * ux, end * uy],
    pillX: distance * ux - halfWidth,
    pillY: distance * uy - halfHeight,
  };
}

function groupColors(count, options, theme) {
  const accent = options.accent ?? theme.colors.accent;
  if (options.colors === "palette") return itemColors(count, { ...options, accent, palette: options.palette || theme.colors.palette });
  return Array.from({ length: count }, (_, index) => {
    const step = -RAMP.deepest + ((RAMP.deepest + RAMP.faintest) * index) / (count - 1);
    return step < 0 ? mixHex(accent, theme.colors.contrast, -step) : mixHex(accent, theme.colors.surface, step);
  });
}

export function HemicycleBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = groupColors(l.key.length, options, theme);
  const radius = SEATS.dot / 2;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      {l.seats.map((seat, index) => <circle key={index} cx={seat.x} cy={seat.y} r={radius} fill={colors[seat.group]} />)}
      {l.targetLine && (
        <g>
          <Connector x1={l.targetLine.x1} y1={l.targetLine.y1} x2={l.targetLine.x2} y2={l.targetLine.y2} color={theme.colors.strong} lineWidth={TARGET.lineWidth} dash="dashed" head={false} />
          <Pill pill={l.targetPill} x={l.targetLine.pillX} y={l.targetLine.pillY} color={theme.colors.accent} backdrop={theme.colors.soft} />
        </g>
      )}
      <TextLines textLines={l.figure} x={l.cx} y={roundCoordinate(l.cy - l.centerHeight)} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={l.centerLabel} x={l.cx} y={roundCoordinate(l.cy - l.centerLabel.height)} anchor="middle" textColor={theme.colors.muted} />
      {l.key.map((row, index) => (
        <g key={index}>
          <circle cx={l.keyLeft + radius} cy={roundCoordinate(row.y + row.name.height / row.name.lines.length / 2)} r={radius} fill={colors[index]} />
          <TextLines textLines={row.name} x={l.keyContentLeft} y={row.y} />
          <TextLines textLines={row.value} x={l.keyContentLeft} y={row.y + row.name.height + KEY.lineGap} textColor={theme.colors.muted} />
        </g>
      ))}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
