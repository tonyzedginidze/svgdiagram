import React from "react";
import {
  englishLabels,
  monotoneTangents,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  measureLines,
  wrapLines,
  wrapTitleBlock,
  amountFormatter,
  valueScale,
  styleGeometry,
  styleText,
  rampColors,
  roundCoordinate,
  useTheme,
} from "svgdiagram-ai/kit";

// The plot's base width before the typography scale; periods divide it evenly from edge to edge.
const PLOT = Object.freeze({ width: 600 });
// The step between neighbouring baselines before the typography scale, the height of the scale's top value in steps
// (above 1, so a row overlaps the rows behind it), and the clear space kept between stacked row names.
const ROW = Object.freeze({ pitch: 46, reach: 2.4, nameGap: 4 });
// Widest wrap for a row's name and peak caption, before the typography scale.
const NAME = Object.freeze({ maxWidth: 150 });
// The value ruler beside the back row: its tick length and the gap to each tick label.
const RULER = Object.freeze({ tick: 5, labelGap: 6 });
// The line along each ridge's top edge, and the tick under each period.
const EDGE = Object.freeze({ width: 1.5, tick: 4 });
// The back row is mixed this far toward the card surface and the front row this far.
const RAMP = Object.freeze({ faintest: 0.84, deepest: 0.3 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// The top edge of one ridge through its exact amounts, as an SVG path starting at the first period.
function ridgeEdge(xs, ys, pitch) {
  const slopes = monotoneTangents(xs, ys);
  const curves = xs.slice(1).map((x, i) => (
    `C${point(xs[i] + pitch / 3, ys[i] + (slopes[i] * pitch) / 3)} ${point(x - pitch / 3, ys[i + 1] - (slopes[i + 1] * pitch) / 3)} ${point(x, ys[i + 1])}`
  ));
  return `M${point(xs[0], ys[0])} ${curves.join(" ")}`;
}

export function layoutRidgeline({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const amounts = series.flatMap((entry) => entry.values);
  const format = amountFormatter(amounts, { prefix, suffix }, localize.language);
  const scale = valueScale([0, ...amounts], { ticks: 3 });
  const formatTick = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);

  const names = series.map((entry) => {
    const peak = Math.max(...entry.values);
    return wrapTitleBlock(
      { title: entry.name, description: localize("Peak {0} · {1}", [format(peak), categories[entry.values.indexOf(peak)]]) },
      { maxWidth: NAME.maxWidth * textScale, wordCap: 480, measureText, style },
    );
  });
  const periods = categories.map((category) => measureLines([category], { style: style.description, measureText }));
  const tickLabels = scale.ticks.map((value) => measureLines([formatTick(value)], { style: TYPE_SCALE.small, measureText }));
  const nameWidth = Math.max(...names.map((block) => block.width));
  const periodWidth = Math.max(...periods.map((block) => block.width));
  const tickHeight = Math.max(...tickLabels.map((block) => block.height));

  const plotWidth = Math.max(PLOT.width * textScale, (periodWidth + gap) * (categories.length - 1));
  const pitch = plotWidth / (categories.length - 1);
  const rowPitch = roundCoordinate(Math.max(ROW.pitch * textScale, Math.max(...names.map((block) => block.height)) + ROW.nameGap));
  const reach = roundCoordinate(rowPitch * ROW.reach);

  const top = padding + tickHeight / 2;
  const x = padding + Math.max(nameWidth + gap, periods[0].width / 2);
  const xs = categories.map((_, i) => x + i * pitch);
  const baselines = series.map((_, k) => roundCoordinate(top + reach + k * rowPitch));
  const bottom = baselines.at(-1);

  const rows = series.map((entry, k) => {
    const edge = ridgeEdge(xs, entry.values.map((amount) => baselines[k] - scale.position(amount) * reach), pitch);
    return {
      baseline: baselines[k],
      edge,
      area: `${edge} L${point(xs.at(-1), baselines[k])} L${point(xs[0], baselines[k])} Z`,
      name: names[k],
      nameTop: roundCoordinate(baselines[k] - names[k].height),
    };
  });

  const rulerX = roundCoordinate(x + plotWidth + gap);
  const tickLabelX = rulerX + RULER.tick + RULER.labelGap;
  const ticks = scale.ticks.map((value, i) => {
    const y = roundCoordinate(baselines[0] - scale.position(value) * reach);
    return { y, label: tickLabels[i], labelTop: roundCoordinate(y - tickLabels[i].height / 2) };
  });

  const periodTop = bottom + EDGE.tick + gap / 2;
  const periodHeight = Math.max(...periods.map((block) => block.height));
  const right = Math.max(tickLabelX + Math.max(...tickLabels.map((block) => block.width)), x + plotWidth + periods.at(-1).width / 2);
  const note = wrapLines(
    localize("Height above a row's own baseline is its amount, exact at each period · Every row uses the scale at top right · Front rows cover the rows behind"),
    { style: style.description, maxWidth: right - padding, measureText },
  );
  const noteTop = roundCoordinate(periodTop + periodHeight + gap);

  return {
    x: roundCoordinate(x),
    plotRight: roundCoordinate(x + plotWidth),
    nameX: roundCoordinate(x - gap),
    top: roundCoordinate(top),
    bottom,
    xs: xs.map(roundCoordinate),
    rows,
    rulerX,
    rulerTop: roundCoordinate(baselines[0] - reach),
    rulerBottom: baselines[0],
    tickLabelX,
    ticks,
    periods,
    periodTop: roundCoordinate(periodTop),
    note,
    noteTop,
    noteX: padding,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

export function RidgelineBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const fills = rampColors(accent, l.rows.length, { faintest: RAMP.faintest, deepest: RAMP.deepest, theme });
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      {l.xs.map((x, i) => (
        <g key={i}>
          <Connector x1={x} y1={l.top} x2={x} y2={l.bottom + EDGE.tick} lineWidth={1} />
          <TextLines textLines={l.periods[i]} x={x} y={l.periodTop} anchor="middle" textColor={theme.colors.body} />
        </g>
      ))}
      {l.rows.map((row, k) => (
        <g key={k}>
          <path d={row.area} fill={fills[k]} />
          <path d={row.edge} fill="none" stroke={accent} strokeWidth={EDGE.width} strokeLinejoin="round" strokeLinecap="round" />
          <Connector x1={l.x} y1={row.baseline} x2={l.plotRight} y2={row.baseline} lineWidth={1} />
          <TitleBlock titleBlock={row.name} x={l.nameX} y={row.nameTop} anchor="end" />
        </g>
      ))}
      <Connector x1={l.rulerX} y1={l.rulerTop} x2={l.rulerX} y2={l.rulerBottom} lineWidth={1} />
      {l.ticks.map((tick, i) => (
        <g key={i}>
          <Connector x1={l.rulerX} y1={tick.y} x2={l.rulerX + RULER.tick} y2={tick.y} lineWidth={1} />
          <TextLines textLines={tick.label} x={l.tickLabelX} y={tick.labelTop} textColor={theme.colors.muted} />
        </g>
      ))}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}
