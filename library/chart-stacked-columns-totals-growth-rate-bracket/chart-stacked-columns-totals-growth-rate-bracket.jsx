import React from "react";
import {
  englishLabels,
  Bracket,
  Connector,
  Pill,
  TextLines,
  TitleBlock,
  CategoryPlotAxes,
  layoutCategoryPlot,
  measureBracket,
  measureLines,
  measurePill,
  wrapEyebrow,
  wrapTitleBlock,
  wrapLines,
  amountFormatter,
  sumAmounts,
  styleGeometry,
  styleText,
  seriesColors,
  mixHex,
  evenCeil,
  roundCoordinate,
  TextFitError,
  useTheme,
} from "svgdiagram-ai/kit";

// Column width as a share of the period pitch, capped so few periods do not draw slabs.
const COLUMN = Object.freeze({ share: 0.6, maxWidth: 64 });
// The legend: swatch size and gap, the widest wrapped entry, and the gap between entries.
const LEGEND = Object.freeze({ swatch: 10, swatchGap: 6, maxWidth: 160, gap: 20 });
// Growth brackets: the clearance above a column's total label where a drop stops, and the clearance around a pill.
const BRACKET_LINE = Object.freeze({ clearance: 6, pillGap: 6 });
// The total label sits this far above its column.
const TOTAL = Object.freeze({ gap: 8 });
// How far toward the card surface forecast columns fade.
const FORECAST = Object.freeze({ toSurface: 0.45, inset: 6 });

// Compound growth per period between two positive totals, as a percentage rounded to one decimal.
function growthText(first, last, steps, localize) {
  if (!(first > 0)) return null;
  const rate = (last === 0 ? -1 : Math.expm1((Math.log(last) - Math.log(first)) / steps)) * 100;
  if (!Number.isFinite(rate)) throw new TextFitError("The supplied totals produce a growth rate outside finite numeric representation");
  const rounded = Math.round(rate * 10) / 10;
  return localize.decimal(`${rounded === 0 ? "0.0" : rounded.toFixed(1)}%`);
}

export function layoutGrowthColumns({ categories, series, prefix, suffix, forecast: forecastInput, span }, measureText, options, localize = englishLabels) {
  const forecastStart = forecastInput?.start, forecastLabel = forecastInput?.label;
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const last = categories.length - 1;
  const totals = categories.map((_, i) => sumAmounts(series.map((entry) => entry.values[i])));
  const format = amountFormatter(totals, { prefix, suffix }, localize.language);

  let legendX = padding;
  const legend = series.map((entry) => {
    const rate = growthText(entry.values[0], entry.values[last], last, localize);
    const block = wrapTitleBlock(
      { title: entry.name, description: rate === null ? localize("Growth n/a, starts at 0") : localize("Growth {0} / period", [rate]) },
      { maxWidth: LEGEND.maxWidth * textScale, wordCap: 480, measureText, style },
    );
    const item = { block, x: legendX + LEGEND.swatch + LEGEND.swatchGap };
    legendX = item.x + block.width + LEGEND.gap;
    return item;
  });
  const legendWidth = legendX - LEGEND.gap + padding;
  const legendBottom = padding + Math.max(...legend.map(({ block }) => block.height));

  const spanIndex = span && { start: categories.indexOf(span.start), end: categories.indexOf(span.end) };
  const mainPill = measurePill(localize("Growth {0} / period", [growthText(totals[0], totals[last], last, localize)]), { size: "md", measureText });
  const spanPill = spanIndex && measurePill(localize("Growth {0} / period", [growthText(totals[spanIndex.start], totals[spanIndex.end], spanIndex.end - spanIndex.start, localize)]), { size: "sm", measureText });
  const bandTop = legendBottom + gap;
  const bandHeight = mainPill.height + (spanPill ? gap + spanPill.height : 0);
  const plotAt = (top) => layoutCategoryPlot({ language: localize.language,
    labels: categories,
    values: totals,
    valueLabels: totals.map(format),
    top,
    minimumWidth: Math.max(560 * textScale, legendWidth),
    measureText,
    options,
  });
  // Each bracket runs just above the highest total it spans; the span bracket nests under the whole-range one.
  const placeBrackets = (plot) => {
    const bottom = plot.top + plot.plotHeight;
    const totalTop = (i) => roundCoordinate(bottom - plot.scale.position(totals[i]) * plot.plotHeight - plot.annotations[i].height - TOTAL.gap);
    const highest = (from, to) => Math.min(...categories.slice(from, to + 1).map((_, k) => totalTop(from + k))) - BRACKET_LINE.clearance;
    const spanY = spanPill && roundCoordinate(highest(spanIndex.start, spanIndex.end) - spanPill.height / 2);
    const mainY = roundCoordinate(Math.min(highest(0, last) - mainPill.height / 2, spanPill ? spanY - spanPill.height / 2 - gap - mainPill.height / 2 : Infinity));
    return { bottom, totalTop, mainY, spanY };
  };
  let plot = plotAt(bandTop + bandHeight + gap);
  const slack = Math.floor(placeBrackets(plot).mainY - mainPill.height / 2 - bandTop);
  if (slack > 0) plot = plotAt(bandTop + bandHeight + gap - slack);
  const { bottom, totalTop, mainY, spanY } = placeBrackets(plot);
  const center = (i) => roundCoordinate(plot.x + (i + 0.5) * plot.pitch);
  const columnWidth = evenCeil(Math.min(plot.pitch * COLUMN.share, COLUMN.maxWidth * textScale));

  const columns = categories.map((_, i) => {
    let base = 0;
    return series.map((entry) => {
      const start = base;
      base = sumAmounts([base, entry.values[i]]);
      const y0 = bottom - plot.scale.position(start) * plot.plotHeight, y1 = bottom - plot.scale.position(base) * plot.plotHeight;
      return { y: roundCoordinate(y1), height: roundCoordinate(y0 - y1) };
    });
  });

  // A span sharing an end with the whole range meets that bracket's drop instead of drawing its own.
  const bracketOf = (from, to, y, pill, shared = {}) => ({
    x1: center(from),
    x2: center(to),
    y,
    pill,
    pillX: roundCoordinate((center(from) + center(to)) / 2 - pill.width / 2),
    drop1: shared.start ? null : totalTop(from) - BRACKET_LINE.clearance,
    drop2: shared.end ? null : totalTop(to) - BRACKET_LINE.clearance,
  });
  const brackets = [
    bracketOf(0, last, mainY, mainPill),
    ...(spanIndex ? [bracketOf(spanIndex.start, spanIndex.end, spanY, spanPill, { start: spanIndex.start === 0, end: spanIndex.end === last })] : []),
  ];
  if (spanIndex && spanPill.width + BRACKET_LINE.pillGap * 2 > center(spanIndex.end) - center(spanIndex.start)) {
    throw new TextFitError(`The growth-rate pill over ${span.start}–${span.end} needs a wider span of periods`);
  }

  const categoryHeight = Math.max(...plot.categories.map((block) => block.height));
  let contentBottom = bottom + plot.gap + categoryHeight;
  let forecast = null;
  if (forecastStart !== undefined) {
    const index = categories.indexOf(forecastStart);
    const x = roundCoordinate(plot.x + index * plot.pitch);
    const bracket = measureBracket(
      { label: wrapEyebrow(forecastLabel, { maxWidth: 400, measureText }) },
      { length: roundCoordinate(plot.x + categories.length * plot.pitch - x - FORECAST.inset * 2), shape: "square", side: "bottom" },
    );
    forecast = { index, x, bracket, bracketX: x + FORECAST.inset, bracketY: roundCoordinate(contentBottom + 4) };
    contentBottom = forecast.bracketY + bracket.reach;
  }

  const spanNote = spanIndex ? localize(" and {0}–{1}", [span.start, span.end]) : "";
  const note = wrapLines(
    localize("Compound growth per period of the column totals, {0}–{1}{2} · Equal period spacing · Rates rounded", [categories[0], categories[last], spanNote]),
    { style: style.description, maxWidth: plot.width - plot.x - padding, measureText },
  );
  const noteTop = contentBottom + gap;

  return {
    ...plot,
    padding,
    gap,
    legend,
    legendTop: padding,
    columns,
    columnWidth,
    center,
    totalTop,
    brackets,
    forecast,
    note,
    noteTop,
    seriesCount: series.length,
    palette: options.palette,
    width: roundCoordinate(Math.max(plot.width, plot.x + note.width + padding)),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

function GrowthBracket({ bracket: b, lead }) {
  const theme = useTheme();
  const color = lead ? theme.colors.strong : theme.colors.muted;
  const left = b.pillX - BRACKET_LINE.pillGap, right = b.pillX + b.pill.width + BRACKET_LINE.pillGap;
  return (
    <g>
      {b.drop1 === null ? null : <Connector x1={b.x1} y1={b.drop1} x2={b.x1} y2={b.y} lineWidth={1.5} color={color} />}
      {left > b.x1 ? <Connector x1={b.x1} y1={b.y} x2={left} y2={b.y} lineWidth={1.5} color={color} /> : null}
      {right < b.x2 ? <Connector x1={right} y1={b.y} x2={b.x2} y2={b.y} lineWidth={1.5} color={color} /> : null}
      {b.drop2 === null ? null : <Connector x1={b.x2} y1={b.y} x2={b.x2} y2={b.drop2} lineWidth={1.5} color={color} head />}
      <Pill pill={b.pill} x={b.pillX} y={b.y - b.pill.height / 2} color={lead ? theme.colors.accent : theme.colors.muted} variant={lead ? "solid" : "outline"} />
    </g>
  );
}

export function GrowthColumnsBody({ layout: l }) {
  const theme = useTheme();
  const paints = seriesColors(l.seriesCount, { palette: l.palette || theme.colors.palette, theme });
  const faded = paints.map((paint) => mixHex(paint, theme.colors.surface, FORECAST.toSurface));
  const bottom = l.top + l.plotHeight;
  return (
    <g>
      <CategoryPlotAxes layout={l} />
      {l.forecast ? <Connector x1={l.forecast.x} y1={l.top} x2={l.forecast.x} y2={bottom} lineWidth={1} dash="dashed" /> : null}
      {l.columns.map((segments, i) => {
        const fill = l.forecast && i >= l.forecast.index ? faded : paints;
        return (
          <g key={i}>
            {segments.map((segment, j) => segment.height > 0 ? (
              <rect key={j} x={roundCoordinate(l.center(i) - l.columnWidth / 2)} y={segment.y} width={l.columnWidth} height={segment.height} fill={fill[j]} />
            ) : null)}
            <TitleBlock titleBlock={l.annotations[i]} x={l.center(i)} y={l.totalTop(i)} anchor="middle" />
          </g>
        );
      })}
      {l.brackets.map((bracket, i) => <GrowthBracket key={i} bracket={bracket} lead={i === 0} />)}
      {l.forecast ? <Bracket bracket={l.forecast.bracket} x={l.forecast.bracketX} y={l.forecast.bracketY} /> : null}
      {l.legend.map(({ block, x }, j) => {
        const firstLine = roundCoordinate(l.legendTop + block.title.style.lineSpacing / 2);
        return (
          <g key={j}>
            <rect x={x - LEGEND.swatchGap - LEGEND.swatch} y={firstLine - LEGEND.swatch / 2} width={LEGEND.swatch} height={LEGEND.swatch} rx={2} fill={paints[j]} />
            <TitleBlock titleBlock={block} x={x} y={l.legendTop} />
          </g>
        );
      })}
      <TextLines textLines={l.note} x={l.x} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}
