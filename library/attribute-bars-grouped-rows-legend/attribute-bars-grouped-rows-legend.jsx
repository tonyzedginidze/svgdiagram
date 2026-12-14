import React from "react";
import {
  Divider, LegendItem, PROGRESS_BAR_SIZES, ProgressBar, StyleCard, TextLines, accentPaint,
  evenCeil, flowRows, measureLegendItem, measureProgressLabel, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Attribute labels grow for whole words without reducing the shared bar scale.
const ATTRIBUTE = Object.freeze({ minWidth: 96, maxWidth: 160, wordCap: 360 });
// Every option uses the same full-scale track; labels occupy a separate measured column.
const BAR = Object.freeze({ length: 240, size: "md", gap: 8 });
// Legend labels can wrap, and an unbroken option name can widen its entry.
const LEGEND = Object.freeze({ maxWidth: 180, wordCap: 280 });

export function layoutAttributeBars({ names, rows }, measureText, options) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const labels = rows.map(({ name }) => wrapLines(name, {
    style: text.title, measureText, maxWidth: ATTRIBUTE.maxWidth, wordCap: ATTRIBUTE.wordCap * textScale,
  }));
  const values = rows.map(({ bars }) => bars.map(({ label }) => measureProgressLabel(label, { measureText })));
  const labelWidth = evenCeil(Math.max(ATTRIBUTE.minWidth, ...labels.map(({ width }) => width)));
  const valueWidth = evenCeil(Math.max(...values.flat().map(({ width }) => width)));
  const entries = names.map((name) => {
    const label = wrapLines(name, { style: text.title, measureText, maxWidth: LEGEND.maxWidth, wordCap: LEGEND.wordCap * textScale });
    return measureLegendItem({ label: name }, { size: "sm", shape: "bar", maxWidth: Math.max(LEGEND.maxWidth, label.width), measureText, style: text });
  });
  const contentWidth = evenCeil(Math.max(labelWidth + gap + BAR.length + valueWidth, ...entries.map(({ width }) => width)));
  const legend = flowRows(entries, { maxWidth: contentWidth, gap, rowGap: BAR.gap, rowHeight: evenCeil(Math.max(...entries.map(({ height }) => height))) });
  const lineHeight = evenCeil(Math.max(...values.flat().map(({ text }) => text.height), PROGRESS_BAR_SIZES[BAR.size].thickness));
  const stackHeight = names.length * lineHeight + (names.length - 1) * BAR.gap;
  const rowHeight = evenCeil(Math.max(stackHeight, ...labels.map(({ height }) => height)) + padding * 2);
  const rowsTop = padding + legend.height + gap;
  const barX = padding + labelWidth + gap;
  return {
    width: contentWidth + padding * 2,
    height: rowsTop + rows.length * rowHeight + padding,
    treatment,
    ruleY: rowsTop,
    labelX: padding + (treatment.centered ? labelWidth / 2 : 0),
    anchor: treatment.centered ? "middle" : "start",
    legend: legend.lines.flatMap((line) => line.items.map(({ item, x }) => ({
      entry: item, x: padding + x + (treatment.centered ? (contentWidth - line.width) / 2 : 0), y: padding + line.y,
    }))),
    rows: rows.map((_, index) => {
      const y = rowsTop + index * rowHeight;
      return {
        label: labels[index], labelY: y + (rowHeight - labels[index].height) / 2, bottom: y + rowHeight,
        bars: values[index].map((label, optionIndex) => ({
          label, x: barX,
          y: y + (rowHeight - stackHeight) / 2 + optionIndex * (lineHeight + BAR.gap) + (lineHeight - PROGRESS_BAR_SIZES[BAR.size].thickness) / 2,
        })),
      };
    }),
  };
}

// A share fills the bar continuously; steps split it into equal parts, the filled ones in the option's color and the
// rest in the track's, over a track in the card's own color so the gap between every two steps shows.
function Bar({ bar, fill: { share, steps }, color }) {
  const { edge, backdrop } = useTheme().colors;
  const paint = steps
    ? { trackColor: backdrop, segments: Array.from({ length: steps.count }, (_, step) => ({ value: 1 / steps.count, color: step < steps.filled ? color : edge })) }
    : { value: share, color };
  return <ProgressBar {...bar} length={BAR.length} size={BAR.size} {...paint} />;
}

export function AttributeBarsBody({ rows, layout, options }) {
  const theme = useTheme();
  const accents = options.accents.map((color) => accentPaint(color, "outline", theme).icon);
  const { treatment } = layout;
  return (
    <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
      {layout.legend.map((item, index) => <LegendItem key={index} legendItem={item.entry} x={item.x} y={item.y} color={accents[index]} />)}
      <Divider x={treatment.padding} y={layout.ruleY} length={layout.width - treatment.padding * 2} />
      {layout.rows.map((row, index) => (
        <g key={index}>
          <TextLines textLines={row.label} x={layout.labelX} y={row.labelY} anchor={layout.anchor} />
          {row.bars.map((bar, optionIndex) => (
            <Bar key={optionIndex} bar={bar} fill={rows[index].bars[optionIndex]} color={accents[optionIndex]} />
          ))}
          {index < layout.rows.length - 1 && <Divider x={treatment.padding} y={row.bottom} length={layout.width - treatment.padding * 2} />}
        </g>
      ))}
    </StyleCard>
  );
}
