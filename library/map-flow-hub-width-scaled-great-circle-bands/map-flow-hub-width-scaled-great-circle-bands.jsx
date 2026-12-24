import React from "react";
import {
  englishLabels,
  Marker, PlotAnnotation, Surface, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, evenCeil, featureBounds, geographicMap, markerExtent,
  measureLines, mixHex, offsetBand, placePointLabels, plotAnnotationCorners, roundCoordinate, styleGeometry, useTheme, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The map: its projected width, the feature left out of a business map (Antarctica), how far land is mixed toward the
// surface, and the centers tried, in degrees of longitude, for a map no route wraps around.
const MAP = Object.freeze({ width: 840, omitted: "ATA", land: 0.74, centers: Object.freeze(Array.from({ length: 36 }, (_, index) => index * 10 - 180)) });
// A flow band: the widest band, how finely a great circle is sampled, the arrowhead's least length and how far it
// overhangs the band, the band's opacity, and how far apart two samples may land before a route counts as wrapped.
// clear is the room a band keeps from the hub's marker, so the bands part before they reach it.
const BAND = Object.freeze({ maxWidth: 15, samples: 48, head: 11, overhang: 3.5, opacity: 0.62, wrap: 120, clear: 7 });
// A place's label: how wide it may run, how far one long word may widen it, the room between a marker and its label,
// how much further a label may sit on a leader, and the room labels may take outside the land.
const LABEL = Object.freeze({ maxWidth: 112, wordCap: Infinity, gap: 5, leader: 24, margin: 34, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 }) });
// The width key: the room above it, under its heading, a sample band's length, and the room between its parts.
const KEY = Object.freeze({ gap: 12, headingGap: 8, sample: 46, textGap: 8, itemGap: 26 });

const radians = (degrees) => (degrees * Math.PI) / 180, degrees = (value) => (value * 180) / Math.PI;

// Points along the great circle between two [longitude, latitude] places, ends included.
function greatCircle([lon1, lat1], [lon2, lat2], samples) {
  const [a1, b1, a2, b2] = [lon1, lat1, lon2, lat2].map(radians);
  const from = [Math.cos(b1) * Math.cos(a1), Math.cos(b1) * Math.sin(a1), Math.sin(b1)], to = [Math.cos(b2) * Math.cos(a2), Math.cos(b2) * Math.sin(a2), Math.sin(b2)];
  const angle = Math.acos(Math.max(-1, Math.min(1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2])));
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples, first = Math.sin((1 - t) * angle) / Math.sin(angle), second = Math.sin(t * angle) / Math.sin(angle);
    const [x, y, z] = [0, 1, 2].map((axis) => first * from[axis] + second * to[axis]);
    return [degrees(Math.atan2(y, x)), degrees(Math.atan2(z, Math.hypot(x, y)))];
  });
}

// A polyline trimmed by `from` at its start and `to` at its end, measured along it.
function trimLine(points, from, to) {
  const lengths = [0];
  points.slice(1).forEach(([x, y], index) => lengths.push(lengths[index] + Math.hypot(x - points[index][0], y - points[index][1])));
  const total = lengths.at(-1), at = (distance) => {
    const index = Math.max(1, lengths.findIndex((length) => length >= distance)), span = lengths[index] - lengths[index - 1] || 1, t = (distance - lengths[index - 1]) / span;
    return [points[index - 1][0] + (points[index][0] - points[index - 1][0]) * t, points[index - 1][1] + (points[index][1] - points[index - 1][1]) * t];
  };
  if (total <= from + to) return null;
  return [at(from), ...points.filter((_, index) => lengths[index] > from && lengths[index] < total - to), at(total - to)];
}

// The map turned to the center that keeps every route in one piece and every place farthest from the map's edges.
function centeredMap(hub, nodes) {
  let best = null;
  for (const center of MAP.centers) {
    const map = geographicMap({ width: MAP.width, center: [center, 0] });
    const routes = nodes.map((node) => greatCircle([hub.longitude, hub.latitude], [node.longitude, node.latitude], BAND.samples).map((place) => map.point(place)));
    if (routes.some((route) => route.some((point) => !point) || route.slice(1).some(([x, y], index) => Math.hypot(x - route[index][0], y - route[index][1]) > BAND.wrap))) continue;
    const margin = Math.min(...routes.flat().map(([x]) => Math.min(x, MAP.width - x)));
    if (!best || margin > best.margin) best = { map, routes, margin };
  }
  if (!best) throw new TextFitError("These destinations surround the globe so that no flat map keeps every route in one piece; use destinations on fewer sides of the hub");
  return best;
}

export function layoutFlowMap({ valueLabel, unit, hub, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const { map, routes } = centeredMap(hub, nodes);
  const land = map.features.filter((feature) => feature.id !== MAP.omitted), frame = featureBounds(land);
  const format = amountFormatter(nodes.map((node) => node.value), { suffix: unit }, localize.language);
  const largest = Math.max(...nodes.map((node) => node.value));
  const widthOf = (value) => (largest > 0 ? roundCoordinate((BAND.maxWidth * value) / largest) : 0);
  const hubReach = markerExtent("lg", "solid"), endReach = markerExtent("sm", "ring");
  const hubAt = map.point([hub.longitude, hub.latitude]);

  const flows = nodes.map((node, index) => {
    const width = widthOf(node.value), head = Math.max(BAND.head, width * 0.9), route = routes[index], end = route.at(-1);
    const line = trimLine(route, hubReach + BAND.clear, endReach + 1 + (width ? head : 0));
    if (!line) throw new TextFitError(`${node.label} is too close to ${hub.label} to draw its flow at this map's scale`);
    const tip = trimLine(route, hubReach + BAND.clear, endReach + 1).at(-1), base = line.at(-1);
    const length = Math.hypot(tip[0] - base[0], tip[1] - base[1]) || 1, across = [-(tip[1] - base[1]) / length, (tip[0] - base[0]) / length], half = width / 2 + BAND.overhang;
    return {
      key: node.label, width, end, line: line.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]),
      band: width ? offsetBand(line, width / 2).points : null,
      head: width ? [[base[0] + across[0] * half, base[1] + across[1] * half], tip, [base[0] - across[0] * half, base[1] - across[1] * half]] : null,
    };
  });

  const labelStyle = { style: LABEL.style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText };
  const points = [
    { key: hub.label, x: hubAt[0], y: hubAt[1], reach: hubReach, text: wrapTitleBlock({ title: hub.label }, labelStyle) },
    ...nodes.map((node, index) => ({ key: node.label, x: flows[index].end[0], y: flows[index].end[1], reach: endReach, text: wrapTitleBlock({ title: node.label, description: format(node.value) }, labelStyle) })),
  ];
  const bounds = { x: frame.x - LABEL.margin, y: frame.y - LABEL.margin, width: frame.width + LABEL.margin * 2, height: frame.height + LABEL.margin * 2 };
  const inside = ([x, y]) => x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height;
  const avoid = flows.flatMap((flow) => flow.line.filter((_, index) => index % 3 === 0 || index === flow.line.length - 1)).length ? flows.flatMap((flow) => {
    const sparse = flow.line.filter((_, index) => index % 3 === 0 || index === flow.line.length - 1);
    return sparse.slice(1).map((last, index) => ({ first: sparse[index], last })).filter((segment) => inside(segment.first) && inside(segment.last));
  }) : [];
  const labelled = placePointLabels(points, { bounds, gap: LABEL.gap, round: true, leader: LABEL.leader, avoid });

  const annotations = labelled.map((point) => plotAnnotationCorners({ x: point.label.x, y: point.label.y, width: point.text.width, height: point.text.height }));
  const extents = [[frame.x, frame.y], [frame.x + frame.width, frame.y + frame.height], ...annotations.flat(), ...flows.flatMap((flow) => [...(flow.band ?? []), ...(flow.head ?? [])])];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([x]) => x)), bottom = Math.max(...extents.map(([, y]) => y));
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);
  const move = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];

  const drawn = [...new Set(nodes.map((node) => node.value).filter((value) => value > 0))].sort((first, second) => second - first);
  const samples = drawn.length > 1 ? [drawn[0], drawn.at(-1)] : drawn;
  const heading = wrapEyebrow(valueLabel, { maxWidth: 280, measureText });
  const keyY = roundCoordinate(bottom + dy + KEY.gap), rowY = keyY + heading.height + KEY.headingGap, rowHeight = Math.max(BAND.maxWidth, TYPE_SCALE.smallStrong.lineSpacing);
  let keyX = pad;
  const keyItems = samples.map((value) => {
    const amount = measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText }), width = widthOf(value);
    const item = { x: keyX, y: roundCoordinate(rowY + (rowHeight - width) / 2), width, amount, textX: keyX + KEY.sample + KEY.textGap, textY: roundCoordinate(rowY + (rowHeight - amount.height) / 2) };
    keyX += KEY.sample + KEY.textGap + Math.ceil(amount.width) + KEY.itemGap;
    return item;
  });
  const note = measureLines([localize("Band width is proportional to the amount")], { style: TYPE_SCALE.small, measureText });
  return {
    width: evenCeil(Math.max(right - left + pad * 2, keyX + note.width + pad)),
    height: evenCeil(rowY + rowHeight + pad),
    land: land.map((feature) => feature.path).join(""), borders: map.borders, shift: [dx, dy],
    hub: move(hubAt),
    flows: flows.map((flow) => ({ key: flow.key, width: flow.width, end: move(flow.end), band: flow.band?.map(move), head: flow.head?.map(move), line: flow.line.map(move) })),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: move(point.leader.first), last: move(point.leader.last) },
    })),
    key: { heading, headingY: keyY, items: keyItems, note: { textLines: note, x: keyX, y: roundCoordinate(rowY + (rowHeight - note.height) / 2) } },
  };
}

const polygon = (points) => points.map((point) => point.join(",")).join(" ");

export function FlowMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const land = mixHex(theme.colors.muted, theme.colors.surface, MAP.land);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <path className="map-land" d={layout.land} fill={land} />
      <path className="map-borders" d={layout.borders} fill="none" stroke={theme.colors.soft} strokeWidth={0.6} strokeLinejoin="round" />
    </g>
    {[...layout.flows].sort((first, second) => second.width - first.width).map((flow) => (flow.band
      ? <g key={flow.key} className="map-flow" fill={accent} fillOpacity={BAND.opacity}>
        <polygon points={polygon(flow.band)} />
        <polygon points={polygon(flow.head)} />
      </g>
      : <polyline key={flow.key} className="map-flow-empty" points={polygon(flow.line)} fill="none" stroke={accent} strokeWidth={1} strokeDasharray="2 3" />))}
    {layout.flows.map((flow) => <Marker key={flow.key} x={flow.end[0]} y={flow.end[1]} size="sm" kind="ring" color={accent} backdrop={land} />)}
    <Marker x={layout.hub[0]} y={layout.hub[1]} size="lg" kind="solid" color={accent} backdrop={land} />
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <line x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} stroke={theme.colors.muted} strokeWidth={1} />}
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}>
        <TitleBlock titleBlock={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>)}
    <TextLines textLines={layout.key.heading} x={layout.key.items[0]?.x ?? 0} y={layout.key.headingY} textColor={theme.colors.muted} />
    {layout.key.items.map((item, index) => <g key={index}>
      <rect x={item.x} y={item.y} width={KEY.sample} height={item.width} fill={accent} fillOpacity={BAND.opacity} />
      <TextLines textLines={item.amount} x={item.textX} y={item.textY} textColor={theme.colors.strong} />
    </g>)}
    {layout.key.items.length > 0 && <TextLines textLines={layout.key.note.textLines} x={layout.key.note.x} y={layout.key.note.y} textColor={theme.colors.muted} />}
  </g>;
}
