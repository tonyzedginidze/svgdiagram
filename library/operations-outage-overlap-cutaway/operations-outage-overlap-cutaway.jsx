import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil,
  mixHex, readableInk, roundCoordinate, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ span: 538, padding: 12, rowHeight: 34, bar: 18, tier: 19, labelGap: 22 });

export function layoutOutageOverlap({ duration, services, outages }, measureText, options, localize = englishLabels) {
  const format = amountFormatter([duration], undefined, localize.language);
  const label = (text, style = TYPE_SCALE.small) => wrapLines(text, { measureText, style, maxWidth: 140, wordCap: Math.max(174, Math.ceil(measureText(text, style))) });
  const lanes = services.map(({ label: name }) => ({ name: label(name, TYPE_SCALE.bodyStrong), outages: outages.filter(({ serviceId }) => serviceId === name) }));
  const profileTitle = label(localize("Concurrent outages"), TYPE_SCALE.bodyStrong);
  const tickTitle = label(localize("Elapsed minutes"), TYPE_SCALE.smallStrong);
  const span = Math.max(PLOT.span, tickTitle.width + 340);
  const startX = PLOT.padding + Math.max(profileTitle.width, tickTitle.width, ...lanes.map(({ name }) => name.width)) + PLOT.labelGap;
  const endX = startX + span;
  const x = (minute) => roundCoordinate(startX + span * minute / duration);
  const edges = [...new Set([0, duration, ...outages.flatMap(({ start, end }) => [start, end])])].sort((a, b) => a - b);
  const segments = edges.slice(1).map((end, i) => {
    const start = edges[i];
    return { start, end, x: x(start), endX: x(end), count: outages.filter((outage) => outage.start <= start && outage.end >= end).length };
  });
  const affected = segments.reduce((total, { start, end, count }) => total + (count ? end - start : 0), 0);
  const overlap = segments.reduce((total, { start, end, count }) => total + (count > 1 ? end - start : 0), 0);
  const maximum = Math.max(...segments.map(({ count }) => count));
  const ticks = [...new Set(Array.from({ length: 5 }, (_, i) => Math.round(i * duration / 4)))].map((minute) => ({
    x: x(minute), text: label(format(minute)),
  }));
  const summary = [
    { title: localize("{0} min", [format(affected)]), eyebrow: localize("Any service down"), description: localize("Time counted once") },
    { title: localize("{0} min", [format(overlap)]), eyebrow: localize("Concurrent downtime"), description: localize("Two or more services down") },
  ].map((block) => wrapTitleBlock(block, { measureText, style: styleText(options), maxWidth: 205, wordCap: 280 }));
  const summaryHeight = Math.max(...summary.map(({ height }) => height));
  const laneStart = summaryHeight + 33;
  const lanePitch = Math.max(PLOT.rowHeight, ...lanes.map(({ name }) => name.height + 10));
  const laneLayout = lanes.map((lane, i) => ({
    name: lane.name, y: laneStart + lanePitch * (i + 0.5),
    bars: lane.outages.map(({ start, end }) => ({ x: x(start), width: x(end) - x(start) })),
  }));
  const last = laneLayout.at(-1);
  const seam = Math.max(laneStart + lanePitch * lanes.length + 12, last.y + last.name.height / 2 + 2 + profileTitle.height);
  const tickY = seam + maximum * PLOT.tier + 24;
  return {
    lanes: laneLayout, segments, ticks, summary, laneStart, seam, tickY, startX, endX, maximum,
    profileTitle, tickTitle, counts: Array.from({ length: maximum + 1 }, (_, i) => label(String(i))),
    width: evenCeil(endX + PLOT.padding + ticks.at(-1).text.width / 2), height: evenCeil(tickY + 24),
  };
}

export function OutageOverlapBody({ layout }) {
  const { colors } = useTheme();
  const { lanes, segments, ticks, summary, laneStart, seam, tickY, startX, endX, maximum, counts, profileTitle, tickTitle } = layout;
  const laneTints = [0.91, 0.78].map((weight) => mixHex(colors.accent, colors.surface, weight));
  const levelTints = counts.map((_, count) => mixHex(colors.accent, colors.surface, 0.56 - count * 0.07));
  const barInk = [colors.surface, ...laneTints].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent);
  const profileInk = [colors.surface, ...levelTints.slice(1)].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent);
  const levelY = (count) => seam + count * PLOT.tier;
  const silhouette = segments.map(({ endX: right, count }) => `V${levelY(count)}H${right}`).join("");
  return <g>
    {summary.map((titleBlock, index) =>
      <TitleBlock key={index} x={index ? startX + Math.max(225, summary[0].width + 22) : startX} y={2} titleBlock={titleBlock} />)}
    <Surface x={2} y={laneStart - 7} width={layout.width - 4} height={tickY - laneStart + 3} />
    {counts.map((text, index) => {
      const y = levelY(index);
      return <g key={index}>
        {index > 0 && <Connector x1={startX} x2={endX} y1={y} y2={y} lineWidth={1} dash="dotted" />}
        <TextLines textLines={text} x={startX - 8} y={y - text.height / 2} anchor="end" textColor={colors.muted} />
      </g>;
    })}
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={laneStart} y2={levelY(maximum)} lineWidth={1} lineOpacity={0.62} />
      <TextLines textLines={text} x={x} y={tickY} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={tickTitle} x={PLOT.padding} y={tickY} textColor={colors.muted} />
    <TextLines textLines={profileTitle} x={PLOT.padding} y={seam - profileTitle.height} textColor={colors.strong} />
    {segments.map(({ x, endX: right, count }, index) => count > 0 && <g key={index}>
      <rect x={x} y={laneStart} width={right - x} height={seam - laneStart} fill={laneTints[Number(count > 1)]} />
      <rect x={x} y={seam} width={right - x} height={count * PLOT.tier} fill={levelTints[count]} />
    </g>)}
    {lanes.map(({ name, y, bars }, index) => <g key={index}>
      <TextLines textLines={name} x={PLOT.padding} y={y - name.height / 2} textColor={colors.strong} />
      <Connector x1={startX} y1={y} x2={endX} y2={y} lineWidth={1} />
      {bars.map(({ x, width }, i) => <rect key={i} x={x} y={y - PLOT.bar / 2} width={width} height={PLOT.bar} fill={barInk} />)}
    </g>)}
    <Connector x1={startX} x2={endX} y1={seam} y2={seam} lineWidth={1} />
    {maximum > 0 && <path d={`M${startX} ${seam}${silhouette}V${seam}`} fill="none" stroke={profileInk} strokeWidth={1.5} />}
  </g>;
}
