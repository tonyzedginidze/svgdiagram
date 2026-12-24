import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, markerExtent,
  mixHex, placePointLabels, roundCoordinate, seriesColors, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ width: 396, height: 223, margin: 12, topGap: 43, columnGap: 48, row: 31 });

function segment(from, to, margin) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const gap = Math.hypot(dx, dy);
  if (gap <= margin * 2) return null;
  return {
    x1: from.x + dx * margin / gap, y1: from.y + dy * margin / gap,
    x2: to.x - dx * margin / gap, y2: to.y - dy * margin / gap,
  };
}

export function layoutProjectBuffer({ unit, buffer, thresholds, checkpoints }, measureText, options, localize = englishLabels) {
  const yScale = valueScale([0, 100, ...thresholds.flatMap(({ startPercent, endPercent }) => [startPercent, endPercent]), ...checkpoints.map(({ bufferUsed }) => bufferUsed / buffer * 100)], { ticks: 5 });
  const format = amountFormatter([buffer, ...checkpoints.map(({ bufferUsed }) => bufferUsed)], undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 154) => wrapLines(value, { style, measureText, maxWidth, wordCap: maxWidth + 30 });
  const limitAt = ({ startPercent, endPercent }, progressPercent) => (startPercent * (100 - progressPercent) + endPercent * progressPercent) / 100;
  const bands = [localize("Below {0}", [thresholds[0].label]), ...thresholds.map(({ label }) => label)];
  const labelMatches = checkpoints.map(({ label, progressPercent, bufferUsed }, i) => {
    const usage = bufferUsed / buffer * 100;
    const rank = thresholds.filter((threshold) => usage >= limitAt(threshold, progressPercent)).length;
    return { i, code: String.fromCharCode(65 + i), label, progressPercent, bufferUsed, rank, usage };
  });
  const latest = labelMatches.at(-1);
  const summary = wrapTitleBlock({
    eyebrow: localize("Latest checkpoint"), title: latest.label + " · " + bands[latest.rank],
    description: localize("{0} of {1} used · {2}", [format(latest.bufferUsed), format(buffer), unit]),
  }, { measureText, style: styleText(options), maxWidth: 267, wordCap: 325 });
  const yTicks = yScale.ticks.map((value) => fit(format(value) + localize.percent));
  const left = evenCeil(Math.max(...yTicks.map(({ width }) => width)) + PLOT.margin + 7);
  const top = summary.height + PLOT.topGap;
  const right = left + PLOT.width;
  const bottom = top + PLOT.height;
  const x = (value) => roundCoordinate(left + PLOT.width * value / 100);
  const y = (value) => roundCoordinate(bottom - PLOT.height * yScale.position(value));
  const thresholdEdges = thresholds.map(({ startPercent, endPercent }) => [[left, y(startPercent)], [right, y(endPercent)]]);
  const upper = [[left, top], [right, top]];
  const lower = [[left, bottom], [right, bottom]];
  const regions = [lower, ...thresholdEdges].map((edge, i) => [...edge, ...[...(thresholdEdges[i] || upper)].reverse()]);
  const observations = labelMatches.map((entry) => ({ ...entry, key: entry.code, x: x(entry.progressPercent), y: y(entry.usage) }));
  const markerReach = markerExtent("sm");
  const groups = new Map();
  observations.forEach((item) => {
    const key = item.x + "," + item.y;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  const segments = observations.slice(1).map((item, i) => segment(observations[i], item, markerReach)).filter(Boolean);
  const labels = placePointLabels([...groups.values()].map((items) => ({ ...items[0], text: fit(items.map(({ code }) => code).join(" "), TYPE_SCALE.smallStrong, 100) })), {
    bounds: { x: left - 4, y: top - 8, width: PLOT.width + 15, height: PLOT.height + 17 },
    reach: markerReach, round: true, gap: 5, leader: 12,
    obstacles: segments.map(({ x1, y1, x2, y2 }) => ({ first: [x1, y1], last: [x2, y2] })),
    avoid: thresholdEdges.map(([first, last]) => ({ first, last })),
  });
  const header = [localize("Checkpoint"), localize("Complete"), localize("Used ({0})", [unit]), localize("Band")].map((value) => wrapLines(value, {
    measureText, style: TYPE_SCALE.smallStrong, maxWidth: 110, wordCap: Math.ceil(measureText(value, TYPE_SCALE.smallStrong)),
  }));
  const rows = labelMatches.map(({ code, label, progressPercent, bufferUsed, rank }) => ({
    rank,
    texts: [fit(code + "  " + label, TYPE_SCALE.smallStrong), fit(format(progressPercent) + localize.percent), fit(format(bufferUsed)), fit(bands[rank], TYPE_SCALE.smallStrong)],
  }));
  const sizes = header.map(({ width }, i) => Math.max(width, ...rows.map(({ texts }) => texts[i].width)));
  const columns = sizes.map((width, i) => right + PLOT.columnGap + sizes.slice(0, i).reduce((sum, width) => sum + width + 14, 0) + (i ? width : 0) + (i === 3 ? 12 : 0));
  const step = Math.max(PLOT.row, ...rows.flatMap(({ texts }) => texts.map(({ height }) => height + 10)));
  const plotLabels = [fit(localize("Buffer used (%)"), TYPE_SCALE.smallStrong), fit(localize("Work complete (%)"), TYPE_SCALE.smallStrong)];
  const key = bands.map((label) => fit(label));
  const keyWidth = key.reduce((sum, item) => sum + item.width + 27, 0);
  const keyStart = Math.max(left + summary.width + 21, right + PLOT.columnGap);
  return {
    summary, left, top, bottom, right, regions, thresholdEdges, labels, segments, header, columns, rows, step, plotLabels, key, keyWidth, keyStart,
    width: evenCeil(Math.max(columns.at(-1) + PLOT.margin, keyStart + keyWidth + 3)),
    height: evenCeil(Math.max(bottom + 50, top + (rows.length + 1) * step + 3)),
    ticks: yTicks.map((text, i) => ({ text, y: y(yScale.ticks[i]) })),
    progress: [0, 25, 50, 75, 100].map((value) => ({ x: x(value), text: fit(String(value)) })),
  };
}

export function ProjectBufferBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, left, top, bottom, right, regions, thresholdEdges, labels, segments, header, columns, rows, step, plotLabels, key, keyStart, ticks, progress } = layout;
  const tones = seriesColors(3, { palette: colors.palette, theme });
  const fills = tones.map((tone) => mixHex(tone, colors.surface, 0.87));
  const headerBottom = top - 2 + header[0].height;
  let keyX = keyStart;
  return <g>
    <TitleBlock x={left} y={0} titleBlock={summary} />
    {key.map((text, i) => {
      const x = keyX;
      keyX += text.width + 27;
      return <g key={i}>
        <rect x={x} y={summary.height - 13} width={10} height={10} rx={2} fill={fills[i]} stroke={tones[i]} />
        <TextLines x={x + 15} y={summary.height - 16} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {regions.map((points, i) => <polygon key={i} points={points.map((point) => point.join(",")).join(" ")} fill={fills[i]} />)}
    {ticks.map(({ text, y }) => <g key={y}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.66} />
      <TextLines x={left - 7} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
    </g>)}
    {progress.map(({ text, x }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.62} />
      <TextLines x={x} y={bottom + 8} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    {thresholdEdges.map(([[x1, y1], [x2, y2]], i) =>
      <Connector key={i} x1={x1} x2={x2} y1={y1} y2={y2} color={tones[i + 1]} lineWidth={1.4} dash="dotted" />)}
    {segments.map((points, i) => <Connector key={i} {...points} color={colors.strong} lineWidth={1.3} />)}
    {labels.map(({ key, label, text, x, y, rank, leader }) => <g key={key}>
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
      <Marker x={x} y={y} size="sm" color={tones[rank]} />
      <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
    </g>)}
    <TextLines x={left} y={top - 21} textLines={plotLabels[0]} textColor={colors.strong} />
    <TextLines x={(left + right) / 2} y={bottom + 27} anchor="middle" textLines={plotLabels[1]} textColor={colors.strong} />
    {header.map((text, i) => <TextLines key={i} x={columns[i]} y={headerBottom - text.height} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
    {rows.map(({ texts, rank }, index) => {
      const y = top + 23 + index * step;
      return <g key={index}>
        <Connector x1={columns[0]} x2={columns.at(-1)} y1={y - 5} y2={y - 5} lineWidth={1} />
        {texts.map((text, i) => <TextLines key={i} x={columns[i]} y={y} anchor={i ? "end" : "start"} textLines={text} textColor={i === 3 ? colors.strong : colors.body} />)}
        <rect x={columns.at(-1) - texts.at(-1).width - 14} y={y + 4} width={8} height={8} rx={2} fill={tones[rank]} />
      </g>;
    })}
  </g>;
}
