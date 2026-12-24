import React from "react";
import {
  englishLabels,
  Connector, DASHES, LegendItem, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil,
  intersectAmountLines, markerExtent, measureLegendItem, mixHex, readableInk, roundCoordinate, seriesColors, styleText, useTheme,
  valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ width: 590, maxWidth: 1060, height: 231, inset: 14, legendGap: 17, ledgerGap: 25, markerSize: "sm" });
const LINE_STYLES = [undefined, "dashed", "dotted"];
const GAP_OPACITY = 0.13;

function tariffLines({ bands, baseCharge }) {
  let start = 0;
  let charge = baseCharge;
  return bands.map(({ end, unitPrice }) => {
    const line = { start, end, intercept: charge - unitPrice * start, slope: unitPrice };
    charge += (end - start) * unitPrice;
    start = end;
    return line;
  });
}

const at = (line, usage) => line.intercept + usage * line.slope;

function cheapestIntervals(profiles) {
  const steps = [...new Set([0, ...profiles.flatMap((lines) => lines.map(({ end }) => end))])].sort((a, b) => a - b);
  const result = [];
  for (let i = 1; i < steps.length; i++) {
    const start = steps[i - 1], end = steps[i];
    const lines = profiles.map((profile) => profile.find((line) => line.end > start));
    const cuts = new Set([start, end]);
    const pairs = lines.flatMap((line, i) => lines.slice(i + 1).map((other, offset) => {
      const crossing = intersectAmountLines(line, other, { start, end });
      if (crossing.kind === "crossing") cuts.add(crossing.quantity);
      const slopeOrder = Math.sign(line.slope - other.slope);
      const openingOrder = Math.sign(at(line, start) - at(other, start)) || slopeOrder;
      return { i, j: i + offset + 1, crossing, openingOrder, slopeOrder };
    }));
    const bounds = [...cuts].sort((a, b) => a - b);
    for (let index = 1; index < bounds.length; index++) {
      const from = bounds[index - 1], to = bounds[index];
      const higherThan = lines.map(() => 0);
      for (const { i, j, crossing, openingOrder, slopeOrder } of pairs) {
        const order = crossing.kind === "crossing" && from >= crossing.quantity ? slopeOrder : openingOrder;
        if (order) higherThan[order > 0 ? i : j]++;
      }
      const ranked = lines.map((_, i) => i).sort((a, b) => higherThan[a] - higherThan[b]);
      const winners = ranked.filter((i) => higherThan[i] === 0);
      const key = winners.join(",");
      const sample = (usage) => [usage, ...ranked.slice(0, 2).map((i) => at(lines[i], usage))];
      if (result.at(-1)?.key !== key) result.push({ from, winners, key, samples: [sample(from)] });
      result.at(-1).to = to;
      result.at(-1).samples.push(sample(to));
    }
  }
  return result;
}

export function layoutGraduatedPricingCrossover({ plans, bands: priceBands, unit, priceUnit }, measureText, options, localize = englishLabels) {
  const profiles = plans.map((plan) => tariffLines({ ...plan, bands: priceBands.filter(({ group }) => group === plan.name) }));
  const width = profiles[0].at(-1).end;
  const costs = profiles.flatMap((lines) => [at(lines[0], 0), ...lines.map((line) => at(line, line.end))]);
  const xScale = valueScale([0, width], { ticks: 6 });
  const yScale = valueScale([0, Math.max(...costs, 1)], { ticks: 5 });
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 145) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(310, maxWidth) });
  const labels = [xScale, yScale].map(({ ticks }) => {
    const format = amountFormatter(ticks, undefined, localize.language);
    return ticks.map((tick) => fit(format(tick)));
  });
  const names = plans.map(({ name }) => measureLegendItem({ label: name },
    { measureText, shape: "line", size: "sm", maxWidth: 145, wordCap: 310, style: { title: TYPE_SCALE.smallStrong } }));
  const left = Math.max(...labels[1].map(({ width }) => width + 19), labels[0][0].width / 2 + VIEW.inset);
  const intervals = cheapestIntervals(profiles);
  const boundaries = [intervals[0].from, ...intervals.map(({ to }) => to)];
  const requiredSpan = (positions, gap) => Math.max(...positions.slice(1).map((value, i) =>
    gap / (xScale.position(value) - xScale.position(positions[i]))));
  const markReach = markerExtent(VIEW.markerSize);
  const span = evenCeil(Math.max(VIEW.width, xScale.minimumLength(labels[0].map(({ width }) => width), 14),
    requiredSpan(boundaries, 2 * markReach + 3),
    ...profiles.map((lines) => requiredSpan([0, ...lines.map(({ end }) => end)], 6))));
  if (span > VIEW.maxWidth) throw new TextFitError("Adjacent rate breaks or cheapest-interval boundaries cannot be drawn distinctly on the shared usage scale");
  const changes = intervals.length - 1;
  const summary = wrapTitleBlock({
    eyebrow: localize("Changes in lowest-cost options"), title: String(changes),
    description: localize("Shading shows the gap to the next-lowest quote"),
  }, { measureText, style: styleText(options), maxWidth: 235, wordCap: 285 });
  const titles = [localize("Usage ({0})", [unit]), localize("Total charge ({0})", [priceUnit]), localize("Cheapest intervals")].map((text) => fit(text, TYPE_SCALE.smallStrong, 200));
  const legendX = left + Math.max(summary.width + 26, 235);
  const legendY = Math.max(0, summary.height - Math.max(...names.map(({ height }) => height)));
  const legendEnd = legendX + names.reduce((sum, item) => sum + item.width, 0) + (names.length - 1) * VIEW.legendGap;
  const top = summary.height + titles[1].height + 30, bottom = top + VIEW.height;
  const x = (value) => roundCoordinate(left + xScale.position(value) * span);
  const y = (value) => roundCoordinate(bottom - yScale.position(value) * VIEW.height);
  const right = x(width);
  let rowY = top + titles[2].height + 11;
  let decimals = 2;
  while (new Set(boundaries.map((value) => value.toFixed(decimals))).size < boundaries.length) decimals++;
  const formatRange = amountFormatter(boundaries, undefined, localize.language);
  const displayBoundary = (value) => formatRange(Number(value.toFixed(decimals)));
  const bands = intervals.map(({ from, to, winners, samples }, i) => {
    const row = {
      x1: x(from), x2: x(to), cy: y(samples[0][1]), winners, y: rowY,
      gap: [
        ...samples.map(([usage, cheapest]) => [x(usage), y(cheapest)]),
        ...samples.toReversed().map(([usage, , next]) => [x(usage), y(next)]),
      ],
      label: fit(winners.length === 1 ? plans[winners[0]].name : winners.map((index) => plans[index].name).join(" = "), TYPE_SCALE.smallStrong),
      range: fit(displayBoundary(from) + " – " + displayBoundary(to)),
      tag: fit(String(i + 1), TYPE_SCALE.smallStrong),
    };
    rowY += row.label.height + row.range.height + 9;
    return row;
  });
  const roundedBounds = intervals.some(({ from, to }) => !Number.isInteger(from) || !Number.isInteger(to));
  const note = roundedBounds ? fit(localize("Fractional boundaries rounded to {0} decimal places", [decimals]), TYPE_SCALE.small, 294) : null;
  const axis = left + span;
  const ledgerX = axis + VIEW.ledgerGap;
  const detailX = ledgerX + Math.max(...bands.map(({ tag }) => tag.width)) + 10;
  const ledgerEnd = Math.max(ledgerX + titles[2].width, detailX + Math.max(...bands.flatMap(({ label, range }) => [label.width, range.width])));
  const xLabelY = bottom + 36 + Math.max(...labels[0].map(({ height }) => height)) + 7;
  const noteY = xLabelY + titles[0].height + 12;
  return {
    summary, names, bands, note, left, right, axis, top, bottom, titles, legendX, legendY, ledgerX, detailX, xLabelY, noteY,
    xTicks: xScale.ticks.map((tick, i) => ({ x: x(tick), text: labels[0][i] })),
    yTicks: yScale.ticks.map((tick, i) => ({ y: y(tick), text: labels[1][i] })),
    paths: profiles.map((lines) => [[x(0), y(at(lines[0], 0))], ...lines.map((line) => [x(line.end), y(at(line, line.end))])]),
    width: evenCeil(Math.max(ledgerEnd, legendEnd, axis + labels[0].at(-1).width / 2) + VIEW.inset),
    height: evenCeil(Math.max(noteY + (note?.height ?? 0), rowY) + VIEW.inset),
  };
}

export function GraduatedPricingCrossoverBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, names, bands, note, paths, left, right, axis, top, bottom, xTicks, yTicks, titles,
    legendX, legendY, ledgerX, detailX, xLabelY, noteY } = layout;
  const palette = seriesColors(names.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const strokeGround = mixHex(background, colors.contrast, GAP_OPACITY);
  const strokePalette = palette.map((ink) => readableInk(ink, colors.strong, strokeGround, 3));
  let keyX = legendX;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {names.map((legendItem, i) => {
      const x = keyX;
      keyX += legendItem.width + VIEW.legendGap;
      return <LegendItem key={i} x={x} y={legendY} legendItem={legendItem} color={strokePalette[i]} dash={LINE_STYLES[i]} />;
    })}
    <TextLines x={left} y={top - titles[1].height - 9} textLines={titles[1]} textColor={colors.strong} />
    <TextLines x={ledgerX} y={top} textLines={titles[2]} textColor={colors.strong} />
    {yTicks.map(({ y, text }) => <g key={y}>
      <Connector x1={left} x2={axis} y1={y} y2={y} lineWidth={1} lineOpacity={0.7} />
      <TextLines x={left - 10} y={y - text.height / 2} textLines={text} anchor="end" textColor={colors.muted} />
    </g>)}
    {bands.map(({ x1, x2, winners, cy, y, label, range, tag, gap }, i) => {
      const color = winners.length === 1 ? palette[winners[0]] : colors.muted;
      return <g key={i}>
        <polygon points={gap.map((point) => point.join(",")).join(" ")} fill={color} fillOpacity={GAP_OPACITY} />
        {i > 0 && <Connector x1={x1} x2={x1} y1={cy + markerExtent(VIEW.markerSize)} y2={bottom + 27}
          color={color} lineWidth={1} dash="dotted" lineOpacity={0.64} />}
        <rect x={x1} y={bottom + 5} width={x2 - x1} height={23} fill={mixHex(color, colors.surface, 0.68)} />
        {x2 - x1 >= tag.width + 5 && <TextLines x={(x1 + x2) / 2} y={bottom + 9} textLines={tag} anchor="middle" textColor={colors.strong} />}
        <TextLines x={ledgerX} y={y} textLines={tag} textColor={readableInk(color, colors.strong, background)} />
        <TextLines x={detailX} y={y} textLines={label} textColor={colors.strong} />
        <TextLines x={detailX} y={y + label.height} textLines={range} textColor={colors.muted} />
      </g>;
    })}
    {paths.map((points, i) => <g key={i}>
      <polyline points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={strokePalette[i]}
        strokeWidth={2.4} strokeDasharray={DASHES[LINE_STYLES[i]]} strokeLinejoin="round" />
      {points.slice(1, -1).map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.2} fill={colors.surface} stroke={strokePalette[i]} strokeWidth={1.3} />)}
    </g>)}
    {bands.slice(1).map(({ x1, cy, winners }, i) => <Marker key={i} x={x1} y={cy} size={VIEW.markerSize} color={winners.length === 1 ? strokePalette[winners[0]] : colors.muted} />)}
    <Connector x1={left} x2={right} y1={bottom + 28} y2={bottom + 28} lineWidth={1} />
    {xTicks.map(({ x, text }) => <TextLines key={x} x={x} y={bottom + 36} textLines={text} anchor="middle" textColor={colors.muted} />)}
    <TextLines x={(left + axis) / 2} y={xLabelY} textLines={titles[0]} anchor="middle" textColor={colors.strong} />
    {note && <TextLines x={left} y={noteY} textLines={note} textColor={colors.muted} />}
  </g>;
}
