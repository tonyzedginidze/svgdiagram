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
  valuePosition,
  evenCeil,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({ height: 260, axisWidth: 150, wordCap: 480 });
const DASHES = Object.freeze([undefined, "7 4", "2 4"]);
export function layoutParallelCoordinates(
  { axes, series },
  measureText,
  options, localize = englishLabels,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const dimensions = axes.map((a) => {
    const format = amountFormatter([
        a.start,
        a.end,
        ...series.map((s) => s.values[axes.indexOf(a)]),
      ], undefined, localize.language),
      ticks = [...new Set([a.start, a.start / 2 + a.end / 2, a.end])].map(
        (v) => ({
          value: v,
          text: measureLines([format(v)], {
            style: style.description,
            measureText,
          }),
        }),
      ),
      caption = wrapLines(a.label + (a.unit ? ` (${a.unit})` : ""), {
        style: style.title,
        maxWidth: PLOT.axisWidth * textScale,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      });
    return {
      ...a,
      format,
      ticks,
      caption,
      width: Math.max(
        caption.width,
        ...ticks.map((t) => t.text.width * 2 + gap * 2),
        PLOT.axisWidth,
      ),
    };
  });
  const headHeight = Math.max(...dimensions.map((a) => a.caption.height)),
    top = padding + headHeight + gap + 12,
    bottom = top + PLOT.height;
  let x = padding;
  for (const a of dimensions) {
    a.x = x + a.width / 2;
    a.ticks = a.ticks.map((t) => ({
      ...t,
      y: bottom - valuePosition(t.value, a.start, a.end) * PLOT.height,
    }));
    x += a.width + gap;
  }
  const width = evenCeil(x - gap + padding),
    rows = series.map((s, i) => ({
      name: wrapLines(s.name, {
        style: style.title,
        maxWidth: 240 * textScale,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      }),
      detail: wrapLines(
        s.values
          .map(
            (v, j) =>
              `${axes[j].label}: ${dimensions[j].format(v)}${axes[j].unit ? " " + axes[j].unit : ""}`,
          )
          .join("; "),
        {
          style: style.description,
          maxWidth: width - padding * 2,
          wordCap: PLOT.wordCap * textScale,
          measureText,
        },
      ),
      points: s.values.map((v, j) => ({
        x: dimensions[j].x,
        y: bottom - valuePosition(v, axes[j].start, axes[j].end) * PLOT.height,
      })),
    }));
  let y = bottom + gap + 12;
  for (const r of rows) {
    r.y = y;
    y += r.name.height + 6 + r.detail.height + gap;
  }
  const note = wrapLines(
    localize("Each vertical axis has its own supplied range and unit, increasing upward. Lines connect one profile in dimension order; shape is not an overall score."),
    {
      style: style.description,
      maxWidth: width - padding * 2,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  return {
    width,
    height: evenCeil(y + note.height + padding),
    treatment,
    dimensions,
    top,
    bottom,
    rows,
    note,
    noteY: y,
  };
}
export function ParallelCoordinatesBody({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.rows.length, {
      ...options,
      accent: options.accent ?? theme.colors.accent,
    });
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
      {l.dimensions.map((a, i) => (
        <g key={i}>
          <TextLines
            textLines={a.caption}
            x={a.x}
            y={l.treatment.padding}
            anchor="middle"
          />
          <Connector x1={a.x} y1={l.top} x2={a.x} y2={l.bottom} head={false} />
        </g>
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <path
            d={r.points
              .map((p, j) => `${j ? "L" : "M"}${p.x} ${p.y}`)
              .join(" ")}
            fill="none"
            stroke={colors[i]}
            strokeWidth={2}
            strokeDasharray={DASHES[i]}
          />
          {r.points.map((p, j) => (
            <Marker
              key={j}
              x={p.x}
              y={p.y}
              size="sm"
              color={colors[i]}
              backdrop={theme.colors.soft}
            />
          ))}
          <Connector
            x1={l.treatment.padding}
            y1={r.y + r.name.height / 2}
            x2={l.treatment.padding + 20}
            y2={r.y + r.name.height / 2}
            head={false}
            color={colors[i]}
            dash={i === 0 ? undefined : i === 1 ? "dashed" : "dotted"}
          />
          <TextLines textLines={r.name} x={l.treatment.padding + 28} y={r.y} />
          <TextLines
            textLines={r.detail}
            x={l.treatment.padding}
            y={r.y + r.name.height + 6}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <ParallelAxisTicks layout={l} />
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}

function ParallelAxisTicks({ layout: l }) {
  const theme = useTheme();
  return (
    <g>
      {l.dimensions.map((a, i) => (
        <g key={i}>
          {a.ticks.map((t, j) => (
            <g key={j}>
              <Surface
                x={a.x - l.treatment.gap - t.text.width - 3}
                y={t.y - t.text.height / 2 - 2}
                width={t.text.width + 6}
                height={t.text.height + 4}
                radius={2}
                fill={theme.colors.soft}
                border={false}
                finish="flat"
              />
              <Connector
                x1={a.x - 4}
                y1={t.y}
                x2={a.x + 4}
                y2={t.y}
                head={false}
              />
              <TextLines
                textLines={t.text}
                x={a.x - l.treatment.gap}
                y={t.y - t.text.height / 2}
                anchor="end"
                textColor={theme.colors.muted}
              />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}
