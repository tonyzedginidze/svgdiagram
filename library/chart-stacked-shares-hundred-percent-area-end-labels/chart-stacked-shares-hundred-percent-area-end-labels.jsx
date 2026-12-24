import React from "react";
import {
  englishLabels,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  LegendItem,
  TYPE_SCALE,
  measureChartLabels,
  measureLegendItem,
  measureLines,
  wrapTitleBlock,
  amountFormatter,
  sumAmounts,
  sharesOf,
  shareTexts,
  spreadLabels,
  styleGeometry,
  styleText,
  seriesColors,
  accentTint,
  accentShade,
  mixHex,
  roundCoordinate,
  useTheme,
} from "svgdiagram-ai/kit";

// The plot field's base size before the typography scale; periods divide its width evenly from edge to edge.
const PLOT = Object.freeze({ width: 600, height: 300 });
// Narrowest wrap for a period label, before the typography scale.
const PERIOD = Object.freeze({ maxWidth: 80 });
// Percent ticks on the share axis.
const TICKS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);
// Surface-colored line drawn on each boundary between neighbouring bands.
const SEAM = Object.freeze({ width: 1.5 });
// The end labels: the run of a leader from the plot edge, the key swatch, the widest wrapped label, the gap between
// labels, and the padding of the tinted tag around the highlighted series' label.
const END_LABEL = Object.freeze({ leader: 20, swatch: 10, swatchGap: 6, maxWidth: 156, gap: 6, padX: 6, padY: 4 });
// The amount ledger under the periods: the series name column's wrap width and its widening for one long word, the gap
// between rows, and how far the highlighted row's tint reaches past the text.
const LEDGER = Object.freeze({ nameWidth: 200, wordCap: 400, rowGap: 6, bandPad: 6 });
// How far toward the card surface the series that are not highlighted fade.
const MUTED = Object.freeze({ toSurface: 0.45 });

// The highlighted label sits in a padded tag, so it takes that padding in the label stack.
const endLabelPad = (highlighted) => (highlighted ? { x: END_LABEL.padX, y: END_LABEL.padY } : { x: 0, y: 0 });

// Every supplied amount in one row per series, aligned under its period, then the period totals.
function layoutLedger({ series, totals, unit, measureText }, textScale, localize) {
  const format = amountFormatter([...series.flatMap((entry) => entry.values), ...totals], undefined, localize.language);
  const cell = (value, style) => measureLines([format(value)], { style, measureText });
  const rows = series.map((entry) => ({
    key: measureLegendItem(
      { label: entry.name },
      { size: "sm", maxWidth: LEDGER.nameWidth * textScale, wordCap: LEDGER.wordCap * textScale, measureText, style: { title: TYPE_SCALE.body } },
    ),
    cells: entry.values.map((value) => cell(value, TYPE_SCALE.body)),
  }));
  rows.forEach((row) => {
    row.height = Math.max(row.key.height, row.cells[0].height);
  });
  const indent = rows[0].key.swatch.width + rows[0].key.swatch.gap;
  const total = {
    label: measureLines([localize("Total")], { style: TYPE_SCALE.bodyStrong, measureText }),
    cells: totals.map((value) => cell(value, TYPE_SCALE.bodyStrong)),
  };
  const caption = measureLines([unit ? localize("Amounts in {0}", [unit]) : localize("Amounts")], { style: TYPE_SCALE.body, measureText });
  const labelWidth = Math.max(caption.width, indent + total.label.width, ...rows.map((row) => row.key.width));
  const columnWidths = totals.map((_, i) => Math.max(total.cells[i].width, ...rows.map((row) => row.cells[i].width)));
  return { rows, total, indent, caption, labelWidth, columnWidths };
}

export function layoutShareArea({ categories, series, highlight, unit }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const totals = categories.map((_, i) => sumAmounts(series.map((entry) => entry.values[i])));
  const highlightIndex = highlight ? series.findIndex((entry) => entry.name === highlight.name) : -1;

  const ticks = TICKS.map((share) => ({ share, text: measureLines([localize.decimal(`${share * 100}%`)], { style: style.description, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));
  const tickHeight = Math.max(...ticks.map((tick) => tick.text.height));
  const periods = measureChartLabels(categories, measureText, options, PERIOD.maxWidth);
  const periodHeight = Math.max(...periods.map((block) => block.height));
  const ledger = layoutLedger({ series, totals, unit, measureText }, textScale, localize);
  const columnWidths = periods.map((block, i) => Math.max(block.width, ledger.columnWidths[i]));

  const first = shareTexts(series.map((entry) => entry.values[0]), localize.language);
  const last = shareTexts(series.map((entry) => entry.values.at(-1)), localize.language);
  const labels = series.map((entry, k) => wrapTitleBlock(
    { title: entry.name, description: localize("{0} to {1}", [first[k], last[k]]) },
    { maxWidth: END_LABEL.maxWidth * textScale, wordCap: 480, measureText, style },
  ));
  const pads = series.map((_, k) => endLabelPad(k === highlightIndex));
  const slots = labels.map((block, k) => block.height + pads[k].y * 2);

  const x = padding + Math.max(tickWidth + gap, ledger.labelWidth + gap + columnWidths[0] / 2);
  const top = padding;
  const plotWidth = Math.max(PLOT.width * textScale, (Math.max(...columnWidths) + gap) * (categories.length - 1));
  // The plot grows to hold every end label beside it, so no leader crosses the period row.
  const plotHeight = Math.max(PLOT.height * textScale, slots.reduce((sum, height) => sum + height + END_LABEL.gap, -END_LABEL.gap));
  const bottom = top + plotHeight;
  const pitch = plotWidth / (categories.length - 1);
  const xs = categories.map((_, i) => roundCoordinate(x + i * pitch));

  // Each boundary from the top: boundaries[k][i] is the y where series k starts in period i, series 0 on top.
  const boundaries = series.map((_, k) => categories.map((_, i) => {
    const above = k ? sumAmounts(series.slice(0, k).map((entry) => entry.values[i])) : 0;
    return roundCoordinate(top + (above / totals[i]) * plotHeight);
  }));
  boundaries.push(categories.map(() => bottom));

  const anchors = series.map((_, k) => roundCoordinate((boundaries[k].at(-1) + boundaries[k + 1].at(-1)) / 2));
  const slotTops = spreadLabels(slots.map((height, k) => ({ center: anchors[k], height })), { top, bottom, gap: END_LABEL.gap });
  const swatchX = x + plotWidth + END_LABEL.leader + END_LABEL.padX;
  const labelX = swatchX + END_LABEL.swatch + END_LABEL.swatchGap;
  const labelRight = Math.max(...labels.map((block, k) => labelX + block.width + pads[k].x));

  const periodTop = bottom + gap + tickHeight / 2;
  let y = periodTop + Math.max(periodHeight, ledger.caption.height) + gap;
  const rowsTop = y - LEDGER.rowGap / 2;
  const rows = ledger.rows.map((row) => {
    const placed = { ...row, top: y };
    y += row.height + LEDGER.rowGap;
    return placed;
  });
  const totalRule = y;
  const totalTop = y + LEDGER.rowGap;
  const ledgerBottom = totalTop + Math.max(ledger.total.label.height, ...ledger.total.cells.map((block) => block.height));
  const ledgerRight = xs.at(-1) + columnWidths.at(-1) / 2;

  const note = measureLines(
    [localize("Bands: each period's share of its own total · End labels: first and last period shares, rounded")],
    { style: style.description, measureText },
  );
  const noteTop = ledgerBottom + gap;
  const right = Math.max(labelRight, ledgerRight + LEDGER.bandPad, x + note.width);

  return {
    padding,
    gap,
    ticks,
    x,
    top,
    bottom,
    plotWidth,
    plotHeight,
    xs,
    boundaries,
    periods,
    periodTop,
    labels: labels.map((block, k) => ({ block, top: slotTops[k], anchor: anchors[k], pad: pads[k] })),
    swatchX,
    labelX,
    ledger: { ...ledger, rows, rowsTop, totalRule, totalTop, right: ledgerRight },
    note,
    noteTop,
    highlight: highlightIndex,
    seriesCount: series.length,
    palette: options.palette,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

const bandPath = (xs, upper, lower) =>
  `M${xs.map((x, i) => `${x} ${upper[i]}`).join(" L")} L${xs.map((x, i) => `${x} ${lower[i]}`).reverse().join(" L")} Z`;

function EndLabel({ label: { block, top, anchor, pad }, l, paint, highlighted, quiet, theme }) {
  const firstLine = roundCoordinate(top + pad.y + block.title.style.lineSpacing / 2);
  const tagX = l.swatchX - pad.x;
  return (
    <g>
      {highlighted && (
        <Surface
          x={tagX}
          y={top}
          width={roundCoordinate(l.labelX + block.width + pad.x - tagX)}
          height={roundCoordinate(block.height + pad.y * 2)}
          radius={4}
          fill={accentTint(paint, theme)}
          border={false}
        />
      )}
      <Connector
        x1={l.x + l.plotWidth + 3}
        y1={anchor}
        x2={roundCoordinate(l.swatchX - END_LABEL.padX - 3)}
        y2={firstLine}
        lineWidth={highlighted ? 1.5 : 1}
        color={highlighted ? paint : undefined}
      />
      <rect x={l.swatchX} y={firstLine - END_LABEL.swatch / 2} width={END_LABEL.swatch} height={END_LABEL.swatch} rx={2} fill={paint} />
      <TitleBlock
        titleBlock={block}
        x={l.labelX}
        y={top + pad.y}
        textColor={quiet ? theme.colors.body : theme.colors.strong}
        mutedColor={highlighted ? accentShade(paint, theme) : theme.colors.muted}
      />
    </g>
  );
}

function Ledger({ l, paints, theme }) {
  const { ledger } = l;
  const cellTop = (rowTop, labelSpacing, block) => roundCoordinate(rowTop + (labelSpacing - block.style.lineSpacing) / 2);
  return (
    <g>
      <TextLines textLines={ledger.caption} x={l.padding} y={l.periodTop} textColor={theme.colors.muted} />
      <Connector x1={l.padding} y1={roundCoordinate(ledger.rowsTop)} x2={roundCoordinate(ledger.right)} y2={roundCoordinate(ledger.rowsTop)} lineWidth={1} />
      {ledger.rows.map((row, k) => {
        const highlighted = k === l.highlight;
        const textColor = highlighted ? theme.colors.strong : theme.colors.body;
        const labelSpacing = row.key.text.title.style.lineSpacing;
        return (
          <g key={k}>
            {highlighted && (
              <Surface
                x={l.padding - LEDGER.bandPad}
                y={roundCoordinate(row.top - LEDGER.rowGap / 2)}
                width={roundCoordinate(ledger.right - l.padding + LEDGER.bandPad * 2)}
                height={roundCoordinate(row.height + LEDGER.rowGap)}
                radius={4}
                fill={accentTint(paints[k], theme)}
                border={false}
              />
            )}
            <LegendItem legendItem={row.key} x={l.padding} y={roundCoordinate(row.top)} color={paints[k]} swatchBorder textColor={textColor} />
            {row.cells.map((block, i) => (
              <TextLines key={i} textLines={block} x={l.xs[i]} y={cellTop(row.top, labelSpacing, block)} anchor="middle" textColor={textColor} />
            ))}
          </g>
        );
      })}
      <Connector x1={l.padding} y1={roundCoordinate(ledger.totalRule)} x2={roundCoordinate(ledger.right)} y2={roundCoordinate(ledger.totalRule)} lineWidth={1} />
      <TextLines textLines={ledger.total.label} x={l.padding + ledger.indent} y={roundCoordinate(ledger.totalTop)} textColor={theme.colors.strong} />
      {ledger.total.cells.map((block, i) => (
        <TextLines key={i} textLines={block} x={l.xs[i]} y={roundCoordinate(ledger.totalTop)} anchor="middle" textColor={theme.colors.strong} />
      ))}
    </g>
  );
}

export function ShareAreaBody({ layout: l }) {
  const theme = useTheme();
  const hasHighlight = l.highlight >= 0;
  const paints = seriesColors(l.seriesCount, { palette: l.palette || theme.colors.palette, theme })
    .map((paint, k) => (hasHighlight && k !== l.highlight ? mixHex(paint, theme.colors.surface, MUTED.toSurface) : paint));
  return (
    <g>
      <Surface x={l.x} y={l.top} width={l.plotWidth} height={l.plotHeight} fill={theme.colors.soft} border={false} radius={0} />
      {paints.map((paint, k) => <path key={k} d={bandPath(l.xs, l.boundaries[k], l.boundaries[k + 1])} fill={paint} />)}
      {l.boundaries.slice(1, -1).map((line, k) => (
        <path key={k} d={`M${l.xs.map((x, i) => `${x} ${line[i]}`).join(" L")}`} fill="none" stroke={theme.colors.surface} strokeWidth={SEAM.width} strokeLinejoin="round" />
      ))}
      {l.ticks.map((tick, i) => {
        const y = roundCoordinate(l.bottom - tick.share * l.plotHeight);
        return (
          <g key={i}>
            <Connector x1={l.x - 4} y1={y} x2={l.x} y2={y} lineWidth={1} color={theme.colors.edge} />
            <TextLines textLines={tick.text} x={l.x - l.gap} y={y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
          </g>
        );
      })}
      {l.periods.map((block, i) => <TitleBlock key={i} titleBlock={block} x={l.xs[i]} y={l.periodTop} anchor="middle" />)}
      {l.labels.map((label, k) => (
        <EndLabel key={k} label={label} l={l} paint={paints[k]} highlighted={k === l.highlight} quiet={hasHighlight && k !== l.highlight} theme={theme} />
      ))}
      <Ledger l={l} paints={paints} theme={theme} />
      <TextLines textLines={l.note} x={l.x} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}
