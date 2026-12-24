import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, accentTint, amountFormatter, measureLines, roundCoordinate, styleGeometry,
  styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The group name column before the typography scale, widened by wordCap for one long word.
const NAME = Object.freeze({ width: 160, wordCap: 280 });
// The shared scale: its shortest length and the number of ticks asked of it.
const SCALE = Object.freeze({ length: 480, ticks: 6 });
// One row: its height, the box's height, the whisker end caps, and the median mark's height and weight.
const ROW = Object.freeze({ height: 44, box: 22, cap: 10, median: 30, medianWidth: 3, whiskerWidth: 1.5 });
// The key row: a specimen box at these shares of the scale length, and the rise of each part's leader to its label.
const KEY = Object.freeze({ parts: [0.12, 0.32, 0.5, 0.68, 0.88], leader: 12, gap: 3 });
const KEY_LABELS = Object.freeze(["Lowest", "Lower quarter", "Middle", "Upper quarter", "Highest"]);

export function layoutBoxPlot({ valueLabel, groups, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const amounts = groups.flatMap((group) => [group.start, group.lowerQuartile, group.median, group.upperQuartile, group.end]);
  const scale = valueScale(amounts, { ticks: SCALE.ticks });
  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const format = amountFormatter(amounts, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const names = groups.map((group) => wrapLines(group.name, { style: style.title, maxWidth: NAME.width * textScale, wordCap: NAME.wordCap * textScale, measureText }));
  const medians = groups.map((group) => measureLines([format(group.median)], { style: TYPE_SCALE.bodyStrong, measureText }));
  const keyLabels = KEY_LABELS.map((label) => measureLines([localize(label)], { style: TYPE_SCALE.small, measureText }));
  const nameWidth = Math.ceil(Math.max(...names.map((name) => name.width)));
  const scaleLeft = padding + nameWidth + gap;
  const keySpan = keyLabels.reduce((sum, label) => sum + label.width + gap, 0) / (KEY.parts.at(-1) - KEY.parts[0]);
  const length = roundCoordinate(Math.max(SCALE.length * textScale, scale.minimumLength(ticks.map((tick) => tick.text.width), gap), keySpan));
  const at = (value) => roundCoordinate(scaleLeft + scale.position(value) * length);
  const medianLeft = scaleLeft + length + gap;

  const keyLabelTop = padding;
  const keyY = roundCoordinate(keyLabelTop + keyLabels[0].height + KEY.gap + KEY.leader + ROW.median / 2);
  const rowsTop = keyY + ROW.median / 2 + gap;
  const rowHeight = Math.max(ROW.height, ...names.map((name) => name.height + gap));
  const rows = groups.map((group, i) => {
    const y = roundCoordinate(rowsTop + i * rowHeight + rowHeight / 2);
    return { y, name: names[i], median: medians[i], x: [group.start, group.lowerQuartile, group.median, group.upperQuartile, group.end].map(at) };
  });
  const axisY = rowsTop + groups.length * rowHeight;
  const tickTop = axisY + 6;
  const caption = measureLines([[valueLabel, suffix && `(${suffix})`].filter(Boolean).join(" ")], { style: TYPE_SCALE.smallStrong, measureText });
  const captionTop = tickTop + ticks[0].text.height + gap / 2;
  const right = Math.max(medianLeft + Math.max(...medians.map((median) => median.width)), at(scale.max) + ticks.at(-1).text.width / 2);
  return {
    padding, scaleLeft, length, rowsTop, rowHeight, axisY, tickTop, rows, medianLeft, caption, captionTop,
    ticks: ticks.map((tick) => ({ ...tick, x: at(tick.value) })),
    key: { y: keyY, labelTop: keyLabelTop, x: KEY.parts.map((share) => roundCoordinate(scaleLeft + share * length)), labels: keyLabels },
    width: roundCoordinate(right + padding),
    height: roundCoordinate(captionTop + caption.height + padding),
  };
}

function Box({ x, y, accent, theme }) {
  const [start, lower, median, upper, end] = x;
  return (
    <g>
      {end > start && <Connector x1={start} y1={y} x2={end} y2={y} lineWidth={ROW.whiskerWidth} color={theme.colors.muted} />}
      {[start, end].map((cap, i) => <Connector key={i} x1={cap} y1={y - ROW.cap / 2} x2={cap} y2={y + ROW.cap / 2} lineWidth={ROW.whiskerWidth} color={theme.colors.muted} />)}
      <rect x={lower} y={y - ROW.box / 2} width={Math.max(0, upper - lower)} height={ROW.box} fill={accentTint(accent, theme)} stroke={accent} strokeWidth={1} />
      <Connector x1={median} y1={y - ROW.median / 2} x2={median} y2={y + ROW.median / 2} lineWidth={ROW.medianWidth} color={accent} />
    </g>
  );
}

export function BoxPlotBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      <Box x={l.key.x} y={l.key.y} accent={theme.colors.muted} theme={theme} />
      {l.key.labels.map((label, i) => (
        <g key={i}>
          <Connector x1={l.key.x[i]} y1={l.key.labelTop + label.height + KEY.gap} x2={l.key.x[i]} y2={l.key.y - ROW.median / 2 - 2} lineWidth={1} />
          <TextLines textLines={label} x={l.key.x[i]} y={l.key.labelTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.ticks.map((tick, i) => (
        <g key={i}>
          <Connector x1={tick.x} y1={l.rowsTop} x2={tick.x} y2={l.axisY} lineWidth={1} />
          <TextLines textLines={tick.text} x={tick.x} y={l.tickTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.rows.map((row, i) => (
        <g key={i}>
          <TextLines textLines={row.name} x={l.padding} y={roundCoordinate(row.y - row.name.height / 2)} textColor={theme.colors.strong} />
          <Box x={row.x} y={row.y} accent={accent} theme={theme} />
          <TextLines textLines={row.median} x={l.medianLeft} y={roundCoordinate(row.y - row.median.height / 2)} textColor={theme.colors.strong} />
        </g>
      ))}
      <TextLines textLines={l.caption} x={l.scaleLeft} y={l.captionTop} textColor={theme.colors.muted} />
    </g>
  );
}
