import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, measureBadgeLabel, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, measureLines, mixHex, roundCoordinate, seriesColors, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The outermost ring's radius; every inner radius follows from its value, so the full area enclosed by each ring is to scale.
const TARGET = Object.freeze({ radius: 160, rimX: 7, rimY: 9, separator: 3, rimShade: 0.28 });
// The dart enters the core from up and right at angle (degrees above the horizontal), its shaft reaching past the rim.
const DART = Object.freeze({ angle: 40, reach: 1.3, shaft: 3.5, tip: 9, vaneLength: 34, vaneSpread: 15, vaneSet: 6, nock: 5 });
// Rows start gap px right of the target; badge, text and value sit textGap apart, a rule ruleGap either side of it.
// Every ring's leader starts mid-band on one ray anchorRise degrees above the horizontal, so inner rings anchor lower
// and nearer the center, and leaders keep the rows' order without crossing.
const ROW = Object.freeze({ anchorRise: 14, gap: 64, badge: "sm", textGap: 12, ruleGap: 16, text: 210, wordCap: 330, pitchGap: 18, dot: 3.5 });

export const BULLSEYE_MIN_BAND_SHARE = (ROW.dot * 2 + TARGET.separator + 2) / TARGET.radius;

export function layoutBullseye({ levels, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(levels.map((level) => level.value), { prefix, suffix }, localize.language);
  const rows = levels.map((level, index) => {
    const title = wrapLines(level.title, { style: style.title, maxWidth: ROW.text, wordCap: ROW.wordCap, measureText });
    const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: ROW.text, wordCap: ROW.wordCap, measureText });
    const value = measureLines([format(level.value)], { style: TYPE_SCALE.display, measureText });
    const number = measureBadgeLabel(String(index + 1), { size: ROW.badge, measureText });
    return { title, description, value, number, height: Math.max(title.height + 2 + description.height, value.height) };
  });
  const badgeSize = BADGE_SIZES[ROW.badge].badgeSize;
  const textWidth = Math.ceil(Math.max(...rows.map((row) => Math.max(row.title.width, row.description.width))));
  const valueWidth = Math.ceil(Math.max(...rows.map((row) => row.value.width)));
  const listHeight = rows.reduce((sum, row) => sum + row.height, 0) + ROW.pitchGap * (rows.length - 1);

  const radii = levels.map((level) => TARGET.radius * Math.sqrt(level.value / levels[0].value));
  const radians = DART.angle * Math.PI / 180;
  const dartReach = TARGET.radius * DART.reach;
  const tail = [Math.cos(radians) * dartReach, -Math.sin(radians) * dartReach];
  const top = Math.min(-TARGET.radius, tail[1] - DART.vaneSpread - DART.vaneLength * Math.sin(radians));
  const targetSpan = TARGET.radius + TARGET.rimY - top, contentHeight = Math.max(targetSpan, listHeight);
  const cy = Math.round(padding + (contentHeight - targetSpan) / 2 - top);
  const cx = Math.round(padding + TARGET.radius);
  const listTop = Math.round(padding + (contentHeight - listHeight) / 2);
  const listX = Math.round(cx + Math.max(TARGET.radius, tail[0] + DART.vaneLength) + ROW.gap);
  let cursor = listTop;
  const placed = rows.map((row, index) => {
    const y = cursor + row.height / 2;
    cursor += row.height + ROW.pitchGap;
    const outer = radii[index], inner = radii[index + 1] ?? 0, middle = (outer + inner) / 2;
    const turn = -ROW.anchorRise * Math.PI / 180;
    const anchor = [roundCoordinate(cx + middle * Math.cos(turn)), roundCoordinate(cy + middle * Math.sin(turn))];
    const textX = listX + badgeSize + ROW.textGap, ruleX = textX + textWidth + ROW.ruleGap;
    return {
      ...row, index, anchor, y: roundCoordinate(y),
      badgeY: roundCoordinate(y - badgeSize / 2), titleY: roundCoordinate(y - (row.title.height + 2 + row.description.height) / 2),
      textX, ruleX, valueX: ruleX + ROW.ruleGap, valueY: roundCoordinate(y - row.value.height / 2),
      ruleTop: roundCoordinate(y - row.height / 2), ruleBottom: roundCoordinate(y + row.height / 2),
    };
  });

  const along = (distance, side = 0) => [cx + Math.cos(radians) * distance - Math.sin(radians) * side, cy - Math.sin(radians) * distance - Math.cos(radians) * side];
  const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  const vane = (side) => `M${point(along(dartReach - DART.vaneLength - DART.vaneSet, 0))}L${point(along(dartReach - DART.vaneSet, side * DART.vaneSpread))}L${point(along(dartReach + DART.nock, side * DART.vaneSpread))}L${point(along(dartReach - DART.vaneSet * 0.3, 0))}Z`;
  const width = evenCeil(placed[0].valueX + valueWidth + padding);
  return {
    width, height: evenCeil(contentHeight + padding * 2),
    cx, cy, radii, rows: placed, listX, badgeSize,
    dart: {
      shaft: { from: along(DART.tip), to: along(dartReach) }, tip: `M${point(along(0))}L${point(along(DART.tip + 4, DART.shaft))}L${point(along(DART.tip + 4, -DART.shaft))}Z`,
      vanes: [vane(1), vane(-1)],
    },
  };
}

export function BullseyeBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.radii.length, { palette: options.palette || colors.palette, theme });
  const { cx, cy, radii, dart } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <circle cx={cx + TARGET.rimX} cy={cy + TARGET.rimY} r={radii[0]} fill={mixHex(fills[0], colors.strong, TARGET.rimShade)} />
    {radii.map((radius, index) => <circle key={index} cx={cx} cy={cy} r={roundCoordinate(radius)} fill={fills[index]} stroke={colors.surface} strokeWidth={index ? TARGET.separator : 0} />)}
    <circle cx={cx} cy={cy} r={roundCoordinate(Math.min(radii.at(-1) * 0.42, 22))} fill={mixHex(fills.at(-1), colors.surface, 0.35)} stroke={colors.surface} strokeWidth={TARGET.separator} />
    <Connector x1={dart.shaft.from[0]} y1={dart.shaft.from[1]} x2={dart.shaft.to[0]} y2={dart.shaft.to[1]} color={colors.strong} lineWidth={DART.shaft} cap="round" />
    <path d={dart.tip} fill={colors.strong} />
    {dart.vanes.map((vane, index) => <path key={index} d={vane} fill={index ? accentShade(colors.accent, theme) : colors.accent} stroke={colors.surface} strokeWidth={1} strokeLinejoin="round" />)}
    {layout.rows.map((row) => <g key={row.index}>
      <Connector x1={row.anchor[0]} y1={row.anchor[1]} x2={layout.listX - 6} y2={row.y} color={colors.muted} lineWidth={1} />
      <circle cx={row.anchor[0]} cy={row.anchor[1]} r={ROW.dot} fill={colors.surface} stroke={colors.strong} strokeWidth={1.5} />
      <Badge label={row.number} size={ROW.badge} x={layout.listX} y={row.badgeY} color={fills[row.index]} radius="full" />
      <TextLines textLines={row.title} x={row.textX} y={row.titleY} textColor={colors.strong} />
      <TextLines textLines={row.description} x={row.textX} y={row.titleY + row.title.height + 2} textColor={colors.muted} />
      <Connector x1={row.ruleX} y1={row.ruleTop} x2={row.ruleX} y2={row.ruleBottom} lineWidth={1} />
      <TextLines textLines={row.value} x={row.valueX} y={row.valueY} textColor={accentShade(fills[row.index], theme)} />
    </g>)}
  </g>;
}
