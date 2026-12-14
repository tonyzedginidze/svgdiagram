import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measurePill, mixHex, offsetBand, roundCoordinate, seriesColors, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The road is width wide; each turn is a half circle of radius at least minRadius, widened so neighbouring labels on one
// side clear by textGap. The start stem and the end stem run stem px, the end into an arrowhead.
const ROAD = Object.freeze({ width: 46, minRadius: 64, stem: 70, samples: 28, edge: 1.5, edgeShade: 0.16, shadowX: 4, shadowY: 5, shadowOpacity: 0.08, dot: 1.3, dotPitch: 11 });
const ARROW = Object.freeze({ length: 40, halfWidth: 38 });
// A label's stem leaves the road's outer edge and runs stem px to the step pill; the title sits pillGap past the pill.
const LABEL = Object.freeze({ width: 190, wordCap: 240, textGap: 28, stem: 22, pillGap: 8, titleGap: 3, knob: 3.5 });
const ICON = Object.freeze({ size: "md" });

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

export function layoutWindingRoad({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
    return { title, description, pill, width: Math.max(title.width, description.width), height: pill.height + LABEL.pillGap + title.height + LABEL.titleGap + description.height };
  });
  const half = ROAD.width / 2;
  const radius = Math.ceil(Math.max(ROAD.minRadius, (Math.max(...labels.map((label) => label.width)) + LABEL.textGap) / 4, ...labels.map((label) => label.width / 2 - half)));
  const reachUp = Math.max(...labels.filter((_, index) => index % 2 === 0).map((label) => label.height));
  const reachDown = Math.max(0, ...labels.filter((_, index) => index % 2 === 1).map((label) => label.height));
  const lastUp = steps.length % 2 === 0;
  const cy = Math.round(padding + reachUp + LABEL.stem + radius + half);
  const x0 = Math.round(padding + Math.max(half, labels[0].width / 2 - radius));

  const arc = (center, upper) => Array.from({ length: ROAD.samples + 1 }, (_, step) => {
    const angle = Math.PI - Math.PI * step / ROAD.samples;
    return [center + radius * Math.cos(angle), cy + (upper ? -1 : 1) * radius * Math.sin(angle)];
  });
  const turns = steps.map((step, index) => {
    const center = x0 + radius + 2 * radius * index, upper = index % 2 === 0;
    const centerline = arc(center, upper);
    const apex = [center, cy + (upper ? -radius : radius)];
    const edge = cy + (upper ? -1 : 1) * (radius + half);
    const label = labels[index], blockTop = upper ? edge - LABEL.stem - label.height : edge + LABEL.stem;
    const textTop = upper ? blockTop : blockTop + label.pill.height + LABEL.pillGap;
    return {
      step, label, upper, centerline, apex, center,
      band: polygonPath(offsetBand(centerline.map((point) => point.map(roundCoordinate)), half).points),
      stem: { from: [center, roundCoordinate(edge)], to: [center, roundCoordinate(upper ? blockTop + label.height : blockTop)] },
      pillX: roundCoordinate(center - label.pill.width / 2),
      pillY: roundCoordinate(upper ? blockTop + label.height - label.pill.height : blockTop),
      titleY: roundCoordinate(textTop),
    };
  });

  const startStem = [[x0, cy + ROAD.stem], [x0, cy]];
  const endX = x0 + 2 * radius * steps.length, endDirection = lastUp ? -1 : 1;
  const endStem = [[endX, cy], [endX, cy + endDirection * ROAD.stem]];
  const tip = cy + endDirection * (ROAD.stem + ARROW.length);
  const arrow = polygonPath([[endX - ARROW.halfWidth, cy + endDirection * ROAD.stem], [endX, tip], [endX + ARROW.halfWidth, cy + endDirection * ROAD.stem]].map((point) => point.map(roundCoordinate)));
  const stemBand = (points) => polygonPath(offsetBand(points, half).points);

  const centerline = [startStem[0], ...turns.flatMap((turn) => turn.centerline), endStem[1]];
  const lengths = centerline.slice(1).map((point, index) => Math.hypot(point[0] - centerline[index][0], point[1] - centerline[index][1]));
  const dots = [];
  let carried = ROAD.dotPitch / 2;
  centerline.slice(1).forEach((point, index) => {
    const [ax, ay] = centerline[index];
    for (let at = carried; at < lengths[index]; at += ROAD.dotPitch) dots.push([roundCoordinate(ax + (point[0] - ax) * at / lengths[index]), roundCoordinate(ay + (point[1] - ay) * at / lengths[index])]);
    carried = (carried - lengths[index]) % ROAD.dotPitch;
    if (carried < 0) carried += ROAD.dotPitch;
  });

  const right = Math.max(endX + ARROW.halfWidth, ...turns.map((turn) => turn.center + turn.label.width / 2));
  const bottom = Math.max(cy + ROAD.stem + ROAD.shadowY, lastUp ? 0 : tip, cy + radius + half + LABEL.stem + reachDown);
  return {
    width: evenCeil(right + padding + ROAD.shadowX), height: evenCeil(bottom + padding),
    turns, dots, arrow, start: stemBand(startStem), end: stemBand(endStem), badgeSize: BADGE_SIZES[ICON.size].badgeSize,
  };
}

export function WindingRoadBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.turns.length, { palette: options.palette || colors.palette, theme });
  const edgeOf = (fill) => mixHex(fill, colors.strong, ROAD.edgeShade);
  const shapes = [
    { d: layout.start, fill: fills[0] },
    ...layout.turns.map((turn, index) => ({ d: turn.band, fill: fills[index] })),
    { d: layout.end, fill: fills.at(-1) },
    { d: layout.arrow, fill: fills.at(-1) },
  ];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g>
      {theme.mode !== "dark" && <g fill={colors.strong} opacity={ROAD.shadowOpacity} transform={`translate(${ROAD.shadowX} ${ROAD.shadowY})`}>
        {shapes.map((shape, index) => <path key={index} d={shape.d} />)}
      </g>}
      {shapes.map((shape, index) => <path key={index} d={shape.d} fill={shape.fill} stroke={edgeOf(shape.fill)} strokeWidth={ROAD.edge} strokeLinejoin="round" />)}
      <g fill={colors.surface}>{layout.dots.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={ROAD.dot} />)}</g>
      {layout.turns.map((turn, index) => <g key={index}>
        <Badge icon={turn.step.icon} size={ICON.size} radius="full" x={roundCoordinate(turn.apex[0] - layout.badgeSize / 2)} y={roundCoordinate(turn.apex[1] - layout.badgeSize / 2)} color={fills[index]} />
        <Connector x1={turn.stem.from[0]} y1={turn.stem.from[1]} x2={turn.stem.to[0]} y2={turn.stem.to[1]} color={edgeOf(fills[index])} lineWidth={1.5} />
        <circle cx={turn.stem.from[0]} cy={turn.stem.from[1]} r={LABEL.knob} fill={edgeOf(fills[index])} />
        <Pill pill={turn.label.pill} x={turn.pillX} y={turn.pillY} color={fills[index]} variant="solid" />
        <TextLines textLines={turn.label.title} x={turn.center} y={turn.titleY} anchor="middle" textColor={accentShade(fills[index], theme)} />
        <TextLines textLines={turn.label.description} x={turn.center} y={turn.titleY + turn.label.title.height + LABEL.titleGap} anchor="middle" textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
