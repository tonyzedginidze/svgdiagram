import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  TextLines,
  wrapLines,
  styleGeometry,
  styleText,
  measureNumericAxis,
  NumericAxis,
  amountFormatter,
  itemColors,
  mixHex,
  useTheme,
  evenCeil,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({ labelWidth: 180, wordCap: 440, height: 24 });
export function layoutBullet({ axis, bands, bars }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const numeric = measureNumericAxis([0, ...bands.map((b) => b.end)], { language: localize.language,
      measureText,
      options,
    }),
    format = amountFormatter([
      0,
      ...bands.map((b) => b.end),
      ...bars.flatMap((b) => [b.value, b.target]),
    ], undefined, localize.language);
  const names = bars.map((b) =>
    wrapLines(b.label, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  );
  const left =
      padding + Math.max(...names.map((n) => n.width)) + gap + numeric.reach,
    at = (v) => left + numeric.scale.position(v) * numeric.length,
    barHeight = PLOT.height * textScale;
  const rows = bars.map((b, i) => ({
    name: names[i],
    value: at(b.value),
    target: at(b.target),
    detail: wrapLines(localize("Actual {0}; target {1}", [format(b.value), format(b.target)]), {
      style: style.description,
      maxWidth: numeric.length,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  }));
  let y = padding;
  for (const r of rows) {
    r.center = y + Math.max(r.name.height, barHeight) / 2;
    r.detailY = y + Math.max(r.name.height, barHeight) + 8;
    y = r.detailY + r.detail.height + gap;
  }
  const caption = wrapLines(
    `${axis.label}${axis.unit ? ` (${axis.unit})` : ""}`,
    {
      style: style.title,
      maxWidth: numeric.length,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const key = wrapLines(
    bands
      .map(
        (b, i) =>
          localize("{0}: {1} to {2}", [b.label, format(i ? bands[i - 1].end : 0), format(b.end)]),
      )
      .join("; "),
    {
      style: style.description,
      maxWidth: left + numeric.length - padding,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const captionY = y + numeric.height + gap,
    keyY = captionY + caption.height + gap;
  return {
    width: evenCeil(left + numeric.length + numeric.reach + padding),
    height: evenCeil(keyY + key.height + padding),
    treatment,
    numeric,
    left,
    zero: at(0),
    bands: bands.map((b, i) => ({
      start: at(i ? bands[i - 1].end : 0),
      end: at(b.end),
    })),
    rows,
    barHeight,
    axisY: y,
    caption,
    captionY,
    key,
    keyY,
  };
}
export function BulletBody({ layout: l, options }) {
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
      {l.rows.map((r, i) => (
        <g key={i}>
          <TextLines
            textLines={r.name}
            x={l.treatment.padding}
            y={r.center - r.name.height / 2}
          />
          {l.bands.map((b, j) => (
            <rect
              key={j}
              x={b.start}
              y={r.center - l.barHeight / 2}
              width={b.end - b.start}
              height={l.barHeight}
              fill={mixHex(
                theme.colors.surface,
                theme.colors.line,
                0.18 + (l.bands.length - 1 - j) * 0.18,
              )}
            />
          ))}
          {r.value > l.zero && (
            <rect
              x={l.zero}
              y={r.center - l.barHeight / 6}
              width={r.value - l.zero}
              height={l.barHeight / 3}
              fill={colors[i]}
            />
          )}
          <Connector
            x1={r.target}
            y1={r.center - l.barHeight / 2 - 3}
            x2={r.target}
            y2={r.center + l.barHeight / 2 + 3}
            head={false}
            color={theme.colors.strong}
            lineWidth={2}
          />
          <TextLines
            textLines={r.detail}
            x={l.left}
            y={r.detailY}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <NumericAxis axis={l.numeric} x={l.left} y={l.axisY} />
      <TextLines
        textLines={l.caption}
        x={l.left + l.numeric.length / 2}
        y={l.captionY}
        anchor="middle"
      />
      <TextLines
        textLines={l.key}
        x={l.treatment.padding}
        y={l.keyY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
