import React from "react";
import {
  englishLabels,
  Connector, PlotAnnotation, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, evenCeil, featureBounds, geographicMap, measureLines, mixHex,
  placePointLabels, plotAnnotationCorners, roundCoordinate, scopedId, styleGeometry, useTheme, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The map: its projected width, the feature left out of a business map (Antarctica), and how far land and borders are
// mixed toward the surface.
const MAP = Object.freeze({ width: 820, omitted: "ATA", land: 0.7, border: 0.1, ocean: 0.94, graticule: 0.84 });
// A place's circle: the largest circle's radius, the dot at every exact position, a zero value's empty ring, and the
// circle's fill opacity and outline.
const CIRCLE = Object.freeze({ maxRadius: 34, dot: 2, zero: 4, fillOpacity: 0.28, lineWidth: 1.5 });
// A place's label: how wide it may run, how far one long word may widen it, the room between a circle and its label,
// how much further a label may sit on a leader, and the room labels may take outside the land.
const LABEL = Object.freeze({ maxWidth: 112, wordCap: Infinity, gap: 5, leader: 110, margin: 180, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 }) });
// The size key: the room above it, under its heading, between a circle and its amount, and between two entries.
const KEY = Object.freeze({ gap: 12, headingGap: 8, textGap: 8, itemGap: 24 });

export function layoutPointMap({ valueLabel, unit, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const map = geographicMap({ width: MAP.width });
  const land = map.features.filter((feature) => feature.id !== MAP.omitted), frame = featureBounds(land);
  const format = amountFormatter(nodes.map((node) => node.value), { suffix: unit }, localize.language);
  const largest = Math.max(...nodes.map((node) => node.value));
  const radiusOf = (value) => (value > 0 ? roundCoordinate(CIRCLE.maxRadius * Math.sqrt(value / largest)) : 0);

  const points = nodes.map((node, index) => {
    const at = map.point([node.longitude, node.latitude]);
    if (!at) throw new RangeError(`${node.label} lies outside the map`);
    const radius = radiusOf(node.value);
    return {
      key: node.label, index, x: at[0], y: at[1], radius, zero: node.value === 0, reach: Math.max(radius, CIRCLE.zero) + CIRCLE.lineWidth,
      text: wrapTitleBlock({ title: node.label, description: format(node.value) }, { style: LABEL.style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }),
    };
  });
  const bounds = { x: frame.x - LABEL.margin, y: frame.y - LABEL.margin, width: frame.width + LABEL.margin * 2, height: frame.height + LABEL.margin * 2 };
  // Large circles claim their labels first, so the crowded places keep the nearest positions.
  const labelled = placePointLabels([...points].sort((first, second) => second.radius - first.radius), { bounds, gap: LABEL.gap, round: true, leader: LABEL.leader });

  const annotations = labelled.map((point) => plotAnnotationCorners({ x: point.label.x, y: point.label.y, width: point.text.width, height: point.text.height }));
  const extents = [
    [frame.x, frame.y], [frame.x + frame.width, frame.y + frame.height],
    ...points.flatMap((point) => [[point.x - point.reach, point.y - point.reach], [point.x + point.reach, point.y + point.reach]]),
    ...annotations.flat(),
  ];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([x]) => x)), bottom = Math.max(...extents.map(([, y]) => y));
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);

  // The key shows the largest and the smallest drawn circle, bottom aligned, with the amounts they stand for.
  const drawn = [...new Set(nodes.map((node) => node.value).filter((value) => value > 0))].sort((first, second) => second - first);
  const samples = drawn.length > 1 ? [drawn[0], drawn.at(-1)] : drawn;
  const heading = wrapEyebrow(valueLabel, { maxWidth: 260, measureText });
  const note = measureLines([localize("Circle area is proportional to the value")], { style: TYPE_SCALE.small, measureText });
  const keyTop = roundCoordinate(bottom + dy + KEY.gap), keyRadius = samples.length ? radiusOf(samples[0]) : 0;
  const circlesTop = keyTop + heading.height + KEY.headingGap, baseline = circlesTop + keyRadius * 2;
  let keyX = pad;
  const keyCircles = samples.map((value) => {
    const radius = radiusOf(value), amount = measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText });
    const circle = { radius, cx: keyX + radius, cy: baseline - radius, amount, textX: keyX + radius * 2 + KEY.textGap, textY: roundCoordinate(baseline - radius - amount.height / 2) };
    keyX += radius * 2 + KEY.textGap + Math.ceil(amount.width) + KEY.itemGap;
    return circle;
  });
  const keyHeight = heading.height + KEY.headingGap + Math.max(keyRadius * 2, TYPE_SCALE.smallStrong.lineSpacing);
  const amountsRight = keyX - KEY.itemGap;
  return {
    width: evenCeil(Math.max(right - left + pad * 2, amountsRight + 24 + note.width + pad)),
    height: evenCeil(keyTop + keyHeight + pad),
    land: land.map((feature) => feature.path).join(""), borders: map.borders, outline: map.outline, graticule: map.graticule, shift: [dx, dy],
    clip: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
    points: points.map((point) => ({ ...point, x: roundCoordinate(point.x + dx), y: roundCoordinate(point.y + dy) })),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: point.leader.first.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))), last: point.leader.last.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))) },
    })),
    key: { heading, headingY: keyTop, circles: keyCircles, note: { textLines: note, x: amountsRight + KEY.itemGap, y: roundCoordinate(baseline - keyRadius - note.height / 2) } },
  };
}

export function PointMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const land = mixHex(theme.colors.muted, theme.colors.surface, MAP.land);
  const pad = layout.shift, clipId = scopedId("point-map-frame", [layout.clip.x, layout.clip.y, layout.clip.width, layout.clip.height]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${pad[0]} ${pad[1]})`}>
      <defs><clipPath id={clipId}><rect x={layout.clip.x} y={layout.clip.y} width={layout.clip.width} height={layout.clip.height} rx={10} /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>
        <path className="map-ocean" d={layout.outline} fill={mixHex(accent, theme.colors.surface, MAP.ocean)} />
        <path className="map-graticule" d={layout.graticule} fill="none" stroke={mixHex(accent, theme.colors.surface, MAP.graticule)} strokeWidth={0.6} />
      </g>
      <path className="map-land" d={layout.land} fill={land} />
      <path className="map-borders" d={layout.borders} fill="none" stroke={theme.colors.soft} strokeWidth={0.6} strokeLinejoin="round" />
    </g>
    {[...layout.points].sort((first, second) => second.radius - first.radius).map((point) => <g key={point.key} className="map-place">
      {point.zero
        ? <circle cx={point.x} cy={point.y} r={CIRCLE.zero} fill={theme.colors.soft} stroke={accent} strokeWidth={CIRCLE.lineWidth} />
        : <circle cx={point.x} cy={point.y} r={point.radius} fill={accent} fillOpacity={CIRCLE.fillOpacity} stroke={accent} strokeWidth={CIRCLE.lineWidth} />}
      {!point.zero && <circle cx={point.x} cy={point.y} r={CIRCLE.dot} fill={accent} />}
    </g>)}
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <Connector x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} lineWidth={1} color={theme.colors.muted} />}
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}>
        <TitleBlock titleBlock={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>)}
    <TextLines textLines={layout.key.heading} x={layout.key.circles[0]?.cx - layout.key.circles[0]?.radius || 0} y={layout.key.headingY} textColor={theme.colors.muted} />
    {layout.key.circles.map((circle, index) => <g key={index}>
      <circle cx={circle.cx} cy={circle.cy} r={circle.radius} fill={accent} fillOpacity={CIRCLE.fillOpacity} stroke={accent} strokeWidth={CIRCLE.lineWidth} />
      <TextLines textLines={circle.amount} x={circle.textX} y={circle.textY} textColor={theme.colors.strong} />
    </g>)}
    {layout.key.circles.length > 0 && <TextLines textLines={layout.key.note.textLines} x={layout.key.note.x} y={layout.key.note.y} textColor={theme.colors.muted} />}
  </g>;
}
