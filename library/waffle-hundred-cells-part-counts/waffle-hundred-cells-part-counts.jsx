import React from "react";
import {
  englishLabels,
  Surface,
  TextLines,
  Marker,
  wrapLines,
  measureLines,
  styleGeometry,
  styleText,
  amountFormatter,
  itemColors,
  accentTint,
  useTheme,
  evenCeil,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({
  keyWidth: 220,
  wordCap: 440,
  cell: 22,
  cellGap: 3,
});
export function layoutWaffle({ segments, unit }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    values = segments.map((s) => s.count),
    format = amountFormatter(values, undefined, localize.language);
  const plotWidth = 10 * (PLOT.cell * textScale + PLOT.cellGap) - PLOT.cellGap,
    plotHeight = plotWidth,
    keyLeft = padding + plotWidth + gap;
  const rows = segments.map((s, i) => ({
    name: wrapLines(`${i + 1}. ${s.label}`, {
      style: style.title,
      maxWidth: PLOT.keyWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    value: measureLines([`${format(s.count)} / 100 (${format(s.count)}${localize.percent})`], {
      style: style.description,
      measureText,
    }),
  }));
  let y = padding;
  for (const r of rows) {
    r.y = y;
    y += r.name.height + 6 + r.value.height + gap;
  }
  const note = wrapLines(
    localize("Each cell = 1 unit (1% of the whole).{0} Numbered cells start nonzero parts; read left to right, top to bottom.", [unit ? localize(" Unit: {0}.", [unit]) : ""]),
    {
      style: style.description,
      maxWidth: plotWidth,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const noteY = padding + plotHeight + gap;
  const keyTexts = segments.map((_, i) =>
    measureLines([String(i + 1)], { style: style.title, measureText }),
  );
  const cells = [];
  for (const [index, s] of segments.entries())
    for (let i = 0; i < s.count; i++) {
      const n = cells.length;
      cells.push({
        index,
        first: i === 0,
        x: padding + (n % 10) * (PLOT.cell * textScale + PLOT.cellGap),
        y:
          padding + Math.floor(n / 10) * (PLOT.cell * textScale + PLOT.cellGap),
        size: PLOT.cell * textScale,
      });
    }
  return {
    width: evenCeil(
      keyLeft +
        16 +
        Math.max(...rows.map((r) => Math.max(r.name.width, r.value.width))) +
        padding,
    ),
    height: evenCeil(Math.max(noteY + note.height, y - gap) + padding),
    treatment,
    rows,
    keyLeft,
    note,
    noteY,
    keyTexts,
    cells,
  };
}
export function WaffleBody({ layout: l, options }) {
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
      {l.cells.map((c, i) => (
        <g key={i}>
          <rect
            x={c.x}
            y={c.y}
            width={c.size}
            height={c.size}
            rx={2}
            fill={accentTint(colors[c.index], theme)}
            stroke={colors[c.index]}
            strokeWidth={0.8}
          />
          {c.first && (
            <TextLines
              textLines={l.keyTexts[c.index]}
              x={c.x + c.size / 2}
              y={c.y + (c.size - l.keyTexts[c.index].height) / 2}
              anchor="middle"
            />
          )}
        </g>
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <Marker
            x={l.keyLeft + 4}
            y={r.y + r.name.height / 2}
            size="sm"
            color={colors[i]}
            backdrop={theme.colors.soft}
          />
          <TextLines textLines={r.name} x={l.keyLeft + 16} y={r.y} />
          <TextLines
            textLines={r.value}
            x={l.keyLeft + 16}
            y={r.y + r.name.height + 6}
            textColor={theme.colors.muted}
          />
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
