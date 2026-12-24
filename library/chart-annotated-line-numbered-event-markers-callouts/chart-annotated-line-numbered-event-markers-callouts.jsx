import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  Badge,
  TextLines,
  measureBadgeLabel,
  badgeDimensions,
  wrapLines,
  measureLines,
  styleGeometry,
  styleText,
  valueScale,
  amountFormatter,
  placePointLabels,
  markerExtent,
  accentTint,
  accentShade,
  useTheme,
  evenCeil,
  roundCoordinate,
  TextFitError,
} from "svgdiagram-ai/kit";

// Plot area: the smallest drawn height, the narrowest column per period, and the wrap width of a period label.
const PLOT = Object.freeze({ minHeight: 230, minPitch: 52, periodWidth: 64 });
// The metric line, and the markers on its first and last values.
const LINE = Object.freeze({ width: 2.5, endMarker: "sm" });
// Event markers on the line and in their callouts, and how much further out a callout may sit on a leader.
const EVENT = Object.freeze({ badge: "xs", leader: 22 });
// Callout cards: inner padding, the gap between the number and the text, the text's wrap width.
const CALLOUT = Object.freeze({ padX: 10, padY: 8, numberGap: 8, maxWidth: 176 });
// The structural note under the plot.
const CAPTION = "Events noted at their period";

const pointsPath = (points) => points.map(([x, y]) => `${x} ${y}`).join(" L");

function measureCallout(event, number, valueText, style, textScale, measureText) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: CALLOUT.maxWidth * textScale, wordCap: Infinity, measureText });
  const label = wrap(event.label, style.title);
  const value = measureLines([valueText], { style: style.description, measureText });
  const description = event.description === undefined ? null : wrap(event.description, style.description);
  const badge = measureBadgeLabel(number, { size: EVENT.badge, measureText });
  const badgeSize = badgeDimensions(EVENT.badge).badgeSize;
  const textWidth = Math.max(label.width, value.width, description ? description.width : 0);
  const textHeight = label.height + value.height + (description ? description.height : 0);
  return {
    label,
    value,
    description,
    badge,
    badgeSize,
    width: evenCeil(CALLOUT.padX * 2 + badgeSize + CALLOUT.numberGap + textWidth),
    height: evenCeil(CALLOUT.padY * 2 + Math.max(badgeSize, textHeight)),
  };
}

export function layoutAnnotatedLine({ categories, values, valueLabel, events, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const nonnegative = values.every((value) => value >= 0);
  const scale = valueScale(nonnegative ? [0, ...values, Math.max(...values) === 0 ? 1 : 0] : values, { ticks: 5 });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language),
    format = amountFormatter(values, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: style.description, measureText }) }));
  const periods = categories.map((label) => wrapLines(label, { style: style.description, maxWidth: PLOT.periodWidth * textScale, wordCap: 120 * textScale, measureText }));
  const axisName = wrapLines(valueLabel, { style: style.title, maxWidth: 360 * textScale, wordCap: Infinity, measureText });
  const caption = measureLines([localize(CAPTION)], { style: style.description, measureText });

  const indexOf = new Map(categories.map((label, index) => [label, index]));
  const callouts = events.map((event, index) => {
    const at = indexOf.get(event.position);
    return { at, ...measureCallout(event, String(index + 1), format(values[at]), style, textScale, measureText) };
  });
  const ends = [0, values.length - 1].filter(at => !callouts.some(callout => callout.at === at)).map((at) => ({ at, text: measureLines([format(values[at])], { style: style.title, measureText }) }));

  const pitch = Math.max(PLOT.minPitch * textScale, ...periods.map((block) => block.width + gap));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width)),
    tickHeight = Math.max(...ticks.map((tick) => tick.text.height));
  const left = padding + tickWidth + gap,
    annotationWidth = Math.max(...callouts.map(callout => callout.width)),
    endpointInset = Math.max(pitch / 2, annotationWidth / 2 + gap);
  const plotTop = padding + axisName.height + gap / 2;
  const plotHeight = Math.max(PLOT.minHeight * textScale, scale.minimumLength(ticks.map((tick) => tick.text.height), gap));
  // Callouts first look for clear space inside the plot; only when none fits does the plot gain headroom above its
  // highest tick: what one callout over the highest value needs beyond the space the scale already leaves there.
  const annotationRoom = Math.max(...callouts.map(callout => callout.height)) + gap * 2;
  const labelsByPeriod = [...callouts.map(callout => ({ at: callout.at, width: callout.width })), ...ends.map(end => ({ at: end.at, width: end.text.width }))].sort((a, b) => a.at - b.at);
  const annotationPitch = Math.max(pitch, ...labelsByPeriod.slice(1).map((label, index) => ((labelsByPeriod[index].width + label.width) / 2 + gap) / (label.at - labelsByPeriod[index].at)));
  const place = (headroom, footroom = 0, inset = pitch / 2, periodPitch = pitch) => {
    const right = left + 2 * inset + periodPitch * (categories.length - 1);
    const xAt = index => roundCoordinate(left + inset + index * periodPitch);
    const bottom = roundCoordinate(plotTop + headroom + plotHeight);
    const yAt = (value) => roundCoordinate(bottom - scale.position(value) * plotHeight);
    const points = values.map((value, index) => [xAt(index), yAt(value)]);
    const segments = points.slice(1).map((point, index) => ({ first: points[index], last: point }));
    const placed = placePointLabels(
      [
        ...callouts.map((callout, index) => ({ key: `event ${index + 1}`, x: points[callout.at][0], y: points[callout.at][1], reach: callout.badgeSize / 2, text: callout, callout })),
        ...ends.map((end) => ({ key: `value ${categories[end.at]}`, x: points[end.at][0], y: points[end.at][1], reach: markerExtent(LINE.endMarker), text: end.text, end })),
      ],
      { bounds: { x: left, y: plotTop, width: right - left, height: bottom + footroom - plotTop }, gap, obstacles: segments, round: true, leader: EVENT.leader * textScale },
    );
    return { right, xAt, bottom, labelBottom: Math.max(bottom, ...placed.map(point => point.label.y + point.label.height)), yAt, points, placed };
  };
  const aboveHighest = (1 - scale.position(Math.max(...values))) * plotHeight;
  const headroom = Math.max(0, Math.max(...callouts.map((callout) => callout.height)) + gap + callouts[0].badgeSize - aboveHighest);
  let plot, placementError;
  const capacities = [[0], [headroom], [Math.max(headroom, annotationRoom), annotationRoom, endpointInset, annotationPitch]];
  for (const capacity of capacities) {
    try {
      plot = place(...capacity);
      break;
    } catch (error) {
      if (!(error instanceof TextFitError)) throw error;
      placementError = error;
    }
  }
  if (!plot) throw placementError;
  const { right, xAt, bottom, yAt, points, placed } = plot;

  const periodY = plot.labelBottom + gap / 2;
  const captionY = periodY + Math.max(...periods.map((block) => block.height)) + gap;
  return {
    width: evenCeil(Math.max(right + padding, axisName.width + padding * 2)),
    height: evenCeil(captionY + caption.height + padding),
    treatment,
    left,
    right,
    plotTop,
    bottom,
    nonnegative,
    axisName: { block: axisName, x: padding, y: padding },
    caption: { block: caption, x: left, y: captionY },
    ticks: ticks.map((tick) => ({ ...tick, y: yAt(tick.value), x: left - gap, height: tickHeight })),
    periods: periods.map((block, index) => ({ block, x: xAt(index), y: periodY })),
    points,
    events: placed.filter((point) => point.callout).map(({ x, y, callout, label, leader }) => ({ x, y, callout, box: label, leader })),
    ends: placed.filter((point) => point.end).map(({ x, y, end, label }) => ({ x, y, text: end.text, box: label })),
  };
}

export function AnnotatedLineBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    tint = accentTint(accent, theme),
    shade = accentShade(accent, theme);
  const first = l.points[0],
    final = l.points.at(-1);
  const area = `M${first[0]} ${l.bottom} L${pointsPath(l.points)} L${final[0]} ${l.bottom} Z`;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <Surface x={l.left} y={l.plotTop} width={l.right - l.left} height={l.bottom - l.plotTop} fill={theme.colors.surface} border={false} finish="flat" radius={0} />
      <TextLines textLines={l.axisName.block} x={l.axisName.x} y={l.axisName.y} textColor={theme.colors.strong} />
      {l.ticks.map((tick, index) => (
        <g key={index}>
          <Connector x1={l.left} y1={tick.y} x2={l.right} y2={tick.y} color={index === 0 ? theme.colors.line : theme.colors.edge} lineWidth={1} />
          <TextLines textLines={tick.text} x={tick.x} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.nonnegative && <path d={area} fill={tint} />}
      {l.events.map((event, index) => (
        <Connector key={index} x1={event.x} y1={event.y} x2={event.x} y2={l.bottom} color={theme.colors.line} lineWidth={1} dash="dotted" />
      ))}
      <path d={`M${pointsPath(l.points)}`} fill="none" stroke={accent} strokeWidth={LINE.width} strokeLinejoin="round" strokeLinecap="round" />
      {l.ends.map((end, index) => (
        <g key={index}>
          <Marker x={end.x} y={end.y} size={LINE.endMarker} color={accent} backdrop={theme.colors.surface} />
          <TextLines textLines={end.text} x={end.box.x} y={end.box.y} textColor={theme.colors.strong} />
        </g>
      ))}
      {l.events.map(({ x, y, callout, box, leader }, index) => {
        const half = callout.badgeSize / 2;
        const textX = box.x + CALLOUT.padX + callout.badgeSize + CALLOUT.numberGap;
        const labelY = box.y + CALLOUT.padY;
        const valueY = labelY + callout.label.height;
        return (
          <g key={index}>
            {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={theme.colors.line} lineWidth={1} />}
            <Badge label={callout.badge} size={EVENT.badge} x={x - half} y={y - half} radius="full" color={accent} variant="solid" />
            <Surface x={box.x} y={box.y} width={box.width} height={box.height} />
            <Badge label={callout.badge} size={EVENT.badge} x={box.x + CALLOUT.padX} y={labelY} radius="full" color={accent} variant="solid" shell={false} />
            <TextLines textLines={callout.label} x={textX} y={labelY} textColor={theme.colors.strong} />
            <TextLines textLines={callout.value} x={textX} y={valueY} textColor={shade} />
            {callout.description && <TextLines textLines={callout.description} x={textX} y={valueY + callout.value.height} textColor={theme.colors.muted} />}
          </g>
        );
      })}
      {l.periods.map((period, index) => (
        <TextLines key={index} textLines={period.block} x={period.x} y={period.y} anchor="middle" textColor={theme.colors.muted} />
      ))}
      <TextLines textLines={l.caption.block} x={l.caption.x} y={l.caption.y} textColor={theme.colors.muted} />
    </g>
  );
}
