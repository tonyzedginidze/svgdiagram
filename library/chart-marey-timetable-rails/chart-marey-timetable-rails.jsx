import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, evenCeil, extrudedWalls, markerExtent, measureLines, measurePill, prismFaceFills,
  roundCoordinate, segmentBoxRange, seriesColors, spreadLabels, styleGeometry, styleText, useTheme,
} from "svgdiagram-ai/kit";

// The plot: the width the clock window spans and the height the route spans when no station gap needs more.
const PLOT = Object.freeze({ width: 700, height: 380 });
// How far a rail or station head recedes up and to the right on the page: its top face and end cap.
const DEPTH = Object.freeze({ x: 10, y: 7 });
// A station head: its smallest front height, inner padding around its text, the gap from name to distance, and the
// clearance kept between one station's head and the next station's top face.
const HEAD = Object.freeze({ height: 28, padX: 12, padY: 5, gap: 14, clear: 10 });
// A rail's front height, its run from the head to the first minute of the clock window, and its run past the last.
const RAIL = Object.freeze({ height: 8, lead: 14, tail: 16 });
// A run's wire: half its front width, and how far its body recedes behind the front (up and right) to show a lit top.
const WIRE = Object.freeze({ half: 2.5, depth: [3, -2], clear: 2 });
// Clock grid steps in minutes, tried from finest, and the least room between neighbouring time labels.
const TICK = Object.freeze({ steps: [5, 10, 15, 20, 30, 60], gap: 14, lineGap: 4 });
// Rows: gap from time labels to the start pills, leader room between a pill row and its rail, gap between pills.
const ROW = Object.freeze({ gap: 8, leader: 18, pillGap: 6 });
// A dwell label: its gap from the rail it describes, and the step it slides along the rail, from the flat run's middle
// until it overlaps the run by at least a quarter of its width, to clear crossing wires.
const DWELL = Object.freeze({ gap: 4, step: 4 });
const MARKER_SIZE = "sm";
const DWELL_PILL = "sm";

const clockText = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const clockMinutes = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3, 5));

// Each stop as the minutes the run arrives and leaves; a single time arrives and leaves at once.
function stopTimes(stop) {
  const [arrival, departure = arrival] = stop.split("-").map(clockMinutes);
  return { arrival, departure };
}

// The clock window: the finest step whose measured labels clear each other, with the window widened to whole steps.
function clockWindow(earliest, latest, measureText) {
  for (const step of TICK.steps) {
    const start = Math.floor(earliest / step) * step, end = Math.max(Math.ceil(latest / step) * step, start + step);
    const perMinute = PLOT.width / (end - start);
    const labels = Array.from({ length: (end - start) / step + 1 }, (_, index) => {
      const minutes = start + index * step;
      return { minutes, text: measureLines([clockText(minutes)], { style: TYPE_SCALE.small, measureText }) };
    });
    const widest = Math.max(...labels.map((label) => label.text.width));
    if (perMinute * step >= widest + TICK.gap || step === TICK.steps.at(-1)) return { start, end, perMinute, labels };
  }
  throw new Error("No clock step");
}

// A wire's outline around its centerline with mitred corners, so a flat dwell meets its slopes at the exact clock
// minutes rather than pinching.
function wireOutline(points, half) {
  const normals = points.slice(1).map(([x, y], index) => {
    const [px, py] = points[index], length = Math.hypot(x - px, y - py);
    return [(y - py) / length, -(x - px) / length];
  });
  const left = [], right = [];
  points.forEach(([x, y], index) => {
    const before = normals[Math.max(0, index - 1)], after = normals[Math.min(normals.length - 1, index)];
    const sum = [before[0] + after[0], before[1] + after[1]], length = Math.hypot(...sum);
    const miter = [sum[0] / length, sum[1] / length], reach = half / (miter[0] * after[0] + miter[1] * after[1]);
    left.push([roundCoordinate(x + miter[0] * reach), roundCoordinate(y + miter[1] * reach)]);
    right.push([roundCoordinate(x - miter[0] * reach), roundCoordinate(y - miter[1] * reach)]);
  });
  return [...left, ...right.reverse()];
}

const inflate = (box, by) => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const boxesTouch = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const crossesSegments = (box, segments) => segments.some(([a, b]) => segmentBoxRange(a, b, box) !== null);

// Places pills in one row over their anchors, spread apart only as far as their widths need.
function pillRow(pills, anchors, { left, right, top }) {
  const starts = spreadLabels(pills.map((pill, index) => ({ center: anchors[index], height: pill.width })), { top: left, bottom: right, gap: ROW.pillGap });
  return pills.map((pill, index) => ({ pill, x: starts[index], y: top, center: roundCoordinate(starts[index] + pill.width / 2) }));
}

export function layoutMareyTimetable({ distanceUnit, stations, services }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const runs = services.map((service) => service.stops.map(stopTimes));
  const times = runs.flat().flatMap((stop) => [stop.arrival, stop.departure]);
  const clock = clockWindow(Math.min(...times), Math.max(...times), measureText);
  const tickHeight = TYPE_SCALE.small.lineSpacing;

  const format = amountFormatter(stations.map((station) => station.value), { suffix: distanceUnit }, localize.language);
  const names = stations.map((station) => measureLines([station.name], { style: style.title, measureText }));
  const distances = stations.map((station) => measureLines([format(station.value)], { style: TYPE_SCALE.small, measureText }));
  const headWidth = evenCeil(HEAD.padX * 2 + Math.max(...names.map((name) => name.width)) + HEAD.gap + Math.max(...distances.map((distance) => distance.width)));
  const headHeight = evenCeil(Math.max(HEAD.height, style.title.lineSpacing + HEAD.padY * 2));

  // One scale down the route: the plot height, or taller when the smallest station gap needs room for a head.
  const route = stations.at(-1).value - stations[0].value;
  const smallestGap = Math.min(...stations.slice(1).map((station, index) => station.value - stations[index].value));
  const perUnit = Math.max(PLOT.height / route, (headHeight + DEPTH.y + HEAD.clear) / smallestGap);

  const startPills = services.map((service, index) => measurePill(`${service.name} · ${clockText(runs[index][0].departure)}`, { measureText }));
  const endPills = runs.map((stops) => measurePill(localize("{0} · {1} min", [clockText(stops.at(-1).arrival), stops.at(-1).arrival - stops[0].departure]), { measureText }));
  const pillHeight = startPills[0].height, reach = markerExtent(MARKER_SIZE);

  const tickTop = padding, startTop = tickTop + tickHeight + ROW.gap;
  const firstY = startTop + pillHeight + ROW.leader + reach;
  const stationY = stations.map((station) => roundCoordinate(firstY + (station.value - stations[0].value) * perUnit));
  const lastY = stationY.at(-1);
  const endTop = lastY + reach + ROW.leader;

  const headX = padding, headRight = headX + headWidth;
  const plotLeft = headRight + RAIL.lead, plotRight = plotLeft + PLOT.width, railEnd = plotRight + RAIL.tail;
  const timeX = (minutes) => roundCoordinate(plotLeft + (minutes - clock.start) * clock.perMinute);

  const project = ([u, v, z]) => [roundCoordinate(u - v * DEPTH.x), roundCoordinate(-z + v * DEPTH.y)];
  const stationParts = stations.map((station, index) => {
    const y = stationY[index];
    return {
      head: boxFaces(project, [headX, -1, -(y + headHeight / 2)], [headWidth, 1, headHeight]),
      rail: boxFaces(project, [headRight, -1, -(y + RAIL.height / 2)], [railEnd - headRight, 1, RAIL.height]),
      name: names[index], nameX: headX + HEAD.padX, nameY: roundCoordinate(y - names[index].height / 2),
      distance: distances[index], distanceX: headRight - HEAD.padX, distanceY: roundCoordinate(y - distances[index].height / 2),
    };
  });

  const wires = runs.map((stops, index) => {
    const centerline = stops.flatMap((stop, at) => {
      const y = stationY[at];
      return stop.departure > stop.arrival ? [[timeX(stop.arrival), y], [timeX(stop.departure), y]] : [[timeX(stop.arrival), y]];
    });
    const outline = wireOutline(centerline, WIRE.half);
    return { index, centerline, outline, walls: extrudedWalls(outline, WIRE.depth), start: centerline[0], end: centerline.at(-1) };
  });

  const starts = pillRow(startPills, wires.map((wire) => wire.start[0]), { left: plotLeft - pillHeight, right: railEnd, top: startTop });
  const ends = pillRow(endPills, wires.map((wire) => wire.end[0]), { left: plotLeft - pillHeight, right: railEnd, top: endTop });
  const leaders = [
    ...starts.map((placed, index) => ({ index, from: [placed.center, placed.y + pillHeight], to: [wires[index].start[0], wires[index].start[1] - reach] })),
    ...ends.map((placed, index) => ({ index, from: [placed.center, placed.y], to: [wires[index].end[0], wires[index].end[1] + reach] })),
  ];

  // Dwell labels: the derived minutes of each wait whose flat run is at least half its label, below or above its rail, wherever
  // it clears every wire, leader, pill and other label.
  const segments = [
    ...wires.flatMap((wire) => wire.centerline.slice(1).map((point, at) => [wire.centerline[at], point])),
    ...leaders.map((leader) => [leader.from, leader.to]),
  ];
  const taken = [...starts, ...ends].map((placed) => ({ x: placed.x, y: placed.y, width: placed.pill.width, height: pillHeight }));
  const dwells = [];
  runs.forEach((stops, index) => stops.forEach((stop, at) => {
    if (stop.departure === stop.arrival) return;
    const pill = measurePill(localize("{0} min", [stop.departure - stop.arrival]), { size: DWELL_PILL, measureText });
    const from = timeX(stop.arrival), to = timeX(stop.departure), y = stationY[at];
    if (pill.width > (to - from) * 2) return;
    const rows = [y + RAIL.height / 2 + DWELL.gap, y - RAIL.height / 2 - DEPTH.y - DWELL.gap - pill.height];
    const center = (from + to - pill.width) / 2, slide = Math.ceil((to - from + pill.width / 2) / 2 / DWELL.step);
    const columns = Array.from({ length: slide * 2 + 1 }, (_, step) => roundCoordinate(center + Math.ceil(step / 2) * DWELL.step * (step % 2 ? -1 : 1)));
    const box = columns.flatMap((x) => rows.map((top) => ({ x, y: top, width: pill.width, height: pill.height })))
      .find((candidate) => !crossesSegments(inflate(candidate, WIRE.half + WIRE.clear), segments) && !taken.some((other) => boxesTouch(inflate(candidate, WIRE.clear), other)));
    if (!box) return;
    taken.push(box);
    dwells.push({ index, pill, x: box.x, y: box.y });
  }));

  const ticks = clock.labels.map((label) => ({ ...label, x: timeX(label.minutes) }));
  const right = Math.max(railEnd + DEPTH.x, ...[...starts, ...ends].map((placed) => placed.x + placed.pill.width), ...ticks.map((tick) => tick.x + tick.text.width / 2));
  return {
    width: evenCeil(right + padding),
    height: evenCeil(Math.max(endTop + pillHeight, lastY + headHeight / 2) + padding),
    ticks, tickTop, gridTop: tickTop + tickHeight + TICK.lineGap, gridBottom: lastY + RAIL.height / 2,
    stations: stationParts, wires, starts, ends, leaders, dwells, count: services.length,
  };
}

export function MareyTimetableBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.ticks.map((tick) => <g key={tick.minutes}>
      <Connector x1={tick.x} y1={layout.gridTop} x2={tick.x} y2={layout.gridBottom} lineWidth={1} dash="dotted" />
      <TextLines textLines={tick.text} x={tick.x} y={layout.tickTop} anchor="middle" textColor={colors.muted} />
    </g>)}
    {layout.stations.map((station, index) => <g key={index}>
      <StyleSolid faces={station.head} color={colors.line} treatment={paint} />
      <StyleSolid faces={station.rail} color={colors.line} treatment={paint} />
      <TextLines textLines={station.name} x={station.nameX} y={station.nameY} textColor={colors.strong} />
      <TextLines textLines={station.distance} x={station.distanceX} y={station.distanceY} anchor="end" textColor={colors.strong} />
    </g>)}
    {layout.leaders.map((leader, index) => <Connector key={index} x1={leader.from[0]} y1={leader.from[1]} x2={leader.to[0]} y2={leader.to[1]} lineWidth={1} color={tones[leader.index]} />)}
    {layout.wires.map((wire) => {
      const tone = tones[wire.index], fills = prismFaceFills(tone, theme);
      return <g key={wire.index}>
        {wire.walls.map((wall, at) => <polygon key={at} points={wall.points.map((point) => point.join(",")).join(" ")} fill={wall.facing === "top" ? fills.top : fills.right} />)}
        <polygon points={wire.outline.map((point) => point.join(",")).join(" ")} fill={tone} />
        <Marker x={wire.start[0]} y={wire.start[1]} size={MARKER_SIZE} color={tone} />
        <Marker x={wire.end[0]} y={wire.end[1]} size={MARKER_SIZE} kind="solid" color={tone} />
      </g>;
    })}
    {layout.dwells.map((dwell, index) => <Pill key={index} pill={dwell.pill} x={dwell.x} y={dwell.y} variant="tint" color={tones[dwell.index]} backdrop={colors.soft} />)}
    {[...layout.starts, ...layout.ends].map((placed, index) => <Pill key={index} pill={placed.pill} x={placed.x} y={placed.y} variant="solid" color={tones[index % layout.count]} backdrop={colors.soft} />)}
  </g>;
}
