import React from "react";
import { Badge, Pill, Surface, TextLines, badgeDimensions, evenCeil, flowRows, itemColors, measurePill, styleGeometry, styleShapeFills, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

const HUB = Object.freeze({ maxWidth: 140, wordCap: 360, minRadius: 60 });
const CRESCENT = Object.freeze({ labelWidth: 220, wordCap: 440, boundaryGap: 14, edge: 1.5 });

function layoutRing(ring, innerRadius, measureText, treatment, style) {
  const label = wrapLines(ring.name, { style, maxWidth: CRESCENT.labelWidth * treatment.textScale, wordCap: CRESCENT.wordCap * treatment.textScale, measureText });
  const pills = ring.points.map(point => measurePill(point, { measureText }));
  const gap = treatment.gap / 2, widths = new Set();
  for (let start = 0; start < pills.length; start++) {
    let width = 0;
    for (let end = start; end < pills.length; end++) {
      width += pills[end].width + (end > start ? gap : 0);
      widths.add(width);
    }
  }
  let best;
  for (const maxWidth of widths) {
    const rows = flowRows(pills, { maxWidth, gap, rowGap: gap, rowHeight: pills[0].height });
    const contentWidth = Math.max(label.width, rows.width), contentHeight = label.height + gap + rows.height;
    const margin = treatment.padding, halfWidth = contentWidth / 2;
    const minimum = Math.ceil(Math.max(innerRadius + (contentHeight + margin + CRESCENT.boundaryGap) / 2, halfWidth + margin));
    const maximum = Math.min(best ? best.radius - 1 : Infinity, minimum + Math.ceil(contentHeight + contentWidth + margin * 2));
    for (let radius = minimum; radius <= maximum; radius++) {
      const labelTop = Math.ceil(radius - Math.sqrt((radius - margin) ** 2 - halfWidth ** 2));
      const contentBottom = labelTop + contentHeight;
      const innerTop = 2 * (radius - innerRadius) - CRESCENT.boundaryGap;
      if (contentBottom + margin > innerTop || Math.hypot(halfWidth, contentBottom - radius) > radius - margin) continue;
      best = { label, pills, rows, radius, labelTop, rowsTop: labelTop + label.height + gap, contentWidth, contentHeight };
      break;
    }
  }
  if (!best) throw new Error("Nested level geometry did not converge");
  return best;
}

export function layoutNestedCircles(hub, rings, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options).title;
  const title = wrapLines(hub.title, { style, maxWidth: HUB.maxWidth * treatment.textScale, wordCap: HUB.wordCap * treatment.textScale, measureText });
  const { badgeSize } = badgeDimensions(treatment.icon);
  const badge = { width: badgeSize, height: badgeSize };
  const hubHeight = badge.height + treatment.gap / 2 + title.height;
  const hubRadius = Math.ceil(Math.max(HUB.minRadius, Math.hypot(Math.max(title.width, badge.width) / 2, hubHeight / 2) + treatment.padding));
  const layouts = [];
  for (const ring of rings) layouts.push(layoutRing(ring, layouts.at(-1)?.radius ?? hubRadius, measureText, treatment, style));
  const radius = layouts.at(-1).radius, width = evenCeil(radius * 2), height = width;
  layouts.forEach((ring, index) => { ring.top = height - (layouts.length - 1 - index) * CRESCENT.boundaryGap - ring.radius * 2; });
  const hubBottom = height - layouts.length * CRESCENT.boundaryGap;
  return { width, height, cx: width / 2, hubRadius, hubTop: hubBottom - hubRadius * 2, title, badge, hubHeight, rings: layouts, treatment };
}

export function NestedCirclesBody({ hub, layout, options }) {
  const theme = useTheme(), { cx, hubRadius, hubTop, title, badge, hubHeight, rings, treatment } = layout;
  const colors = itemColors(rings.length + 1, { ...options, palette: options.palette || theme.colors.palette });
  const fills = styleShapeFills(colors, theme, options);
  const fill = index => fills[index];
  const hubContentTop = hubTop + hubRadius - hubHeight / 2;
  return <g>
    {rings.map((ring, index) => ({ ring, index })).reverse().map(({ ring, index }) => <g key={index}>
      <Surface x={cx - ring.radius} y={ring.top} width={ring.radius * 2} height={ring.radius * 2} radius="full" fill={fill(index + 1)} borderWidth={CRESCENT.edge} />
      <TextLines textLines={ring.label} x={cx} y={ring.top + ring.labelTop} anchor="middle" textColor={textOn(fill(index + 1))} />
      {ring.rows.lines.flatMap((row, rowIndex) => row.items.map(({ item, x }, indexInRow) => <Pill key={`${rowIndex}-${indexInRow}`} pill={item} x={cx - row.width / 2 + x} y={ring.top + ring.rowsTop + row.y} color={colors[index + 1]} variant="outline" />))}
    </g>)}
    <Surface x={cx - hubRadius} y={hubTop} width={hubRadius * 2} height={hubRadius * 2} radius="full" fill={fill(0)} borderWidth={CRESCENT.edge} />
    <Badge icon={hub.icon} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} variant={options.iconPaint} x={cx - badge.width / 2} y={hubContentTop} color={colors[0]} />
    <TextLines textLines={title} x={cx} y={hubContentTop + badge.height + treatment.gap / 2} anchor="middle" textColor={textOn(fill(0))} />
  </g>;
}
