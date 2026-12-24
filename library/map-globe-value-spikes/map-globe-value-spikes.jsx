import React from "react";
import {
  englishLabels,
  PlotAnnotation, Surface, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, evenCeil, geographicMap, measureLines, mixHex, placePointLabels,
  plotAnnotationCorners, roundCoordinate, scopedId, styleGeometry, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The globe: its radius, how far the ocean and the graticule are mixed from the accent toward the surface, how far the
// land is mixed from the surface toward the accent, and the strength of the shaded limb.
const GLOBE = Object.freeze({ radius: 232, ocean: 0.86, land: 0.03, graticule: 0.74, limb: 0.12 });
// A spike: the tallest spike, its half width at the foot, the foot's ellipse, and the dot of a zero value.
const SPIKE = Object.freeze({ maxHeight: 132, halfWidth: 5.5, footRadiusX: 7, footRadiusY: 2.6, zero: 3.5 });
// A place's label at its spike's tip: how wide it may run, how far one long word may widen it, the room between tip and
// label, how much further a label may sit on a leader, and the room labels may take outside the globe.
const LABEL = Object.freeze({ maxWidth: 112, wordCap: Infinity, gap: 4, leader: 110, margin: 180, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 }) });
// The height key beside the globe: the room between globe and key, between its rows, between a spike and its amount,
// between two entries, and its widest text.
const KEY = Object.freeze({ gap: 20, headingGap: 10, textGap: 6, itemGap: 16, width: 150 });

const radians = (degrees) => (degrees * Math.PI) / 180, degrees = (value) => (value * 180) / Math.PI;

// The point of the globe that faces the middle of the places: the direction of their summed position vectors.
function facing(nodes) {
  const sum = nodes.reduce(([x, y, z], node) => {
    const longitude = radians(node.longitude), latitude = radians(node.latitude);
    return [x + Math.cos(latitude) * Math.cos(longitude), y + Math.cos(latitude) * Math.sin(longitude), z + Math.sin(latitude)];
  }, [0, 0, 0]);
  if (Math.hypot(...sum) < 1e-9) return [0, 0];
  return [roundCoordinate(degrees(Math.atan2(sum[1], sum[0]))), roundCoordinate(degrees(Math.atan2(sum[2], Math.hypot(sum[0], sum[1]))))];
}

const spikePoints = (x, y, height) => [[roundCoordinate(x - SPIKE.halfWidth), y], [x, roundCoordinate(y - height)], [roundCoordinate(x + SPIKE.halfWidth), y]];

export function layoutSpikeGlobe({ valueLabel, unit, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding, size = GLOBE.radius * 2;
  const map = geographicMap({ width: size, height: size, projection: "orthographic", center: facing(nodes) });
  const format = amountFormatter(nodes.map((node) => node.value), { suffix: unit }, localize.language);
  const largest = Math.max(...nodes.map((node) => node.value));
  const heightOf = (value) => (largest > 0 ? roundCoordinate((SPIKE.maxHeight * value) / largest) : 0);

  const spikes = nodes.map((node) => {
    const at = map.point([node.longitude, node.latitude]);
    if (!at) throw new TextFitError(`${node.label} lies on the far side of the globe from the other places; this globe shows places on one side of the world`);
    const height = heightOf(node.value);
    return { key: node.label, x: at[0], y: at[1], height, tip: [at[0], roundCoordinate(at[1] - height)] };
  });
  const labelStyle = { style: LABEL.style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText };
  const bounds = { x: -LABEL.margin, y: -SPIKE.maxHeight - LABEL.margin, width: size + LABEL.margin * 2, height: size + SPIKE.maxHeight + LABEL.margin * 2 };
  const inside = ([x, y]) => x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height;
  // A label never crosses another place's spike: each spike's axis is an obstacle.
  const obstacles = spikes.filter((spike) => spike.height > 0).map((spike) => ({ first: [spike.x, spike.y], last: spike.tip })).filter((segment) => inside(segment.first) && inside(segment.last));
  const labelled = placePointLabels(spikes.map((spike, index) => ({
    key: spike.key, x: spike.tip[0], y: spike.tip[1], reach: spike.height ? 2 : SPIKE.zero + 1,
    text: wrapTitleBlock({ title: nodes[index].label, description: format(nodes[index].value) }, labelStyle),
  })), { bounds, gap: LABEL.gap, leader: LABEL.leader, obstacles });

  const annotations = labelled.map((point) => plotAnnotationCorners({ x: point.label.x, y: point.label.y, width: point.text.width, height: point.text.height }));
  const extents = [[0, 0], [size, size], ...spikes.map((spike) => spike.tip), ...annotations.flat()];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([x]) => x)), bottom = Math.max(...extents.map(([, y]) => y));
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);

  const drawn = [...new Set(nodes.map((node) => node.value).filter((value) => value > 0))].sort((first, second) => second - first);
  const samples = drawn.length > 1 ? [drawn[0], drawn.at(-1)] : drawn;
  // The key stands beside the globe with its spikes' feet on the globe's lowest line, so it adds no height.
  const heading = wrapEyebrow(valueLabel, { maxWidth: KEY.width, wordCap: Infinity, measureText });
  const note = wrapLines(localize("Spike height is proportional to the value"), { style: TYPE_SCALE.small, maxWidth: KEY.width, wordCap: Infinity, measureText });
  const keyLeft = roundCoordinate(right + dx + KEY.gap), footY = roundCoordinate(size + dy), noteY = footY - note.height;
  const spikesFoot = noteY - KEY.headingGap;
  let keyX = keyLeft;
  const keyItems = samples.map((value) => {
    const amount = measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText });
    const item = { points: spikePoints(keyX + SPIKE.halfWidth, spikesFoot, heightOf(value)), amount, textX: keyX + SPIKE.halfWidth * 2 + KEY.textGap, textY: spikesFoot - amount.height };
    keyX += SPIKE.halfWidth * 2 + KEY.textGap + Math.ceil(amount.width) + KEY.itemGap;
    return item;
  });
  const tall = samples.length ? heightOf(samples[0]) : 0;
  const headingY = spikesFoot - Math.max(tall, TYPE_SCALE.smallStrong.lineSpacing) - KEY.headingGap - heading.height;
  const keyRight = Math.max(keyLeft + heading.width, keyLeft + note.width, keyX - KEY.itemGap);
  return {
    width: evenCeil(keyRight + pad),
    height: evenCeil(Math.max(bottom + dy, footY) + pad),
    shift: [dx, dy], size,
    land: map.features.map((feature) => feature.path).join(""), graticule: map.graticule,
    spikes: spikes.map((spike) => ({ key: spike.key, x: roundCoordinate(spike.x + dx), y: roundCoordinate(spike.y + dy), height: spike.height, points: spikePoints(roundCoordinate(spike.x + dx), roundCoordinate(spike.y + dy), spike.height) }))
      .sort((first, second) => first.y - second.y),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: point.leader.first.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))), last: point.leader.last.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))) },
    })),
    key: { heading, x: keyLeft, headingY, items: keyItems, note: { textLines: note, x: keyLeft, y: noteY } },
  };
}

const polygon = (points) => points.map((point) => point.join(",")).join(" ");

export function SpikeGlobeBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const ocean = mixHex(accent, theme.colors.surface, GLOBE.ocean), land = mixHex(theme.colors.surface, accent, GLOBE.land);
  const light = mixHex(accent, theme.colors.surface, 0.35), deep = mixHex(accent, theme.colors.strong, 0.18);
  const spikeId = scopedId("globe-spike", [light, deep]), limbId = scopedId("globe-limb", [accent]), clipId = scopedId("globe-disc", [layout.shift[0], layout.shift[1], layout.size]);
  const radius = layout.size / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <defs>
      <linearGradient id={spikeId} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={deep} />
        <stop offset="1" stopColor={light} />
      </linearGradient>
      <radialGradient id={limbId} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0.55" stopColor={accent} stopOpacity="0" />
        <stop offset="1" stopColor={accent} stopOpacity={GLOBE.limb} />
      </radialGradient>
      <clipPath id={clipId}><circle cx={radius} cy={radius} r={radius} /></clipPath>
    </defs>
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <circle className="globe-ocean" cx={radius} cy={radius} r={radius} fill={ocean} />
      <g clipPath={`url(#${clipId})`}>
        <path className="globe-graticule" d={layout.graticule} fill="none" stroke={mixHex(accent, theme.colors.surface, GLOBE.graticule)} strokeWidth={0.6} />
        <path className="globe-land" d={layout.land} fill={land} stroke={ocean} strokeWidth={0.5} strokeLinejoin="round" />
      </g>
      <circle className="globe-limb" cx={radius} cy={radius} r={radius} fill={`url(#${limbId})`} />
    </g>
    {layout.spikes.map((spike) => <g key={spike.key} className="globe-spike">
      <ellipse cx={spike.x} cy={spike.y} rx={spike.height ? SPIKE.footRadiusX : SPIKE.zero} ry={spike.height ? SPIKE.footRadiusY : SPIKE.zero} fill={deep} fillOpacity={spike.height ? 0.35 : 1} />
      {spike.height > 0 && <polygon points={polygon(spike.points)} fill={`url(#${spikeId})`} />}
    </g>)}
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <line x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} stroke={theme.colors.muted} strokeWidth={1} />}
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}>
        <TitleBlock titleBlock={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>)}
    <TextLines textLines={layout.key.heading} x={layout.key.x} y={layout.key.headingY} textColor={theme.colors.muted} />
    {layout.key.items.map((item, index) => <g key={index}>
      <polygon points={polygon(item.points)} fill={`url(#${spikeId})`} />
      <TextLines textLines={item.amount} x={item.textX} y={item.textY} textColor={theme.colors.strong} />
    </g>)}
    {<TextLines textLines={layout.key.note.textLines} x={layout.key.note.x} y={layout.key.note.y} textColor={theme.colors.muted} />}
  </g>;
}
