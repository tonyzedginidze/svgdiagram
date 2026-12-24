import React from "react";
import {
  englishLabels,
  accentShade,
  amountFormatter,
  boxFaces,
  Connector,
  contactShadow,
  DASHES,
  diagonalFloor,
  diagonalFloorPoint,
  Divider,
  evenCeil,
  isometricProjection,
  LegendItem,
  LINE_WIDTHS,
  Marker,
  markerExtent,
  measureLegendItem,
  measureLines,
  measurePill,
  mixHex,
  Pill,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  valueScale,
} from "svgdiagram-ai/kit";

// Columns stand corner-on along the page's diagonal, halfWidth page pixels from center to side corner, at least gap apart.
// The span from the lowest hanging bottom (or trend end) to the highest top rises plotHeight; seams cut every column
// into blocks of one nice scale step (valueScale with blockTicks marks), so equal blocks line up across columns.
const PRISM = Object.freeze({ halfWidth: 22, gap: 24, plotHeight: 280, blockTicks: 10, pastel: 0.4, contactSpread: 0.06 });
// The baseline deck at zero: its thickness in page pixels, how translucent it is (so hanging scope stays visible through
// its front edge), and its margin around the columns and their shadows (footprint units).
const DECK = Object.freeze({ thickness: 4, opacity: 0.6, margin: { back: 0.25, front: 0.3, side: 0.3 } });
// The ghost of the work finished in a period: a dashed wireframe over the column with a faint fill.
const GHOST = Object.freeze({ fillOpacity: 0.45 });
// Trend lines through the column tops and bottoms are fitted by least squares over every column; they continue dashed
// past the last column to where they meet, at most horizon periods ahead, or runAhead periods when they do not meet.
const TREND = Object.freeze({ horizon: 4, runAhead: 1, marker: "md", pillGap: 6 });
// The ledger under the columns: its gap below the plot, row padding, gap between headings and the first column, and the
// least gap between neighbouring cells.
const LEDGER = Object.freeze({ gap: 14, padY: 5, headingGap: 14, headingWidth: 130, cellGap: 12 });
// The block key glyph: the half width of its small block, and the gap before its text.
const BLOCK_KEY = Object.freeze({ halfWidth: 6, gap: 6 });

// Least-squares line through (index, value) for every column, kept as integers over a shared denominator so the meeting
// point is exact: value(x) = (intercept + slope * x) / denominator.
function fitLine(values) {
  const count = values.length, sumX = (count * (count - 1)) / 2, sumXX = ((count - 1) * count * (2 * count - 1)) / 6;
  const sumY = values.reduce((sum, value) => sum + value, 0), sumXY = values.reduce((sum, value, index) => sum + value * index, 0);
  return { denominator: count * sumXX - sumX * sumX, slope: count * sumXY - sumX * sumY, intercept: sumY * sumXX - sumX * sumXY };
}

const lineAt = (line, x) => (line.intercept + line.slope * x) / line.denominator;

function burndownColumns(total, periods) {
  let top = total, bottom = 0;
  const columns = [{ top, bottom, ghost: null }];
  for (const period of periods) {
    const previous = top;
    top -= period.completed;
    bottom -= period.added;
    columns.push({ top, bottom, ghost: period.completed > 0 ? { bottom: top, top: previous } : null });
  }
  return columns;
}

function trendMeeting(tops, bottoms) {
  const topLine = fitLine(tops), bottomLine = fitLine(bottoms), last = tops.length - 1;
  const closing = bottomLine.slope - topLine.slope;
  const x = closing > 0 ? (topLine.intercept - bottomLine.intercept) / closing : null;
  const meets = x !== null && x > 0 && x <= last + TREND.horizon;
  const end = meets ? Math.max(last, x) : last + TREND.runAhead;
  return { topLine, bottomLine, meeting: meets ? { x, value: lineAt(topLine, x) } : null, end, future: meets ? Math.max(0, Math.ceil(x) - last) : 0 };
}

// Block boundaries inside [bottom, top]: every multiple of step, and zero, where planned work meets added scope.
function blockEdges(bottom, top, step) {
  const edges = new Set([bottom, top]);
  if (bottom < 0 && top > 0) edges.add(0);
  for (let index = Math.ceil(bottom / step); index * step <= top; index++) edges.add(index * step);
  return [...edges].sort((a, b) => a - b);
}

export function layoutReleaseBurndown({ suffix, total, openingLabel, doneLabel, introducedLabel, remainingLabel, projectionLabel, periods }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const columns = burndownColumns(total, periods);
  const tops = columns.map((column) => column.top), bottoms = columns.map((column) => column.bottom);
  const trend = trendMeeting(tops, bottoms);
  const ends = [0, trend.end].flatMap((x) => [lineAt(trend.topLine, x), lineAt(trend.bottomLine, x)]);
  const domain = [...tops, ...bottoms, 0, ...ends];
  const low = Math.min(...domain), high = Math.max(...domain);
  const scale = valueScale([low, high], { ticks: PRISM.blockTicks });
  const step = scale.ticks[1] - scale.ticks[0];
  const pointHeight = PRISM.plotHeight / (high - low);

  const amounts = [total, ...periods.flatMap((period) => [period.completed, period.added]), ...columns.map((column) => column.top - column.bottom), step];
  const format = amountFormatter(amounts, undefined, localize.language), formatUnit = amountFormatter(amounts, { suffix }, localize.language);
  const cell = (text, cellStyle) => measureLines([text], { style: cellStyle, measureText });
  const slotCount = columns.length + trend.future;
  const ledgerCells = Array.from({ length: slotCount }, (_, index) => {
    const period = periods[index - 1], column = columns[index];
    if (index >= columns.length) return { period: cell(`+${index - columns.length + 1}`, style.description), future: true };
    return {
      period: cell(index ? period.label : openingLabel, index ? style.description : TYPE_SCALE.bodyStrong),
      done: period && cell(format(period.completed), TYPE_SCALE.small),
      added: period && cell(period.added ? `+${format(period.added)}` : format(0), TYPE_SCALE.small),
      remaining: cell(format(column.top - column.bottom), TYPE_SCALE.smallStrong),
    };
  });
  const cellWidth = Math.max(...ledgerCells.flatMap((entry) => ["period", "done", "added", "remaining"].map((part) => entry[part]?.width ?? 0)));
  const slotWidth = evenCeil(Math.max(2 * PRISM.halfWidth + PRISM.gap, cellWidth + LEDGER.cellGap));
  const pitch = slotWidth / PRISM.halfWidth;
  const unit = { unitX: PRISM.halfWidth, unitY: PRISM.halfWidth / Math.sqrt(3), unitZ: pointHeight };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });

  const headingItem = (label, shape) => measureLegendItem({ label }, { size: "sm", shape, maxWidth: LEDGER.headingWidth, measureText, style: { title: TYPE_SCALE.small } });
  const headings = { done: headingItem(doneLabel, "line"), added: headingItem(introducedLabel, "square"), remaining: headingItem(remainingLabel, "square") };
  const blockText = cell(`= ${formatUnit(step)}`, TYPE_SCALE.small);
  const blockUnit = { unitX: BLOCK_KEY.halfWidth, unitY: BLOCK_KEY.halfWidth / Math.sqrt(3), unitZ: (pointHeight * BLOCK_KEY.halfWidth) / PRISM.halfWidth };
  const blockFaces = boxFaces(isometricProjection({ x: 0, y: 0, ...blockUnit }), [0, 0, 0], [1, 1, step]);
  const blockPoints = Object.values(blockFaces).flat();
  const blockBox = { minX: Math.min(...blockPoints.map(([x]) => x)), minY: Math.min(...blockPoints.map(([, y]) => y)), maxY: Math.max(...blockPoints.map(([, y]) => y)) };
  const blockWidth = 2 * BLOCK_KEY.halfWidth + BLOCK_KEY.gap + blockText.width, blockHeight = Math.max(blockBox.maxY - blockBox.minY, blockText.height);
  const headingWidth = Math.ceil(Math.max(blockWidth, ...Object.values(headings).map((item) => item.width)));
  const rowHeight = evenCeil(Math.max(blockHeight, ...Object.values(headings).map((item) => item.height), ...ledgerCells.flatMap((entry) => Object.values(entry).filter((part) => part?.height).map((part) => part.height))) + LEDGER.padY * 2);

  const slot = (index) => {
    const [u, v] = diagonalFloorPoint([index * pitch, 0]);
    return { u, v, footprint: [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]] };
  };
  const slots = Array.from({ length: slotCount }, (_, index) => slot(index));
  const shadows = columns.map((column, index) => (column.top > 0 ? shadowFootprint(floorProjection, slots[index].footprint, column.top) : []));
  const deckOutline = diagonalFloor(slots.flatMap((entry) => entry.footprint), shadows.flat(), DECK.margin);
  const deckDepth = DECK.thickness / pointHeight;
  const frontCorner = (project, x, value) => {
    const [u, v] = diagonalFloorPoint([x * pitch, 0]);
    return project([u + 1, v + 1, value]);
  };

  const place = (project) => {
    const blocks = columns.map((column, index) => {
      const { u, v } = slots[index], edges = blockEdges(column.bottom, column.top, step);
      return edges.slice(1).map((top, rank) => ({ bottom: edges[rank], top, faces: boxFaces(project, [u, v, edges[rank]], [1, 1, top - edges[rank]]) }));
    });
    const ghosts = columns.map((column, index) => {
      if (!column.ghost) return null;
      const { u, v } = slots[index], { bottom, top } = column.ghost;
      const corner = (du, dv, value) => project([u + du, v + dv, value]);
      return {
        outline: [corner(0, 0, top), corner(1, 0, top), corner(1, 0, bottom), corner(1, 1, bottom), corner(0, 1, bottom), corner(0, 1, top)],
        edges: [[corner(1, 1, top), corner(1, 0, top)], [corner(1, 1, top), corner(0, 1, top)], [corner(1, 1, top), corner(1, 1, bottom)]],
      };
    });
    const lines = [trend.topLine, trend.bottomLine].map((line) => ({
      actual: [frontCorner(project, 0, lineAt(line, 0)), frontCorner(project, columns.length - 1, lineAt(line, columns.length - 1))],
      ahead: trend.end > columns.length - 1 && [frontCorner(project, columns.length - 1, lineAt(line, columns.length - 1)), frontCorner(project, trend.end, lineAt(line, trend.end))],
    }));
    const meeting = trend.meeting && (() => {
      const [x, y] = frontCorner(project, trend.meeting.x, trend.meeting.value);
      const pill = measurePill(projectionLabel, { size: "sm", measureText });
      const pillX = roundCoordinate(x + markerExtent(TREND.marker) + TREND.pillGap), pillY = roundCoordinate(y - pill.height / 2);
      return { x, y, pill, pillX, pillY };
    })();
    const plot = {
      deck: prismFaces(project, deckOutline, -deckDepth, deckDepth),
      blocks,
      ghosts,
      lines,
      meeting,
      shadows: columns.map((column, index) => column.top > 0 && {
        cast: shadows[index].map(([su, sv]) => project([su, sv, 0])),
        contact: contactShadow(project, slots[index].footprint, 0, PRISM.contactSpread),
      }),
      openings: slots.map((entry, index) => (index >= columns.length || columns[index].top === columns[index].bottom) && entry.footprint.map(([u, v]) => project([u, v, 0]))).filter(Boolean),
    };
    const plotPoints = [
      ...plot.deck.top, ...plot.deck.sides.flatMap((side) => side.points),
      ...blocks.flat().flatMap((block) => Object.values(block.faces).flat()),
      ...ghosts.filter(Boolean).flatMap((ghost) => ghost.outline),
      ...lines.flatMap((line) => [...line.actual, ...(line.ahead || [])]),
      ...(meeting ? [[meeting.x - markerExtent(TREND.marker), meeting.y - markerExtent(TREND.marker)], [meeting.pillX + meeting.pill.width, meeting.pillY + meeting.pill.height], [meeting.x, meeting.y + markerExtent(TREND.marker)]] : []),
    ];
    const plotBottom = Math.max(...plotPoints.map(([, y]) => y));
    const centers = slots.map((_, index) => frontCorner(project, index, 0)[0]);
    const left = roundCoordinate(centers[0] - slotWidth / 2 - LEDGER.headingGap - headingWidth);
    const right = roundCoordinate(centers.at(-1) + slotWidth / 2);
    const rowsTop = roundCoordinate(plotBottom + LEDGER.gap);
    const rowY = (row) => rowsTop + row * rowHeight;
    const middle = (row, height) => roundCoordinate(rowY(row) + (rowHeight - height) / 2);
    const parts = ["period", "done", "added", "remaining"];
    const blockX = left - blockBox.minX, blockY = middle(0, blockBox.maxY - blockBox.minY) - blockBox.minY;
    const ledger = {
      left,
      right,
      dividers: [1, 2, 3].map((row) => rowY(row)),
      headings: ["done", "added", "remaining"].map((part, index) => ({ part, legendItem: headings[part], x: left, y: middle(index + 1, headings[part].height) })),
      block: {
        faces: Object.fromEntries(Object.entries(blockFaces).map(([face, points]) => [face, points.map(([x, y]) => [roundCoordinate(x + blockX), roundCoordinate(y + blockY)])])),
        text: blockText,
        x: roundCoordinate(left + 2 * BLOCK_KEY.halfWidth + BLOCK_KEY.gap),
        y: middle(0, blockText.height),
      },
      cells: ledgerCells.flatMap((entry, index) => parts.filter((part) => entry[part]).map((part) => ({
        part,
        future: entry.future,
        textLines: entry[part],
        x: roundCoordinate(centers[index]),
        y: middle(parts.indexOf(part), entry[part].height),
      }))),
      bottom: rowY(4),
    };
    const points = [...plotPoints, [left, rowsTop], [right, ledger.bottom]];
    return { ...plot, ledger, bounds: { minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)) } };
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const pad = geometry.padding;
  const placed = place(isometricProjection({ x: roundCoordinate(pad - draft.bounds.minX), y: roundCoordinate(pad - draft.bounds.minY), ...unit }));
  return {
    width: evenCeil(draft.bounds.maxX - draft.bounds.minX + pad * 2),
    height: evenCeil(draft.bounds.maxY - draft.bounds.minY + pad * 2),
    ...placed,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function DeckSlab({ deck }) {
  const theme = useTheme();
  return <g>
    {deck.sides.map((side, index) => <polygon key={index} points={pointList(side.points)} fill={theme.colors.surface} fillOpacity={DECK.opacity} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />)}
    <polygon points={pointList(deck.top)} fill={theme.colors.surface} fillOpacity={DECK.opacity} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />
  </g>;
}

function Ghost({ ghost }) {
  const theme = useTheme();
  return <g>
    <polygon points={pointList(ghost.outline)} fill={theme.colors.surface} fillOpacity={GHOST.fillOpacity} stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.hairline} strokeDasharray={DASHES.dotted} strokeLinejoin="round" />
    {ghost.edges.map(([[x1, y1], [x2, y2]], index) => <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.hairline} strokeDasharray={DASHES.dotted} />)}
  </g>;
}

export function ReleaseBurndownBody({ layout, options }) {
  const theme = useTheme();
  const series = seriesColors(2, { palette: options.palette || theme.colors.palette, theme });
  const [planned, added] = series.map((color) => mixHex(color, theme.colors.surface, PRISM.pastel));
  const [plannedLine, addedLine] = series.map((color) => accentShade(color, theme));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const colorOf = (block) => (block.top <= 0 ? added : planned);
  const { ledger } = layout;
  const headingColor = { done: theme.colors.muted, added, remaining: planned };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.blocks.flatMap((column, index) => column.filter((block) => block.top <= 0).map((block, rank) => (
      <StyleSolid key={`${index}-${rank}`} faces={block.faces} color={colorOf(block)} treatment={paint} />
    )))}
    <DeckSlab deck={layout.deck} />
    {layout.shadows.map((shadow, index) => shadow && <SolidShadow key={index} kind="cast" points={shadow.cast} />)}
    {layout.shadows.map((shadow, index) => shadow && <SolidShadow key={index} kind="contact" points={shadow.contact} />)}
    {layout.openings.map((points, index) => <polygon key={index} points={pointList(points)} fill="none" stroke={theme.colors.line} strokeWidth={LINE_WIDTHS.hairline} strokeDasharray={DASHES.dashed} />)}
    {layout.blocks.flatMap((column, index) => column.filter((block) => block.bottom >= 0).map((block, rank) => (
      <StyleSolid key={`${index}-${rank}`} faces={block.faces} color={colorOf(block)} treatment={paint} />
    )))}
    {layout.ghosts.map((ghost, index) => ghost && <Ghost key={index} ghost={ghost} />)}
    {layout.lines.map((line, index) => <g key={index}>
      <Connector x1={line.actual[0][0]} y1={line.actual[0][1]} x2={line.actual[1][0]} y2={line.actual[1][1]} color={index ? addedLine : plannedLine} cap="round" />
      {line.ahead && <Connector x1={line.ahead[0][0]} y1={line.ahead[0][1]} x2={line.ahead[1][0]} y2={line.ahead[1][1]} color={index ? addedLine : plannedLine} dash="dashed" />}
    </g>)}
    {layout.meeting && <g>
      <Marker x={layout.meeting.x} y={layout.meeting.y} size={TREND.marker} color={theme.colors.strong} />
      <Pill pill={layout.meeting.pill} x={layout.meeting.pillX} y={layout.meeting.pillY} />
    </g>}
    <StyleSolid faces={ledger.block.faces} color={planned} treatment={paint} />
    <TextLines textLines={ledger.block.text} x={ledger.block.x} y={ledger.block.y} textColor={theme.colors.muted} />
    {ledger.dividers.map((y, index) => <Divider key={index} x={ledger.left} y={y} length={ledger.right - ledger.left} />)}
    {ledger.headings.map((heading) => (
      <LegendItem key={heading.part} legendItem={heading.legendItem} x={heading.x} y={heading.y} color={headingColor[heading.part]} {...(heading.part === "done" ? { dash: "dotted" } : { swatchBorder: true })} textColor={theme.colors.muted} />
    ))}
    {ledger.cells.map((entry, index) => (
      <TextLines key={index} textLines={entry.textLines} x={entry.x} y={entry.y} anchor="middle" textColor={entry.future || entry.part === "done" || entry.part === "added" ? theme.colors.muted : theme.colors.strong} />
    ))}
  </g>;
}
