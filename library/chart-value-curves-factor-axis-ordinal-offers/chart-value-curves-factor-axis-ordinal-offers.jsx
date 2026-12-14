import React from "react";
import {
  Surface,
  Connector,
  Marker,
  TextLines,
  wrapLines,
  styleGeometry,
  styleText,
  seriesColors,
  useTheme,
  evenCeil,
  roundCoordinate,
  spreadLabels,
  markerExtent,
  LINE_WIDTHS,
} from "svgdiagram-ai/kit";

// Factor columns: factor labels keep to two lines while the columns fit within the plot budget and narrow to three lines
// when they do not; labels that cannot fit the budget even in three lines alternate between two rows, so each may span
// two columns. The narrowest column, the clear space between neighbouring labels (half of it on each side of a lower
// label's guide), the gap between the two label rows, and the long-word allowance.
const COLUMN = Object.freeze({ preferredLines: 2, maxLines: 3, plotBudget: 780, minPitch: 64, labelGap: 16, rowGap: 6, wordCap: 320 });
// Vertical distance between equally spaced ordinal levels, and the widest a level name wraps to.
const LEVEL = Object.freeze({ pitch: 72, labelWidth: 120 });
// Offering marks: highlighted and peer marker sizes, the sideways step between coincident marks, the highlighted kind,
// and the marker kinds and line dashes peer offerings cycle through so they stay distinct without color.
const MARK = Object.freeze({
  highlight: "md",
  peer: "sm",
  step: 18,
  highlightKind: "solid",
  peerKinds: Object.freeze(["ring", "double", "hollow", "solid"]),
  peerDashes: Object.freeze([undefined, "dashed", "dotted", "8 3 2 3"]),
});
// Offering labels at the curve ends: wrap width, leader run past the last factor column, the gap between the key mark
// and its label, and the gap between stacked labels.
const END = Object.freeze({ labelWidth: 96, leader: 12, keyGap: 8, stackGap: 8 });

// The narrowest wrap, up to wordCap, that keeps a label within maxLines; greedy wrapping never needs more lines at a wider
// width, so the width is found by bisection. A long word widens the wrap up to wordCap.
function narrowestWrap(text, { style, maxLines, wordCap, measureText }) {
  const wrap = (maxWidth) => wrapLines(text, { style, maxWidth, wordCap, measureText });
  let low = 1,
    high = Math.floor(wordCap);
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (wrap(middle).lines.length <= maxLines) high = middle;
    else low = middle + 1;
  }
  return wrap(high);
}

// Each offering's mark: the highlighted one is larger and solid with a solid line; peers cycle marker kinds and dashes.
function offeringMarks(count, highlightIndex) {
  const peers = Array.from({ length: count }, (_, j) => j).filter((j) => j !== highlightIndex);
  return Array.from({ length: count }, (_, j) => {
    if (j === highlightIndex) return { size: MARK.highlight, kind: MARK.highlightKind, lineWidth: LINE_WIDTHS.regular };
    const peer = peers.indexOf(j);
    return { size: MARK.peer, kind: MARK.peerKinds[peer % MARK.peerKinds.length], dash: MARK.peerDashes[peer % MARK.peerDashes.length], lineWidth: LINE_WIDTHS.light };
  });
}

export function layoutValueCurves({ categories, levelNames, series, highlight }, measureText, options) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const wordCap = COLUMN.wordCap * textScale;
  const highlightIndex = highlight ? series.findIndex((entry) => entry.name === highlight.name) : -1;
  const marks = offeringMarks(series.length, highlightIndex);
  const levelIndex = Object.fromEntries(levelNames.map((name, i) => [name, i]));

  const levelLabels = levelNames.map((name) => wrapLines(name, { style: style.description, maxWidth: LEVEL.labelWidth * textScale, wordCap, measureText }));

  // Offerings that share a level at a factor sit side by side at that level, in series order.
  const groups = categories.map((_, i) => {
    const byLevel = new Map();
    series.forEach((entry, j) => {
      const level = levelIndex[entry.values[i]];
      byLevel.set(level, [...(byLevel.get(level) ?? []), j]);
    });
    return byLevel;
  });
  const widestGroup = Math.max(...groups.flatMap((byLevel) => [...byLevel.values()].map((members) => members.length)));
  const largest = markerExtent(MARK.highlight, MARK.highlightKind);
  const spread = (widestGroup - 1) * MARK.step;

  // The column pitch fits the hardest factor label in its line allowance; every label then wraps to the fewest lines its
  // span holds. Staggered labels span two columns.
  const labelFit = (maxLines) => Math.max(...categories.map((name) => narrowestWrap(name, { style: style.title, maxLines, wordCap, measureText }).width)) + COLUMN.labelGap;
  const budget = (COLUMN.plotBudget * textScale) / categories.length;
  const staggered = labelFit(COLUMN.maxLines) > budget;
  const span = staggered ? 2 : 1;
  const pitch = evenCeil(Math.max(COLUMN.minPitch * textScale, spread + 2 * largest + gap, labelFit(COLUMN.maxLines) / span, Math.min(labelFit(COLUMN.preferredLines) / span, budget)));
  const factorLabels = categories.map((name) => wrapLines(name, { style: style.title, maxWidth: span * pitch - COLUMN.labelGap, wordCap, measureText }));
  const lowerRow = (i) => staggered && i % 2 === 1;
  const rowHeight = (lower) => Math.max(0, ...factorLabels.filter((_, i) => lowerRow(i) === lower).map((block) => block.height));
  const rowOffset = (i) => (lowerRow(i) ? rowHeight(false) + COLUMN.rowGap : 0);
  const levelPitch = Math.max(LEVEL.pitch * textScale, ...levelLabels.map((block) => block.height + gap));
  const axisWidth = evenCeil(Math.max(...levelLabels.map((block) => block.width)));
  // A first label wider than its column reaches under the level axis, never past the padding.
  const plotLeft = Math.max(padding + axisWidth + gap, evenCeil(padding + (factorLabels[0].width - pitch) / 2));
  const plotTop = padding + largest + gap / 2;
  const levelY = (level) => roundCoordinate(plotTop + (levelNames.length - 1 - level) * levelPitch);
  const plotBottom = levelY(0);
  const columnX = (i) => roundCoordinate(plotLeft + pitch * (i + 0.5));
  const plotRight = plotLeft + pitch * categories.length;

  const points = series.map((entry, j) =>
    entry.values.map((level, i) => {
      const members = groups[i].get(levelIndex[level]);
      const slot = members.indexOf(j) - (members.length - 1) / 2;
      return { x: roundCoordinate(columnX(i) + slot * MARK.step), y: levelY(levelIndex[level]) };
    }),
  );

  // A leader starts past the rightmost mark of its last-column group, so it never runs under a coincident neighbour.
  const lastColumn = categories.length - 1;
  const leaderStarts = series.map((entry) => {
    const members = groups[lastColumn].get(levelIndex[entry.values[lastColumn]]);
    return Math.max(...members.map((j) => points[j][lastColumn].x + markerExtent(marks[j].size, marks[j].kind)));
  });

  const ends = series.map((entry, j) => {
    const block = wrapLines(entry.name, { style: style.title, maxWidth: END.labelWidth * textScale, wordCap, measureText });
    return { block, height: Math.max(block.height, 2 * largest), center: points[j][lastColumn].y };
  });
  const endTops = spreadLabels(ends, { top: plotTop - largest, gap: END.stackGap });
  const keyX = plotRight + END.leader + largest;
  const endTextX = keyX + largest + END.keyGap;
  const endWidth = Math.max(...ends.map((end) => end.block.width));

  // A last label wider than its column reaches under the offering labels, so its row starts below them.
  const endsBottom = Math.max(...ends.map((end, j) => endTops[j] + end.height));
  const lastLabelRight = columnX(lastColumn) + factorLabels[lastColumn].width / 2;
  const factorTop = Math.max(plotBottom + largest + gap, lastLabelRight > plotRight ? endsBottom + gap - rowOffset(lastColumn) : 0);
  const factorBottom = Math.max(...factorLabels.map((block, i) => factorTop + rowOffset(i) + block.height));

  return {
    width: evenCeil(Math.max(endTextX + endWidth, lastLabelRight) + padding),
    height: evenCeil(Math.max(factorBottom, endsBottom) + padding),
    treatment,
    highlightIndex,
    marks,
    levels: levelLabels.map((block, i) => ({ block, y: levelY(i) })),
    factors: factorLabels.map((block, i) => ({ block, x: columnX(i), top: factorTop + rowOffset(i), lower: lowerRow(i) })),
    plotLeft,
    plotRight,
    plotTop: plotTop - largest - gap / 2,
    plotBottom: plotBottom + largest + gap / 2,
    points,
    leaderStarts,
    ends: ends.map((end, j) => ({ block: end.block, center: endTops[j] + end.height / 2 })),
    keyX,
    endTextX,
  };
}

// The highlighted offering takes the accent and its peers the theme's muted ink; without a highlight every offering
// takes the accent and is told apart by its marks and dashes; palette mode gives each offering its own series color.
function offeringColors(count, highlightIndex, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  const accent = options.accent ?? theme.colors.accent;
  return Array.from({ length: count }, (_, j) => (highlightIndex < 0 || j === highlightIndex ? accent : theme.colors.muted));
}

export function ValueCurvesBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = offeringColors(l.points.length, l.highlightIndex, options, theme);
  const order = l.points.map((_, j) => j).sort((a, b) => (a === l.highlightIndex) - (b === l.highlightIndex));
  const peerLabel = l.highlightIndex < 0 ? theme.colors.strong : theme.colors.body;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <Surface x={l.plotLeft} y={l.plotTop} width={l.plotRight - l.plotLeft} height={l.plotBottom - l.plotTop} fill={theme.colors.surface} border={false} finish="flat" />
      {l.factors.map((factor, i) => (
        <Connector key={`c${i}`} x1={factor.x} y1={l.plotTop} x2={factor.x} y2={l.plotBottom} color={theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />
      ))}
      {l.levels.map((level, i) => (
        <g key={`l${i}`}>
          <Connector x1={l.plotLeft} y1={level.y} x2={l.plotRight} y2={level.y} color={theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} />
          <TextLines textLines={level.block} x={l.plotLeft - l.treatment.gap} y={level.y - level.block.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.factors.map((factor, i) => (
        <g key={`f${i}`}>
          {factor.lower && <Connector x1={factor.x} y1={l.plotBottom} x2={factor.x} y2={factor.top - COLUMN.rowGap} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />}
          <TextLines textLines={factor.block} x={factor.x} y={factor.top} anchor="middle" />
        </g>
      ))}
      {order.map((j) => {
        const mark = l.marks[j],
          last = l.points[j].at(-1),
          end = l.ends[j];
        return (
          <g key={`s${j}`}>
            {l.points[j].slice(1).map((point, i) => (
              <Connector key={i} x1={l.points[j][i].x} y1={l.points[j][i].y} x2={point.x} y2={point.y} color={colors[j]} lineWidth={mark.lineWidth} dash={mark.dash} />
            ))}
            <Connector x1={l.leaderStarts[j]} y1={last.y} x2={l.keyX - markerExtent(mark.size, mark.kind)} y2={end.center} color={colors[j]} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />
            {l.points[j].map((point, i) => (
              <Marker key={i} x={point.x} y={point.y} size={mark.size} kind={mark.kind} color={colors[j]} backdrop={theme.colors.surface} />
            ))}
            <Marker x={l.keyX} y={end.center} size={mark.size} kind={mark.kind} color={colors[j]} backdrop={theme.colors.soft} />
            <TextLines textLines={end.block} x={l.endTextX} y={end.center - end.block.height / 2} textColor={j === l.highlightIndex ? theme.colors.strong : peerLabel} />
          </g>
        );
      })}
    </g>
  );
}
