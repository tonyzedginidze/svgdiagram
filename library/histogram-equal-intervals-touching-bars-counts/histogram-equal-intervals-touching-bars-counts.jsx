import React from "react";
import { englishLabels, Connector, Surface, TextLines, TitleBlock, amountFormatter, evenCeil, measureLines, styleGeometry, styleText, useTheme, valuePosition, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ height: 200, binWidth: 64, boundaryWidth: 96, wordCap: 280, tick: 5, labelGap: 8 });

export function layoutHistogram({ bins, label, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options);
  const edges = [bins[0].start, ...bins.map(bin => bin.end)];
  const formatBoundary = amountFormatter(edges, undefined, localize.language);
  const formatCount = amountFormatter(bins.map(bin => bin.count), undefined, localize.language);
  const boundaries = edges.map(edge => wrapLines(formatBoundary(edge), { style: style.description, maxWidth: PLOT.boundaryWidth * treatment.textScale, wordCap: PLOT.wordCap * treatment.textScale, measureText }));
  const counts = bins.map(bin => measureLines([formatCount(bin.count)], { style: style.title, measureText }));
  const countLabel = measureLines([localize("Count")], { style: style.description, measureText });
  const axisLabel = wrapTitleBlock({ title: label, description: [prefix, suffix].filter(Boolean).join(" ") || undefined }, { style, maxWidth: 320 * treatment.textScale, wordCap: 480 * treatment.textScale, measureText });
  const binWidth = evenCeil(Math.max(PLOT.binWidth, ...counts.map(count => count.width + treatment.gap), ...boundaries.slice(1).map((boundary, index) => (boundaries[index].width + boundary.width) / 2 + treatment.gap), axisLabel.width / bins.length));
  const plotLeft = evenCeil(treatment.padding + boundaries[0].width / 2);
  const plotWidth = bins.length * binWidth;
  const peak = Math.max(...bins.map(bin => bin.count));
  const plotHeight = peak ? PLOT.height : 0;
  const plotTop = treatment.padding + countLabel.height + treatment.gap + Math.max(...counts.map(count => count.height)) + PLOT.labelGap;
  const baseline = plotTop + plotHeight;
  const labelsTop = baseline + PLOT.tick + PLOT.labelGap;
  const axisTop = labelsTop + Math.max(...boundaries.map(boundary => boundary.height)) + treatment.gap;
  return {
    width: evenCeil(plotLeft + plotWidth + boundaries.at(-1).width / 2 + treatment.padding),
    height: evenCeil(axisTop + axisLabel.height + treatment.padding), treatment, binWidth, plotLeft, plotWidth, plotTop, plotHeight, baseline, labelsTop, axisTop, axisLabel, countLabel,
    boundaries: boundaries.map((block, index) => ({ block, x: plotLeft + index * binWidth, value: edges[index] })),
    bars: bins.map((bin, index) => {
      const height = valuePosition(bin.count, 0, peak) * plotHeight;
      return { x: plotLeft + index * binWidth, top: baseline - height, height, count: counts[index], countTop: baseline - height - PLOT.labelGap - counts[index].height };
    }),
  };
}

export function HistogramBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, plotLeft, plotWidth, binWidth, baseline, labelsTop, axisTop, axisLabel, countLabel, bars, boundaries } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    <TextLines textLines={countLabel} x={treatment.padding} y={treatment.padding} textColor={theme.colors.muted} />
    {bars.map((bar, index) => <g key={index}>
      {bar.height > 0 && <rect x={bar.x} y={bar.top} width={binWidth} height={bar.height} fill={options.accent} />}
      <TextLines textLines={bar.count} x={bar.x + binWidth / 2} y={bar.countTop} anchor="middle" />
    </g>)}
    <Connector x1={plotLeft} y1={baseline} x2={plotLeft + plotWidth} y2={baseline} head={false} />
    {boundaries.map(({ block, x }, index) => <g key={index}>
      <Connector x1={x} y1={baseline} x2={x} y2={baseline + PLOT.tick} head={false} />
      <TextLines textLines={block} x={x} y={labelsTop} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    <TitleBlock titleBlock={axisLabel} x={plotLeft + plotWidth / 2} y={axisTop} anchor="middle" />
  </g>;
}
