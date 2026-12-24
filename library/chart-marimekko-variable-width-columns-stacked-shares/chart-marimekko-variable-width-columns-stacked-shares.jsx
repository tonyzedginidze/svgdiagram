import React from "react";
import {
  englishLabels,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  ChartLegend,
  LegendItem,
  legendColumns,
  measureChartLegend,
  measureLegendItem,
  wrapEyebrow,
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
  textOn,
  roundCoordinate,
  useTheme,
} from "svgdiagram-ai/kit";

// The plot field's base size before the typography scale; columns divide its width by their share of the grand total.
const PLOT = Object.freeze({ width: 600, height: 300 });
// Percent ticks on the share axis.
const TICKS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);
// Half the visible seam between neighbouring cells, taken from each side so cell boundaries stay exact.
const SEAM = Object.freeze({ half: 1 });
// Clearance a cell needs around its share label before it shows one.
const CELL_LABEL = Object.freeze({ padX: 6, padY: 4 });
// The side key of cells too small for their share label: its label column, widened up to wordCap for one long word,
// the gap between its rows and the extra gap before each column's group.
const KEY = Object.freeze({ labelWidth: 220, wordCap: 400, rowGap: 6, groupGap: 6 });
// The widest wrapped label in the column ledger under the plot.
const LEDGER = Object.freeze({ maxWidth: 124 });
// Leaders from a column to its ledger label: the clear gap at each end, the drop to the first elbow lane, the pitch
// between stacked elbow lanes, and the turn radius.
const LEADER = Object.freeze({ inset: 3, drop: 8, lane: 6, radius: 4 });

const prefixShares = (amounts, total) => amounts.map((_, i) => (i ? sumAmounts(amounts.slice(0, i)) / total : 0));

function columnShareTexts(totals, localize) {
  const texts = shareTexts(totals, localize.language);
  return totals.map((total, i) => (total === 0 ? localize.decimal("0%") : texts[i]));
}

const clearsCell = (block, cell) =>
  block.width + CELL_LABEL.padX * 2 <= cell.x1 - cell.x0 - SEAM.half * 2 && block.height + CELL_LABEL.padY * 2 <= cell.y1 - cell.y0 - SEAM.half * 2;

// One column's cells from the bottom up, each at its share of the column; zero amounts keep no cell, and a share label
// shows only where it clears the cell's seams.
function stackCells(values, total, { left, right, top, bottom, measureText, style }, localize) {
  const plotHeight = bottom - top;
  const heights = prefixShares(values, total);
  const texts = shareTexts(values, localize.language);
  return values.flatMap((value, j) => {
    if (value === 0) return [];
    const y1 = bottom - heights[j] * plotHeight;
    const y0 = j + 1 < values.length ? bottom - heights[j + 1] * plotHeight : top;
    const cell = { series: j, value, share: texts[j], x0: left, x1: right, y0, y1 };
    const label = measureLines([texts[j]], { style: style.title, measureText });
    return [{ ...cell, label: clearsCell(label, cell) ? label : null }];
  });
}

// The elbow lane of each column's leader, or null for a straight drop. Leaders turning left take lanes from the plot
// down in column order and leaders turning right in reverse order, so no leader crosses another.
function leaderLanes(columns) {
  const shifts = columns.map((column) => roundCoordinate(column.ledgerX) - roundCoordinate(column.center));
  const lanes = shifts.map(() => null);
  const left = shifts.flatMap((shift, i) => (shift <= -1 ? [i] : []));
  const right = shifts.flatMap((shift, i) => (shift >= 1 ? [i] : [])).reverse();
  [left, right].forEach((order) => order.forEach((index, lane) => {
    lanes[index] = lane;
  }));
  return lanes;
}

function leaderPoints(column, lane, { bottom, ledgerTop }) {
  const from = roundCoordinate(column.center);
  const start = [from, bottom + LEADER.inset];
  if (lane === null) return [start, [from, ledgerTop - LEADER.inset]];
  const to = roundCoordinate(column.ledgerX);
  const elbow = bottom + LEADER.drop + LEADER.lane * lane;
  return [start, [from, elbow], [to, elbow], [to, ledgerTop - LEADER.inset]];
}

// Every cell too small for its share label is listed beside the plot under its column's name, by series with its amount
// and share; one that can hold a number carries it, and its key row repeats the number.
function layoutCellKey(columns, series, { format, measureText, style, textScale }, localize) {
  const keyedColumns = columns.filter((column) => column.cells.some((cell) => !cell.label));
  if (!keyedColumns.length) return null;
  const wrap = { maxWidth: KEY.labelWidth * textScale, wordCap: KEY.wordCap * textScale, measureText };
  let number = 0;
  const groups = keyedColumns.map((column) => ({
    heading: wrapTitleBlock({ title: column.name }, { ...wrap, style }),
    rows: column.cells.filter((cell) => !cell.label).map((cell) => {
      const marker = measureLines([`${number + 1}`], { style: style.title, measureText });
      if (clearsCell(marker, cell)) Object.assign(cell, { number: ++number, marker });
      const label = `${cell.number ? `${cell.number}. ` : ""}${series[cell.series].name}`;
      return { series: cell.series, item: measureLegendItem({ label, value: format(cell.value), secondary: cell.share }, { ...wrap, size: "sm" }) };
    }),
  }));
  const caption = wrapEyebrow(localize("Cells too small to label"), { maxWidth: KEY.labelWidth * textScale, measureText });
  const rowColumns = legendColumns(groups.flatMap((group) => group.rows.map((row) => row.item)));
  let y = caption.height + style.gap;
  groups.forEach((group, i) => {
    if (i) y += KEY.groupGap;
    group.y = y;
    y += group.heading.height + KEY.rowGap;
    group.rows.forEach((row) => {
      row.y = y;
      y += row.item.height + KEY.rowGap;
    });
  });
  const width = Math.max(rowColumns.width, caption.width, ...groups.map((group) => group.heading.width));
  return { caption, groups, columns: rowColumns, width, height: y - KEY.rowGap };
}

export function layoutMarimekko({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const totals = categories.map((_, i) => sumAmounts(series.map((entry) => entry.values[i])));
  const grand = sumAmounts(totals);
  const format = amountFormatter([...totals, grand], { prefix, suffix }, localize.language);
  const empty = grand === 0;
  const widthTexts = empty ? [] : columnShareTexts(totals, localize);

  const legend = measureChartLegend(series.map((entry) => entry.name), measureText, options);
  const ticks = TICKS.map((share) => ({ share, text: measureLines([localize.decimal(`${share * 100}%`)], { style: style.description, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));
  const ledgers = categories.map((name, i) =>
    wrapTitleBlock(
      { title: name, description: empty ? format(totals[i]) : `${format(totals[i])} (${widthTexts[i]})` },
      { maxWidth: LEDGER.maxWidth * textScale, wordCap: 480, measureText, style },
    ),
  );
  const ledgerRun = ledgers.reduce((run, ledger) => run + ledger.width, 0) + gap * (ledgers.length - 1);
  const x = padding + tickWidth + gap;
  const top = legend.height;
  const plotWidth = roundCoordinate(Math.max(PLOT.width * textScale, legend.width - x - padding, ledgerRun));
  const plotHeight = roundCoordinate(PLOT.height * textScale);
  const bottom = top + plotHeight;

  const starts = empty ? [] : prefixShares(totals, grand);
  const columns = categories.map((name, i) => {
    const left = empty ? x + ((i + 0.5) / categories.length) * plotWidth : x + starts[i] * plotWidth;
    const right = empty ? left : x + (i + 1 < categories.length ? starts[i + 1] : 1) * plotWidth;
    const cells = totals[i] > 0 ? stackCells(series.map((entry) => entry.values[i]), totals[i], { left, right, top, bottom, measureText, style }, localize) : [];
    return { name, left, right, center: (left + right) / 2, cells, ledger: ledgers[i] };
  });
  const key = layoutCellKey(columns, series, { format, measureText, style, textScale }, localize);
  // The plot is at least as wide as the ledger run, so every ledger block fits under the plot's span.
  const lefts = spreadLabels(columns.map((column) => ({ center: column.center, height: column.ledger.width })), { top: x, bottom: x + plotWidth, gap });
  columns.forEach((column, i) => {
    column.ledgerX = lefts[i] + column.ledger.width / 2;
  });
  const lanes = empty ? [] : leaderLanes(columns);
  const ledgerTop = bottom + LEADER.drop * 2 + LEADER.lane * Math.max(0, ...lanes.filter((lane) => lane !== null));
  lanes.forEach((lane, i) => {
    columns[i].leader = leaderPoints(columns[i], lane, { bottom, ledgerTop });
  });
  const ledgerHeight = Math.max(...columns.map((column) => column.ledger.height));
  const message = empty ? measureLines([localize("All supplied amounts are zero: no shares to draw")], { style: style.description, measureText }) : null;
  const note = empty ? null : measureLines([localize("Width: share of {0} total · Height: share within column · Shares rounded", [format(grand)])], { style: style.description, measureText });
  const noteTop = ledgerTop + ledgerHeight + gap;
  const keyX = x + plotWidth + gap;
  const right = Math.max(x + plotWidth + (key ? gap + key.width : 0), note ? x + note.width : 0);
  const contentBottom = Math.max(note ? noteTop + note.height : ledgerTop + ledgerHeight, key ? top + key.height : 0);

  return {
    padding,
    gap,
    legend,
    ticks,
    x,
    top,
    bottom,
    plotWidth,
    plotHeight,
    columns,
    ledgerTop,
    key,
    keyX,
    message,
    note,
    noteTop,
    empty,
    seriesCount: series.length,
    palette: options.palette,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(contentBottom + padding),
  };
}

// Shrinks a cell by half a seam on every interior side, keeping tiny cells exact rather than erasing them.
function insetCell(cell, l) {
  const inset = (a, b, edgeA, edgeB) => {
    if (b - a <= SEAM.half * 4) return [a, b];
    return [a + (a > edgeA + 0.5 ? SEAM.half : 0), b - (b < edgeB - 0.5 ? SEAM.half : 0)];
  };
  const [x0, x1] = inset(cell.x0, cell.x1, l.x, l.x + l.plotWidth);
  const [y0, y1] = inset(cell.y0, cell.y1, l.top, l.bottom);
  return { x: roundCoordinate(x0), y: roundCoordinate(y0), width: roundCoordinate(x1 - x0), height: roundCoordinate(y1 - y0) };
}

export function MarimekkoBody({ layout: l }) {
  const theme = useTheme();
  const paints = seriesColors(l.seriesCount, { palette: l.palette || theme.colors.palette, theme });
  return (
    <g>
      <ChartLegend legend={l.legend} colors={paints} y={l.padding} />
      <Surface x={l.x} y={l.top} width={l.plotWidth} height={l.plotHeight} fill={theme.colors.soft} border={false} radius={0} />
      {l.ticks.map((tick, i) => {
        const y = roundCoordinate(l.bottom - tick.share * l.plotHeight);
        return (
          <g key={i}>
            <Connector x1={l.x - 4} y1={y} x2={l.x} y2={y} lineWidth={1} />
            <TextLines textLines={tick.text} x={l.x - l.gap} y={y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
          </g>
        );
      })}
      {l.columns.map((column, i) => (
        <g key={i}>
          {column.cells.map((cell) => {
            const box = insetCell(cell, l);
            const fill = paints[cell.series];
            return (
              <g key={cell.series}>
                <rect {...box} fill={fill} />
                {(cell.label || cell.marker) && (
                  <TextLines
                    textLines={cell.label || cell.marker}
                    x={roundCoordinate(box.x + box.width / 2)}
                    y={roundCoordinate(box.y + (box.height - (cell.label || cell.marker).height) / 2)}
                    anchor="middle"
                    textColor={textOn(fill)}
                  />
                )}
              </g>
            );
          })}
          {column.leader && <Connector route="orthogonal" points={column.leader} radius={LEADER.radius} lineWidth={1} />}
          <TitleBlock titleBlock={column.ledger} x={roundCoordinate(column.ledgerX)} y={l.ledgerTop} anchor="middle" />
        </g>
      ))}
      {l.key && (
        <g>
          <TextLines textLines={l.key.caption} x={roundCoordinate(l.keyX)} y={l.top} textColor={theme.colors.muted} />
          {l.key.groups.map((group, i) => (
            <g key={i}>
              <TitleBlock titleBlock={group.heading} x={roundCoordinate(l.keyX)} y={roundCoordinate(l.top + group.y)} />
              {group.rows.map((row, j) => (
                <LegendItem key={j} legendItem={row.item} x={roundCoordinate(l.keyX)} y={roundCoordinate(l.top + row.y)} color={paints[row.series]} swatchBorder columns={l.key.columns} />
              ))}
            </g>
          ))}
        </g>
      )}
      {l.message && (
        <TextLines textLines={l.message} x={roundCoordinate(l.x + l.plotWidth / 2)} y={roundCoordinate(l.top + (l.plotHeight - l.message.height) / 2)} anchor="middle" textColor={theme.colors.muted} />
      )}
      {l.note && <TextLines textLines={l.note} x={l.x} y={l.noteTop} textColor={theme.colors.muted} />}
    </g>
  );
}
