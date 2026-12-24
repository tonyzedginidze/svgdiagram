import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, calendarDay, contactShadow, evenCeil, measureLines, mixHex, roundCoordinate,
  scopedId, seriesColors, styleGeometry, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The time axis: its preferred and widest length in pixels; months share it by their number of days.
const AXIS = Object.freeze({ length: 700, maxLength: 1800 });
// One projection for every solid: depth (v) recedes up and to the right by slant pixels per unit, height (z) rises
// straight up, so the time axis keeps exact x positions on every front face.
const SLANT = 0.4;
// The largest event's sphere radius; every other radius follows from its value's share of the largest area. Spheres
// smaller than minimumRadius cannot be seen, and touching spheres keep gap apart.
const SPHERE = Object.freeze({ radius: 34, minimumRadius: 3.5, gap: 4 });
// The track the spheres rest on: its depth and thickness, and the two depth lanes a sphere rests in (front first; a
// sphere moves to the back lane only when it would touch a front neighbour).
const TRACK = Object.freeze({ depth: 110, thickness: 24, lanes: [28, 82], monthInset: 6 });
// The floor plate under the monthly columns, the columns' depth and v offset on it, their inset from the month seams,
// and the height of the largest monthly total.
const FLOOR = Object.freeze({ depth: 44, thickness: 8 });
const COLUMN = Object.freeze({ depth: 28, back: 8, inset: 9, height: 112, valueGap: 4 });
// Event labels: wrap width, gap to spheres, leaders and each other, the search step and how far above the track it
// goes, and how far a side-anchored label's edge sits past its leader.
const LABEL = Object.freeze({ maxWidth: 128, wordCap: Infinity, gap: 6, step: 6, rise: 230, overhang: 10, states: 40000 });
// Vertical rhythm between the track, the columns and the key; the key's swatch, gaps and the panel padding.
const SPACE = Object.freeze({ trackToColumns: 16, floorToKey: 18, keyRowGap: 8 });
const KEY = Object.freeze({ swatch: 12, textGap: 6, entryGap: 18 });
const PADDING = 24;

const point = ([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`;

export function sphereRadii(values) {
  const largest = Math.max(...values);
  return values.map((value) => SPHERE.radius * Math.sqrt(value / largest));
}

export const minimumSphereRadius = SPHERE.minimumRadius;

function projector(frontY) {
  return ([u, v, z]) => [u + v * SLANT, frontY - v * SLANT - z];
}

function boxSolid(project, [u, v, z], [du, dv, dz], withEnd) {
  const u1 = u + du, v1 = v + dv, z1 = z + dz;
  return {
    top: [[u, v, z1], [u1, v, z1], [u1, v1, z1], [u, v1, z1]].map(project),
    left: [[u, v, z], [u1, v, z], [u1, v, z1], [u, v, z1]].map(project),
    ...(withEnd && { right: [[u1, v, z], [u1, v1, z], [u1, v1, z1], [u1, v, z1]].map(project) }),
  };
}

function boxesTouch(a, b, gap) {
  return a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
}

function discTouchesBox(disc, box, gap) {
  const nearestX = Math.max(box.left, Math.min(disc.x, box.right)), nearestY = Math.max(box.top, Math.min(disc.y, box.bottom));
  return (nearestX - disc.x) ** 2 + (nearestY - disc.y) ** 2 < (disc.r + gap) ** 2;
}

// Whether the vertical leader at x from y1 up to y0 (y0 < y1) passes within gap of a disc.
function leaderTouchesDisc(x, y0, y1, disc, gap) {
  const reach = disc.r + gap, dx = Math.abs(x - disc.x);
  if (dx >= reach) return false;
  const half = Math.sqrt(reach ** 2 - dx ** 2);
  return disc.y - half < y1 && disc.y + half > y0;
}

function leaderTouchesBox(x, y0, y1, box, gap) {
  return x > box.left - gap && x < box.right + gap && y0 < box.bottom + gap && y1 > box.top - gap;
}

// Each sphere rests in the front lane unless it would touch a sphere already there; then it rests in the back lane.
// Spheres in different lanes must clear each other in depth as well.
function assignLanes(events) {
  const placed = [];
  const clear = (event, lane) => placed.every((other) => {
    const du = event.u - other.u, dv = TRACK.lanes[lane] - TRACK.lanes[other.lane];
    return Math.hypot(du, dv) >= event.r + other.r + SPHERE.gap;
  });
  for (const event of events) {
    const lane = [0, 1].find((candidate) => clear(event, candidate));
    if (lane === undefined) throw new TextFitError(`events[${event.index}] (${event.label}) is too close in time to neighbouring events for its sphere to rest on the track; use fewer events close together or a longer span of months`);
    placed.push({ ...event, lane });
  }
  return placed;
}

// Labels sit above their spheres on vertical leaders: centered, or with their left or right edge just past the leader.
// A depth-first search keeps every label clear of every sphere, label and leader, preferring the lowest position.
function placeLabels(spheres, blocks, ceiling) {
  const discs = spheres.map((sphere) => ({ x: sphere.center[0], y: sphere.center[1], r: sphere.r }));
  const candidates = spheres.map((sphere, index) => {
    const { width, height } = blocks[index], x = sphere.center[0], top = sphere.center[1] - sphere.r;
    const lefts = [x - width / 2, x - LABEL.overhang, x + LABEL.overhang - width];
    const options = [];
    for (let rise = 0; rise <= LABEL.rise; rise += LABEL.step) {
      const bottom = Math.min(top, ceiling) - LABEL.gap - rise;
      for (const left of lefts) {
        const box = { left, right: left + width, top: bottom - height, bottom };
        if (discs.some((disc) => discTouchesBox(disc, box, LABEL.gap))) continue;
        if (discs.some((disc, other) => other !== index && leaderTouchesDisc(x, bottom, top, disc, LABEL.gap / 2))) continue;
        options.push({ box, leader: { x, from: top, to: bottom } });
      }
    }
    return options;
  });
  const fits = (option, placed) => placed.every((other) => !boxesTouch(option.box, other.box, LABEL.gap)
    && !leaderTouchesBox(option.leader.x, option.leader.to, option.leader.from, other.box, LABEL.gap / 2)
    && !leaderTouchesBox(other.leader.x, other.leader.to, other.leader.from, option.box, LABEL.gap / 2));
  const stack = [{ index: 0, placed: [] }];
  let visited = 0;
  while (stack.length) {
    if (++visited > LABEL.states) break;
    const { index, placed } = stack.pop();
    if (index === spheres.length) return placed;
    const open = candidates[index].filter((option) => fits(option, placed));
    for (const option of open.reverse()) stack.push({ index: index + 1, placed: [...placed, option] });
  }
  throw new TextFitError("Event labels and leaders have no clear layout above the track; use fewer or shorter event labels, or spread the events over more months");
}

export function layoutEventSpheres({ groups, months, events, prefix, suffix, valueLabel, totalLabel }, measureText, localize = englishLabels) {
  const groupIndex = new Map(groups.map((group, index) => [group.name, index]));
  const monthDays = months.map((month) => calendarDay(month.start, "month start"));
  const end = (() => {
    const [year, month] = months.at(-1).start.split("-").map(Number);
    const next = month === 12 ? `${String(year + 1).padStart(4, "0")}-01-01` : `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-01`;
    return calendarDay(next, "month end");
  })();
  const spanDays = end - monthDays[0];
  const monthLabels = months.map((month) => measureLines([month.label], { style: TYPE_SCALE.smallStrong, measureText }));

  const values = events.map((event) => event.value);
  const monthTotals = months.map((month, monthIndex) => {
    const inMonth = events.filter((event) => event.date.slice(0, 7) === month.start.slice(0, 7));
    const byGroup = groups.map((group) => {
      const amounts = inMonth.filter((event) => event.group === group.name).map((event) => event.value);
      return amounts.length ? sumAmounts(amounts) : 0;
    });
    return { monthIndex, byGroup, total: inMonth.length ? sumAmounts(inMonth.map((event) => event.value)) : 0 };
  });
  const format = amountFormatter([...values, ...monthTotals.map((month) => month.total)], { prefix, suffix }, localize.language);

  // Reserve room on one shared time axis for both the month name and its formatted total.
  const totalTexts = monthTotals.map((month) => wrapLines(format(month.total), {
    style: TYPE_SCALE.smallStrong, maxWidth: 86, wordCap: Infinity, measureText,
  }));
  const needed = Math.max(...monthLabels.map((label, index) => {
    const days = (index + 1 < months.length ? monthDays[index + 1] : end) - monthDays[index];
    return ((Math.max(label.width, totalTexts[index].width) + TRACK.monthInset * 2) * spanDays) / days;
  }));
  if (needed > AXIS.maxLength) throw new TextFitError("Month labels are too wide for their months on the track; use shorter month labels or fewer months");
  const length = Math.max(AXIS.length, needed);
  const at = (day) => ((day - monthDays[0]) / spanDays) * length;
  const monthEdges = [...monthDays.map(at), length];

  const radii = sphereRadii(values);
  const laned = assignLanes(events.map((event, index) => ({ index, label: event.label, u: at(calendarDay(event.date, "event date")), r: radii[index] })));

  // Track first: its front top edge is y 0 until the body is shifted into place.
  const project = projector(0);
  const spheres = laned.map((sphere) => {
    const v = TRACK.lanes[sphere.lane];
    return { ...sphere, v, groupIndex: groupIndex.get(events[sphere.index].group), contact: project([sphere.u, v, 0]), center: project([sphere.u, v, sphere.r]) };
  });
  const blocks = events.map((event, index) => {
    const name = wrapLines(event.label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText });
    const amount = measureLines([format(event.value)], { style: TYPE_SCALE.small, measureText });
    return { index, name, amount, width: Math.max(name.width, amount.width), height: name.height + amount.height };
  });
  const trackBack = -TRACK.depth * SLANT;
  const labels = placeLabels(spheres, blocks, trackBack);

  const tiles = months.map((month, index) => ({
    index,
    faces: boxSolid(project, [monthEdges[index], 0, -TRACK.thickness], [monthEdges[index + 1] - monthEdges[index], TRACK.depth, TRACK.thickness], index === months.length - 1),
    label: monthLabels[index],
    labelX: (monthEdges[index] + monthEdges[index + 1]) / 2,
    labelY: (TRACK.thickness - monthLabels[index].height) / 2,
  }));

  // Monthly columns stand on a floor plate below the track, on the same time axis.
  const largestTotal = Math.max(...monthTotals.map((month) => month.total));
  const columnTop = COLUMN.height + (COLUMN.back + COLUMN.depth) * SLANT + COLUMN.valueGap + Math.max(...totalTexts.map((text) => text.height));
  const floorY = TRACK.thickness + SPACE.trackToColumns + columnTop;
  const floorProject = projector(floorY);
  const floor = months.map((month, index) => ({
    index,
    faces: boxSolid(floorProject, [monthEdges[index], 0, -FLOOR.thickness], [monthEdges[index + 1] - monthEdges[index], FLOOR.depth, FLOOR.thickness], index === months.length - 1),
  }));
  const columns = monthTotals.map((month, index) => {
    const u = monthEdges[index] + COLUMN.inset, width = monthEdges[index + 1] - monthEdges[index] - COLUMN.inset * 2;
    if (width < totalTexts[index].width * 0.5) throw new TextFitError("A month is too narrow for its column; use fewer months");
    let z = 0;
    const segments = month.byGroup.map((amount, groupIndex) => ({ amount, groupIndex })).filter((part) => part.amount > 0).map((part) => {
      const height = (part.amount / largestTotal) * COLUMN.height;
      const segment = { groupIndex: part.groupIndex, faces: boxSolid(floorProject, [u, COLUMN.back, z], [width, COLUMN.depth, height], true) };
      z += height;
      return segment;
    });
    const footprint = [[u, COLUMN.back], [u + width, COLUMN.back], [u + width, COLUMN.back + COLUMN.depth], [u, COLUMN.back + COLUMN.depth]];
    const top = floorY - (COLUMN.back + COLUMN.depth) * SLANT - z;
    return {
      index, segments,
      shadow: segments.length ? contactShadow(floorProject, footprint, 0, 2) : null,
      total: totalTexts[index],
      totalX: u + width / 2 + (COLUMN.back + COLUMN.depth / 2) * SLANT,
      totalY: top - COLUMN.valueGap - totalTexts[index].height,
    };
  });

  // The key: one sphere swatch per group, then what sphere area and column height show.
  const keyY = floorY + FLOOR.thickness + SPACE.floorToKey;
  const entries = groups.map((group) => measureLines([group.name], { style: TYPE_SCALE.smallStrong, measureText }));
  let cursor = 0;
  const keyEntries = entries.map((text, index) => {
    const entry = { index, x: cursor, text };
    cursor += KEY.swatch + KEY.textGap + text.width + KEY.entryGap;
    return entry;
  });
  const keyHeight = Math.max(...entries.map((text) => text.height));
  const legendWidth = Math.max(length, cursor - KEY.entryGap);
  const sizeNote = wrapLines(localize("Sphere area: {0}. Column height: {1}.", [valueLabel, totalLabel]), { style: TYPE_SCALE.small, maxWidth: legendWidth, measureText });
  const noteY = keyY + keyHeight + SPACE.keyRowGap;

  const extents = [
    ...spheres.flatMap((sphere) => [sphere.center[0] - sphere.r, sphere.center[0] + sphere.r]),
    ...labels.flatMap((label) => [label.box.left, label.box.right]),
    0, length + TRACK.depth * SLANT, legendWidth, sizeNote.width,
  ];
  const tops = [...labels.map((label) => label.box.top), ...spheres.map((sphere) => sphere.center[1] - sphere.r), trackBack];
  const left = Math.min(...extents), right = Math.max(...extents), top = Math.min(...tops);
  const originX = roundCoordinate(PADDING - left), originY = roundCoordinate(PADDING - top);
  const bottom = noteY + sizeNote.height;

  return {
    width: evenCeil(originX + right + PADDING),
    height: evenCeil(originY + bottom + PADDING),
    originX, originY, groupCount: groups.length,
    trackTop: tiles.map((tile) => tile.faces.top),
    tiles, floor, columns, spheres, blocks, labels,
    dateRules: spheres.map((sphere) => ({ from: project([sphere.u, 0, 0]), to: sphere.contact })),
    keyEntries, keyY, keyHeight, sizeNote, noteY,
  };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each event reads as a glossy sphere.
function sphereStops(tone, colors, ink) {
  return [[0, mixHex(tone, colors.surface, 0.68)], [0.42, mixHex(tone, colors.surface, 0.12)], [0.86, mixHex(tone, ink, 0.2)], [1, mixHex(tone, ink, 0.36)]];
}

function Sphere({ x, y, r, gradient, outline, shine }) {
  const hx = roundCoordinate(x - r * 0.36), hy = roundCoordinate(y - r * 0.42);
  return <g>
    <circle cx={roundCoordinate(x)} cy={roundCoordinate(y)} r={roundCoordinate(r)} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={hx} cy={hy} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)} transform={`rotate(-32 ${hx} ${hy})`} fill={shine} fillOpacity={0.65} />
  </g>;
}

function sphereShadow(sphere, project) {
  const spread = sphere.r * 0.85;
  return Array.from({ length: 24 }, (_, step) => {
    const angle = (step * Math.PI) / 12;
    return project([sphere.u + Math.cos(angle) * spread + spread * 0.2, sphere.v + Math.sin(angle) * spread * 0.55 - spread * 0.25, 0]).map(roundCoordinate);
  });
}

export function EventSpheresBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const tones = seriesColors(layout.groupCount, { palette: options.palette || colors.palette, theme });
  const stops = tones.map((tone) => sphereStops(tone, colors, ink));
  const gradients = stops.map((entry) => scopedId("event-sphere", entry.flat()));
  const outlines = tones.map((tone) => mixHex(tone, ink, 0.42));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tileColors = [mixHex(colors.edge, colors.surface, 0.25), mixHex(colors.edge, colors.surface, 0.5)];
  const project = projector(0);
  const topClip = scopedId("event-track-top", layout.trackTop.flat().flat());
  const trackOutline = [layout.trackTop[0][0], layout.trackTop.at(-1)[1], layout.trackTop.at(-1)[2], layout.trackTop[0][3]];
  const byLane = [...layout.spheres].sort((a, b) => b.lane - a.lane);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {stops.map((entry, index) => <radialGradient key={index} id={gradients[index]} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
        {entry.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </radialGradient>)}
      <clipPath id={topClip}><polygon points={trackOutline.map(point).join(" ")} /></clipPath>
    </defs>
    <g transform={`translate(${layout.originX} ${layout.originY})`}>
      {layout.tiles.map((tile) => <StyleSolid key={tile.index} faces={tile.faces} color={tileColors[tile.index % 2]} treatment={paint}
        labels={{ left: <TextLines textLines={tile.label} x={roundCoordinate(tile.labelX)} y={roundCoordinate(tile.labelY)} anchor="middle" /> }} />)}
      <g clipPath={`url(#${topClip})`}>
        {layout.dateRules.map((rule, index) => <line key={index} x1={roundCoordinate(rule.from[0])} y1={roundCoordinate(rule.from[1])} x2={roundCoordinate(rule.to[0])} y2={roundCoordinate(rule.to[1])}
          stroke={colors.muted} strokeOpacity={0.55} strokeWidth={1} strokeDasharray="2 2" />)}
        {byLane.map((sphere) => <SolidShadow key={sphere.index} points={sphereShadow(sphere, project)} kind="contact" />)}
      </g>
      {layout.dateRules.map((rule, index) => <line key={index} x1={roundCoordinate(rule.from[0])} y1={0} x2={roundCoordinate(rule.from[0])} y2={6} stroke={colors.muted} strokeWidth={1.2} />)}

      {layout.labels.map((label, index) => <line key={index} x1={roundCoordinate(label.leader.x)} y1={roundCoordinate(label.leader.from)} x2={roundCoordinate(label.leader.x)} y2={roundCoordinate(label.leader.to)}
        stroke={colors.line} strokeWidth={1} />)}
      {byLane.map((sphere) => <Sphere key={sphere.index} x={sphere.center[0]} y={sphere.center[1]} r={sphere.r} gradient={gradients[sphere.groupIndex]} outline={outlines[sphere.groupIndex]} shine={colors.surface} />)}
      {layout.labels.map((label, index) => {
        const block = layout.blocks[index], { box } = label;
        const centered = Math.abs((box.left + box.right) / 2 - label.leader.x) < 1;
        const anchor = centered ? "middle" : box.left > label.leader.x - LABEL.overhang - 1 ? "start" : "end";
        const x = roundCoordinate(anchor === "middle" ? label.leader.x : anchor === "start" ? box.left : box.right);
        return <g key={index}>
          <TextLines textLines={block.name} x={x} y={roundCoordinate(box.top)} anchor={anchor} textColor={colors.strong} />
          <TextLines textLines={block.amount} x={x} y={roundCoordinate(box.top + block.name.height)} anchor={anchor} textColor={colors.muted} />
        </g>;
      })}

      {layout.floor.map((tile) => <StyleSolid key={tile.index} faces={tile.faces} color={tileColors[tile.index % 2]} treatment={paint} />)}
      {layout.columns.map((column) => <g key={column.index}>
        {column.shadow && <SolidShadow points={column.shadow} kind="contact" />}
        {column.segments.map((segment, index) => <StyleSolid key={index} faces={segment.faces} color={tones[segment.groupIndex]} treatment={paint} />)}
        <TextLines textLines={column.total} x={roundCoordinate(column.totalX)} y={roundCoordinate(column.totalY)} anchor="middle" textColor={colors.strong} />
      </g>)}

      {layout.keyEntries.map((entry) => <g key={entry.index}>
        <Sphere x={entry.x + KEY.swatch / 2} y={layout.keyY + layout.keyHeight / 2} r={KEY.swatch / 2} gradient={gradients[entry.index]} outline={outlines[entry.index]} shine={colors.surface} />
        <TextLines textLines={entry.text} x={entry.x + KEY.swatch + KEY.textGap} y={layout.keyY} textColor={colors.strong} />
      </g>)}
      <TextLines textLines={layout.sizeNote} x={0} y={roundCoordinate(layout.noteY)} textColor={colors.muted} />
    </g>
  </g>;
}
