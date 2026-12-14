import React from "react";
import {
  Connector, Marker, Pill, StyleCard, Surface, TYPE_SCALE, TextLines, cardShadowReach, evenCeil, itemColors, markerExtent, measureLines,
  measureMarkerLabel, measurePill, pointOnCircle, roundCoordinate, styleGeometry, styleShapeFills, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Each entry is an lg marker holding its number. A moved entry adds an arrow pointing along its radius, toward the center
// when it moved in and away from it when it moved out: it starts gap past the marker and runs length, ending in head.
const BLIP = Object.freeze({ size: "lg", arrow: Object.freeze({ gap: 2, length: 9, lineWidth: 2, head: Object.freeze({ length: 7, halfWidth: 5 }) }) });
// The quiet boundary between rings, the gaps cut along the two quadrant axes, the ring-name pills' size, the step every
// band widens by until its cells fit, and the radius past which the contract's limits have been broken.
const RADAR = Object.freeze({ edge: 1.5, axisWidth: 3, pillSize: "sm", bandStep: 2, maxRadius: 600 });
// The keyed lists beside each quadrant: the widths their headings and labels wrap at, and the gaps between rows and groups.
const LIST = Object.freeze({ titleWidth: 190, labelWidth: 160, wordCap: 240, rowGap: 4, groupGap: 10, headerGap: 8, numberGap: 8 });
// The change key under the radar: the space between a mark and its caption, and between entries and rows.
const KEY = Object.freeze({ markGap: 6, itemGap: 18, rowGap: 6 });

export const CHANGE_KINDS = Object.freeze(["new", "moved-in", "moved-out"]);
// The key's kinds in order: an entry without a change kind is drawn as unchanged.
export const KEY_KINDS = Object.freeze(["unchanged", ...CHANGE_KINDS]);
const MOVED_KINDS = Object.freeze(["moved-in", "moved-out"]);

// Quadrants are supplied upper-left, upper-right, lower-left, lower-right. Each maps an angle measured from its
// horizontal axis (0°) to its vertical axis (90°) onto the compass angle pointOnCircle takes (0° at the top, clockwise).
const QUADRANT_COMPASS = Object.freeze([
  (angle) => 270 + angle,
  (angle) => 90 - angle,
  (angle) => 270 - angle,
  (angle) => 90 + angle,
]);
const DEGREES = 180 / Math.PI;

// How many entries fit along one arc between the two axes, and the angular span they spread over.
function rowCapacity(radius, { pitch, horizontalClear, verticalClear }) {
  if (horizontalClear >= radius || verticalClear >= radius) return { capacity: 0 };
  const low = Math.asin(horizontalClear / radius), high = Math.acos(verticalClear / radius);
  if (high <= low) return { capacity: 0 };
  const capacity = pitch >= 2 * radius ? 1 : Math.max(1, Math.floor((high - low) / (2 * Math.asin(pitch / (2 * radius)))));
  return { capacity, low, high };
}

// The arc radii k rows of entries take in a band: the inner disc packs them inward from its rim, leaving the crowded center
// empty; a ring spreads them evenly between its clear edges. Null when k rows do not fit.
function rowRadii(rows, inner, outer, { rowPitch, edgeClear }) {
  const high = outer - edgeClear;
  const low = inner === 0 ? high - (rows - 1) * rowPitch : inner + edgeClear;
  if (low < (inner === 0 ? 0 : inner + edgeClear) || high - low < (rows - 1) * rowPitch || high < low) return null;
  if (rows === 1) return [inner === 0 ? high : (low + high) / 2];
  return Array.from({ length: rows }, (_, row) => high - ((high - low) * row) / (rows - 1));
}

// Spreads a cell's entries over the fewest arcs of its band that hold them, filling the emptiest arc first and the outer
// one on a tie, then centers each arc's entries in its clear angular span. Null when no arc count holds them.
function placeCell(entries, inner, outer, clearance) {
  if (!entries.length) return [];
  for (let rows = 1; (rows - 1) * clearance.rowPitch <= outer - inner; rows++) {
    const radii = rowRadii(rows, inner, outer, clearance);
    if (!radii) continue;
    const arcs = radii.map((radius) => ({ radius, ...rowCapacity(radius, clearance), members: [] }));
    if (arcs.reduce((sum, arc) => sum + arc.capacity, 0) < entries.length) continue;
    for (const entry of entries) {
      const open = arcs.filter((arc) => arc.members.length < arc.capacity);
      const arc = open.reduce((best, candidate) => (candidate.members.length / candidate.capacity < best.members.length / best.capacity ? candidate : best));
      arc.members.push(entry);
    }
    return arcs.flatMap((arc) => arc.members.map((entry, index) => ({
      entry, radius: arc.radius, angle: (arc.low + ((arc.high - arc.low) * (index + 0.5)) / arc.members.length) * DEGREES,
    })));
  }
  return null;
}

// Widens each band in turn, from the inner disc outward, from the room its ring-name pill needs until all four of its
// cells hold their entries.
function fitBands(cells, pills, clearance) {
  const bands = [];
  let inner = 0;
  for (const [index, quadrantCells] of cells.entries()) {
    let outer = inner + evenCeil(pills[index].width + clearance.blipGap);
    let placed = quadrantCells.map((cell) => placeCell(cell, inner, outer, clearance));
    while (placed.includes(null)) {
      outer += RADAR.bandStep;
      if (outer > RADAR.maxRadius) throw new Error("The radar's rings outgrew the entry limits the contract allows");
      placed = quadrantCells.map((cell) => placeCell(cell, inner, outer, clearance));
    }
    bands.push({ inner, outer, pill: pills[index], placed });
    inner = outer;
  }
  return bands;
}

function measureList(quadrant, groups, { measureText, style, treatment, numberWidth, shadow }) {
  const labelWidth = LIST.labelWidth * treatment.textScale, wordCap = LIST.wordCap * treatment.textScale;
  const dot = markerExtent("sm", "solid") * 2;
  const title = wrapLines(quadrant, { style: style.title, maxWidth: LIST.titleWidth * treatment.textScale, wordCap, measureText });
  const headerHeight = Math.max(title.height, dot);
  let y = headerHeight, width = dot + LIST.numberGap + title.width;
  const placed = groups.map((group, groupIndex) => {
    y += groupIndex ? LIST.groupGap : LIST.headerGap;
    const eyebrow = wrapEyebrow(group.ring, { maxWidth: numberWidth + LIST.numberGap + labelWidth, measureText });
    const eyebrowY = y;
    y += eyebrow.height + LIST.rowGap;
    const rows = group.entries.map((entry, rowIndex) => {
      if (rowIndex) y += LIST.rowGap;
      const number = measureLines([String(entry.number)], { style: TYPE_SCALE.smallStrong, measureText });
      const label = wrapLines(entry.label, { style: TYPE_SCALE.small, maxWidth: labelWidth, wordCap, measureText });
      const row = { number, label, y };
      width = Math.max(width, numberWidth + LIST.numberGap + label.width);
      y += Math.max(number.height, label.height);
      return row;
    });
    width = Math.max(width, eyebrow.width);
    return { eyebrow, eyebrowY, rows };
  });
  return {
    title, dot, headerHeight, groups: placed,
    width: evenCeil(width + treatment.padding * 2 + shadow), height: evenCeil(y + treatment.padding * 2 + shadow),
  };
}

// Packs the key's marks into rows no wider than maxWidth, in KEY_KINDS order. Every mark reserves an arrow on both sides.
function measureKey(kinds, { measureText, maxWidth, reach }) {
  const rowHeight = reach * 2;
  const items = [];
  let x = 0, y = 0, width = 0;
  for (const { kind, name } of kinds) {
    const caption = wrapLines(name, { style: TYPE_SCALE.small, maxWidth, measureText });
    const itemWidth = reach * 2 + KEY.markGap + caption.width;
    if (x && x + itemWidth > maxWidth) {
      x = 0;
      y += Math.max(rowHeight, ...items.filter((item) => item.y === y).map((item) => item.caption.height)) + KEY.rowGap;
    }
    items.push({ kind, caption, x, y });
    width = Math.max(width, x + itemWidth);
    x += itemWidth + KEY.itemGap;
  }
  const lastRow = items.filter((item) => item.y === y);
  return { items, rowHeight, width, height: y + Math.max(rowHeight, ...lastRow.map((item) => item.caption.height)) };
}

export function layoutRadar({ quadrants, rings, entries, kinds }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const order = entries.map((entry, index) => ({ ...entry, quadrantIndex: quadrants.indexOf(entry.quadrant), index }))
    .sort((a, b) => a.quadrantIndex - b.quadrantIndex || a.ring - b.ring || a.index - b.index)
    .map((entry, position) => ({ ...entry, number: position + 1 }));
  const blipGap = treatment.gap / 2;
  const marker = markerExtent(BLIP.size, "solid");
  const moved = order.some((entry) => MOVED_KINDS.includes(entry.kind));
  const reach = moved ? marker + BLIP.arrow.gap + BLIP.arrow.length : marker;
  const pills = rings.map((ring) => measurePill(ring, { size: RADAR.pillSize, measureText }));
  const clearance = {
    blipGap,
    pitch: 2 * marker + blipGap,
    rowPitch: 2 * reach + blipGap,
    edgeClear: reach + blipGap / 2,
    horizontalClear: Math.max(...pills.map((pill) => pill.height)) / 2 + blipGap / 2 + marker,
    verticalClear: RADAR.axisWidth / 2 + blipGap / 2 + marker,
  };
  const cells = rings.map((_, ring) => quadrants.map((_, quadrant) => order.filter((entry) => entry.quadrantIndex === quadrant && entry.ring === ring)));
  const bands = fitBands(cells, pills, clearance);
  const radius = bands.at(-1).outer;

  const numberWidth = Math.max(...order.map((entry) => measureText(String(entry.number), TYPE_SCALE.smallStrong)));
  const lists = quadrants.map((quadrant, quadrantIndex) => {
    const groups = rings.map((ring, ringIndex) => ({ ring, entries: order.filter((entry) => entry.quadrantIndex === quadrantIndex && entry.ring === ringIndex) }))
      .filter((group) => group.entries.length);
    return measureList(quadrant, groups, { measureText, style, treatment, numberWidth, shadow });
  });
  const shown = KEY_KINDS.filter((kind) => order.some((entry) => (entry.kind ?? "unchanged") === kind));
  const keyKinds = kinds ? shown.map((kind) => kinds.find((record) => record.kind === kind)) : [];
  const key = keyKinds.length ? measureKey(keyKinds, { measureText, maxWidth: radius * 2 - treatment.padding * 2, reach }) : null;

  const gap = treatment.gap;
  const leftWidth = Math.max(lists[0].width, lists[2].width), rightWidth = Math.max(lists[1].width, lists[3].width);
  const keyBox = key && { width: key.width + treatment.padding * 2, height: key.height + treatment.padding * 2 };
  const radarWidth = evenCeil(Math.max(radius * 2, keyBox?.width ?? 0));
  const radarHeight = radius * 2 + (keyBox ? gap + keyBox.height : 0);
  const height = evenCeil(Math.max(radarHeight, lists[0].height + gap + lists[2].height, lists[1].height + gap + lists[3].height));
  const radarX = leftWidth + gap, radarTop = (height - radarHeight) / 2;
  const cx = roundCoordinate(radarX + radarWidth / 2), cy = roundCoordinate(radarTop + radius);
  const rightX = radarX + radarWidth + gap;
  const listBoxes = [
    { x: 0, y: 0, width: leftWidth },
    { x: rightX, y: 0, width: rightWidth },
    { x: 0, y: height - lists[2].height, width: leftWidth },
    { x: rightX, y: height - lists[3].height, width: rightWidth },
  ].map((box, index) => ({ ...lists[index], ...box }));

  return {
    width: evenCeil(rightX + rightWidth), height, cx, cy, radius, treatment, numberWidth, marker,
    bands: bands.map(({ inner, outer, pill }) => ({ inner, outer, pill })),
    blips: bands.flatMap((band) => band.placed.flatMap((cell, quadrant) => cell.map((blip) => {
      const compass = QUADRANT_COMPASS[quadrant](blip.angle);
      const [x, y] = pointOnCircle({ cx, cy, radius: blip.radius, angle: compass });
      return { ...blip, quadrant, compass, x, y, label: measureMarkerLabel(String(blip.entry.number), { size: BLIP.size, measureText }) };
    }))),
    lists: listBoxes,
    key: key && { ...key, ...keyBox, x: roundCoordinate(cx - keyBox.width / 2), y: roundCoordinate(cy + radius + gap), padding: treatment.padding, reach },
  };
}

// A moved entry's arrow along the compass bearing from the marker's center: inward for moved-in, outward for moved-out.
function MoveArrow({ x, y, compass, kind, marker, color }) {
  const { gap, length, lineWidth, head } = BLIP.arrow;
  const bearing = kind === "moved-in" ? compass + 180 : compass;
  const [x1, y1] = pointOnCircle({ cx: x, cy: y, radius: marker + gap, angle: bearing });
  const [x2, y2] = pointOnCircle({ cx: x, cy: y, radius: marker + gap + length, angle: bearing });
  return <Connector x1={x1} y1={y1} x2={x2} y2={y2} head={head} color={color} lineWidth={lineWidth} />;
}

function Blip({ x, y, compass, kind, marker, color, label, backdrop }) {
  return <g>
    <Marker x={x} y={y} size={BLIP.size} kind={kind === "new" ? "ring" : "solid"} color={color} label={label} backdrop={backdrop} />
    {MOVED_KINDS.includes(kind) ? <MoveArrow x={x} y={y} compass={compass} kind={kind} marker={marker} color={color} /> : null}
  </g>;
}

function QuadrantListContent({ list, color, numberWidth, treatment }) {
  const { colors } = useTheme();
  const { x, y, title, dot, headerHeight, groups } = list;
  const left = x + treatment.padding, top = y + treatment.padding;
  const numberRight = left + numberWidth;
  return <g>
    <Marker x={left + dot / 2} y={top + headerHeight / 2} size="sm" kind="solid" color={color} />
    <TextLines textLines={title} x={left + dot + LIST.numberGap} y={top + (headerHeight - title.height) / 2} textColor={colors.strong} />
    {groups.map((group, groupIndex) => <g key={groupIndex}>
      <TextLines textLines={group.eyebrow} x={left} y={top + group.eyebrowY} textColor={colors.muted} />
      {group.rows.map((row, rowIndex) => <g key={rowIndex}>
        <TextLines textLines={row.number} x={numberRight} y={top + row.y} anchor="end" textColor={colors.strong} />
        <TextLines textLines={row.label} x={numberRight + LIST.numberGap} y={top + row.y} />
      </g>)}
    </g>)}
  </g>;
}

function ChangeKey({ keyLayout, marker }) {
  const { colors } = useTheme();
  const { x, y, width, height, padding, items, rowHeight, reach } = keyLayout;
  return <g>
    <Surface x={x} y={y} width={width} height={height} fill={colors.soft} border={false} />
    {items.map((item) => {
      const markX = x + padding + item.x + reach, markY = y + padding + item.y + rowHeight / 2;
      return <g key={item.kind}>
        <Marker x={markX} y={markY} size={BLIP.size} kind={item.kind === "new" ? "ring" : "solid"} color={colors.muted} backdrop={colors.soft} />
        {MOVED_KINDS.includes(item.kind) ? <MoveArrow x={markX} y={markY} compass={90} kind={item.kind} marker={marker} color={colors.muted} /> : null}
        <TextLines textLines={item.caption} x={markX + reach + KEY.markGap} y={markY - item.caption.height / 2} />
      </g>;
    })}
  </g>;
}

export function RadarBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const { cx, cy, radius, bands, blips, lists, key, treatment, marker } = layout;
  const quadrantColors = itemColors(4, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const fills = styleShapeFills(bands.map(() => colors.rule), theme, {});
  return <g>
    {bands.map((_, index) => index).reverse().map((index) => (
      <Surface key={index} x={cx - bands[index].outer} y={cy - bands[index].outer} width={bands[index].outer * 2} height={bands[index].outer * 2} radius="full" fill={fills[index]} borderWidth={RADAR.edge} />
    ))}
    <Connector x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} color={colors.surface} lineWidth={RADAR.axisWidth} />
    <Connector x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} color={colors.surface} lineWidth={RADAR.axisWidth} />
    {bands.map((band, index) => (
      <Pill key={index} pill={band.pill} x={cx + (band.inner + band.outer) / 2 - band.pill.width / 2} y={cy - band.pill.height / 2} variant="outline" color={colors.muted} backdrop={fills[index]} />
    ))}
    {blips.map((blip) => (
      <Blip key={blip.entry.number} x={blip.x} y={blip.y} compass={blip.compass} kind={blip.entry.kind} marker={marker} color={quadrantColors[blip.quadrant]} label={blip.label} backdrop={fills[blip.entry.ring]} />
    ))}
    {lists.map((list, index) => (
      <StyleCard key={index} x={list.x} y={list.y} width={list.width} height={list.height} color={quadrantColors[index]} treatment={treatment}>
        <QuadrantListContent list={list} color={quadrantColors[index]} numberWidth={layout.numberWidth} treatment={treatment} />
      </StyleCard>
    ))}
    {key ? <ChangeKey keyLayout={key} marker={marker} /> : null}
  </g>;
}
