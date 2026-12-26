import React from "react";
import {
  englishLabels,
  Connector, DASHES, LegendItem, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, markerExtent,
  measureLegendItem, mixHex, readableInk, roundCoordinate, sampleQuantile, seriesColors, styleText, sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ width: 452, height: 245, gap: 49, strip: 157, pad: 15, legendGap: 17 });
const RANKS = [10, 25, 50, 75, 90];
const DELTA_DIGITS = 9;
const MARK = "sm";

function profilePath(points) {
  return points.map((point, index) => `${index ? "L" : "M"}${point.join(" ")}`).join("");
}

export function layoutPercentileShift({ beforeLabel, afterLabel, unit, samples }, measureText, options, localize = englishLabels) {
  const before = samples.filter(({ group }) => group === beforeLabel).map(({ value }) => value).sort((a, b) => a - b);
  const after = samples.filter(({ group }) => group === afterLabel).map(({ value }) => value).sort((a, b) => a - b);
  const paired = RANKS.map((rank) => ({ rank, b: sampleQuantile(before, rank / 100), a: sampleQuantile(after, rank / 100) }));
  const deltas = paired.map(({ a, b }) => sumAmounts([a, -b]));
  const fmt = amountFormatter(deltas, undefined, localize.language);
  const rounded = (value) => Number(value.toPrecision(DELTA_DIGITS));
  const signed = (value) => (value > 0 ? "+" : "") + fmt(rounded(value));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 172) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 365) });
  const deltaUnit = unit === "%" && localize.language ? localize("pp") : unit;
  const summary = wrapTitleBlock({
    eyebrow: localize("90th-percentile change"), title: signed(deltas.at(-1)) + " " + deltaUnit,
    description: localize("{0} minus {1}", [afterLabel, beforeLabel]),
  }, { measureText, style: styleText(options), maxWidth: 226, wordCap: 430 });
  const scale = valueScale([...before, ...after], { ticks: 6 });
  const axisFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const xLabels = scale.ticks.map((value) => fit(axisFormat(value)));
  const rankLabels = RANKS.map((rank) => fit("P" + rank, TYPE_SCALE.smallStrong));
  const left = Math.max(...rankLabels.map(({ width }) => width + VIEW.pad + 14), xLabels[0].width / 2 + VIEW.pad);
  const span = evenCeil(Math.max(VIEW.width, scale.minimumLength(xLabels.map(({ width }) => width), 11)));
  const right = left + span;
  const stripLabel = fit(localize("Change at matched rank"), TYPE_SCALE.smallStrong, 193);
  const key = [beforeLabel, afterLabel].map((label) => measureLegendItem({ label },
    { measureText, shape: "line", size: "sm", maxWidth: 172, wordCap: 365, style: { title: TYPE_SCALE.small } }));
  const keyY = Math.max(0, summary.height - Math.max(...key.map(({ height }) => height)));
  const start = summary.height + Math.max(55, stripLabel.height + 26);
  const bottom = start + VIEW.height;
  const x = (value) => roundCoordinate(left + span * scale.position(value));
  const y = (rank) => roundCoordinate(bottom - VIEW.height * rank / 100);
  const paths = [before, after].map((values) => values.map((value, i) => [x(value), y(100 * i / (values.length - 1))]));
  const rows = paired.map(({ rank, a, b }, i) => ({
    y: y(rank), a: x(a), b: x(b), label: rankLabels[i], delta: deltas[i],
    text: fit(signed(deltas[i]), TYPE_SCALE.smallStrong),
  }));
  const size = Math.max(...deltas.map(Math.abs));
  const labelReach = Math.max(...rows.map(({ text }) => text.width));
  const stripX = right + Math.max(VIEW.gap, labelReach + 21);
  const axisTitle = fit(localize("Observed value ({0})", [unit]), TYPE_SCALE.smallStrong);
  const rounding = deltas.some((value) => rounded(value) !== value) ? localize(" · changes rounded to nine significant digits") : "";
  const footer = fit(localize("Ranks use linear interpolation{0}", [rounding]), TYPE_SCALE.small, 385);
  const zero = stripX + VIEW.strip / 2;
  const keyX = Math.max(left + summary.width + 30, left + 220);
  const keyWidth = key.reduce((sum, { width }) => sum + width, 0) + VIEW.legendGap;
  const axisY = bottom + 8 + Math.max(...xLabels.map(({ height }) => height)) + 8;
  const footerY = axisY + axisTitle.height + 11;
  return {
    width: evenCeil(Math.max(stripX + VIEW.strip + labelReach + 6, stripX + stripLabel.width, keyX + keyWidth) + VIEW.pad),
    height: evenCeil(footerY + footer.height + VIEW.pad),
    left, right, top: start, bottom, paths, rows, summary, key, stripX, stripLabel, zero, axisTitle, axisY, footer, footerY, keyX, keyY,
    ticks: scale.ticks.map((tick, i) => ({ x: x(tick), text: xLabels[i] })),
    bars: rows.map(({ y, delta, text }) => ({ y, delta, length: size ? (delta / size) * VIEW.strip / 2 : 0, text })),
  };
}

export function PercentileShiftBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { left, right, top, bottom, paths, rows, summary, key, keyX, keyY, stripX, stripLabel, zero, axisTitle, axisY, footer, footerY, ticks, bars } = layout;
  const palette = seriesColors(2, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const bridgeOpacity = 0.11;
  const bridgeFill = mixHex(palette[1], background, 1 - bridgeOpacity);
  const backgrounds = [background, bridgeFill, colors.surface];
  const markInk = (color) => backgrounds.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), color);
  const inks = palette.map(markInk);
  const tieInk = markInk(colors.muted);
  const bridgeInk = markInk(mixHex(colors.accent, colors.surface, 0.51));
  const reach = markerExtent(MARK);
  let legendX = keyX;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {key.map((legendItem, i) => {
      const x = legendX;
      legendX += legendItem.width + VIEW.legendGap;
      return <LegendItem key={i} x={x} y={keyY} legendItem={legendItem} color={inks[i]} dash={i ? "dashed" : undefined} textColor={colors.muted} />;
    })}
    <TextLines x={stripX} y={top - 25} textLines={stripLabel} textColor={colors.strong} />
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.58} />
      <TextLines x={x} y={bottom + 8} textLines={text} anchor="middle" textColor={colors.muted} />
    </g>)}
    <path d={profilePath([...paths[0], ...paths[1].toReversed()]) + "Z"} fill={palette[1]} fillOpacity={bridgeOpacity} fillRule="evenodd" />
    {rows.map(({ y, a, b, label }, i) => <g key={i}>
      <Connector x1={left} x2={stripX + VIEW.strip} y1={y} y2={y} lineWidth={1} lineOpacity={0.55} />
      <TextLines x={left - 11} y={y - label.height / 2} textLines={label} anchor="end" textColor={colors.strong} />
      {Math.abs(a - b) > 2 * reach &&
        <Connector x1={Math.min(a,b) + reach} x2={Math.max(a,b) - reach} y1={y} y2={y}
          color={bridgeInk} lineWidth={4} cap="round" />}
    </g>)}
    {paths.map((points, index) => <path key={index}
      d={profilePath(points)} fill="none" stroke={inks[index]} strokeWidth={2} strokeDasharray={index ? DASHES.dashed : undefined} />)}
    {rows.map(({ y, a, b, delta }, index) => {
      if (!delta) return <Marker key={index} x={a} y={y} size={MARK} color={tieInk} />;
      const close = Math.abs(a - b) < 2 * reach;
      return <g key={index}>
        <Marker x={b} y={y} size={MARK} color={inks[0]} kind={close ? "hollow" : undefined} />
        {close ? <circle cx={a} cy={y} r={2.5} fill={inks[1]} /> : <Marker x={a} y={y} size={MARK} color={inks[1]} />}
      </g>;
    })}
    <Connector x1={zero} x2={zero} y1={top} y2={bottom} color={colors.muted} lineWidth={1} />
    {bars.map(({ y, delta, length, text }, i) => <g key={i}>
      {length !== 0 && <rect x={Math.min(zero, zero + length)} y={y - 5} width={Math.abs(length)} height={10} fill={inks[1]} />}
      <TextLines x={zero + length + (delta < 0 ? -6 : 6)} y={y - text.height / 2} anchor={delta < 0 ? "end" : "start"} textLines={text} textColor={colors.strong} />
    </g>)}
    <TextLines x={(left + right) / 2} y={axisY} anchor="middle" textLines={axisTitle} textColor={colors.strong} />
    <TextLines x={left} y={footerY} textLines={footer} textColor={colors.muted} />
  </g>;
}
