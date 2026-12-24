import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, contrastRatio, evenCeil, mixHex, pointOnCircle, readableInk, seriesColors,
  styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const WHEEL = Object.freeze({ inner: 63, step: 25, rim: 22, padding: 29, ruler: 4, gap: 36, peakOpacity: 0.085 });
const angle = (tick, horizon) => 360 * tick / horizon;

export function layoutRecurringWorkRendezvous({ routines, horizonLength, timeUnit }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 192) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 38 });
  const marks = new Map();
  const rings = routines.map(({ name, firstDue, repeatEvery }, index) => {
    const values = Array.from({ length: Math.floor((horizonLength - firstDue) / repeatEvery) + 1 }, (_, i) => firstDue + i * repeatEvery);
    for (const value of values) {
      if (!marks.has(value)) marks.set(value, []);
      marks.get(value).push(index);
    }
    const radius = WHEEL.inner + WHEEL.step * index;
    return {
      index, radius, due: values, markerRadius: Math.min(3.65, radius * Math.sin(Math.PI / horizonLength) * 0.87),
      name: fit(name, TYPE_SCALE.smallStrong), pattern: fit(localize("First {0} · every {1} {2}", [firstDue, repeatEvery, timeUnit])),
    };
  });
  const days = [...marks.entries()].sort(([a], [b]) => a - b);
  const simultaneous = days.filter(([, indices]) => indices.length > 1);
  const peak = Math.max(...days.map(([, indices]) => indices.length));
  const summary = wrapTitleBlock({
    eyebrow: localize("Most routines due together"), title: localize(peak === 1 ? "{0} routine" : "{0} routines", [peak]),
    description: localize("{0} across the supplied window", [simultaneous.length + (simultaneous.length === 1 ? localize(" shared due time") : localize(" shared due times"))]),
  }, { measureText, style: styleText(options), maxWidth: 310, wordCap: 349 });
  const outer = rings.at(-1).radius + WHEEL.rim;
  const cx = outer + WHEEL.padding + 12;
  const cy = summary.height + outer + WHEEL.padding + 23;
  const side = cx + outer + WHEEL.padding + WHEEL.gap;
  const windowText = fit(horizonLength + " " + timeUnit, TYPE_SCALE.bodyStrong, 114);
  const center = fit(localize("Window"), TYPE_SCALE.small);
  let rowY = summary.height + 28;
  const ringRows = rings.map((ring) => {
    const result = { ...ring, y: rowY };
    rowY += ring.name.height + ring.pattern.height + 10;
    return result;
  });
  const tableHeaders = [fit(localize("Shared due time"), TYPE_SCALE.smallStrong), fit(localize("Routines due"), TYPE_SCALE.smallStrong)];
  const headerY = rowY + 10;
  rowY = headerY + 20;
  const sharedRows = simultaneous.map(([value, indices]) => {
    const text = fit(String(value));
    const count = fit(String(indices.length), TYPE_SCALE.smallStrong);
    const result = { indices, value, text, count, y: rowY };
    rowY += Math.max(text.height, count.height) + 8;
    return result;
  });
  const tickCount = Math.min(horizonLength, 8);
  const labels = [...new Set(Array.from({ length: tickCount }, (_, i) => Math.round(horizonLength * (i + 1) / tickCount)))];
  const spoke = (r, value) => pointOnCircle({ cx, cy, radius: r, angle: angle(value, horizonLength) });
  const ticks = Array.from({ length: horizonLength }, (_, i) => i + 1);
  const none = simultaneous.length === 0 ? fit(localize("No shared due times")) : null;
  const sideTrackX = Math.max(tableHeaders[0].width + 25, 103);
  return {
    width: evenCeil(side + Math.max(208, sideTrackX + tableHeaders[1].width + 22, ...ringRows.map((row) => row.pattern.width + 20))),
    height: evenCeil(Math.max(cy + outer + WHEEL.padding + 9, rowY + (none?.height ?? 0) + 14)),
    summary, ringRows, sharedRows, spoke, cx, cy, center, outer, side, windowText, ticks, tableHeaders, headerY, peak,
    sideTrackX, none,
    labels: labels.map((value) => ({ value, text: fit(String(value), TYPE_SCALE.smallStrong) })),
  };
}

export function RecurringWorkRendezvousBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    summary, ringRows, sharedRows, spoke, cx, cy, center, outer, side, windowText, ticks, labels,
    tableHeaders, headerY, peak, sideTrackX, none,
  } = layout;
  const palette = seriesColors(ringRows.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const railFills = palette.map((color) => mixHex(color, colors.surface, 0.76));
  const peakFill = mixHex(colors.accent, background, 1 - WHEEL.peakOpacity);
  const markerInks = palette.map((color, index) => {
    const backdrop = [railFills[index], peakFill].reduce((weakest, fill) =>
      contrastRatio(colors.contrast, fill) < contrastRatio(colors.contrast, weakest) ? fill : weakest, background);
    return readableInk(color, colors.contrast, backdrop, 3.2);
  });
  const major = new Set(labels.map(({ value }) => value));
  return <g>
    <TitleBlock titleBlock={summary} x={0} y={0} />
    {ringRows.map(({ radius, index }) => <circle key={index} cx={cx} cy={cy} r={radius}
      fill="none" stroke={railFills[index]} strokeWidth={11} />)}
    <circle cx={cx} cy={cy} r={outer} fill="none" stroke={colors.line} strokeWidth={1} />
    {sharedRows.map(({ value, indices }) => {
      const [x1, y1] = spoke(ringRows[indices[0]].radius - 7, value);
      const [x2, y2] = spoke(outer + 2, value);
      return <Connector key={value} x1={x1} y1={y1} x2={x2} y2={y2}
        color={colors.accent} lineWidth={indices.length === peak ? 2.5 : 1.25} lineOpacity={indices.length === peak ? 0.76 : 0.64}
        dash={indices.length === peak ? undefined : "dotted"} />;
    })}
    {ticks.map((value) => {
      const length = major.has(value) ? WHEEL.ruler * 1.8 : WHEEL.ruler;
      const [x1, y1] = spoke(outer, value);
      const [x2, y2] = spoke(outer + length, value);
      return <Connector key={value} x1={x1} y1={y1} x2={x2} y2={y2} color={major.has(value) ? colors.muted : colors.line} lineWidth={1} />;
    })}
    {labels.map(({ value, text }) => {
      const [x, y] = spoke(outer + 18, value);
      return <TextLines key={value} x={x} y={y - text.height / 2} textLines={text} anchor="middle" textColor={colors.strong} />;
    })}
    {ringRows.flatMap(({ radius, due, index, markerRadius }) => due.map((value) => {
      const [x, y] = spoke(radius, value);
      return <circle key={index + ":" + value} cx={x} cy={y} r={markerRadius} stroke={colors.surface}
        strokeWidth={Math.min(1.05, markerRadius / 3)} fill={markerInks[index]} />;
    }))}
    <TextLines x={cx} y={cy - windowText.height - 1} textLines={windowText} anchor="middle" textColor={colors.strong} />
    <TextLines x={cx} y={cy + 2} textLines={center} anchor="middle" textColor={colors.muted} />
    {ringRows.map(({ index, name, pattern, y }) => <g key={index}>
      <circle cx={side + 5} cy={y + 7} r={4.25} fill={markerInks[index]} />
      <TextLines x={side + 16} y={y} textLines={name} textColor={colors.strong} />
      <TextLines x={side + 16} y={y + name.height} textLines={pattern} textColor={colors.muted} />
    </g>)}
    <TextLines x={side} y={headerY} textLines={tableHeaders[0]} textColor={colors.strong} />
    <TextLines x={side + sideTrackX} y={headerY} textLines={tableHeaders[1]} textColor={colors.strong} />
    {sharedRows.map(({ value, indices, text, count, y }) => <g key={value}>
      {indices.length === peak && <rect x={side - 5} y={y - 3} width={sideTrackX + 83} height={21} rx={3} fill={colors.accent} fillOpacity={WHEEL.peakOpacity} />}
      <TextLines x={side} y={y} textLines={text} textColor={colors.strong} />
      {indices.map((index) => <circle key={index} cx={side + sideTrackX + 6 + index * 12} cy={y + 7} r={3.7} fill={markerInks[index]} />)}
      <TextLines x={side + sideTrackX + 73} y={y} textLines={count} anchor="end" textColor={colors.strong} />
    </g>)}
    {none && <TextLines x={side} y={headerY + 24} textLines={none} textColor={colors.muted} />}
  </g>;
}
