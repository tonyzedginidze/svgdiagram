import React from "react";
import { BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, StyleCard, Surface, TextLines, evenCeil, itemColors, measureBadgeLabel, styleGeometry, styleText, uppercaseText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

const SWOT = Object.freeze({ pointWidth: 290, titleWidth: 200, wordCap: 440 });
export function layoutSwot(parts, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const bulletWidth = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const gap = treatment.gap / 2;
  const wrap = (text, textStyle, maxWidth) => wrapLines(text, { style: textStyle, maxWidth, wordCap: SWOT.wordCap * treatment.textScale, measureText });
  const measured = parts.map(part => {
    const label = wrap(part.label, style.title, SWOT.titleWidth);
    const initial = uppercaseText([...part.label.normalize("NFC")][0], measureText.language);
    const badge = measureBadgeLabel(initial, { size: treatment.icon, measureText });
    const points = part.points.map(point => wrap(point, style.description, SWOT.pointWidth));
    const listWidth = Math.max(...points.map(point => bulletWidth + point.width));
    const headHeight = Math.max(badgeSize, label.height);
    let cursor = treatment.padding + headHeight + treatment.gap;
    const rows = points.map(text => { const top = cursor; cursor += text.height + gap; return { text, top }; });
    return { part, label, badge, initial, rows, listWidth, headHeight, height: cursor - gap + treatment.padding + shadow, contentWidth: Math.max(badgeSize + gap + label.width, listWidth) };
  });
  const cardWidth = evenCeil(Math.max(...measured.map(card => card.contentWidth)) + treatment.padding * 2 + shadow);
  const rowHeights = [0, 2].map(first => evenCeil(Math.max(measured[first].height, measured[first + 1].height)));
  const inset = treatment.gap;
  const cells = measured.map((card, index) => ({ ...card, x: inset + (index % 2) * (cardWidth + treatment.gap), y: inset + (index >= 2 ? rowHeights[0] + treatment.gap : 0), height: rowHeights[Math.floor(index / 2)] }));
  return { width: inset * 2 + cardWidth * 2 + treatment.gap, height: inset * 2 + rowHeights[0] + rowHeights[1] + treatment.gap, treatment, shadow, badgeSize, bulletWidth, gap, cardWidth, cells };
}
function SwotPoints({ card, layout }) {
  const theme = useTheme();
  const { treatment, shadow, bulletWidth, cardWidth } = layout;
  const left = card.x + treatment.padding;
  const center = card.x + (cardWidth - shadow) / 2;
  return card.rows.map((row, index) => {
    const rowLeft = treatment.centered ? center - card.listWidth / 2 : left;
    return <g key={index}>
      <Bullet x={rowLeft} y={card.y + row.top} lineSpacing={row.text.style.lineSpacing} color={theme.colors.strong} />
      <TextLines textLines={row.text} x={rowLeft + bulletWidth} y={card.y + row.top} />
    </g>;
  });
}
function SwotCard({ card, layout, color }) {
  const { treatment, shadow, badgeSize, gap, cardWidth } = layout;
  const left = card.x + treatment.padding;
  const center = card.x + (cardWidth - shadow) / 2;
  const headWidth = badgeSize + gap + card.label.width;
  const headLeft = treatment.centered ? center - headWidth / 2 : left;
  const headCenter = card.y + treatment.padding + card.headHeight / 2;
  return <StyleCard x={card.x} y={card.y} width={cardWidth} height={card.height} color={color} treatment={treatment}>
    <Badge label={card.badge} size={treatment.icon} x={headLeft} y={headCenter - badgeSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={card.label} x={headLeft + badgeSize + gap} y={headCenter - card.label.height / 2} />
    <SwotPoints card={card} layout={layout} />
  </StyleCard>;
}
export function SwotBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(4, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" radius={theme.radius} lift={false} />
    {layout.cells.map((card, index) => <SwotCard key={card.part.key} card={card} layout={layout} color={colors[index]} />)}
  </g>;
}
