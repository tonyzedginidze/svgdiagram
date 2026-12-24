import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk,
  styleText, sumAmounts, useTheme, valuePosition, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function layoutFundCashRealization({ unit, periods }, measureText, options, localize = englishLabels) {
  const title = (label, description, eyebrow) => wrapTitleBlock({ title: label, description, eyebrow }, {
    measureText, style: styleText(options), maxWidth: 177, wordCap: 260,
  });
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const allAmounts = periods.flatMap(({ capitalCall, distribution, netAssetValue }) => [capitalCall, distribution, netAssetValue]);
  const format = amountFormatter(allAmounts, undefined, localize.language);
  const withDollar = unit.startsWith("$") && amountFormatter(allAmounts, { prefix: "$", suffix: unit.slice(1) }, localize.language);
  const money = (value) => withDollar ? withDollar(value) : format(value) + " " + unit;
  const rows = periods.map((period, i) => ({
    ...period,
    net: sumAmounts(periods.slice(0, i + 1).flatMap(({ distribution, capitalCall }) => [distribution, -capitalCall])),
    name: line(period.label, TYPE_SCALE.small),
    nav: line(format(period.netAssetValue), TYPE_SCALE.small),
  }));
  const paid = sumAmounts(rows.map(({ capitalCall }) => capitalCall));
  const returned = sumAmounts(rows.map(({ distribution }) => distribution));
  const nav = rows.at(-1).netAssetValue;
  const totalValue = sumAmounts([...rows.map(({ distribution }) => distribution), nav]);
  const multiple = (value) => value > 0 && value < 0.01 ? localize("Under 0.01×") : format(Number(value.toFixed(2))) + "×";
  const measures = [
    title(multiple(returned / paid), localize("{0} distributed", [money(returned)]), "DPI"),
    title(multiple(nav / paid), localize("{0} closing NAV", [money(nav)]), "RVPI"),
    title(multiple(totalValue / paid), localize("{0} paid in", [money(paid)]), "TVPI"),
  ];
  const notes = line(localize("Multiples rounded to two decimals"), TYPE_SCALE.small);
  const hi = Math.max(0, ...rows.flatMap(({ net, distribution }) => [net, distribution]));
  const lo = Math.min(0, ...rows.flatMap(({ net, capitalCall }) => [net, -capitalCall]));
  const ticks = [...new Set([lo, 0, hi])].map((value) => ({ value, text: line(format(value), TYPE_SCALE.small) }));
  const unitLabel = line(unit);
  const legend = [localize("Calls"), localize("Distributions"), localize("Net cash to date")].map((label) => line(label, TYPE_SCALE.small));
  const left = Math.max(36, ...ticks.map(({ text }) => text.width + 10));
  const legendStart = Math.max(left, unitLabel.width + 25);
  const headerEnd = legendStart + legend.reduce((sum, { width }) => sum + width + 26, 0);
  const step = Math.max(29, ...rows.map(({ name, nav }) => Math.max(name.width, nav.width) + 14));
  const right = Math.max(323, left + rows.length * step, headerEnd);
  const side = right + 35;
  const top = 49;
  const bottom = top + 160;
  const y = (value) => bottom - valuePosition(value, lo, hi) * (bottom - top);
  const settledPitch = (right - left) / rows.length;
  const cells = rows.map((row, i) => ({ ...row, x: left + (i + 0.5) * settledPitch, netY: y(row.net), payoutY: y(row.distribution), callY: y(-row.capitalCall) }));
  return {
    rows: cells, measures, notes, left, right, side, top, bottom, zero: y(0), step: settledPitch, legendStart, legend,
    ticks: ticks.map(({ value, text }) => ({ value, text, y: y(value) })), unit: unitLabel,
    navLabel: line(localize("Closing NAV ({0})", [unit])), width: evenCeil(side + 16 + Math.max(notes.width, ...measures.map(({ width }) => width))),
    height: evenCeil(Math.max(bottom + 87, measures.reduce((sum, block) => sum + block.height + 15, 0) + notes.height + 15)),
  };
}

export function FundCashRealizationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { rows, measures, notes, left, right, side, bottom, zero, step, legend, legendStart, ticks, unit, navLabel, height } = layout;
  const background = theme.grounds[0].background;
  const call = mixHex(colors.strong, colors.surface, 0.32);
  const distribution = readableInk(mixHex(colors.palette[1 % colors.palette.length], colors.surface, 0.46), colors.contrast, background, 3.2);
  const netInk = readableInk(colors.accent, colors.contrast, background, 3.2);
  const netPath = rows.map(({ x, netY }, i) => (i ? "L" : "M") + x + " " + netY).join(" ");
  let legendX = legendStart, sideY = 5;
  return <g>
    <TextLines x={1} y={1} textLines={unit} />
    {legend.map((textLines, i) => {
      const x = legendX;
      legendX += textLines.width + 26;
      return <g key={i}>
        <Connector x1={x} x2={x + 13} y1={8} y2={8} color={[call, distribution, netInk][i]} lineWidth={i === 2 ? 2 : 5} />
        <TextLines x={x + 17} y={1} textLines={textLines} />
      </g>;
    })}
    {ticks.map(({ value, text, y }, i) => {
      const endpoint = i === 0 || i === ticks.length - 1;
      const clear = endpoint || [ticks[0], ticks.at(-1)].every((tick) => Math.abs(y - tick.y) >= (text.height + tick.text.height) / 2 + 3);
      return <g key={value}>
        <Connector x1={left} x2={right} y1={y} y2={y} color={value === 0 ? colors.muted : colors.rule} lineWidth={1} dash={value === 0 ? undefined : "dotted"} />
        {clear && <TextLines x={left - 6} y={y - text.height / 2} textLines={text} anchor="end" />}
      </g>;
    })}
    {rows.map(({ name, x, payoutY, callY, label }) => <g key={label}>
      <rect x={x - step * 0.18} y={zero} width={step * 0.36} height={callY - zero} fill={call} />
      <rect x={x - step * 0.18} y={payoutY} width={step * 0.36} height={zero - payoutY} fill={distribution} />
      <TextLines x={x} y={bottom + 8} textLines={name} anchor="middle" />
    </g>)}
    <path d={netPath} fill="none" stroke={background} strokeWidth={4.8} />
    <path d={netPath} fill="none" stroke={netInk} strokeWidth={2.6} />
    {rows.map(({ x, netY, label }) => <g key={label}>
      <circle cx={x} cy={netY} r={5.1} fill={background} />
      <circle cx={x} cy={netY} r={3.2} fill={background} stroke={netInk} strokeWidth={1.6} />
    </g>)}
    <Connector x1={left} x2={right} y1={bottom + 33} y2={bottom + 33} lineWidth={1} />
    <TextLines x={left} y={bottom + 42} textLines={navLabel} />
    {rows.map(({ x, nav, label }) => <TextLines key={label} x={x} y={bottom + 66} textLines={nav} anchor="middle" />)}
    <Connector x1={side - 17} x2={side - 17} y1={1} y2={height - 1} lineWidth={1} />
    {measures.map((titleBlock, i) => {
      const y = sideY;
      sideY += titleBlock.height + 15;
      return <TitleBlock key={i} x={side} y={y} titleBlock={titleBlock} />;
    })}
    <TextLines x={side} y={sideY} textLines={notes} textColor={colors.muted} />
  </g>;
}
