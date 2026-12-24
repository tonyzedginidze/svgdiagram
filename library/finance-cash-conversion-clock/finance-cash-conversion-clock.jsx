import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, arcPath, decimalIntegerGrid, evenCeil, measureLines, pointOnCircle,
  sectorPath, styleText, sumAmounts, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const CLOCK = Object.freeze({ radius: 94, start: -145, span: 290, trackGap: 15 });

export function layoutCashConversionClock({ inventoryDays, receivableDays, payableDays }, measureText, options, localize = englishLabels) {
  const collected = sumAmounts([inventoryDays, receivableDays]);
  const { values: [inventoryTick, receivableTicks, payableTick, roundedCollection], exponent } = decimalIntegerGrid([inventoryDays, receivableDays, payableDays, collected]);
  const collectedTick = inventoryTick + receivableTicks;
  const cashTicks = collectedTick - payableTick;
  const cash = sumAmounts([inventoryDays, receivableDays, -payableDays]);
  const maxDay = Math.max(collected, payableDays);
  const format = amountFormatter([inventoryDays, receivableDays, payableDays, collected, cash], undefined, localize.language);
  const collectionText = localize(collectedTick === roundedCollection ? "{0}" : "about {0}", [format(collected)]);
  const cashText = cash === 0 && cashTicks !== 0n ? `${cashTicks}e${exponent}` : format(cash);
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const metric = line(cashText + " d", styleText(options).title);
  const start = line("0", TYPE_SCALE.small);
  const end = line((collectedTick >= payableTick ? collectionText : format(payableDays)) + " d", TYPE_SCALE.small);
  const radius = evenCeil(Math.max(CLOCK.radius, Math.hypot(metric.width / 2, metric.height + 2) + 38,
    ((start.width + end.width) / 2 + 12) / (2 * Math.sin(35 * Math.PI / 180)) - 24));
  const cx = radius + 41;
  const cy = radius + 39;
  const column = cx + radius + 42;
  const key = [[localize("Inventory"), inventoryDays], [localize("Receivables"), receivableDays], [localize("Payables"), payableDays]].map(([name, value]) => ({
    name: line(name), days: line(format(value) + " d"),
  }));
  const events = [
    [localize("Buy inventory"), 0n, "0"], [localize("Sell inventory"), inventoryTick, format(inventoryDays)],
    [localize("Pay suppliers"), payableTick, format(payableDays)], [localize("Collect cash"), collectedTick, collectionText],
  ];
  const byDay = new Map();
  for (const [event, tick, day] of events.sort(([, a], [, b]) => a < b ? -1 : a > b ? 1 : 0)) {
    if (!byDay.has(tick)) byDay.set(tick, { day, labels: [] });
    byDay.get(tick).labels.push(event);
  }
  const schedule = Array.from(byDay.values(), ({ day, labels }) => ({
    name: wrapLines(labels.join(" · "), { measureText, style: TYPE_SCALE.smallStrong, maxWidth: 174, wordCap: 203 }),
    day: line(localize("Day {0}", [day])),
  }));
  let afterSchedule = 130;
  for (const entry of schedule) {
    entry.y = afterSchedule;
    afterSchedule += Math.max(23, entry.name.height + 7, entry.day.height + 7);
  }
  const dayUnit = Math.abs(cash) === 1 ? localize(" day") : localize(" days");
  const equality = line(format(inventoryDays) + " + " + format(receivableDays) + " − " + format(payableDays) + " = " + cashText + dayUnit);
  const columnWidth = Math.max(189, equality.width, ...key.map(({ name, days }) => 23 + name.width + days.width + 12),
    ...schedule.map(({ name, day }) => 16 + name.width + day.width + 12));
  return {
    inventoryDays, payableDays, collected, cash, cashBeforePayment: cashTicks < 0n, maxDay, cx, cy, radius, column, key, schedule, afterSchedule, metric,
    label: line(localize("Cash cycle")), timeline: line(localize("Cash events")), start, end, equality,
    width: evenCeil(column + columnWidth + 10),
    height: evenCeil(Math.max(cy + radius + 38, afterSchedule + equality.height + 21)),
  };
}

export function CashConversionClockBody({ layout }) {
  const { colors } = useTheme();
  const { inventoryDays, payableDays, collected, cashBeforePayment, maxDay, cx, cy, radius, column, key, schedule, afterSchedule, width } = layout;
  const { start, span, trackGap } = CLOCK;
  const end = start + span;
  const angle = (day) => start + day / maxDay * span;
  const pigments = [colors.accent, colors.palette[1 % colors.palette.length], colors.strong];
  const arc = (from, to, track, thickness, fill) => {
    const a = angle(from), b = angle(to);
    return b > a ? <path d={sectorPath({ cx, cy, inner: track - thickness / 2, outer: track + thickness / 2, start: a, end: b })} fill={fill} /> : null;
  };
  const dot = (day, track, fill) => {
    const [x, y] = pointOnCircle({ cx, cy, radius: track, angle: angle(day) });
    return <circle cx={x} cy={y} r={3} fill={fill} stroke={textOn(fill)} strokeWidth={1} />;
  };
  const payableTrack = radius - trackGap, cashTrack = radius - 2 * trackGap;
  const columnEnd = width - 10;
  return <g>
    {[radius, payableTrack, cashTrack].map((track, i) =>
      <path key={track} d={arcPath({ cx, cy, radius: track, start, end })} stroke={colors.soft} strokeWidth={i === 2 ? 5 : 12} fill="none" />)}
    {arc(0, inventoryDays, radius, 12, pigments[0])}
    {arc(inventoryDays, collected, radius, 12, pigments[1])}
    {arc(0, payableDays, payableTrack, 10, pigments[2])}
    {arc(Math.min(payableDays, collected), Math.max(payableDays, collected), cashTrack, 5, cashBeforePayment ? pigments[1] : pigments[0])}
    {inventoryDays !== collected && dot(inventoryDays, radius, pigments[0])}
    {dot(collected, radius, pigments[1])}
    {dot(payableDays, payableTrack, pigments[2])}
    {Array.from({ length: 21 }, (_, i) => {
      const theta = start + i * span / 20;
      const [x1, y1] = pointOnCircle({ cx, cy, radius: radius + 10, angle: theta });
      const [x2, y2] = pointOnCircle({ cx, cy, radius: radius + (i % 5 ? 13 : 18), angle: theta });
      return <Connector key={i} x1={x1} y1={y1} x2={x2} y2={y2} color={i % 5 ? colors.rule : colors.muted} lineWidth={1} />;
    })}
    {[layout.start, layout.end].map((textLines, i) => {
      const [x, y] = pointOnCircle({ cx, cy, radius: radius + 24, angle: start + i * span });
      return <TextLines key={i} x={x} y={y + 1} anchor="middle" textLines={textLines} />;
    })}
    <TextLines x={cx} y={cy - layout.metric.height - 3} anchor="middle" textLines={layout.metric} />
    <TextLines x={cx} y={cy + 9} anchor="middle" textLines={layout.label} />
    {key.map(({ name, days }, i) => {
      const y = 6 + i * 26;
      return <g key={i}>
        <path d={`M${column} ${y + 7}q7 -5 14 0`} stroke={pigments[i]} strokeWidth={4} fill="none" />
        <TextLines x={column + 23} y={y} textLines={name} />
        <TextLines x={columnEnd} y={y} anchor="end" textLines={days} />
      </g>;
    })}
    <Connector x1={column} x2={columnEnd} y1={89} y2={89} lineWidth={1} />
    <TextLines x={column} y={100} textLines={layout.timeline} />
    {schedule.map(({ name, day, y }, i) => <g key={i}>
      {i + 1 < schedule.length && <Connector x1={column + 5} x2={column + 5} y1={y + 9} y2={schedule[i + 1].y + 3} lineWidth={1} />}
      <circle cx={column + 5} cy={y + 6} r={3} fill={colors.strong} />
      <TextLines x={column + 16} y={y} textLines={name} />
      <TextLines x={columnEnd} y={y} anchor="end" textLines={day} />
    </g>)}
    <Connector x1={column} x2={columnEnd} y1={afterSchedule + 4} y2={afterSchedule + 4} lineWidth={1} />
    <TextLines x={column} y={afterSchedule + 15} textLines={layout.equality} />
  </g>;
}
