import React from "react";
import {
  englishLabels,
  KEY_VALUE, KEY_VALUE_STYLE, KeyValue, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, geographicMap, insidePolygon, legendColumns, measureKeyValue, measureLegendItem,
  measureLines, mixHex, roundCoordinate, seededRandom, seriesColors, styleGeometry, sumAmounts, useTheme, wordFitWidth, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The map: its projected width, the borders' width, and how far the unvalued fill is mixed toward the surface.
const MAP = Object.freeze({ width: 720, borderWidth: 0.8, unvalued: 0.86 });
// The unit dots: their radius, the spacing of the jittered hex grid they are chosen from, the jitter as a share of that
// spacing, the least room a dot's center keeps from its state's outline, and how strongly the outline repels dots
// compared with their neighbors while they spread.
const DOT = Object.freeze({ radius: 1.4, pitch: 3.4, jitter: 0.06, edge: 0.4, edgeWeight: 2 });
// The column beside the map: the room between map and column, its width, the room between its blocks, under a
// heading, and between rows.
const SIDE = Object.freeze({ gap: 24, width: 228, blockGap: 22, headingGap: 8, rowGap: 6 });

const UNIT_STYLE = TYPE_SCALE.bodyStrong;
const NOTE_STYLE = TYPE_SCALE.small;

const MAP_GEOMETRY = geographicMap({ region: "unitedStates", width: MAP.width });
const candidatesOf = new Map();

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

function outlineDistance(point, polygon) {
  let nearest = Infinity;
  for (const ring of polygon) for (let index = 0; index < ring.length; index += 1) nearest = Math.min(nearest, segmentDistance(point, ring[index], ring[(index + 1) % ring.length]));
  return nearest;
}

// Every place a dot may sit in a state: one shared hex grid over the map, each point jittered by the state's own seed,
// kept only where the whole dot lies inside the state with DOT.edge to spare.
function stateCandidates(feature, seed) {
  if (candidatesOf.has(feature.id)) return candidatesOf.get(feature.id);
  const random = seededRandom(seed), rowHeight = DOT.pitch * Math.sqrt(3) / 2, candidates = [];
  for (const polygon of feature.polygons) {
    const xs = polygon[0].map(([x]) => x), ys = polygon[0].map(([, y]) => y);
    for (let row = Math.floor(Math.min(...ys) / rowHeight); row * rowHeight <= Math.max(...ys); row += 1) {
      const shift = row % 2 ? DOT.pitch / 2 : 0;
      for (let column = Math.floor((Math.min(...xs) - shift) / DOT.pitch); column * DOT.pitch + shift <= Math.max(...xs); column += 1) {
        const point = [column * DOT.pitch + shift + (random() - 0.5) * 2 * DOT.jitter * DOT.pitch, row * rowHeight + (random() - 0.5) * 2 * DOT.jitter * DOT.pitch];
        if (!insidePolygon(point, polygon)) continue;
        const edge = outlineDistance(point, polygon);
        if (edge >= DOT.radius + DOT.edge) candidates.push({ point, edge });
      }
    }
  }
  candidatesOf.set(feature.id, candidates);
  return candidates;
}

const featureOf = new Map(MAP_GEOMETRY.features.map((feature, index) => [feature.id, { feature, seed: index + 1 }]));

// How many unit dots a state holds at this map's scale.
export function dotCapacity(id) {
  const { feature, seed } = featureOf.get(id);
  return stateCandidates(feature, seed).length;
}

// count dots spread evenly through a state: each next dot takes the free place farthest from the dots already placed
// and from the outline, so any prefix of the order is itself evenly spread.
function spreadDots(id, count) {
  const { feature, seed } = featureOf.get(id), candidates = stateCandidates(feature, seed);
  if (count > candidates.length) throw new RangeError(`${feature.name} holds ${candidates.length} dots, not ${count}`);
  const nearest = candidates.map((candidate) => DOT.edgeWeight * candidate.edge), taken = new Set(), dots = [];
  while (dots.length < count) {
    let best = -1;
    for (let index = 0; index < candidates.length; index += 1) if (!taken.has(index) && (best < 0 || nearest[index] > nearest[best])) best = index;
    taken.add(best);
    const [x, y] = candidates[best].point;
    dots.push([x, y]);
    candidates.forEach((candidate, index) => { nearest[index] = Math.min(nearest[index], Math.hypot(candidate.point[0] - x, candidate.point[1] - y)); });
  }
  return dots;
}

// Colors the spread dots by series in exact counts, interleaved along the spreading order so every category is
// scattered through the state rather than clustered.
function interleaveSeries(counts) {
  const total = sumAmounts(counts), assigned = counts.map(() => 0);
  return Array.from({ length: total }, (_, step) => {
    let pick = -1;
    counts.forEach((count, index) => {
      if (assigned[index] >= count) return;
      const lag = count * (step + 1) / total - assigned[index];
      if (pick < 0 || lag > counts[pick] * (step + 1) / total - assigned[pick]) pick = index;
    });
    assigned[pick] += 1;
    return pick;
  });
}

function dotPath(points) {
  const r = DOT.radius;
  return points.map(([x, y]) => `M${roundCoordinate(x - r)} ${roundCoordinate(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join("");
}

export function layoutDotDensity({ unit, unitValue, series, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const nodeOf = new Map(nodes.map((node) => [node.id, node]));
  const seriesPoints = series.map(() => []);
  const states = MAP_GEOMETRY.features.map((feature) => {
    const node = nodeOf.get(feature.id);
    if (node) {
      const counts = node.values.map((value) => value / unitValue), order = interleaveSeries(counts);
      spreadDots(feature.id, order.length).forEach((point, index) => seriesPoints[order[index]].push(point));
    }
    return { id: feature.id, path: feature.path, valued: Boolean(node) };
  });

  const totals = nodes.map((node) => sumAmounts(node.values));
  const seriesTotals = series.map((_, index) => sumAmounts(nodes.map((node) => node.values[index])));
  const format = amountFormatter([unitValue, ...totals, ...seriesTotals], undefined, localize.language);
  const sideX = pad + MAP.width + SIDE.gap;

  let y = pad;
  const unitText = wrapLines(`= ${format(unitValue)} ${unit}`, { style: UNIT_STYLE, maxWidth: SIDE.width - DOT.radius * 2 - 8, measureText });
  const unitLine = { textLines: unitText, x: sideX + DOT.radius * 2 + 8, y, dot: [sideX + DOT.radius, y + UNIT_STYLE.lineSpacing / 2] };
  y += unitText.height + SIDE.headingGap + 2;
  const legendItems = series.map((entry, index) => measureLegendItem({ label: entry.name, value: format(seriesTotals[index]) }, { size: "sm", shape: "circle", maxWidth: SIDE.width - 70, wordCap: Infinity, measureText }));
  const missing = states.some((state) => !state.valued);
  const unvaluedItem = missing ? measureLegendItem({ label: localize("No value supplied") }, { size: "sm", maxWidth: SIDE.width, measureText }) : null;
  const columns = legendColumns(legendItems);
  const legend = legendItems.map((legendItem) => {
    const row = { legendItem, x: sideX, y };
    y += legendItem.height + SIDE.rowGap;
    return row;
  });
  const unvalued = unvaluedItem ? { legendItem: unvaluedItem, x: sideX, y } : null;
  if (unvaluedItem) y += unvaluedItem.height + SIDE.rowGap;
  const note = wrapLines(localize("Dots are spread evenly inside each state, not placed at addresses."), { style: NOTE_STYLE, maxWidth: SIDE.width, measureText });
  const noteBlock = { textLines: note, x: sideX, y: y + 2 };
  y += 2 + note.height + SIDE.blockGap;

  const ranked = nodes.map((node, index) => ({ node, total: totals[index], index })).sort((first, second) => second.total - first.total || first.index - second.index).slice(0, 5);
  const nameOf = new Map(MAP_GEOMETRY.features.map((feature) => [feature.id, feature.name]));
  const rankEntries = ranked.map(({ node, total }) => ({ label: localize(nameOf.get(node.id)), value: format(total) }));
  const leaderReserve = KEY_VALUE.minLeader + 2 * KEY_VALUE.leaderGap;
  const rankWidths = rankEntries.map(({ label, value }) =>
    wordFitWidth(label, KEY_VALUE_STYLE.label, { maxWidth: KEY_VALUE.minLabel, wordCap: Infinity, measureText }) +
    leaderReserve + measureText(value, KEY_VALUE_STYLE.value),
  );
  const sideWidth = Math.ceil(Math.max(SIDE.width, columns.width, ...rankWidths));
  const heading = wrapEyebrow(localize("Most {0}", [unit]), { maxWidth: SIDE.width, measureText });
  const rankHeading = { textLines: heading, x: sideX, y };
  y += heading.height + SIDE.headingGap;
  const rankRows = rankEntries.map((entry) => {
    const keyValue = measureKeyValue(entry, { width: sideWidth, leader: true, measureText });
    const row = { keyValue, x: sideX, y };
    y += keyValue.height + SIDE.rowGap;
    return row;
  });
  y -= SIDE.rowGap;

  return {
    width: evenCeil(sideX + sideWidth + pad),
    height: evenCeil(Math.max(pad + MAP_GEOMETRY.height, y) + pad),
    origin: pad, borders: MAP_GEOMETRY.borders, states,
    dots: seriesPoints.map(dotPath),
    side: { unitLine, legend, columns, unvalued, note: noteBlock, rankHeading, rankRows },
  };
}

export function DotDensityBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const tones = seriesColors(layout.dots.length, { palette: options.palette || colors.palette, theme });
  const unvalued = mixHex(colors.muted, colors.surface, MAP.unvalued);
  const { side } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.origin} ${layout.origin})`}>
      {layout.states.map((state) => <path key={state.id} className="map-state" d={state.path} fill={state.valued ? colors.surface : unvalued} stroke={colors.edge} strokeWidth={MAP.borderWidth} strokeLinejoin="round" />)}
      {layout.dots.map((d, index) => d && <path key={index} className="map-dots" d={d} fill={tones[index]} />)}
    </g>
    <circle cx={side.unitLine.dot[0]} cy={side.unitLine.dot[1]} r={DOT.radius} fill={colors.strong} />
    <TextLines textLines={side.unitLine.textLines} x={side.unitLine.x} y={side.unitLine.y} textColor={colors.strong} />
    {side.legend.map((row, index) => <LegendItem key={index} legendItem={row.legendItem} x={row.x} y={row.y} color={tones[index]} columns={side.columns} />)}
    {side.unvalued && <LegendItem legendItem={side.unvalued.legendItem} x={side.unvalued.x} y={side.unvalued.y} color={unvalued} swatchBorder textColor={colors.muted} />}
    <TextLines textLines={side.note.textLines} x={side.note.x} y={side.note.y} textColor={colors.muted} />
    <TextLines textLines={side.rankHeading.textLines} x={side.rankHeading.x} y={side.rankHeading.y} textColor={colors.muted} />
    {side.rankRows.map((row, index) => <KeyValue key={index} keyValue={row.keyValue} x={row.x} y={row.y} />)}
  </g>;
}
