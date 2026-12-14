import React from "react";
import { Badge, Bullet, BULLET, BULLET_GEOMETRY, STATUS_TONES, StyleCard, TextLines, badgeDimensions, evenCeil, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";
const CARD = Object.freeze({ minWidth: 220, textWidth: 280, wordCap: 520, pointGap: 12 });
const SIDE_COLORS = Object.freeze([STATUS_TONES.positive, STATUS_TONES.negative]);
const POINT_INDENT = BULLET_GEOMETRY.icon.width + BULLET.gap;
export function layoutDoDont({ doLabel, dontLabel, dos, donts }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), iconSize = badgeDimensions(treatment.icon).badgeSize;
  const sides = [{ label: doLabel, points: dos, icon: "tabler:check" }, { label: dontLabel, points: donts, icon: "tabler:x" }].map(side => ({ ...side,
    label: wrapLines(side.label, { style: style.title, maxWidth: CARD.textWidth * treatment.textScale, wordCap: CARD.wordCap, measureText }),
    points: side.points.map(point => wrapLines(point, { style: style.description, maxWidth: CARD.textWidth, wordCap: CARD.wordCap, measureText })),
  }));
  const innerWidth = Math.max(CARD.minWidth, ...sides.flatMap(side => [iconSize + treatment.gap + side.label.width, ...side.points.map(point => POINT_INDENT + point.width)]));
  const shadow = cardShadowReach(options), cardWidth = evenCeil(innerWidth + treatment.padding * 2 + shadow);
  const headerHeight = Math.max(iconSize, ...sides.map(side => side.label.height)), pointsTop = treatment.padding + headerHeight + treatment.gap;
  const pointGap = CARD.pointGap + treatment.spacing * 2;
  const laid = sides.map((side, index) => { let cursor = pointsTop; const points = side.points.map(point => { const top = cursor; cursor += point.height + pointGap; return { text: point, top }; }); return { ...side, points, x: index * (cardWidth + treatment.gap), bottom: cursor - pointGap }; });
  return { sides: laid, width: cardWidth * 2 + treatment.gap, height: evenCeil(Math.max(...laid.map(side => side.bottom)) + treatment.padding + shadow), cardWidth, iconSize, headerHeight, pointsTop, pointGap, shadow, treatment };
}
function SideContent({ side, layout, color }) {
  const theme = useTheme(), { treatment, iconSize, headerHeight } = layout, x = side.x + treatment.padding;
  return <g>
    <Badge x={x} y={treatment.padding + (headerHeight - iconSize) / 2} icon={side.icon} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} variant={treatment.options.iconPaint} color={color} />
    <TextLines textLines={side.label} x={x + iconSize + treatment.gap} y={treatment.padding + (headerHeight - side.label.height) / 2} />
    {side.points.map((point, index) => <g key={index}><Bullet kind="icon" icon={side.icon} x={x} y={point.top} lineSpacing={point.text.style.lineSpacing} color={theme.colors.body} /><TextLines textLines={point.text} x={x + POINT_INDENT} y={point.top} /></g>)}
  </g>;
}
export function DoDontBody({ layout }) {
  return <g>{layout.sides.map((side, index) => <StyleCard key={index} x={side.x} y={0} width={layout.cardWidth} height={layout.height} color={SIDE_COLORS[index]} treatment={layout.treatment}><SideContent side={side} layout={layout} color={SIDE_COLORS[index]} /></StyleCard>)}</g>;
}
