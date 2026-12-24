import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, measureLines, mixHex, placePointLabels, roundCoordinate, sectorPath,
  seriesColors, styleGeometry, styleText, useTheme, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The plot's smallest width and height before tick labels or bin counts widen it; tickGap separates tick labels from
// the axis; axis names wrap at nameWidth (the y name, set left of its ticks and centered on the plot, at yNameWidth),
// widening to wordCap for one long word.
const PLOT = Object.freeze({ width: 380, height: 260, tickGap: 6, nameWidth: 320, yNameWidth: 84, wordCap: 420 });
// Both margins: depth is the bar length of the largest bin count, shared by the x and y histograms so their bars compare;
// gap separates each margin's baseline from the plot frame; labelGap separates a bar's end from its count; separator
// is the line in the ground color that splits touching bins on their exact shared boundary; bars are their group's
// color moved fade of the way toward the card surface, so the full-strength dots stay the primary marks.
const MARGIN = Object.freeze({ depth: 72, gap: 8, labelGap: 4, separator: 1, fade: 0.3 });
// An observation is a disc of radius in its group's color with a ring in the plot's color, so neighbours stay apart;
// coincident observations share one disc, split by group, with their count beside it.
const DOT = Object.freeze({ radius: 5, ring: 1.5, labelGap: 4 });
// The corner key: one row per group, a disc, its name, and its count after countGap.
const KEY = Object.freeze({ rowGap: 2, discGap: 6, countGap: 12, nameWidth: 140, eyebrowGap: 4 });
const BIN_NOTE = "Each bar counts the observations between two gridlines, its lower gridline included; both margins share one count scale";

// Sturges' rule sets how many bins the scale aims for; the scale then rounds them to its gridlines.
const tickTarget = (count) => Math.ceil(Math.log2(count)) + 2;

// Each interval between neighbouring gridlines holds the values from its lower gridline up to, not including, the next;
// the last also holds its upper gridline. Counts are kept per group so each bar stacks its groups.
function binCounts(values, edges, memberships, groupCount) {
  const bins = edges.slice(1).map(() => Array.from({ length: groupCount }, () => 0));
  values.forEach((value, index) => {
    const bin = Math.min(bins.length - 1, edges.findLastIndex((edge) => edge <= value));
    bins[bin][memberships[index]] += 1;
  });
  return bins;
}

const sum = (counts) => counts.reduce((total, count) => total + count, 0);

function stackSegments(counts, unit) {
  let below = 0;
  return counts.map((count, group) => {
    const segment = { group, start: below * unit, end: (below + count) * unit };
    below += count;
    return segment;
  }).filter((segment) => segment.end > segment.start);
}

function coincidentPositions(nodes, memberships, groupCount) {
  const positions = new Map();
  nodes.forEach((node, index) => {
    const key = `${node.x}:${node.y}`;
    const position = positions.get(key) ?? { x: node.x, y: node.y, counts: Array.from({ length: groupCount }, () => 0) };
    position.counts[memberships[index]] += 1;
    positions.set(key, position);
  });
  return [...positions.values()];
}

export function layoutMarginalScatter({ xAxis, yAxis, groups, nodes }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options);
  const { padding, gap, textScale } = treatment;
  const groupCount = groups ? groups.length : 1;
  const memberships = nodes.map((node) => (groups ? groups.indexOf(node.group) : 0));
  const ticks = tickTarget(nodes.length);
  const xScale = valueScale(nodes.map((node) => node.x), { ticks }), yScale = valueScale(nodes.map((node) => node.y), { ticks });
  const xFormat = amountFormatter(xScale.ticks, undefined, localize.language), yFormat = amountFormatter(yScale.ticks, undefined, localize.language);
  const xTickText = xScale.ticks.map((value) => measureLines([xFormat(value)], { style: style.description, measureText }));
  const yTickText = yScale.ticks.map((value) => measureLines([yFormat(value)], { style: style.description, measureText }));

  const xBins = binCounts(nodes.map((node) => node.x), xScale.ticks, memberships, groupCount);
  const yBins = binCounts(nodes.map((node) => node.y), yScale.ticks, memberships, groupCount);
  const totals = [...xBins, ...yBins].map(sum);
  const peak = Math.max(...totals);
  const countFormat = amountFormatter(totals, undefined, localize.language);
  const countText = (counts) => measureLines([countFormat(sum(counts))], { style: TYPE_SCALE.smallStrong, measureText });
  const xCounts = xBins.map(countText), yCounts = yBins.map(countText);

  const axisName = (axis, maxWidth) => wrapLines(axis.label + (axis.unit ? ` (${axis.unit})` : ""), { style: style.title, maxWidth: maxWidth * textScale, wordCap: PLOT.wordCap * textScale, measureText });
  const xName = axisName(xAxis, PLOT.nameWidth), yName = axisName(yAxis, PLOT.yNameWidth);
  const binWidthNeeded = Math.max(...xCounts.map((count) => count.width + MARGIN.labelGap * 2));
  const binHeightNeeded = Math.max(...yCounts.map((count) => count.height));
  const plotWidth = evenCeil(Math.max(PLOT.width, xScale.minimumLength(xTickText.map((tick) => tick.width), gap), binWidthNeeded * xBins.length));
  const plotHeight = evenCeil(Math.max(PLOT.height, yName.height, yScale.minimumLength(yTickText.map((tick) => tick.height), gap / 2), binHeightNeeded * yBins.length));


  const eyebrow = wrapEyebrow(localize("{0} observations", [countFormat(nodes.length)]), { maxWidth: KEY.nameWidth * 2, measureText });
  const groupCounts = Array.from({ length: groupCount }, (_, group) => memberships.filter((member) => member === group).length);
  const keyRows = (groups ?? []).map((name, group) => ({
    name: wrapLines(name, { style: TYPE_SCALE.small, maxWidth: KEY.nameWidth * textScale, wordCap: PLOT.wordCap, measureText }),
    count: measureLines([countFormat(groupCounts[group])], { style: TYPE_SCALE.smallStrong, measureText }),
  }));
  const keyNameWidth = Math.max(0, ...keyRows.map((row) => row.name.width));
  const keyCountWidth = Math.max(0, ...keyRows.map((row) => row.count.width));
  const keyWidth = Math.max(eyebrow.width, keyRows.length ? DOT.radius * 2 + KEY.discGap + keyNameWidth + KEY.countGap + keyCountWidth : 0);
  let keyBottom = eyebrow.height;
  keyRows.forEach((row, group) => {
    row.offset = keyBottom + (group ? KEY.rowGap : KEY.eyebrowGap);
    keyBottom = row.offset + Math.max(row.name.height, row.count.height);
  });
  const keyHeight = keyBottom;

  const yTickWidth = Math.max(...yTickText.map((tick) => tick.width));
  const gutter = yName.width + gap + yTickWidth + PLOT.tickGap;
  const topZone = Math.max(MARGIN.depth + MARGIN.labelGap + Math.max(...xCounts.map((count) => count.height)), keyHeight);
  const rightZone = Math.max(MARGIN.depth + MARGIN.labelGap + Math.max(...yCounts.map((count) => count.width)), keyWidth);

  const left = padding + gutter, right = left + plotWidth;
  const topBaseline = padding + topZone, plotTop = topBaseline + MARGIN.gap, plotBottom = plotTop + plotHeight;
  const rightBaseline = right + MARGIN.gap;
  const unit = MARGIN.depth / peak;
  const xAt = (value) => roundCoordinate(left + xScale.position(value) * plotWidth);
  const yAt = (value) => roundCoordinate(plotBottom - yScale.position(value) * plotHeight);

  const columns = xBins.map((counts, index) => {
    const start = xAt(xScale.ticks[index]), end = xAt(xScale.ticks[index + 1]), length = sum(counts) * unit;
    return { start, end, length, segments: stackSegments(counts, unit), count: xCounts[index], zero: !sum(counts) };
  });
  const rows = yBins.map((counts, index) => {
    const start = yAt(yScale.ticks[index]), end = yAt(yScale.ticks[index + 1]), length = sum(counts) * unit;
    return { start, end, length, segments: stackSegments(counts, unit), count: yCounts[index], zero: !sum(counts) };
  });

  const positions = coincidentPositions(nodes, memberships, groupCount).map((position) => ({
    ...position, sourceX: position.x, sourceY: position.y, x: xAt(position.x), y: yAt(position.y), reach: DOT.radius + DOT.ring,
  }));
  const multiples = placePointLabels(positions.map((position) => {
    const total = sum(position.counts);
    return total > 1 ? { ...position, key: `${position.sourceX}:${position.sourceY}`, text: measureLines([countFormat(total)], { style: TYPE_SCALE.smallStrong, measureText }) } : position;
  }), { bounds: { x: left, y: plotTop, width: plotWidth, height: plotHeight }, reach: DOT.radius + DOT.ring, gap: DOT.labelGap, round: true });

  const tickTop = plotBottom + PLOT.tickGap;
  const xNameTop = tickTop + Math.max(...xTickText.map((tick) => tick.height)) + gap / 2;
  const note = wrapLines(localize(BIN_NOTE), { style: TYPE_SCALE.small, maxWidth: plotWidth, wordCap: PLOT.wordCap, measureText });
  const noteTop = xNameTop + xName.height + gap;
  const keyLeft = rightBaseline;

  return {
    left, right, plotTop, plotBottom, plotWidth, plotHeight, topBaseline, rightBaseline, columns, rows, dots: positions, multiples,
    xTicks: xScale.ticks.map((value, index) => ({ x: xAt(value), text: xTickText[index] })),
    yTicks: yScale.ticks.map((value, index) => ({ y: yAt(value), text: yTickText[index] })),
    xName, yName, yNameRight: padding + yName.width, yNameTop: roundCoordinate(plotTop + (plotHeight - yName.height) / 2), tickTop, xNameTop, note, noteTop,
    key: { left: keyLeft, top: topBaseline - keyHeight, eyebrow, rows: keyRows, countRight: keyLeft + keyWidth },
    width: evenCeil(Math.max(rightBaseline + rightZone, left + plotWidth / 2 + xName.width / 2, right + xTickText.at(-1).width / 2) + padding),
    height: evenCeil(noteTop + note.height + padding),
  };
}

function Dot({ x, y, counts, colors, ground }) {
  const total = sum(counts);
  const present = counts.map((count, group) => ({ count, group })).filter((part) => part.count);
  if (present.length === 1) return <circle cx={x} cy={y} r={DOT.radius} fill={colors[present[0].group]} stroke={ground} strokeWidth={DOT.ring} />;
  let angle = 0;
  return <g>
    <circle cx={x} cy={y} r={DOT.radius + DOT.ring / 2} fill={ground} />
    {present.map(({ count, group }) => {
      const start = angle;
      angle += (360 * count) / total;
      return <path key={group} d={sectorPath({ cx: x, cy: y, inner: 0, outer: DOT.radius, start, end: angle })} fill={colors[group]} />;
    })}
  </g>;
}

export function MarginalScatterBody({ layout, options }) {
  const theme = useTheme();
  const {
    left, right, plotTop, plotBottom, plotWidth, plotHeight, topBaseline, rightBaseline, columns, rows, dots, multiples, xTicks, yTicks,
    xName, yName, yNameRight, yNameTop, tickTop, xNameTop, note, noteTop, key, width, height,
  } = layout;
  const groupCount = key.rows.length || 1;
  const colors = key.rows.length ? seriesColors(groupCount, { palette: theme.colors.palette, theme }) : [options.accent ?? theme.colors.accent];
  const barColors = colors.map((color) => mixHex(color, theme.colors.surface, MARGIN.fade));
  const ground = theme.colors.soft, plotFill = theme.colors.surface;
  const gridTop = topBaseline - MARGIN.depth, gridRight = rightBaseline + MARGIN.depth;
  const middle = (center, block) => roundCoordinate(center - block.height / 2);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={ground} border={false} finish="flat" lift={false} />
    <Surface x={left} y={plotTop} width={plotWidth} height={plotHeight} fill={plotFill} border={false} radius={0} finish="flat" lift={false} />
    {xTicks.map((tick, index) => <Connector key={`x${index}`} x1={tick.x} y1={plotBottom} x2={tick.x} y2={gridTop} head={false} lineWidth={1} color={theme.colors.edge} />)}
    {yTicks.map((tick, index) => <Connector key={`y${index}`} x1={left} y1={tick.y} x2={gridRight} y2={tick.y} head={false} lineWidth={1} color={theme.colors.edge} />)}

    {columns.map((column, index) => <g key={`c${index}`}>
      {column.segments.map((segment) => <rect key={segment.group} x={column.start} y={topBaseline - segment.end} width={column.end - column.start} height={segment.end - segment.start} fill={barColors[segment.group]} />)}
      <TextLines textLines={column.count} x={(column.start + column.end) / 2} y={topBaseline - column.length - MARGIN.labelGap - column.count.height} anchor="middle" textColor={column.zero ? theme.colors.muted : theme.colors.strong} />
    </g>)}
    {columns.slice(1).map((column, index) => {
      const reach = Math.max(column.length, columns[index].length);
      return reach > 0 && <rect key={`cs${index}`} x={column.start - MARGIN.separator / 2} y={topBaseline - reach} width={MARGIN.separator} height={reach} fill={ground} />;
    })}
    {rows.map((row, index) => <g key={`r${index}`}>
      {row.segments.map((segment) => <rect key={segment.group} x={rightBaseline + segment.start} y={row.end} width={segment.end - segment.start} height={row.start - row.end} fill={barColors[segment.group]} />)}
      <TextLines textLines={row.count} x={rightBaseline + row.length + MARGIN.labelGap} y={middle((row.start + row.end) / 2, row.count)} textColor={row.zero ? theme.colors.muted : theme.colors.strong} />
    </g>)}
    {rows.slice(1).map((row, index) => {
      const reach = Math.max(row.length, rows[index].length);
      return reach > 0 && <rect key={`rs${index}`} x={rightBaseline} y={row.start - MARGIN.separator / 2} width={reach} height={MARGIN.separator} fill={ground} />;
    })}
    <Connector x1={left} y1={topBaseline} x2={right} y2={topBaseline} head={false} lineWidth={1} />
    <Connector x1={rightBaseline} y1={plotTop} x2={rightBaseline} y2={plotBottom} head={false} lineWidth={1} />

    <Connector x1={left} y1={plotBottom} x2={right} y2={plotBottom} head={false} />
    <Connector x1={left} y1={plotTop} x2={left} y2={plotBottom} head={false} />
    {xTicks.map((tick, index) => <TextLines key={`xt${index}`} textLines={tick.text} x={tick.x} y={tickTop} anchor="middle" textColor={theme.colors.muted} />)}
    {yTicks.map((tick, index) => <TextLines key={`yt${index}`} textLines={tick.text} x={left - PLOT.tickGap} y={middle(tick.y, tick.text)} anchor="end" textColor={theme.colors.muted} />)}

    {dots.map((dot) => <Dot key={`${dot.sourceX}:${dot.sourceY}`} x={dot.x} y={dot.y} counts={dot.counts} colors={colors} ground={plotFill} />)}
    {multiples.map((multiple) => <TextLines key={multiple.key} textLines={multiple.text} x={multiple.label.x} y={multiple.label.y} textColor={theme.colors.strong} />)}

    <TextLines textLines={yName} x={yNameRight} y={yNameTop} anchor="end" />
    <TextLines textLines={xName} x={left + plotWidth / 2} y={xNameTop} anchor="middle" />
    <TextLines textLines={note} x={left} y={noteTop} textColor={theme.colors.muted} />

    <TextLines textLines={key.eyebrow} x={key.left} y={key.top} textColor={theme.colors.muted} />
    {key.rows.map((row, group) => <g key={`k${group}`}>
      <circle cx={key.left + DOT.radius} cy={key.top + row.offset + row.name.style.lineSpacing / 2} r={DOT.radius} fill={colors[group]} />
      <TextLines textLines={row.name} x={key.left + DOT.radius * 2 + KEY.discGap} y={key.top + row.offset} />
      <TextLines textLines={row.count} x={key.countRight} y={key.top + row.offset} anchor="end" />
    </g>)}
  </g>;
}
