import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk,
  styleText, sumAmountProducts, sumAmounts, useTheme, valuePosition, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function layoutPreferredExitParticipation({ unit, preference, ownershipPercent, maximum, value }, measureText, options, localize = englishLabels) {
  const title = (label, description, eyebrow) => wrapTitleBlock({ title: label, description, eyebrow }, {
    measureText, style: styleText(options), maxWidth: 176, wordCap: 277,
  });
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const cross = preference * 100 / ownershipPercent;
  const take = (proceeds) => Math.max(Math.min(proceeds, preference), sumAmountProducts([[ownershipPercent, proceeds, 0.01]]));
  const format = amountFormatter([preference, ownershipPercent, maximum, value], undefined, localize.language);
  const withDollar = unit.startsWith("$") && amountFormatter([preference, maximum, value], { prefix: "$", suffix: unit.slice(1) }, localize.language);
  const money = (value) => withDollar ? withDollar(value) : format(value) + " " + unit;
  const preferred = take(value), common = sumAmounts([value, -preferred]);
  const split = [
    title(money(preferred), localize("{0}% ownership if converted", [format(ownershipPercent)]), localize("Preferred")),
    title(money(common), localize("Remaining proceeds"), localize("Common")),
  ];
  const shownCross = Number(cross.toPrecision(7));
  const approximate = sumAmountProducts([[ownershipPercent, shownCross], [-preference, 100]]) !== 0;
  const threshold = line(localize(approximate ? "Conversion at about {0}" : "Conversion at {0}", [money(shownCross)]));
  const ticks = [0, maximum / 2, maximum].map((amount) => line(format(amount), TYPE_SCALE.small));
  const exit = line(localize("Exit at {0}", [money(value)]));
  const caption = line(localize("Payout · {0}", [unit])), axis = line(localize("Net exit proceeds · {0}", [unit]));
  const left = Math.max(37, ...ticks.map(({ width }) => width + 13));
  const right = left + Math.max(303, axis.width + 12);
  const panel = right + Math.max(28, ticks.at(-1).width / 2 + 12);
  const top = 28, bottom = 219;
  const x = (amount) => left + valuePosition(amount, 0, maximum) * (right - left);
  const y = (amount) => bottom - valuePosition(amount, 0, maximum) * (bottom - top);
  const boundary = [0, preference, cross, maximum].map((amount) => [x(amount), y(take(amount))].join(" ")).join("L");
  return {
    split, ticks, exit, threshold, caption, axis, left, right, panel, top, bottom, boundary,
    crossX: x(cross), crossPayoutY: y(take(cross)), crossY: y(cross), exitX: x(value), exitY: y(value),
    width: evenCeil(panel + 19 + Math.max(threshold.width, exit.width, ...split.map(({ width }) => width)) + 12),
    height: evenCeil(Math.max(275, 56 + split.reduce((sum, block) => sum + block.height + 15, 0) + 24 + threshold.height)),
  };
}

export function PreferredExitParticipationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { split, ticks, exit, threshold, caption, axis, left, right, panel, top, bottom, boundary, crossX, crossPayoutY, crossY,
    exitX, exitY, width, height } = layout;
  const common = colors.palette[1 % colors.palette.length], preferred = colors.accent;
  const commonFill = mixHex(common, colors.surface, 0.70);
  const preferredFill = mixHex(preferred, colors.surface, 0.45);
  const boundaryInk = [commonFill, preferredFill, theme.grounds[0].background]
    .reduce((ink, backdrop) => readableInk(ink, colors.contrast, backdrop, 3.2), preferred);
  let infoY = 56;
  return <g>
    <TextLines x={left} y={0} textLines={caption} />
    {ticks.map((textLines, i) => {
      const x = left + (right - left) * i / 2, y = bottom - (bottom - top) * i / 2;
      return <g key={i}>
        <Connector x1={left} x2={right} y1={y} y2={y} color={colors.rule} lineWidth={1} dash="dotted" />
        <TextLines x={left - 6} y={y - textLines.height / 2} anchor="end" textLines={textLines} />
        <TextLines x={x} y={bottom + 6} anchor="middle" textLines={textLines} />
      </g>;
    })}
    <path d={`M${left} ${bottom}L${right} ${top}V${bottom}Z`} fill={commonFill} />
    <path d={`M${boundary}V${bottom}Z`} fill={preferredFill} />
    <path d={`M${boundary}`} stroke={boundaryInk} strokeWidth={2.1} fill="none" />
    <Connector x1={crossX} x2={crossX} y1={crossY} y2={bottom} color={colors.strong} lineWidth={1} dash="dashed" />
    <Marker x={crossX} y={crossPayoutY} size="sm" color={colors.strong} />
    {exitY !== bottom && <Connector x1={exitX} x2={exitX} y1={exitY} y2={bottom} color={colors.strong} lineWidth={1.5} />}
    <circle cx={exitX} cy={exitY} r={3.5} fill={colors.strong} />
    <TextLines x={(left + right) / 2} y={bottom + 29} textLines={axis} anchor="middle" />
    <Connector x1={panel} x2={panel} y1={2} y2={height - 12} lineWidth={1} />
    <TextLines x={panel + 8} y={17} textLines={exit} />
    {split.map((titleBlock, i) => {
      const y = infoY;
      infoY += titleBlock.height + 15;
      return <g key={i}>
        <Connector x1={panel + 10} x2={panel + 10} y1={y} y2={y + titleBlock.height} color={i ? common : preferred} lineWidth={3} />
        <TitleBlock x={panel + 19} y={y} titleBlock={titleBlock} />
      </g>;
    })}
    <Connector x1={panel + 8} x2={width - 9} y1={infoY} y2={infoY} lineWidth={1} />
    <TextLines x={panel + 8} y={infoY + 10} textLines={threshold} />
  </g>;
}
