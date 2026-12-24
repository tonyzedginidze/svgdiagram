import React from "react";
import {
  englishLabels,
  STATUS_TONES,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentTint,
  boxFaces,
  contactShadow,
  countShareText,
  evenCeil,
  flowRows,
  isometricPaintOrder,
  mixHex,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Lanes are seen front-on from slightly right and above: one clock minute runs SCALE.minute pixels to the right, a
// depth unit recedes RECEDE.x pixels right and RECEDE.y pixels up, and height rises straight up the page, so every
// lane shares one horizontal clock and an hour gridline recedes from the front edge where its label stands.
const SCALE = Object.freeze({ minute: 0.95 });
const RECEDE = Object.freeze({ x: 0.3, y: 0.5 });
// A lane plate: depth units front to back, thickness pixels, and the clock minutes it runs past the axis at each end.
const PLATE = Object.freeze({ depth: 48, thickness: 8, margin: 14 });
// A parcel: its footprint in clock minutes and depth units, its height, its tape's width in minutes, and the depth rows
// it may stand in, preferred first. Parcels in one row stand at least ARRIVAL_SPACING minutes apart.
const PARCEL = Object.freeze({ minutes: 14, depth: 12, height: 13, tape: 2.4, rows: [24, 10, 38], contactSpread: 1.2, pastel: 0.2, tapeShade: 0.3 });
export const ARRIVAL_SPACING = 16;
// The glass slot of a promised window: inset from the plate's back and front edges, its height, and its pane opacities
// (back panes, front panes and top) and edge opacities (rear and front).
const SLOT = Object.freeze({ inset: 2, height: 22, panes: { back: 0.06, front: 0.1, side: 0.16, top: 0.05 }, edges: { rear: 0.3, front: 0.7 } });
// Columns and gaps: the lane name's wrap width, the width one-line labels never reach, gaps either side of the plates, between lanes, and around the axis and key.
const COLUMN = Object.freeze({ name: 132, gap: 16, laneGap: 12, axisGap: 6, keyGap: 14, statGap: 2, oneLine: 320 });
// The key: glyph sizes in pixels, the gap from glyph to text and between entries.
const KEY = Object.freeze({ parcel: [11, 10, 10], slot: [18, 12, 11], glyphGap: 6, entryGap: 18, rowGap: 6 });

const STATUS = Object.freeze([
  { kind: "early", label: "Early", tone: STATUS_TONES.warning },
  { kind: "inWindow", label: "In window", tone: STATUS_TONES.positive },
  { kind: "late", label: "Late", tone: STATUS_TONES.negative },
]);

export const clockMinute = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clockLabel = (minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

// The whole hours that hold every window and arrival.
export function clockSpan(routes) {
  const minutes = routes.flatMap((route) => [route.start, route.end, ...route.arrivals].map(clockMinute));
  return { start: Math.floor(Math.min(...minutes) / 60) * 60, end: Math.ceil(Math.max(...minutes) / 60) * 60 };
}

const arrivalKind = (minute, start, end) => (minute < start ? "early" : minute > end ? "late" : "inWindow");

// Each arrival in time order takes the first preferred row whose previous parcel stands at least ARRIVAL_SPACING
// minutes earlier; validation guarantees no more than three arrivals within that spacing, so a row is always free.
function arrivalRows(minutes) {
  const last = PARCEL.rows.map(() => -Infinity);
  return minutes.map((minute, index) => ({ minute, index })).sort((a, b) => a.minute - b.minute || a.index - b.index).map(({ minute, index }) => {
    const row = last.findIndex((previous) => minute - previous >= ARRIVAL_SPACING);
    if (row < 0) throw new Error("Arrival spacing must be validated before layout");
    last[row] = minute;
    return { minute, index, row: PARCEL.rows[row] };
  });
}

const obliqueProjection = ({ x, y, origin = 0, minute = SCALE.minute }) => ([u, v, z]) => [
  roundCoordinate(x + (u - origin) * minute - v * RECEDE.x),
  roundCoordinate(y + v * RECEDE.y - z),
];

function glassSlot(project, [u0, u1], [v0, v1], height) {
  const c = (u, v, z) => project([u, v, z]);
  return {
    floor: [c(u0, v0, 0), c(u1, v0, 0), c(u1, v1, 0), c(u0, v1, 0)],
    back: [c(u0, v0, 0), c(u1, v0, 0), c(u1, v0, height), c(u0, v0, height)],
    left: [c(u0, v0, 0), c(u0, v1, 0), c(u0, v1, height), c(u0, v0, height)],
    front: [c(u0, v1, 0), c(u1, v1, 0), c(u1, v1, height), c(u0, v1, height)],
    right: [c(u1, v0, 0), c(u1, v1, 0), c(u1, v1, height), c(u1, v0, height)],
    top: [c(u0, v0, height), c(u1, v0, height), c(u1, v1, height), c(u0, v1, height)],
    rearEdges: [[c(u1, v0, 0), c(u0, v0, 0), c(u0, v1, 0)], [c(u0, v0, 0), c(u0, v0, height)]],
    frontEdges: [
      [c(u0, v1, 0), c(u1, v1, 0), c(u1, v0, 0), c(u1, v0, height), c(u0, v0, height), c(u0, v1, height), c(u0, v1, 0)],
      [c(u0, v1, height), c(u1, v1, height), c(u1, v0, height)],
      [c(u1, v1, 0), c(u1, v1, height)],
    ],
  };
}

function parcel(project, at, size) {
  const [u, v] = at, [du, dv, dz] = size, middle = u + du / 2, half = (PARCEL.tape * du) / PARCEL.minutes / 2;
  return {
    box: { at: [u, v, 0], size: [du, dv, dz] },
    faces: boxFaces(project, [u, v, 0], [du, dv, dz]),
    tape: {
      top: [[middle - half, v, dz], [middle + half, v, dz], [middle + half, v + dv, dz], [middle - half, v + dv, dz]].map(project),
      front: [[middle - half, v + dv, 0], [middle + half, v + dv, 0], [middle + half, v + dv, dz], [middle - half, v + dv, dz]].map(project),
    },
  };
}

export function layoutWindowSlotLanes({ routes }, measureText, options, localize = englishLabels) {
  const text = styleText(options), geometry = styleGeometry(options), pad = geometry.padding;
  const wrap = (content, style, maxWidth) => wrapLines(content, { style, maxWidth, wordCap: Infinity, measureText });
  const axis = clockSpan(routes);
  const lanes = routes.map((route) => {
    const start = clockMinute(route.start), end = clockMinute(route.end);
    const arrivals = arrivalRows(route.arrivals.map(clockMinute)).map((arrival) => ({ ...arrival, kind: arrivalKind(arrival.minute, start, end) }));
    const counts = Object.fromEntries(STATUS.map(({ kind }) => [kind, arrivals.filter((arrival) => arrival.kind === kind).length]));
    return {
      start, end, arrivals, counts,
      name: wrap(route.name, text.title, COLUMN.name * geometry.textScale),
      window: wrap(localize("Window {0}–{1}", [route.start, route.end]), TYPE_SCALE.small, COLUMN.name * geometry.textScale),
      share: wrap(countShareText(counts.inWindow, arrivals.length, localize.language), text.title, COLUMN.oneLine),
      count: wrap(localize("{0} of {1} in window", [counts.inWindow, arrivals.length]), TYPE_SCALE.small, COLUMN.oneLine),
      misses: wrap(localize("{0} early · {1} late", [counts.early, counts.late]), TYPE_SCALE.small, COLUMN.oneLine),
    };
  });
  const inWindow = lanes.reduce((sum, lane) => sum + lane.counts.inWindow, 0), arrivalCount = lanes.reduce((sum, lane) => sum + lane.arrivals.length, 0);
  const totalShare = wrap(countShareText(inWindow, arrivalCount, localize.language), text.title, COLUMN.oneLine);
  const totalCount = wrap(localize("{0} of {1} overall", [inWindow, arrivalCount]), TYPE_SCALE.small, COLUMN.oneLine);

  const ticks = [60, 120, 180].map((step) => {
    const minutes = Array.from({ length: Math.floor((axis.end - axis.start) / step) + 1 }, (_, index) => axis.start + index * step);
    return { step, labels: minutes.map((minute) => ({ minute, textLines: wrap(clockLabel(minute), TYPE_SCALE.small, COLUMN.oneLine) })) };
  }).find(({ step, labels }) => Math.max(...labels.map((label) => label.textLines.width)) + COLUMN.gap / 2 <= step * SCALE.minute);

  const labelWidth = Math.max(...lanes.flatMap((lane) => [lane.name.width, lane.window.width]));
  const plateLeft = pad + labelWidth + COLUMN.gap;
  const originX = roundCoordinate(plateLeft + PLATE.margin * SCALE.minute + PLATE.depth * RECEDE.x);
  const plateU = [axis.start - PLATE.margin, axis.end + PLATE.margin];
  const plateRight = roundCoordinate(originX + (plateU[1] - axis.start) * SCALE.minute);
  const statX = plateRight + COLUMN.gap;
  const rise = SLOT.height - SLOT.inset * RECEDE.y, plateDrop = PLATE.depth * RECEDE.y + PLATE.thickness;
  const solidHeight = rise + plateDrop;

  let y = pad;
  const placed = lanes.map((lane) => {
    const labelHeight = lane.name.height + lane.window.height;
    const statHeight = lane.share.height + COLUMN.statGap + lane.count.height + lane.misses.height;
    const height = Math.max(solidHeight, labelHeight, statHeight);
    const top = y, middle = top + height / 2;
    y += height + COLUMN.laneGap;
    const originY = roundCoordinate(middle - solidHeight / 2 + rise);
    const project = obliqueProjection({ x: originX, y: originY, origin: axis.start });
    const parcels = lane.arrivals.map((arrival) => ({
      ...arrival,
      ...parcel(project, [arrival.minute - PARCEL.minutes / 2, arrival.row - PARCEL.depth / 2], [PARCEL.minutes, PARCEL.depth, PARCEL.height]),
      shadow: contactShadow(project, [[arrival.minute - PARCEL.minutes / 2, arrival.row - PARCEL.depth / 2], [arrival.minute + PARCEL.minutes / 2, arrival.row - PARCEL.depth / 2], [arrival.minute + PARCEL.minutes / 2, arrival.row + PARCEL.depth / 2], [arrival.minute - PARCEL.minutes / 2, arrival.row + PARCEL.depth / 2]], 0, PARCEL.contactSpread),
    }));
    const order = (list) => isometricPaintOrder(list.map((item) => item.box)).map((box) => list.find((item) => item.box === box));
    const labelTop = roundCoordinate(middle - labelHeight / 2), statTop = roundCoordinate(middle - statHeight / 2);
    return {
      plate: boxFaces(project, [plateU[0], 0, -PLATE.thickness], [plateU[1] - plateU[0], PLATE.depth, PLATE.thickness]),
      grid: ticks.labels.map(({ minute }) => [project([minute, 0, 0]), project([minute, PLATE.depth, 0])]),
      slot: glassSlot(project, [lane.start, lane.end], [SLOT.inset, PLATE.depth - SLOT.inset], SLOT.height),
      shadows: parcels.map((item) => item.shadow),
      behind: order(parcels.filter((item) => item.kind !== "late")),
      ahead: order(parcels.filter((item) => item.kind === "late")),
      name: { textLines: lane.name, x: pad, y: labelTop },
      window: { textLines: lane.window, x: pad, y: labelTop + lane.name.height },
      share: { textLines: lane.share, x: statX, y: statTop },
      count: { textLines: lane.count, x: statX, y: statTop + lane.share.height + COLUMN.statGap },
      misses: { textLines: lane.misses, x: statX, y: statTop + lane.share.height + COLUMN.statGap + lane.count.height },
      bottom: roundCoordinate(originY + plateDrop),
    };
  });

  const axisY = placed.at(-1).bottom + COLUMN.axisGap;
  const axisLabels = ticks.labels.map(({ minute, textLines }) => ({ textLines, x: roundCoordinate(originX + (minute - axis.start) * SCALE.minute - PLATE.depth * RECEDE.x), y: axisY }));
  const axisBottom = axisY + Math.max(...ticks.labels.map((label) => label.textLines.height));
  const total = { share: { textLines: totalShare, x: statX, y: axisY }, count: { textLines: totalCount, x: statX, y: axisY + totalShare.height + COLUMN.statGap } };

  const keyTexts = [...STATUS.map((status) => localize(status.label)), localize("Promised window, edges included")].map((label) => wrap(label, TYPE_SCALE.small, COLUMN.oneLine));
  const glyphHeight = Math.max(KEY.parcel[2] + KEY.parcel[1] * RECEDE.y, KEY.slot[2] + KEY.slot[1] * RECEDE.y);
  const rowHeight = Math.max(glyphHeight, ...keyTexts.map((entry) => entry.height));
  const glyphWidth = (size) => size[0] + size[1] * RECEDE.x;
  const keyEntries = keyTexts.map((textLines, index) => ({ index, textLines, width: glyphWidth(index < STATUS.length ? KEY.parcel : KEY.slot) + KEY.glyphGap + textLines.width }));
  const keyRows = flowRows(keyEntries, { maxWidth: plateRight - plateLeft, gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight });
  const keyTop = Math.max(axisBottom, total.count.y + totalCount.height) + COLUMN.keyGap;
  const key = keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => {
    const size = item.index < STATUS.length ? KEY.parcel : KEY.slot;
    const left = plateLeft + x, center = keyTop + line.y + rowHeight / 2;
    const project = obliqueProjection({ x: roundCoordinate(left + size[1] * RECEDE.x), y: roundCoordinate(center + (size[2] - size[1] * RECEDE.y) / 2), minute: 1 });
    return {
      kind: item.index < STATUS.length ? STATUS[item.index].kind : "window",
      glyph: item.index < STATUS.length ? parcel(project, [0, 0], size) : glassSlot(project, [0, size[0]], [0, size[1]], size[2]),
      textLines: item.textLines,
      x: roundCoordinate(left + glyphWidth(size) + KEY.glyphGap),
      y: roundCoordinate(center - item.textLines.height / 2),
    };
  }));
  const keyBottom = keyTop + keyRows.height;

  const right = Math.max(plateRight, ...placed.flatMap((lane) => [lane.share, lane.count, lane.misses].map((part) => part.x + part.textLines.width)), total.share.x + totalShare.width, total.count.x + totalCount.width, plateLeft + keyRows.width, ...axisLabels.map((label) => label.x + label.textLines.width / 2));
  return {
    width: evenCeil(right + pad),
    height: evenCeil(keyBottom + pad),
    lanes: placed,
    axisLabels,
    total,
    key,
  };
}

const points = (list) => list.map((point) => point.join(",")).join(" ");

function Parcel({ item, color, paint, tape }) {
  return <g>
    <StyleSolid faces={item.faces} color={color} treatment={paint} />
    <polygon points={points(item.tape.top)} fill={mixHex(tape, color, 0.35)} />
    <polygon points={points(item.tape.front)} fill={tape} />
  </g>;
}

function GlassBack({ slot, glass }) {
  const theme = useTheme();
  return <g>
    <polygon points={points(slot.floor)} fill={accentTint(glass, theme)} />
    <polygon points={points(slot.back)} fill={glass} fillOpacity={SLOT.panes.back} />
    <polygon points={points(slot.left)} fill={glass} fillOpacity={SLOT.panes.back} />
    {slot.rearEdges.map((edge, index) => <polyline key={index} points={points(edge)} fill="none" stroke={glass} strokeOpacity={SLOT.edges.rear} strokeWidth={1} strokeLinejoin="round" />)}
  </g>;
}

function GlassFront({ slot, glass }) {
  const { colors } = useTheme();
  return <g>
    <polygon points={points(slot.front)} fill={glass} fillOpacity={SLOT.panes.front} />
    <polygon points={points(slot.right)} fill={glass} fillOpacity={SLOT.panes.side} />
    <polygon points={points(slot.top)} fill={glass} fillOpacity={SLOT.panes.top} />
    <polyline points={points([slot.top[3], slot.top[2]])} fill="none" stroke={colors.surface} strokeOpacity={0.9} strokeWidth={1} transform="translate(0 1)" />
    {slot.frontEdges.map((edge, index) => <polyline key={index} points={points(edge)} fill="none" stroke={glass} strokeOpacity={SLOT.edges.front} strokeWidth={1} strokeLinejoin="round" />)}
  </g>;
}

export function WindowSlotLanesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const glass = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = Object.fromEntries(STATUS.map(({ kind, tone }) => [kind, { body: mixHex(tone, colors.surface, PARCEL.pastel), tape: mixHex(tone, colors.strong, PARCEL.tapeShade) }]));
  const parcelOf = (item, kind) => <Parcel item={item} color={tones[kind].body} tape={tones[kind].tape} paint={paint} />;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.lanes.map((lane, index) => <g key={index}>
      <StyleSolid faces={lane.plate} color={colors.edge} treatment={paint} />
      <GlassBack slot={lane.slot} glass={glass} />
      {lane.grid.map(([from, to], at) => <line key={at} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={colors.line} strokeWidth={1} />)}
      {lane.shadows.map((shadow, at) => <SolidShadow key={at} kind="contact" points={shadow} />)}
      {lane.behind.map((item, at) => <g key={at}>{parcelOf(item, item.kind)}</g>)}
      <GlassFront slot={lane.slot} glass={glass} />
      {lane.ahead.map((item, at) => <g key={at}>{parcelOf(item, item.kind)}</g>)}
      <TextLines textLines={lane.name.textLines} x={lane.name.x} y={lane.name.y} textColor={colors.strong} />
      <TextLines textLines={lane.window.textLines} x={lane.window.x} y={lane.window.y} textColor={colors.muted} />
      <TextLines textLines={lane.share.textLines} x={lane.share.x} y={lane.share.y} textColor={colors.strong} />
      <TextLines textLines={lane.count.textLines} x={lane.count.x} y={lane.count.y} />
      <TextLines textLines={lane.misses.textLines} x={lane.misses.x} y={lane.misses.y} textColor={colors.muted} />
    </g>)}
    {layout.axisLabels.map((label, index) => <TextLines key={index} textLines={label.textLines} x={label.x} y={label.y} anchor="middle" textColor={colors.muted} />)}
    <TextLines textLines={layout.total.share.textLines} x={layout.total.share.x} y={layout.total.share.y} textColor={colors.strong} />
    <TextLines textLines={layout.total.count.textLines} x={layout.total.count.x} y={layout.total.count.y} textColor={colors.muted} />
    {layout.key.map((entry, index) => <g key={index}>
      {entry.kind === "window"
        ? <g><GlassBack slot={entry.glyph} glass={glass} /><GlassFront slot={entry.glyph} glass={glass} /></g>
        : parcelOf(entry.glyph, entry.kind)}
      <TextLines textLines={entry.textLines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
