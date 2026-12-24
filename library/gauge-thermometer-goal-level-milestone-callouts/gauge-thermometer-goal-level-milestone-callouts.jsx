import React from "react";
import {
  englishLabels,
  Callout, Connector, Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureCallout, mixHex, roundCoordinate, scopedId, useTheme, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The glass: the tube's outer and inner widths and its scaled length, and the bulb's outer and inner radii.
const TUBE = Object.freeze({ width: 36, inner: 20, length: 270, maxLength: 900, markGap: 5, cap: 14 });
const BULB = Object.freeze({ radius: 36, inner: 27 });
const SCALE = Object.freeze({ ticks: 6, tick: 9, minor: 5, gap: 6, labelGap: 5 });
const MARK = Object.freeze({ reach: 44, maxWidth: 170, gap: 8 });
const HEADLINE = Object.freeze({ gap: 26, maxWidth: 200, lineGap: 4 });
const PADDING = 24;

// A value's share of the goal in tenths of a percent, never read as zero or as complete when it is neither.
function shareOfGoal(value, target, localize) {
  if (value === 0) return localize.decimal("0%");
  const tenths = Math.round((value / target) * 1000);
  if (tenths === 0) return localize.decimal("<0.1%");
  if (tenths === 1000 && value < target) return localize.decimal(">99.9%");
  return localize.decimal(`${(tenths / 10).toFixed(1).replace(/\.0$/, "")}%`);
}

export function thermometerScale(value, target, milestones = []) {
  const scale = valueScale([0, value, target], { ticks: SCALE.ticks });
  const positions = [...milestones.map((milestone) => scale.position(milestone.value)), scale.position(target)];
  const gaps = positions.slice(1).map((position, index) => position - positions[index]);
  const length = Math.max(TUBE.length, ...gaps.map((gap) => TUBE.markGap / gap));
  if (!Number.isFinite(length) || length > TUBE.maxLength) throw new TypeError('milestones are too close together or to the goal to draw distinct marks on this scale');
  return { scale, length };
}

export function layoutThermometer({ prefix, suffix, valueLabel, value, targetLabel, target, milestones = [] }, measureText, localize = englishLabels) {
  const { scale, length } = thermometerScale(value, target, milestones);
  const format = amountFormatter([value, target, ...milestones.map((milestone) => milestone.value)], { prefix, suffix }, localize.language);
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const callout = (title, description) => measureCallout({ title, description }, { maxWidth: MARK.maxWidth, wordCap: MARK.maxWidth + 40, measureText });
  const marks = [...milestones.map((milestone) => ({ value: milestone.value, callout: callout(milestone.label, format(milestone.value)), goal: false })), { value: target, callout: callout(targetLabel, format(target)), goal: true }];
  const tickLabels = scale.ticks.map((tick) => wrapLines(tickFormat(tick), { style: TYPE_SCALE.small, maxWidth: 110, measureText }));
  const headline = [
    wrapEyebrow(valueLabel, { maxWidth: HEADLINE.maxWidth, wordCap: HEADLINE.maxWidth, measureText }),
    wrapLines(format(value), { style: TYPE_SCALE.display, maxWidth: HEADLINE.maxWidth, wordCap: HEADLINE.maxWidth + 80, measureText }),
    wrapLines(localize("{0} of {1}", [shareOfGoal(value, target, localize), format(target)]), { style: TYPE_SCALE.small, maxWidth: HEADLINE.maxWidth, measureText }),
  ];
  const headlineHeight = headline.reduce((sum, line) => sum + line.height, 0) + HEADLINE.lineGap * 2;
  const headlineWidth = Math.max(...headline.map((line) => line.width));

  const marksWidth = Math.max(...marks.map((mark) => mark.callout.width));
  const centerX = roundCoordinate(PADDING + marksWidth + MARK.reach + TUBE.width / 2);
  const scaleTop = PADDING + TUBE.cap + 8, scaleBottom = scaleTop + length;
  const levelY = (amount) => roundCoordinate(scaleBottom - scale.position(amount) * length);
  const bulbY = scaleBottom + BULB.radius - 6;

  // Callouts sit level with their marks; one that would touch the mark below it moves up.
  let ceiling = Infinity;
  const placed = marks.map((mark) => {
    const anchorY = levelY(mark.value);
    const y = Math.min(anchorY - mark.callout.lineY, ceiling - mark.callout.height - MARK.gap);
    ceiling = y;
    return { ...mark, anchorY, y: roundCoordinate(y) };
  });
  const tickRight = centerX + TUBE.width / 2 + SCALE.gap + SCALE.tick + SCALE.labelGap + Math.max(...tickLabels.map((label) => label.width));
  const headlineX = roundCoordinate(tickRight + HEADLINE.gap);
  const valueY = levelY(value);
  const top = Math.min(PADDING, ...placed.map((mark) => mark.y));
  const shiftY = PADDING - top;
  const headlineY = roundCoordinate(Math.min(Math.max(valueY - headlineHeight / 2, PADDING - shiftY), bulbY + BULB.radius - headlineHeight));

  return {
    width: evenCeil(headlineX + headlineWidth + PADDING),
    height: evenCeil(bulbY + BULB.radius + PADDING + shiftY),
    shiftY, centerX, scaleTop, scaleBottom, bulbY, valueY, marks: placed,
    ticks: scale.ticks.map((tick, index) => ({ y: levelY(tick), label: tickLabels[index] })),
    minors: scale.ticks.slice(1).map((tick, index) => roundCoordinate((levelY(tick) + levelY(scale.ticks[index])) / 2)),
    headline: { lines: headline, x: headlineX, y: headlineY }, tickRight,
  };
}

export function ThermometerBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { centerX, scaleTop, scaleBottom, bulbY, valueY } = layout;
  const glass = mixHex(colors.soft, colors.surface, 0.25);
  const tubeTop = scaleTop - TUBE.cap - 8;
  const columnGradient = scopedId("thermometer-column", [accent, light, dark]);
  const tickX = centerX + TUBE.width / 2 + SCALE.gap;
  let lineY = layout.headline.y;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <linearGradient id={columnGradient} gradientUnits="userSpaceOnUse" x1={centerX - TUBE.inner / 2} y1={0} x2={centerX + TUBE.inner / 2} y2={0}>
        <stop offset={0} stopColor={mixHex(accent, light, 0.28)} /><stop offset={0.4} stopColor={accent} /><stop offset={1} stopColor={mixHex(accent, dark, 0.22)} />
      </linearGradient>
    </defs>
    <g transform={`translate(0 ${layout.shiftY})`}>
      <rect x={centerX - TUBE.width / 2} y={tubeTop} width={TUBE.width} height={bulbY - tubeTop} rx={TUBE.width / 2} fill={glass} stroke={colors.line} strokeWidth={1.5} />
      <circle cx={centerX} cy={bulbY} r={BULB.radius} fill={glass} stroke={colors.line} strokeWidth={1.5} />
      <rect x={centerX - TUBE.width / 2 + 1} y={scaleBottom - 8} width={TUBE.width - 2} height={22} fill={glass} />
      <rect x={centerX - TUBE.inner / 2} y={scaleTop - 6} width={TUBE.inner} height={scaleBottom - scaleTop + 12} rx={TUBE.inner / 2} fill={mixHex(colors.edge, colors.surface, 0.3)} />

      <circle cx={centerX} cy={bulbY} r={BULB.inner} fill={accent} />
      <rect x={centerX - TUBE.inner / 2} y={valueY} width={TUBE.inner} height={bulbY - valueY} fill={`url(#${columnGradient})`} />
      <rect x={centerX - TUBE.inner / 2} y={valueY} width={TUBE.inner} height={1.5} fill={light} opacity={0.6} />
      <circle cx={centerX - BULB.inner * 0.34} cy={bulbY - BULB.inner * 0.34} r={BULB.inner * 0.22} fill={light} opacity={0.4} />
      <rect x={centerX - TUBE.width / 2 + 5} y={tubeTop + 16} width={3} height={scaleBottom - tubeTop - 30} rx={1.5} fill={light} opacity={0.7} />

      {layout.minors.map((y) => <rect key={y} x={tickX} y={y - 0.5} width={SCALE.minor} height={1} fill={colors.line} />)}
      {layout.ticks.map((tick) => <g key={tick.y}>
        <rect x={tickX} y={tick.y - 0.75} width={SCALE.tick} height={1.5} fill={colors.muted} />
        <TextLines textLines={tick.label} x={tickX + SCALE.tick + SCALE.labelGap} y={roundCoordinate(tick.y - tick.label.height / 2)} textColor={colors.muted} />
      </g>)}

      {layout.marks.map((mark) => <g key={mark.value}>
        <rect x={centerX - TUBE.width / 2 - 5} y={mark.anchorY - (mark.goal ? 1.5 : 1)} width={TUBE.width + 5} height={mark.goal ? 3 : 2} fill={mark.goal ? colors.strong : colors.muted} />
        <Callout callout={mark.callout} x={centerX - TUBE.width / 2 - MARK.reach} y={mark.y} side="left" anchorX={centerX - TUBE.width / 2 - 7} anchorY={mark.anchorY} />
      </g>)}

      <Connector x1={layout.tickRight + 6} y1={valueY} x2={layout.headline.x - 6} y2={valueY} color={accent} lineWidth={1.5} />
      {layout.headline.lines.map((line, index) => {
        const y = lineY;
        lineY += line.height + HEADLINE.lineGap;
        return <TextLines key={index} textLines={line} x={layout.headline.x} y={y} textColor={index === 1 ? colors.strong : colors.muted} />;
      })}
    </g>
  </g>;
}
