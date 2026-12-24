import React from "react";
import { englishLabels, Connector, Surface, TitleBlock, TextLines, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, scopedId, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ rows, unit }, measureText, options, localize = englishLabels) {
  const amount = amountFormatter(rows.flatMap(({ booked, committed, target }) => [booked, committed, target]), undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 220) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: 420,
  });
  const entries = rows.map((r) => {
    const sum = sumAmounts([r.booked, r.committed]);
    const gap = sumAmounts([r.target, -r.booked, -r.committed]);
    const result = gap === 0 ? localize("At quota") : gap > 0 ? localize("{0} {1} gap", [amount(gap), unit]) : localize("{0} {1} above", [amount(-gap), unit]);
    return {
      ...r, sum, name: wrapTitleBlock({ title: r.label, description: localize("Quota {0} {1}", [amount(r.target), unit]) },
        { measureText, style: styleText(options), maxWidth: 130, wordCap: 480 }),
      gapBlock: fit(result, TYPE_SCALE.bodyStrong),
      detail: fit(localize("{0} booked + {1} committed", [amount(r.booked), amount(r.committed)]), TYPE_SCALE.small, 375),
    };
  });
  const legend = [localize("Booked"), localize("Additional commitment"), localize("Quota")].map((label) => fit(label, TYPE_SCALE.smallStrong));
  const legendWidth = legend.reduce((sum, { width }) => sum + width + 48, 0);
  const legendHeight = Math.max(...legend.map(({ height }) => height));
  const top = legendHeight + 28;
  const plot = Math.max(235, ...entries.map(({ detail }) => detail.width));
  const left = Math.max(...entries.map(({ name }) => name.width)) + 30;
  const right = Math.max(...entries.map(({ gapBlock }) => gapBlock.width)) + 28;
  const row = evenCeil(Math.max(64, ...entries.flatMap(({ name, gapBlock, detail }) =>
    [name.height + 24, gapBlock.height + 19, 2 * detail.height + 25])));
  return {
    entries, legend, legendHeight, plot, left, row, top,
    max: Math.max(...entries.map(({ target, sum }) => Math.max(target, sum))),
    width: evenCeil(Math.max(left + plot + right, legendWidth + 17)),
    height: evenCeil(top + row * entries.length + 12),
  };
}
export function Body({layout}) {
  const { colors } = useTheme(), { entries, legend, legendHeight, plot, left, row, top, max, width, height } = layout;
  const hatch = scopedId("committed-forecast", [colors.accent, colors.surface]);
  const bookedInk = readableInk(colors.accent, colors.contrast, colors.soft, 3.15);
  const hatchBase = mixHex(colors.accent, colors.surface, 0.8);
  const hatchInk = readableInk(mixHex(colors.accent, colors.surface, 0.32), colors.contrast, hatchBase, 3.15);
  const quotaInk = [colors.soft, colors.edge, bookedInk, hatchBase, hatchInk].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), colors.strong,
  );
  let lx=15;
  return <g>
    <defs><pattern id={hatch} width={6} height={6} patternUnits="userSpaceOnUse"><rect width={6} height={6} fill={hatchBase}/><path d="M-1 1 l2 -2 M0 6 l6 -6 M5 7 l2 -2" stroke={hatchInk}/></pattern></defs>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {legend.map((b,i)=>{
      const x=lx;lx+=b.width+48;
      const y = 12 + legendHeight / 2;
      return <g key={i}>
        {i === 2 ? <Connector x1={x + 8} x2={x + 8} y1={y - 8} y2={y + 8} color={quotaInk} lineWidth={2} />
          : <rect x={x} y={y - 6} width={17} height={12} fill={i ? `url(#${hatch})` : bookedInk} />}
        <TextLines textLines={b} x={x + 23} y={y - b.height / 2} />
      </g>;
    })}
    {entries.map((e,i)=>{
      const cy = top + row * (i + 0.5);
      const x = (value) => left + value / max * plot;
      return <g key={e.label}>
        <Connector x1={12} x2={width - 12} y1={cy - row / 2} y2={cy - row / 2} lineWidth={1} />
        <TitleBlock titleBlock={e.name} x={13} y={cy-e.name.height/2}/>
        <rect x={left} y={cy - 13} width={e.target / max * plot} height={16} fill={colors.edge} />
        {e.booked > 0 && <rect x={left} y={cy - 13} width={e.booked / max * plot} height={16} fill={bookedInk} />}
        {e.committed > 0 && <rect x={x(e.booked)} y={cy - 13} width={e.committed / max * plot} height={16} fill={`url(#${hatch})`} />}
        <Connector x1={x(e.target)} x2={x(e.target)} y1={cy - 18} y2={cy + 8} color={quotaInk} lineWidth={2.2} />
        <TextLines textLines={e.detail} x={left} y={cy+9} textColor={colors.muted}/>
        <TextLines textLines={e.gapBlock} x={width-13} y={cy-5-e.gapBlock.height/2} anchor="end"/>
      </g>;
    })}
  </g>;
}
