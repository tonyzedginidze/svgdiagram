import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, measureLines,
  mixHex, readableInk, styleText, sumAmountProducts, sumAmounts, useTheme, valuePosition, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function layoutBreakEvenFrontier({ unit, fixedCost, variableCost, price, quantity }, measureText, options, localize = englishLabels) {
  const margin = sumAmounts([price, -variableCost]);
  const crossing = fixedCost / margin;
  const shownCrossing = Number(crossing.toPrecision(8));
  const exactCrossing = sumAmountProducts([[margin, shownCrossing], [-fixedCost, 1]]) === 0;
  const revenue = sumAmountProducts([[quantity, price]]);
  const finalCost = sumAmountProducts([[quantity, variableCost], [fixedCost, 1]]);
  const format = amountFormatter([fixedCost, variableCost, price, quantity, revenue], undefined, localize.language);
  const blocks = [
    { eyebrow: localize("Break-even volume"), title: localize("{0} units", [(exactCrossing ? "" : localize("About ")) + format(shownCrossing)]),
      description: format(fixedCost) + " ÷ " + format(margin) },
    { title: localize("Fixed cost"), description: format(fixedCost) + " " + unit },
    { title: localize("Contribution per unit"), description: format(price) + " − " + format(variableCost) + " = " + format(margin) + " " + unit },
  ].map((values) => wrapTitleBlock(values, { measureText, style: styleText(options), maxWidth: 192, wordCap: 281 }));
  const line = (text, style = TYPE_SCALE.small) => measureLines([text], { measureText, style });
  const legend = [localize("Revenue"), localize("Total cost")].map((label) => line(label, TYPE_SCALE.smallStrong));
  const xt = [0, quantity].map((value) => line(format(value)));
  const yt = [0, revenue / 2, revenue].map((value) => line(format(value)));
  const axes = [unit, localize("Units sold")].map((label) => line(label, TYPE_SCALE.smallStrong));
  const left = Math.max(...yt.map(({ width }) => width)) + 14;
  const plot = Math.max(264, axes[0].width + legend[0].width + legend[1].width + 89);
  const right = left + plot;
  const panel = right + Math.max(19, xt[1].width / 2 + 9);
  const top = 45;
  const height = evenCeil(Math.max(258, blocks.reduce((sum, block) => sum + block.height + 19, 0) + 17));
  const bottom = height - 47;
  const at = (value) => bottom - valuePosition(value, 0, revenue) * (bottom - top);
  return {
    blocks, legend, xt, yt, axes, left, plot, right, panel, top, bottom,
    x: left + valuePosition(crossing, 0, quantity) * plot,
    by: at(crossing * price), fixed: at(fixedCost), end: at(finalCost),
    width: evenCeil(panel + Math.max(...blocks.map(({ width }) => width)) + 30), height,
  };
}

export function BreakEvenFrontierBody({ layout }) {
  const { colors } = useTheme();
  const { blocks, legend, xt, yt, axes, left, plot, right, panel, top, bottom, x, by, fixed, end, width, height } = layout;
  const cost = colors.strong;
  const loss = mixHex(colors.palette[2 % colors.palette.length], colors.surface, 0.72);
  const gain = mixHex(colors.accent, colors.surface, 0.70);
  const revenue = [colors.soft, loss, gain].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent);
  let blockY = 14;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <path d={`M${left} ${bottom} V${fixed} L${x} ${by} Z`} fill={loss} />
    <path d={`M${x} ${by} L${right} ${top} V${end} Z`} fill={gain} />
    {yt.map((textLines, i) => {
      const y = bottom - (bottom - top) * i / 2;
      return <g key={i}>
        <Connector x1={left} x2={right} y1={y} y2={y} color={colors.rule} lineWidth={1} dash={i ? "dotted" : undefined} />
        <TextLines textLines={textLines} x={left - 6} y={y - textLines.height / 2} anchor="end" textColor={colors.muted} />
      </g>;
    })}
    <Connector x1={left} x2={right} y1={fixed} y2={end} color={cost} lineWidth={2.5} />
    <Connector x1={left} x2={right} y1={bottom} y2={top} color={revenue} lineWidth={2.5} />
    {by !== bottom && <Connector x1={x} x2={x} y1={Math.min(bottom, by + 6)} y2={bottom} color={colors.muted} lineWidth={1} dash="dashed" />}
    <Marker x={x} y={by} size="sm" color={revenue} backdrop={loss} />
    {xt.map((textLines, i) => <TextLines key={i} textLines={textLines} x={i ? right : left} y={bottom + 5} anchor="middle" />)}
    <TextLines textLines={axes[0]} x={left} y={top - 25} />
    <TextLines textLines={axes[1]} x={left + plot / 2} y={bottom + 21} anchor="middle" />
    {legend.map((textLines, i) => {
      const lx = right - legend[1].width - (i ? 12 : legend[0].width + 50);
      return <g key={i}>
        <Connector x1={lx - 17} x2={lx - 4} y1={25} y2={25} color={i ? cost : revenue} lineWidth={2.5} />
        <TextLines textLines={textLines} x={lx} y={25 - textLines.height / 2} />
      </g>;
    })}
    <Connector x1={panel} x2={panel} y1={12} y2={height - 12} color={colors.edge} lineWidth={1} />
    {blocks.map((titleBlock, i) => {
      const y = blockY;
      blockY += titleBlock.height + 19;
      return <TitleBlock key={i} titleBlock={titleBlock} x={panel + 14} y={y} />;
    })}
  </g>;
}
