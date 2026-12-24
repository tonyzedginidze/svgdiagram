import React from "react";
import { englishLabels, Connector, Marker, Surface, TextFitError, TextLines, TYPE_SCALE, evenCeil, itemColors, markerExtent, measureLines, roundCoordinate, styleGeometry, styleText, useTheme, valuePosition, wrapLines } from "svgdiagram-ai/kit";

// Paired middle ports share one ordinal observation; the exact key sits in their measured, stroke-free label gap.
const RANK = Object.freeze({ nameWidth: 124, keyGap: 8, nameGap: 5, headingGap: 24, leader: 26, span: 140, middleWidth: 92, minimumPlotHeight: 220, rowGap: 14, marker: "md", wordCap: 360 });

export function layoutRankPaths({ periods, series }, measureText, options, localize = englishLabels) {
  const { padding, textScale } = styleGeometry(options), style = styleText(options), wordCap = RANK.wordCap * textScale;
  const headings = periods.map(period => wrapLines(period, { maxWidth: 140 * textScale, wordCap, style: style.title, measureText }));
  const rankHeading = wrapLines(localize("Rank"), { maxWidth: 70, style: TYPE_SCALE.smallStrong, measureText });
  const highestRank = Math.max(...series.flatMap(entry => entry.values));
  const ranks = Array.from({ length: highestRank }, (_, index) => ({ rank: index + 1, block: measureLines([String(index + 1)], { style: TYPE_SCALE.small, measureText }) }));
  const entries = series.map(entry => ({ ...entry, key: measureLines([entry.id], { style: TYPE_SCALE.smallStrong, measureText }), nameBlock: wrapLines(entry.name, { maxWidth: RANK.nameWidth, wordCap, style: TYPE_SCALE.bodyStrong, measureText }) }));
  const nameWidth = evenCeil(Math.max(RANK.nameWidth, ...entries.flatMap(entry => [entry.nameBlock.width, entry.key.width])));
  const labelHeight = Math.max(...entries.map(entry => entry.key.height + RANK.nameGap + entry.nameBlock.height));
  const rankWidth = evenCeil(Math.max(rankHeading.width, ...ranks.map(rank => rank.block.width)));
  const extent = markerExtent(RANK.marker);
  const middleWidth = evenCeil(Math.max(RANK.middleWidth, headings[1].width + padding * 2, ...entries.map(entry => entry.key.width + 2 * (padding + extent + RANK.keyGap))));
  const nameX = padding + rankWidth + padding;
  const firstX = nameX + nameWidth + RANK.leader;
  const span = Math.max(RANK.span, headings[0].width / 2 + headings[1].width / 2 + padding, headings[1].width / 2 + headings[2].width / 2 + padding);
  const middleLeft = firstX + span;
  const middleX = middleLeft - padding;
  const middleRight = middleX + middleWidth - padding;
  const middleCenter = middleX + middleWidth / 2;
  const finalX = middleRight + span;
  const rightNameX = finalX + RANK.leader;
  const top = padding + Math.max(rankHeading.height, ...headings.map(heading => heading.height)) + RANK.headingGap + labelHeight / 2;
  const plotHeight = evenCeil(Math.max(RANK.minimumPlotHeight, (highestRank - 1) * (labelHeight + RANK.rowGap), (highestRank - 1) * (extent * 2 + RANK.rowGap)));
  const project = rank => roundCoordinate(top + valuePosition(rank, 1, highestRank) * plotHeight);
  const represented = [1, ...series.flatMap(entry => entry.values), highestRank];
  represented.forEach((first, index) => represented.slice(index + 1).forEach(second => {
    if (first !== second && project(first) === project(second)) throw new TextFitError(`Unequal supplied ranks ${first} and ${second} collapse at y=${project(first)} on ordinal slots [1, ${highestRank}]`);
  }));
  ranks.forEach(rank => { rank.y = project(rank.rank); });
  entries.forEach(entry => { entry.points = entry.values.map((rank, index) => [index === 0 ? firstX : index === 1 ? middleCenter : finalX, project(rank)]); entry.height = entry.key.height + RANK.nameGap + entry.nameBlock.height; });
  return { padding, width: evenCeil(rightNameX + nameWidth + padding), height: top + plotHeight + labelHeight / 2 + padding, headings, rankHeading, ranks, entries, nameX, rightNameX, firstX, middleX, middleWidth, middleLeft, middleRight, middleCenter, finalX, top, plotHeight, extent };
}

export function RankPathsBody({ layout, options }) {
  const theme = useTheme(), { padding } = layout;
  const colors = itemColors(layout.entries.length, { ...options, accent: options.accent || theme.colors.accent, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <TextLines textLines={layout.rankHeading} x={padding} y={padding} textColor={theme.colors.muted} />
    {layout.ranks.map(rank => <g key={rank.rank}>
      <TextLines textLines={rank.block} x={padding} y={rank.y - rank.block.height / 2} textColor={theme.colors.muted} />
      <Connector x1={layout.firstX} y1={rank.y} x2={layout.finalX} y2={rank.y} color={theme.colors.edge} lineWidth={1} />
    </g>)}
    <Surface x={layout.middleX} y={padding + Math.max(...layout.headings.map(heading => heading.height)) + 10} width={layout.middleWidth} height={layout.height - padding * 2 - Math.max(...layout.headings.map(heading => heading.height)) - 10} fill={theme.colors.soft} border={false} />
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading} x={[layout.firstX, layout.middleCenter, layout.finalX][index]} y={padding} anchor="middle" />)}
    {layout.entries.map((entry, index) => {
      const first = entry.points[0], middle = entry.points[1], last = entry.points[2], color = colors[index];
      const keyLeft = layout.middleCenter - entry.key.width / 2, keyRight = layout.middleCenter + entry.key.width / 2;
      return <g key={entry.id} data-series-id={entry.id} data-ranks={entry.values.join(",")}>
        <Connector x1={first[0]} y1={first[1]} x2={layout.middleLeft} y2={middle[1]} color={color} lineWidth={2} />
        <Connector x1={layout.middleRight} y1={middle[1]} x2={last[0]} y2={last[1]} color={color} lineWidth={2} />
        <Connector x1={layout.middleLeft + layout.extent} y1={middle[1]} x2={keyLeft - RANK.keyGap} y2={middle[1]} color={color} lineWidth={2} />
        <Connector x1={keyRight + RANK.keyGap} y1={middle[1]} x2={layout.middleRight - layout.extent} y2={middle[1]} color={color} lineWidth={2} />
        {[first, [layout.middleLeft, middle[1]], [layout.middleRight, middle[1]], last].map(([x, y], at) => <Marker key={at} x={x} y={y} size={RANK.marker} kind="hollow" color={color} />)}
        <TextLines textLines={entry.key} x={layout.middleCenter} y={middle[1] - entry.key.height / 2} anchor="middle" />
        {[first, last].map((point, at) => <g key={at}>
          <TextLines textLines={entry.key} x={at === 0 ? layout.nameX : layout.rightNameX} y={point[1] - entry.height / 2} textColor={theme.colors.muted} />
          <TextLines textLines={entry.nameBlock} x={at === 0 ? layout.nameX : layout.rightNameX} y={point[1] - entry.height / 2 + entry.key.height + RANK.nameGap} />
        </g>)}
      </g>;
    })}
  </g>;
}
