import React from "react";
import {
  englishLabels,
  Connector, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, evenCeil, readableInk, roundCoordinate, sectorPath, seriesColors,
  styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CHART = Object.freeze({ width: 263, height: 166, inset: 13, gutter: 28, samples: 60, currentRadius: 5, proposedRadius: 3 });
const TRACE_DASH = 4;

function allocate(channels, budget) {
  const slopes = channels.map(({ ceiling, responseScale }) => Math.log(ceiling / responseScale));
  const peak = Math.max(...slopes);
  const stations = channels.map(({ responseScale }, index) => ({ index, scale: responseScale, distance: peak - slopes[index] }))
    .toSorted((a, b) => a.distance - b.distance);
  const active = [stations[0]];
  let remaining = budget;
  let scale = stations[0].scale;
  let depth = 0;
  for (const station of stations.slice(1)) {
    const spendToReach = (station.distance - depth) * scale;
    if (spendToReach >= remaining) break;
    remaining = sumAmounts([remaining, -spendToReach]);
    depth = station.distance;
    scale = sumAmounts([scale, station.scale]);
    active.push(station);
  }
  const allocation = Array(channels.length).fill(0);
  for (const station of active) {
    allocation[station.index] = sumAmounts([station.scale * (depth - station.distance), remaining * (station.scale / scale)]);
  }
  if (Math.abs(sumAmounts([...allocation, -budget])) / budget > 1e-12) {
    throw new TextFitError("The fixed budget cannot be represented across the modeled channels at this precision");
  }
  return allocation;
}

function response({ ceiling, responseScale }, spend) {
  return ceiling * -Math.expm1(-spend / responseScale);
}

function responseGain({ ceiling, responseScale, spend }, proposed) {
  const change = sumAmounts([proposed, -spend]);
  const base = Math.min(spend, proposed);
  return Math.sign(change) * ceiling * Math.exp(-base / responseScale) * -Math.expm1(-Math.abs(change) / responseScale);
}

export function layoutMediaAllocation({ channels, unit, outcomeLabel }, measureText, options, localize = englishLabels) {
  const budget = sumAmounts(channels.map(({ spend }) => spend));
  const allocation = allocate(channels, budget);
  const lift = sumAmounts(channels.map((channel, index) => responseGain(channel, allocation[index])));
  const baseline = sumAmounts(channels.map((channel) => response(channel, channel.spend)));
  if (lift < -Number.EPSILON * Math.max(1, baseline) * 16) throw new Error("The modeled allocation lost response at the same budget");
  const maxX = Math.max(...channels.map(({ spend }) => spend), ...allocation) * 1.13;
  const maxY = Math.max(...channels.map((channel) => response(channel, maxX)));
  if (!maxY) throw new TextFitError("The modeled response is too small to represent at the supplied spend");
  const format = amountFormatter([...channels.map(({ spend }) => spend), ...allocation, budget, lift, maxX, maxY], undefined, localize.language);
  const writtenModel = (value) => format(Number(value.toPrecision(4)));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 165) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: Math.max(maxWidth, 380),
  });
  const summary = wrapTitleBlock({
    eyebrow: localize("Modeled response gain"), title: (lift > 0 ? "+" : "") + writtenModel(Math.max(0, lift)),
    description: localize("{0} · fixed budget {1} {2}", [outcomeLabel, format(budget), unit]),
  }, { measureText, style: styleText(options), maxWidth: 245, wordCap: 390 });
  const names = channels.map((channel, index) => ({
    label: fit(channel.label, TYPE_SCALE.smallStrong), current: fit(format(channel.spend)), proposed: fit(writtenModel(allocation[index]), TYPE_SCALE.smallStrong),
  }));
  const heads = [fit(localize("Current")), fit(localize("Model"))];
  const axis = {
    xTitle: fit(localize("Channel spend ({0})", [unit]), TYPE_SCALE.smallStrong, 200),
    yTitle: fit(outcomeLabel, TYPE_SCALE.smallStrong),
    cap: fit(writtenModel(maxY)), range: fit(writtenModel(maxX)), zero: fit("0"),
  };
  const left = Math.max(axis.cap.width, axis.zero.width) + CHART.inset + 7;
  const right = left + Math.max(CHART.width, axis.xTitle.width + 12);
  const top = axis.yTitle.height + 22;
  const base = top + CHART.height;
  const x = (value) => roundCoordinate(left + value / maxX * (right - left));
  const y = (value) => roundCoordinate(base - value / maxY * CHART.height);
  const ledgerX = right + CHART.gutter;
  const currentX = ledgerX + Math.max(...names.map(({ label }) => label.width)) + 29
    + Math.max(heads[0].width, ...names.map(({ current }) => current.width));
  const modelX = currentX + 22 + Math.max(heads[1].width, ...names.map(({ proposed }) => proposed.width));
  const tableY = summary.height + 20;
  let rowY = tableY + Math.max(...heads.map(({ height }) => height)) + 11;
  const rows = names.map((entry) => {
    const row = { ...entry, y: rowY };
    rowY += Math.max(entry.label.height, entry.current.height, entry.proposed.height) + 11;
    return row;
  });
  const foot = fit(localize("Model values and axis endpoints are rounded"), TYPE_SCALE.small, 240);
  const curveKeys = channels.map(({ ceiling, responseScale }) => [ceiling, responseScale].join(":"));
  return {
    width: evenCeil(Math.max(modelX, ledgerX + summary.width, ledgerX + foot.width) + CHART.inset),
    height: evenCeil(Math.max(base + axis.range.height + axis.xTitle.height + 31, rowY + foot.height + 14)),
    axis, summary, rows, heads, ledgerX, currentX, modelX, tableY, foot, footY: rowY + 4, left, right, top, base,
    curves: channels.map((channel, index) => {
      const spends = [
        ...Array.from({ length: CHART.samples + 1 }, (_, j) => maxX * (j / CHART.samples)),
        ...[0.125, 0.25, 0.5, 1, 2, 3, 4, 6, 8, 12, 20, 36].map((factor) => channel.responseScale * factor).filter((spend) => spend < maxX),
        channel.spend, allocation[index],
      ];
      const matching = curveKeys.flatMap((key, other) => key === curveKeys[index] ? [other] : []);
      return {
        points: [...new Set(spends)].sort((a, b) => a - b).map((spend) => [x(spend), y(response(channel, spend))].join(",")).join(" "),
        current: [x(channel.spend), y(response(channel, channel.spend))],
        proposed: [x(allocation[index]), y(response(channel, allocation[index]))],
        amount: allocation[index],
        matching,
      };
    }),
  };
}

function SpendMarkers({ curves, field, palette, surface }) {
  const current = field === "current";
  const radius = current ? CHART.currentRadius : CHART.proposedRadius;
  const markers = new Map();
  curves.forEach((curve, index) => {
    const point = curve[field];
    const key = point.join(",");
    if (!markers.has(key)) markers.set(key, []);
    markers.get(key).push({ point, index });
  });
  return [...markers].map(([key, entries]) => {
    const [{ point: [cx, cy], index }] = entries;
    if (entries.length === 1) {
      const ink = palette[index];
      return <circle key={key} cx={cx} cy={cy} r={radius} fill={current ? surface : ink}
        stroke={current ? ink : surface} strokeWidth={current ? 1.5 : 0.6} />;
    }
    const sweep = 360 / entries.length;
    return <g key={key}>
      {current && <circle cx={cx} cy={cy} r={radius} fill={surface} />}
      {entries.map(({ index }, slot) => {
        const angles = { start: slot * sweep, end: (slot + 1) * sweep };
        const ink = palette[index];
        return current
          ? <path key={index} d={arcPath({ cx, cy, radius, ...angles })} fill="none" stroke={ink} strokeWidth={1.5} />
          : <path key={index} d={sectorPath({ cx, cy, inner: 0, outer: radius, ...angles })} fill={ink} />;
      })}
      {!current && <circle cx={cx} cy={cy} r={radius} fill="none" stroke={surface} strokeWidth={0.6} />}
    </g>;
  });
}

export function MediaAllocationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { axis, summary, rows, heads, ledgerX, currentX, modelX, tableY, foot, footY, left, right, top, base, curves } = layout;
  const background = theme.grounds[0].background;
  const palette = seriesColors(curves.length, { palette: colors.palette, theme }).map((color) =>
    [background, colors.surface].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), color));
  return <g>
    <TextLines x={left} y={4} textLines={axis.yTitle} textColor={colors.strong} />
    <Connector x1={left} x2={left} y1={top} y2={base} lineWidth={1} />
    <Connector x1={left} x2={right} y1={base} y2={base} lineWidth={1} />
    <TextLines x={left - 8} y={top - axis.cap.height / 2} textLines={axis.cap} textColor={colors.muted} anchor="end" />
    <TextLines x={left - 8} y={base - axis.zero.height / 2} textLines={axis.zero} textColor={colors.muted} anchor="end" />
    <TextLines x={right} y={base + 5} textLines={axis.range} textColor={colors.muted} anchor="end" />
    <TextLines x={(left + right) / 2} y={base + axis.range.height + 10} textLines={axis.xTitle} textColor={colors.strong} anchor="middle" />
    {curves.map(({ points, matching }, index) => {
      const slot = matching.indexOf(index);
      const dash = slot ? TRACE_DASH + " " + (matching.length - 1) * TRACE_DASH : undefined;
      return <polyline key={index} points={slot ? curves[matching[0]].points : points} stroke={palette[index]} strokeWidth={2.2}
        fill="none" strokeDasharray={dash} strokeDashoffset={slot ? -slot * TRACE_DASH : undefined} />;
    })}
    <SpendMarkers curves={curves} field="current" palette={palette} surface={colors.surface} />
    <SpendMarkers curves={curves} field="proposed" palette={palette} surface={colors.surface} />
    <Connector x1={ledgerX - 14} x2={ledgerX - 14} y1={4} y2={layout.height - 8} lineWidth={1} />
    <TitleBlock x={ledgerX} y={0} titleBlock={summary} />
    <circle cx={currentX - heads[0].width - 8} cy={tableY + heads[0].height / 2} r={CHART.currentRadius}
      fill={colors.surface} stroke={colors.strong} strokeWidth={1} />
    <circle cx={modelX - heads[1].width - 8} cy={tableY + heads[1].height / 2} r={CHART.proposedRadius} fill={colors.strong} />
    <TextLines x={currentX} y={tableY} textLines={heads[0]} textColor={colors.muted} anchor="end" />
    <TextLines x={modelX} y={tableY} textLines={heads[1]} textColor={colors.muted} anchor="end" />
    {rows.map(({ label, y, current, proposed }, index) => <g key={index}>
      <Connector x1={ledgerX} x2={modelX} y1={y - 5} y2={y - 5} lineWidth={1} />
      <Connector x1={ledgerX} x2={ledgerX + 9} y1={y + 8} y2={y + 8} color={palette[index]} lineWidth={3} />
      <TextLines x={ledgerX + 16} y={y} textLines={label} textColor={colors.strong} />
      <TextLines x={currentX} y={y} textLines={current} textColor={colors.muted} anchor="end" />
      <TextLines x={modelX} y={y} textLines={proposed} textColor={colors.strong} anchor="end" />
    </g>)}
    <TextLines x={ledgerX} y={footY} textLines={foot} textColor={colors.muted} />
  </g>;
}
