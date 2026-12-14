import React from "react";
import { Connector, StyleCard, Surface, TextLines, TYPE_SCALE, evenCeil, itemColors, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

const WIDTH = Object.freeze({ headline: 300, support: 250 });
function measuredText(text, style, width, measureText) {
  if (text === undefined) return null;
  const wordCap = Math.max(width, ...text.split(/\s+/).map(word => Math.ceil(measureText(word, style))));
  return wrapLines(text, { style, maxWidth: width, wordCap, measureText });
}
export function layoutHeadlineStats(headline, stats, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const main = {
    value: measuredText(headline.value, TYPE_SCALE.display, WIDTH.headline, measureText),
    label: measuredText(headline.label, style.title, WIDTH.headline * treatment.textScale, measureText),
    description: measuredText(headline.description, style.description, WIDTH.headline * treatment.textScale, measureText),
  };
  const items = stats.map(stat => ({ value: measuredText(stat.value, TYPE_SCALE.title, WIDTH.support, measureText), label: measuredText(stat.label, style.description, WIDTH.support, measureText) }));
  const mainInner = evenCeil(Math.max(WIDTH.headline, main.value.width, main.label.width, main.description?.width || 0));
  const sideInner = evenCeil(Math.max(WIDTH.support, ...items.flatMap(item => [item.value.width, item.label.width])));
  const rowHeight = Math.max(...items.map(item => item.value.height + style.gap + item.label.height));
  const mainHeight = main.value.height + treatment.gap + main.label.height + (main.description ? treatment.gap + main.description.height : 0);
  const sideHeight = stats.length * rowHeight + (stats.length - 1) * treatment.gap * 2;
  const innerHeight = evenCeil(Math.max(mainHeight, sideHeight));
  const panelHeight = innerHeight + treatment.padding * 2 + shadow;
  const mainWidth = mainInner + treatment.padding * 2 + shadow, sideWidth = sideInner + treatment.padding * 2 + shadow;
  const left = treatment.padding, top = treatment.padding, sideLeft = left + mainWidth + treatment.gap;
  const rules = [];
  const sideTop = top + treatment.padding + (innerHeight - sideHeight) / 2;
  const rows = items.map((item, index) => {
    const y = sideTop + index * (rowHeight + treatment.gap * 2);
    if (index) rules.push({ x1: sideLeft + treatment.padding, x2: sideLeft + treatment.padding + sideInner, y1: y - treatment.gap, y2: y - treatment.gap });
    return { ...item, y };
  });
  return { width: treatment.padding * 2 + mainWidth + treatment.gap + sideWidth, height: treatment.padding * 2 + panelHeight, treatment, shadow, main, rows, rules, mainInner, sideInner, mainWidth, sideWidth, panelHeight, innerHeight, rowHeight, mainHeight, sideHeight, left, sideLeft, top, style };
}
function HeadlineContent({ layout }) {
  const theme = useTheme(), { main, treatment, left, top, mainInner, innerHeight, mainHeight } = layout;
  const x = left + treatment.padding + (treatment.centered ? mainInner / 2 : 0), anchor = treatment.centered ? "middle" : "start";
  const y = top + treatment.padding + (innerHeight - mainHeight) / 2;
  return <g>
    <TextLines textLines={main.value} x={x} y={y} anchor={anchor} textColor={theme.colors.strong} />
    <TextLines textLines={main.label} x={x} y={y + main.value.height + treatment.gap} anchor={anchor} textColor={theme.colors.strong} />
    {main.description ? <TextLines textLines={main.description} x={x} y={y + main.value.height + treatment.gap + main.label.height + treatment.gap} anchor={anchor} textColor={theme.colors.muted} /> : null}
  </g>;
}
function SupportingContent({ layout }) {
  const theme = useTheme(), { rows, rules, treatment, sideLeft, sideInner, style } = layout;
  const x = sideLeft + treatment.padding + (treatment.centered ? sideInner / 2 : 0), anchor = treatment.centered ? "middle" : "start";
  return <g>
    {rules.map((rule, index) => <Connector key={index} {...rule} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.value} x={x} y={row.y} anchor={anchor} textColor={theme.colors.strong} />
      <TextLines textLines={row.label} x={x} y={row.y + row.value.height + style.gap} anchor={anchor} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
export function HeadlineStatsBody({ layout, options }) {
  const theme = useTheme(), colors = itemColors(2, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleCard x={layout.left} y={layout.top} width={layout.mainWidth} height={layout.panelHeight} color={colors[0]} treatment={layout.treatment}><HeadlineContent layout={layout} /></StyleCard>
    <StyleCard x={layout.sideLeft} y={layout.top} width={layout.sideWidth} height={layout.panelHeight} color={colors[1]} treatment={layout.treatment}><SupportingContent layout={layout} /></StyleCard>
  </g>;
}
