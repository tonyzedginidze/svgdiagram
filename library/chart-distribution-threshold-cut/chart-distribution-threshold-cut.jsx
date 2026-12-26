import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, countShareText, evenCeil,
  markerExtent, mixHex, readableInk, roundCoordinate, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ minimumPitch: 60, rise: 102, fall: 117, labelGap: 16, edge: 12, seamGap: 32 });

export function layoutDistributionCut({ label, unit, start, binWidth, threshold, counts }, measureText, options, localize = englishLabels) {
  const sample = counts.reduce((sum, count) => sum + count, 0);
  const cut = (threshold - start) / binWidth;
  const below = counts.slice(0, cut).reduce((sum, count) => sum + count, 0);
  const format = amountFormatter([sample, start, threshold], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small) => wrapLines(text, { measureText, style, maxWidth: 210, wordCap: 266 });
  const summaries = [
    { eyebrow: localize("Below threshold"), title: countShareText(below, sample, localize.language), description: localize(sample === 1 ? "{0} of {1} observation" : "{0} of {1} observations", [format(below), format(sample)]) },
    { eyebrow: localize("Threshold"), title: localize.withUnit(format(threshold), unit), description: localize("Exactly at threshold counts in the upper group") },
  ].map((block) => wrapTitleBlock(block, { measureText, style: styleText(options), maxWidth: 230, wordCap: 300 }));
  const summaryX = Math.max(216, summaries[0].width + 34);
  const labels = [localize("Cumulative share at interval edges"), localize("Count per interval"), `${label} (${unit})`].map((value) => fit(value, TYPE_SCALE.smallStrong));
  const checkpoints = Array.from({ length: counts.length + 1 }, (_, i) => fit(format(start + binWidth * i)));
  const sizes = counts.map((count) => fit(format(count), TYPE_SCALE.smallStrong));
  const countScale = valueScale([0, ...counts], { ticks: 4 });
  const countTicks = countScale.ticks.slice(1).map((count) => ({ position: countScale.position(count), text: fit(format(count)) }));
  const shareTicks = [25, 50, 75, 100].map((share) => ({ position: share / 100, text: fit(localize.decimal(share + "%")) }));
  const footerWidth = labels[1].width + labels[2].width + 16;
  const pitch = evenCeil(Math.max(PLOT.minimumPitch, footerWidth / counts.length,
    ...checkpoints.map(({ width }) => width + 12), ...sizes.map(({ width }) => width + 8)));
  const left = PLOT.labelGap + Math.max(...[...countTicks, ...shareTicks].map(({ text }) => text.width), checkpoints[0].width / 2);
  const x = (i) => left + pitch * i;
  const right = x(counts.length);
  const top = Math.max(...summaries.map(({ height }) => height)) + labels[0].height + 34;
  const shareBase = top + PLOT.rise;
  const countBase = shareBase + PLOT.seamGap;
  const footerY = countBase + PLOT.fall + Math.max(...sizes.map(({ height }) => height)) + 12;
  let cumulative = 0;
  const edges = counts.map((count, i) => {
    cumulative += count;
    return {
      x: x(i + 1),
      y: roundCoordinate(shareBase - PLOT.rise * cumulative / sample),
      barX: x(i),
      barHeight: roundCoordinate(PLOT.fall * countScale.position(count)),
      text: sizes[i],
    };
  });
  return {
    width: evenCeil(Math.max(right + checkpoints.at(-1).width / 2, summaryX + summaries[1].width) + PLOT.edge),
    height: evenCeil(footerY + Math.max(labels[1].height, labels[2].height) + PLOT.edge),
    cutX: x(cut), cut, left, right, top, shareBase, countBase, footerY, countTicks, shareTicks, summaries, summaryX,
    edges, labels, pitch, checkpoints: checkpoints.map((text, i) => ({ x: x(i), text })),
  };
}

export function DistributionCutBody({ layout }) {
  const { colors } = useTheme();
  const {
    cutX, cut, left, right, top, shareBase, countBase, footerY, countTicks, shareTicks, summaries, summaryX,
    edges, labels, pitch, checkpoints,
  } = layout;
  const plotHeight = footerY - top - 17;
  const early = mixHex(colors.accent, colors.surface, 0.19);
  const late = readableInk(mixHex(colors.accent, colors.surface, 0.69), colors.contrast, colors.surface, 3.2);
  const plotTint = mixHex(colors.accent, colors.surface, 0.95);
  const curveInk = readableInk(colors.accent, colors.contrast, plotTint, 3.5);
  const curve = [[left, shareBase], ...edges.map(({ x, y }) => [x, y])];
  const cutY = curve[cut][1];
  const cutReach = markerExtent("md") + 2;
  return <g>
    {summaries.map((titleBlock, i) => <TitleBlock key={i} x={i ? summaryX : 0} y={0} titleBlock={titleBlock} />)}
    <TextLines x={left} y={top - labels[0].height - 13} textLines={labels[0]} textColor={colors.strong} />
    <Surface x={left} y={top} width={right - left} height={plotHeight} fill={colors.surface} finish="flat" border={false} />
    <rect x={left} y={top} width={cutX - left} height={plotHeight} fill={plotTint} />
    {checkpoints.map(({ x }) => <Connector key={x} x1={x} x2={x} y1={top} y2={top + plotHeight} lineWidth={1} lineOpacity={0.55} />)}
    {[...shareTicks.map((tick) => ({ ...tick, y: shareBase - tick.position * PLOT.rise })), ...countTicks.map((tick) => ({ ...tick, y: countBase + tick.position * PLOT.fall }))].map(({ y, text }) => (
      <g key={y}>
        <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.62} />
        <TextLines x={left - 8} y={y - text.height / 2} textLines={text} anchor="end" textColor={colors.muted} />
      </g>
    ))}
    <Connector x1={left} x2={right} y1={shareBase} y2={shareBase} lineWidth={1} />
    <Connector x1={left} x2={right} y1={countBase} y2={countBase} lineWidth={1} />
    {checkpoints.map(({ x, text }) => <TextLines key={x} x={x} y={shareBase + 7} anchor="middle" textLines={text} textColor={colors.strong} />)}
    {edges.map(({ barX, barHeight, text }, i) => <g key={i}>
      <rect x={barX} y={countBase} width={pitch} height={barHeight} fill={i < cut ? early : late} />
      {barHeight > 0 && <Connector x1={barX + pitch} x2={barX + pitch} y1={countBase} y2={countBase + barHeight} color={colors.surface} lineWidth={1} />}
      <TextLines x={barX + pitch / 2} y={countBase + barHeight + 3} textLines={text} anchor="middle" textColor={colors.strong} />
    </g>)}
    <path d={curve.map((point, index) => `${index ? "L" : "M"}${point.join(" ")}`).join("")} fill="none" stroke={curveInk} strokeDasharray="4 3" strokeWidth={1.5} />
    {cutY - cutReach > top && <Connector x1={cutX} x2={cutX} y1={top} y2={cutY - cutReach} color={colors.strong} lineWidth={1.5} dash="dashed" />}
    {cutY + cutReach < shareBase - 3 && <Connector x1={cutX} x2={cutX} y1={cutY + cutReach} y2={shareBase - 3}
      color={colors.strong} lineWidth={1.5} dash="dashed" />}
    <Connector x1={cutX} x2={cutX} y1={countBase - 3} y2={top + plotHeight} color={colors.strong} lineWidth={1.5} dash="dashed" />
    {curve.map(([x, y], index) => <Marker key={x} x={x} y={y} color={curveInk} size={index === cut ? "md" : "sm"} />)}
    <TextLines x={left} y={footerY} textLines={labels[1]} textColor={colors.strong} />
    <TextLines x={right} y={footerY} anchor="end" textLines={labels[2]} textColor={colors.muted} />
  </g>;
}
