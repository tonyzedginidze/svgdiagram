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
  valueScale,
  amountFormatter,
  itemColors,
  useTheme,
  evenCeil,
  spreadLabels,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({
  width: 280,
  height: 300,
  labelWidth: 180,
  wordCap: 440,
  leader: 28,
  labelGap: 8,
});
export function layoutSlope(
  { axis, beforeLabel, afterLabel, changes },
  measureText,
  options, localize = englishLabels,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const values = changes.flatMap((r) => [r.before, r.after]),
    scale = valueScale(values, { ticks: 5 }),
    format = amountFormatter(values, undefined, localize.language),
    tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = scale.ticks.map((v) =>
    measureLines([tickFormat(v)], { style: style.description, measureText }),
  );
  const names = changes.map((r) =>
    wrapLines(r.aspect, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  );
  const labels = changes.map((row, i) =>
    [row.before, row.after].map((number) => {
      const value = measureLines([format(number)], {
        style: style.description,
        measureText,
      });
      return {
        name: names[i],
        value,
        height: names[i].height + value.height + 4,
      };
    }),
  );
  const labelWidth = Math.max(
    ...labels.flatMap((r) =>
      r.map((t) => Math.max(t.name.width, t.value.width)),
    ),
  );
  const headings = [beforeLabel, afterLabel].map((v) =>
    wrapLines(v, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  );
  const caption = wrapLines(
    `${axis.label}${axis.unit ? ` (${axis.unit})` : ""}`,
    {
      style: style.title,
      maxWidth: 400 * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const top =
    padding +
    caption.height +
    gap +
    Math.max(...headings.map((t) => t.height)) +
    gap +
    Math.max(...labels.flat().map((t) => t.height)) / 2;
  const height = Math.max(
    PLOT.height,
    scale.minimumLength(
      ticks.map((t) => t.height),
      gap,
    ),
    labels.reduce(
      (sum, r) => sum + Math.max(...r.map((t) => t.height)) + PLOT.labelGap,
      0,
    ),
  );
  const left =
      padding +
      Math.max(...ticks.map((t) => t.width)) +
      gap +
      labelWidth +
      PLOT.leader +
      gap,
    right = left + PLOT.width,
    bottom = top + height;
  const ys = changes.map((r) =>
    [r.before, r.after].map((v) => top + (1 - scale.position(v)) * height),
  );
  const placements = [0, 1].map((side) =>
    spreadLabels(
      labels.map((r, i) => ({ height: r[side].height, center: ys[i][side] })),
      {
        top: top - Math.max(...labels.map((r) => r[side].height)) / 2,
        gap: PLOT.labelGap,
      },
    ),
  );
  const rows = labels.map((r, i) => ({
    labels: r,
    ys: ys[i],
    tops: placements.map((a) => a[i]),
  }));
  const note = wrapLines(
    localize("Lines join the two supplied periods; they do not show intervening measurements."),
    {
      style: style.description,
      maxWidth: right + PLOT.leader + labelWidth - padding,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const noteY =
    Math.max(
      bottom + Math.max(...ticks.map((t) => t.height)) / 2,
      ...rows.flatMap((r) => r.tops.map((y, i) => y + r.labels[i].height)),
    ) + gap;
  return {
    width: evenCeil(right + PLOT.leader + labelWidth + padding),
    height: evenCeil(noteY + note.height + padding),
    treatment,
    top,
    bottom,
    left,
    right,
    rows,
    ticks: scale.ticks.map((v, i) => ({
      y: top + (1 - scale.position(v)) * height,
      text: ticks[i],
    })),
    caption,
    headings,
    headingY: padding + caption.height + gap,
    note,
    noteY,
  };
}
export function SlopeBody({ layout: l, options }) {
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
      <TextLines
        textLines={l.caption}
        x={l.treatment.padding}
        y={l.treatment.padding}
      />
      {l.headings.map((t, i) => (
        <TextLines
          key={i}
          textLines={t}
          x={i ? l.right : l.left}
          y={l.headingY}
          anchor="middle"
        />
      ))}
      {l.ticks.map((t, i) => (
        <g key={i}>
          <TextLines
            textLines={t.text}
            x={l.treatment.padding}
            y={t.y - t.text.height / 2}
            textColor={theme.colors.muted}
          />
          <Connector
            x1={l.left}
            y1={t.y}
            x2={l.right}
            y2={t.y}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
        </g>
      ))}
      {[l.left, l.right].map((x, i) => (
        <Connector
          key={i}
          x1={x}
          y1={l.top}
          x2={x}
          y2={l.bottom}
          head={false}
          color={theme.colors.line}
        />
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <Connector
            x1={l.left}
            y1={r.ys[0]}
            x2={l.right}
            y2={r.ys[1]}
            head={false}
            color={colors[i]}
            lineWidth={2}
          />
          {r.labels.map((label, j) => {
            const x = j ? l.right : l.left,
              keyX = x + (j ? PLOT.leader : -PLOT.leader),
              center = r.tops[j] + label.height / 2;
            return (
              <g key={j}>
                <Connector
                  x1={x}
                  y1={r.ys[j]}
                  x2={keyX + (j ? -4 : 4)}
                  y2={center}
                  head={false}
                  color={colors[i]}
                  lineWidth={1}
                />
                <Marker
                  x={x}
                  y={r.ys[j]}
                  size="sm"
                  color={colors[i]}
                  backdrop={theme.colors.soft}
                />
                <TextLines
                  textLines={label.name}
                  x={keyX}
                  y={r.tops[j]}
                  anchor={j ? "start" : "end"}
                />
                <TextLines
                  textLines={label.value}
                  x={keyX}
                  y={r.tops[j] + label.name.height + 4}
                  anchor={j ? "start" : "end"}
                  textColor={theme.colors.muted}
                />
              </g>
            );
          })}
        </g>
      ))}
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
