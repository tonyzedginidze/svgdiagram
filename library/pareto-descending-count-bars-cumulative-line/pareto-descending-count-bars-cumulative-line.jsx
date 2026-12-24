import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  wrapLines,
  measureLines,
  styleGeometry,
  styleText,
  amountFormatter,
  sumAmounts,
  valueScale,
  evenCeil,
  useTheme,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({
  height: 240,
  labelWidth: 130,
  wordCap: 440,
  barWidth: 40,
});
export function paretoCounts(bars) {
  const sorted = bars
      .map((b, i) => ({ ...b, index: i }))
      .sort((a, b) => b.count - a.count || a.index - b.index),
    total = sumAmounts(bars.map((b) => b.count));
  return sorted.map((b, i) => ({
    ...b,
    cumulative:
      (sumAmounts(sorted.slice(0, i + 1).map((x) => x.count)) / total) * 100,
  }));
}
export function layoutPareto({ bars, unit }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    sorted = paretoCounts(bars),
    scale = valueScale([0, ...bars.map((b) => b.count)], { ticks: 5 }),
    format = amountFormatter([0, ...bars.map((b) => b.count), ...scale.ticks], undefined, localize.language);
  const ticks = scale.ticks.map((v) => ({
      value: v,
      text: measureLines([format(v)], {
        style: style.description,
        measureText,
      }),
    })),
    percentTicks = [0, 25, 50, 75, 100].map((v) => ({
      value: v,
      text: measureLines([localize.decimal(`${v}%`)], { style: style.description, measureText }),
    }));
  const columns = sorted.map((b) => ({
    ...b,
    name: wrapLines(b.label, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    detail: wrapLines(
      localize("{0}; cumulative {1}%", [format(b.count), localize.decimal(b.cumulative > 0 && b.cumulative < 0.1 ? "<0.1" : b.cumulative.toFixed(1))]),
      {
        style: style.description,
        maxWidth: PLOT.labelWidth * textScale,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      },
    ),
  }));
  const slotWidth =
      Math.max(
        PLOT.barWidth + gap,
        ...columns.map((c) => Math.max(c.name.width, c.detail.width)),
      ) + gap,
    left = padding + Math.max(...ticks.map((t) => t.text.width)) + gap,
    right = left + columns.length * slotWidth;
  const caption = wrapLines(
      localize("Count{0}; line: cumulative %", [unit ? " (" + unit + ")" : ""]),
      {
        style: style.title,
        maxWidth: right - left,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      },
    ),
    top = padding + caption.height + gap,
    plotHeight = Math.max(
      PLOT.height,
      scale.minimumLength(
        ticks.map((t) => t.text.height),
        gap,
      ),
    ),
    bottom = top + plotHeight,
    labelsY = bottom + gap;
  columns.forEach((c, i) => {
    c.x = left + (i + 0.5) * slotWidth;
    c.y = bottom - scale.position(c.count) * plotHeight;
    c.lineY = bottom - (c.cumulative / 100) * plotHeight;
  });
  const detailY = labelsY + Math.max(...columns.map((c) => c.name.height)) + 8,
    width = evenCeil(
      right +
        gap +
        Math.max(...percentTicks.map((t) => t.text.width)) +
        padding,
    ),
    note = wrapLines(
      localize("Descending counts; ties retain supplied order. Cumulative shares of the supplied total are rounded to 0.1%. No 80/20 conclusion is assumed."),
      {
        style: style.description,
        maxWidth: width - padding * 2,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      },
    ),
    noteY = detailY + Math.max(...columns.map((c) => c.detail.height)) + gap;
  return {
    width,
    height: evenCeil(noteY + note.height + padding),
    treatment,
    columns,
    left,
    right,
    top,
    bottom,
    zero: bottom - scale.position(0) * plotHeight,
    barWidth: PLOT.barWidth,
    caption,
    ticks: ticks.map((t) => ({
      ...t,
      y: bottom - scale.position(t.value) * plotHeight,
    })),
    percentTicks: percentTicks.map((t) => ({
      ...t,
      y: bottom - (t.value / 100) * plotHeight,
    })),
    labelsY,
    detailY,
    note,
    noteY,
  };
}
export function ParetoBody({ layout: l, options }) {
  const theme = useTheme(),
    color = options.accent ?? theme.colors.accent;
  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={l.width}
        height={l.height}
        fill={theme.colors.soft}
        border={false}
        finish="flat"
      />
      <TextLines textLines={l.caption} x={l.left} y={l.treatment.padding} />
      {l.ticks.map((t, i) => (
        <g key={i}>
          <Connector
            x1={l.left}
            y1={t.y}
            x2={l.right}
            y2={t.y}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
          <TextLines
            textLines={t.text}
            x={l.left - l.treatment.gap}
            y={t.y - t.text.height / 2}
            anchor="end"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      {l.percentTicks.map((t, i) => (
        <TextLines
          key={i}
          textLines={t.text}
          x={l.right + l.treatment.gap}
          y={t.y - t.text.height / 2}
          textColor={theme.colors.muted}
        />
      ))}
      {l.columns.map((c, i) => (
        <g key={i}>
          {c.count > 0 && (
            <rect
              x={c.x - l.barWidth / 2}
              y={c.y}
              width={l.barWidth}
              height={l.zero - c.y}
              fill={color}
              fillOpacity={0.25}
            />
          )}
          <TextLines textLines={c.name} x={c.x} y={l.labelsY} anchor="middle" />
          <TextLines
            textLines={c.detail}
            x={c.x}
            y={l.detailY}
            anchor="middle"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <path
        d={l.columns
          .map((c, i) => `${i ? "L" : "M"}${c.x} ${c.lineY}`)
          .join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
      {l.columns.map((c, i) => (
        <Marker
          key={i}
          x={c.x}
          y={c.lineY}
          size="sm"
          color={color}
          backdrop={theme.colors.soft}
        />
      ))}
      <Connector
        x1={l.left}
        y1={l.zero}
        x2={l.right}
        y2={l.zero}
        head={false}
      />
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
