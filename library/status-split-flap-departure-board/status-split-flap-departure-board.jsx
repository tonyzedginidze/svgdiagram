import React from "react";
import {
  englishLabels,
  Connector, Pill, STATUS_TONES, StyleSolid, TextLines, boxFaces, contrastRatio, cylinderFaces, evenCeil, measurePill, mixHex, paletteColor, pointOnCircle, roundCoordinate,
  scopedId, styleGeometry, styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

export const DEPARTURE_STATUSES = Object.freeze(["onTime", "boarding", "departed", "delayed", "cancelled"]);
const STATUS_WORDS = Object.freeze({ onTime: "On time", boarding: "Boarding", departed: "Departed", delayed: "Delayed", cancelled: "Cancelled" });

// A character flap is padX/padY wider/taller than its widest glyph line, gap from its neighbor, its corners radius round;
// its two halves part by hinge px, held by pins pin px long that stick out pinReach px into the gap.
const TILE = Object.freeze({ padX: 4, padY: 5, gap: 3, radius: 3, hinge: 1.5, pin: 4, pinReach: 1.5 });
// A status flap pads its word padX each side.
const FLAP = Object.freeze({ padX: 10 });
// Columns stand gap apart; rows pitch a flap's height plus gap; the dark window behind a row reaches inset past its flaps.
const COLUMN = Object.freeze({ gap: 16 });
const ROW = Object.freeze({ gap: 8 });
const WINDOW = Object.freeze({ inset: 3, radius: 4 });
// The housing's front keeps side px left and right of the columns, top px over the headings, bottom px under the last
// row, and headingGap px between headings and rows; it is depth units deep, each unit receding shear px up and right.
const HOUSING = Object.freeze({ side: 18, top: 14, bottom: 18, headingGap: 8, depth: 24, shear: 0.5, mix: 0.72 });
// The clock: a disc radius px, thickness units deep, on a stem px tall and stemWidth wide; its dial sits bezel px inside
// the rim, hour ticks tick px long (quarters quarterTick), hands reach hour/minute of the dial radius.
const CLOCK = Object.freeze({ radius: 32, thickness: 8, stem: 12, stemWidth: 8, bezel: 4, tick: 4, quarterTick: 7, tickInset: 3, hour: 0.5, minute: 0.8, hourWidth: 3.4, minuteWidth: 2.4, tail: 5, cap: 2.5, pillGap: 12 });
// Flap and window colors: the dark ground and how far each part lifts toward slate.
const FLAP_PAINT = Object.freeze({ tile: 0.2, upper: 0.28, pin: 0.5, shade: 0.5, highlight: 0.14, tone: 0.3, toneUpper: 0.16 });

const characters = (text) => Array.from(text);
const statusText = (entry, localize) => (entry.status === "delayed" ? `${localize(STATUS_WORDS.delayed)} ${entry.delay}` : localize(STATUS_WORDS[entry.status]));

function boundsOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

function measureBoard({ entries, dateLabel, itemLabel, ownerLabel, statusLabel }, measureText, options, localize) {
  const glyph = styleText(options).title;
  const glyphs = new Map();
  const lineOf = (text) => {
    if (!glyphs.has(text)) glyphs.set(text, wrapLines(text, { style: glyph, maxWidth: Number.MAX_SAFE_INTEGER, measureText }));
    return glyphs.get(text);
  };
  const charColumns = [["date", dateLabel], ["name", itemLabel], ["owner", ownerLabel]].map(([field, label]) => ({
    field, label, count: Math.max(...entries.map((entry) => characters(entry[field]).length)),
  }));
  entries.forEach((entry) => charColumns.forEach(({ field }) => characters(entry[field]).filter((char) => char.trim()).forEach(lineOf)));
  const tileWidth = evenCeil(Math.max(...[...glyphs.values()].map((line) => line.width)) + 2 * TILE.padX);
  const tileHeight = evenCeil(glyph.lineSpacing + 2 * TILE.padY);
  const statuses = entries.map((entry) => wrapLines(statusText(entry, localize), { style: glyph, maxWidth: Number.MAX_SAFE_INTEGER, measureText }));
  const flapWidth = evenCeil(Math.max(...statuses.map((line) => line.width)) + 2 * FLAP.padX);
  const columns = [
    ...charColumns.map((column) => ({ ...column, kind: "chars", tilesWidth: column.count * tileWidth + (column.count - 1) * TILE.gap })),
    { field: "status", label: statusLabel, kind: "status", tilesWidth: flapWidth },
  ].map((column) => {
    const heading = wrapEyebrow(column.label, { maxWidth: column.tilesWidth, wordCap: column.tilesWidth * 3, measureText });
    return { ...column, heading, width: Math.max(column.tilesWidth, heading.width) };
  });
  return { lineOf, tileWidth, tileHeight, statuses, flapWidth, columns };
}

// A parallel view of the housing: its front (v = depth) faces the page unskewed, u right and z up; each unit of depth
// behind the front recedes shear px right and up, so the top and right side show.
const viewFrom = (left, bottom) => ([u, v, z]) => {
  const back = (HOUSING.depth - v) * HOUSING.shear;
  return [roundCoordinate(left + u + back), roundCoordinate(bottom - z - back)];
};

function placeBoard(parameters, measured, measureText, frontTop, padding) {
  const { columns, tileWidth, tileHeight, flapWidth } = measured;
  const headingHeight = Math.max(...columns.map((column) => column.heading.height));
  const rowsTop = HOUSING.top + headingHeight + HOUSING.headingGap;
  let cursor = HOUSING.side;
  const placedColumns = columns.map((column) => {
    const x = cursor;
    cursor += column.width + COLUMN.gap;
    return { ...column, x };
  });
  const width = cursor - COLUMN.gap + HOUSING.side;
  const count = parameters.entries.length;
  const height = rowsTop + count * tileHeight + (count - 1) * ROW.gap + HOUSING.bottom;
  const project = viewFrom(padding, frontTop + height);
  const local = (x, y) => [padding + x, frontTop + y];

  const rows = parameters.entries.map((entry, row) => {
    const y = rowsTop + row * (tileHeight + ROW.gap);
    return {
      status: entry.status,
      windows: placedColumns.map((column) => {
        const [x, top] = local(column.x, y);
        return { x: x - WINDOW.inset, y: top - WINDOW.inset, width: column.tilesWidth + 2 * WINDOW.inset, height: tileHeight + 2 * WINDOW.inset };
      }),
      tiles: placedColumns.flatMap((column) => {
        if (column.kind === "status") {
          const [x, top] = local(column.x, y);
          return [{ kind: "status", x, y: top, text: measured.statuses[row], textX: roundCoordinate(x + flapWidth / 2) }];
        }
        const chars = characters(entry[column.field]);
        return Array.from({ length: column.count }, (_, index) => {
          const [x, top] = local(column.x + index * (tileWidth + TILE.gap), y);
          const char = chars[index];
          return { kind: "char", x, y: top, ...(char && char.trim() && { text: measured.lineOf(char), textX: roundCoordinate(x + tileWidth / 2) }) };
        });
      }),
    };
  });
  const headings = placedColumns.map((column) => {
    const [x, y] = local(column.x, rowsTop - HOUSING.headingGap - column.heading.height);
    return { heading: column.heading, x, y };
  });
  const housing = boxFaces(project, [0, 0, 0], [width, HOUSING.depth, height]);
  const clock = parameters.asOf === undefined ? undefined : placeClock(parameters.asOf, project, width, height, measureText);
  return { width, height, project, rows, headings, housing, clock, tileWidth, tileHeight, flapWidth, frontRight: padding + width };
}

function placeClock(asOf, project, width, height, measureText) {
  const center = width / 2, centerZ = height + CLOCK.stem + CLOCK.radius, back = HOUSING.depth / 2 - CLOCK.thickness / 2;
  // The clock's disc stands in a [u, z] plane facing the page: cylinderFaces' floor axes map to u and z, its height to depth.
  const discView = ([u, z, level]) => project([u, back + level, z]);
  const disc = cylinderFaces(discView, [center, centerZ, 0], CLOCK.radius, CLOCK.thickness);
  const stem = boxFaces(project, [center - CLOCK.stemWidth / 2, HOUSING.depth / 2 - CLOCK.stemWidth / 2, height], [CLOCK.stemWidth, CLOCK.stemWidth, CLOCK.stem + CLOCK.radius / 2]);
  const [cx, cy] = project([center, back + CLOCK.thickness, centerZ]);
  const dial = CLOCK.radius - CLOCK.bezel;
  const [hours, minutes] = asOf.split(":").map(Number);
  const hand = (angle, length, handWidth) => {
    const tip = pointOnCircle({ cx, cy, radius: length, angle });
    const tail = pointOnCircle({ cx, cy, radius: CLOCK.tail, angle: angle + 180 });
    const side = (offset) => pointOnCircle({ cx, cy, radius: handWidth / 2, angle: angle + offset });
    const shift = ([x, y], [sx, sy]) => [roundCoordinate(x + sx - cx), roundCoordinate(y + sy - cy)];
    return [tip, shift(tail, side(90)), shift(tail, side(-90))];
  };
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const angle = index * 30, outer = dial - CLOCK.tickInset, length = index % 3 ? CLOCK.tick : CLOCK.quarterTick;
    const [x1, y1] = pointOnCircle({ cx, cy, radius: outer, angle }), [x2, y2] = pointOnCircle({ cx, cy, radius: outer - length, angle });
    return { x1, y1, x2, y2, quarter: !(index % 3) };
  });
  const pill = measurePill(asOf, { measureText });
  const pillAt = { x: roundCoordinate(cx + CLOCK.radius + CLOCK.thickness * HOUSING.shear + CLOCK.pillGap), y: roundCoordinate(cy - pill.height / 2) };
  return {
    disc, stem, cx, cy, dial, ticks, pill, pillAt,
    hands: [hand(((hours % 12) + minutes / 60) * 30, dial * CLOCK.hour, CLOCK.hourWidth), hand(minutes * 6, dial * CLOCK.minute, CLOCK.minuteWidth)],
  };
}

function placedPoints(board) {
  const { housing, clock } = board;
  return [
    ...housing.top, ...housing.left, ...housing.right,
    ...(clock ? [...clock.disc.top, ...clock.disc.sides.flatMap((side) => side.points), ...clock.stem.top,
      [clock.pillAt.x + clock.pill.width, clock.pillAt.y], [clock.pillAt.x, clock.pillAt.y + clock.pill.height]] : []),
  ];
}

export function layoutDepartureBoard(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const measured = measureBoard(parameters, measureText, options, localize);
  const probe = boundsOf(placedPoints(placeBoard(parameters, measured, measureText, 0, padding)));
  const board = placeBoard(parameters, measured, measureText, padding - probe.minY, padding);
  const drawn = boundsOf(placedPoints(board));
  return { ...board, width: evenCeil(drawn.maxX + padding), height: evenCeil(drawn.maxY + padding) };
}

const roundedHalf = (width, top, bottom, radius, roundTop) => {
  const r = radius;
  return roundTop
    ? `M0 ${bottom}V${top + r}Q0 ${top} ${r} ${top}H${width - r}Q${width} ${top} ${width} ${top + r}V${bottom}Z`
    : `M0 ${top}H${width}V${bottom - r}Q${width} ${bottom} ${width - r} ${bottom}H${r}Q0 ${bottom} 0 ${bottom - r}Z`;
};

// One flap tile at the origin: a lit upper half and a lower half parted at the hinge, the upper flap's shade on the
// lower, a highlight along the top edge and the hinge pins at both sides.
function FlapTile({ width, height, upper, lower, pin, shade, highlight }) {
  const middle = height / 2, gap = TILE.hinge / 2;
  return <g>
    <path d={roundedHalf(width, 0, roundCoordinate(middle - gap), TILE.radius, true)} fill={upper} />
    <path d={roundedHalf(width, roundCoordinate(middle + gap), height, TILE.radius, false)} fill={lower} />
    <rect x={0} y={roundCoordinate(middle + gap)} width={width} height={TILE.hinge} fill={shade} />
    <rect x={TILE.radius} y={0} width={width - 2 * TILE.radius} height={1} fill={highlight} />
    <rect x={-TILE.pinReach} y={roundCoordinate(middle - TILE.pin / 2)} width={TILE.pinReach + 1} height={TILE.pin} rx={0.5} fill={pin} />
    <rect x={width - 1} y={roundCoordinate(middle - TILE.pin / 2)} width={TILE.pinReach + 1} height={TILE.pin} rx={0.5} fill={pin} />
  </g>;
}

function flapPaint(base, upper, ground, slate, light) {
  return { upper, lower: base, pin: mixHex(ground, slate, FLAP_PAINT.pin), shade: mixHex(base, ground, FLAP_PAINT.shade), highlight: mixHex(upper, light, FLAP_PAINT.highlight) };
}

function inkOn(fills) {
  const ink = fills.map(textOn).find((candidate) => fills.every((fill) => contrastRatio(candidate, fill) >= 4.5));
  if (!ink) throw new Error("No ink holds 4.5:1 contrast across a status flap");
  return ink;
}

export function DepartureBoardBody({ layout, options }) {
  const theme = useTheme(), dark = theme.mode === "dark";
  const slate = paletteColor("slate");
  const ground = dark ? theme.colors.soft : theme.colors.strong, light = dark ? theme.colors.strong : theme.colors.surface;
  const housingColor = mixHex(slate, theme.colors.surface, HOUSING.mix);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tileBase = mixHex(ground, slate, FLAP_PAINT.tile);
  const charPaint = flapPaint(tileBase, mixHex(ground, slate, FLAP_PAINT.upper), ground, slate, light);
  const charInk = inkOn([charPaint.upper, charPaint.lower]);
  const tones = { onTime: STATUS_TONES.positive, boarding: theme.colors.accent, departed: STATUS_TONES.neutral, delayed: STATUS_TONES.warning, cancelled: STATUS_TONES.negative };
  const used = [...new Set(layout.rows.map((row) => row.status))];
  const statusPaint = Object.fromEntries(used.map((status) => {
    const flap = flapPaint(mixHex(tones[status], ground, FLAP_PAINT.tone), mixHex(tones[status], ground, FLAP_PAINT.toneUpper), ground, slate, light);
    return [status, { ...flap, ink: inkOn([flap.upper, flap.lower]) }];
  }));
  const headingInk = inkOn([housingColor]);
  const ids = {
    char: scopedId("split-flap", [layout.tileWidth, layout.tileHeight, ...Object.values(charPaint)]),
    ...Object.fromEntries(used.map((status) => [status, scopedId("split-flap-status", [status, layout.flapWidth, layout.tileHeight, ...Object.values(statusPaint[status]).slice(0, 5)])])),
  };
  const { clock } = layout;
  return <g>
    <defs>
      <g id={ids.char}><FlapTile width={layout.tileWidth} height={layout.tileHeight} {...charPaint} /></g>
      {used.map((status) => <g key={status} id={ids[status]}><FlapTile width={layout.flapWidth} height={layout.tileHeight} {...statusPaint[status]} /></g>)}
    </defs>
    <StyleSolid faces={layout.housing} color={housingColor} treatment={paint} />
    {clock && <g>
      <StyleSolid faces={clock.stem} color={housingColor} treatment={paint} />
      <StyleSolid faces={clock.disc} color={housingColor} treatment={paint} />
      <circle cx={clock.cx} cy={clock.cy} r={clock.dial} fill={theme.colors.surface} />
      {clock.ticks.map((tick, index) => <Connector key={index} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} color={tick.quarter ? theme.colors.strong : theme.colors.muted} lineWidth={tick.quarter ? 2 : 1.5} cap="round" />)}
      {clock.hands.map((hand, index) => <polygon key={index} points={hand.map((point) => point.join(",")).join(" ")} fill={theme.colors.strong} strokeLinejoin="round" stroke={theme.colors.strong} strokeWidth={0.5} />)}
      <circle cx={clock.cx} cy={clock.cy} r={CLOCK.cap} fill={theme.colors.accent} />
      <Pill pill={clock.pill} x={clock.pillAt.x} y={clock.pillAt.y} color={slate} />
    </g>}
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading.heading} x={heading.x} y={heading.y} textColor={headingInk} />)}
    {layout.rows.map((row, rowIndex) => <g key={rowIndex}>
      {row.windows.map((window, index) => <rect key={index} x={window.x} y={window.y} width={window.width} height={window.height} rx={WINDOW.radius} fill={ground} />)}
      {row.tiles.map((tile, index) => <use key={index} href={`#${tile.kind === "status" ? ids[row.status] : ids.char}`} x={tile.x} y={tile.y} />)}
      {row.tiles.filter((tile) => tile.text).map((tile, index) => (
        <TextLines key={index} textLines={tile.text} x={tile.textX} y={tile.y + TILE.padY} anchor="middle" textColor={tile.kind === "status" ? statusPaint[row.status].ink : charInk} />
      ))}
    </g>)}
  </g>;
}
