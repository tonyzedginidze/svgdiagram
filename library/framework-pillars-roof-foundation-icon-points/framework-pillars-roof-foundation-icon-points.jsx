import React from "react";
import {
  BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, StyleCard, StyleShape, Surface, TextLines, TitleBlock,
  evenCeil, itemColors, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const PILLAR = Object.freeze({ minInner: 148, maxInner: 208, wordCap: 520 });
const ROOF = Object.freeze({ minPeak: 28, maxPeak: 60, slope: 0.1 });
const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;

export function layoutPillars({ roof, pillars, foundation }, measureText, options) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, centered, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = pillars.map(pillar => {
    const title = wrapTitleBlock({ title: pillar.title }, { style: textStyle, maxWidth: PILLAR.maxInner, wordCap: PILLAR.wordCap * textScale, measureText });
    const points = pillar.points.map(point => wrapLines(point, { style: textStyle.description, maxWidth: PILLAR.maxInner - indent, wordCap: PILLAR.wordCap, measureText }));
    return { title, points, pointTops: stackOffsets(points.map(point => point.height), gap / 2), pointsHeight: points.reduce((sum, point) => sum + point.height, 0) + (points.length - 1) * gap / 2 };
  });
  const pointsWidth = evenCeil(Math.max(...blocks.flatMap(block => block.points.map(point => point.width + indent))));
  const innerWidth = evenCeil(Math.max(PILLAR.minInner, iconSize, pointsWidth, ...blocks.map(block => block.title.width)));
  const titleHeight = Math.max(...blocks.map(block => block.title.height));
  const pillarWidth = innerWidth + padding * 2 + shadow;
  const pillarHeight = evenCeil(padding * 2 + iconSize + gap + titleHeight + gap + Math.max(...blocks.map(block => block.pointsHeight)) + shadow);
  const columnWidth = pillars.length * pillarWidth + (pillars.length - 1) * gap;
  const bandWidth = columnWidth + padding * 2, textWidth = bandWidth - padding * 2 - shadow;
  const roofText = wrapTitleBlock(roof, { style: textStyle, maxWidth: textWidth, wordCap: textWidth, measureText });
  const foundationText = wrapTitleBlock(foundation, { style: textStyle, maxWidth: textWidth, wordCap: textWidth, measureText });
  const peak = evenCeil(Math.min(ROOF.maxPeak, Math.max(ROOF.minPeak, bandWidth * ROOF.slope / 2)));
  const roofHeight = evenCeil(peak + padding * 2 + roofText.height + shadow);
  const pillarTop = padding + roofHeight + gap;
  const foundationTop = pillarTop + pillarHeight + gap;
  const foundationHeight = evenCeil(foundationText.height + padding * 2 + shadow);
  return {
    width: bandWidth + padding * 2, height: foundationTop + foundationHeight + padding,
    treatment, shadow, iconSize, innerWidth, pointsWidth, titleHeight, pillarWidth, pillarHeight, pillarTop,
    bandX: padding, bandWidth, textWidth, roofText, peak, roofHeight, foundationTop, foundationHeight, foundationText,
    pillars: blocks.map((block, index) => {
      const x = padding * 2 + index * (pillarWidth + gap), innerX = x + padding;
      return { ...block, x, iconX: innerX + (centered ? (innerWidth - iconSize) / 2 : 0), iconY: pillarTop + padding,
        titleX: innerX + (centered ? innerWidth / 2 : 0), titleY: pillarTop + padding + iconSize + gap,
        pointsX: innerX + (centered ? (innerWidth - pointsWidth) / 2 : 0), pointsY: pillarTop + padding + iconSize + gap + titleHeight + gap };
    }),
  };
}

function Roof({ layout, color }) {
  const { treatment, bandX, bandWidth, roofHeight, peak, shadow } = layout;
  const top = treatment.padding, right = bandX + bandWidth - shadow, bottom = top + roofHeight - shadow;
  const points = [[bandX, bottom], [bandX, top + peak], [(bandX + right) / 2, top], [right, top + peak], [right, bottom]];
  return <StyleShape points={points} color={color} treatment={treatment}>
    <TitleBlock titleBlock={layout.roofText} x={bandX + treatment.padding + (treatment.centered ? layout.textWidth / 2 : 0)} y={top + peak + treatment.padding} anchor={treatment.centered ? "middle" : "start"} />
  </StyleShape>;
}

function Points({ block }) {
  const theme = useTheme();
  return block.points.map((point, index) => <g key={index}>
    <Bullet x={block.pointsX} y={block.pointsY + block.pointTops[index]} lineSpacing={point.style.lineSpacing} color={theme.colors.body} />
    <TextLines textLines={point} x={block.pointsX + indent} y={block.pointsY + block.pointTops[index]} />
  </g>);
}

export function PillarsBody({ pillars, layout, options }) {
  const theme = useTheme(), colors = itemColors(pillars.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  const bandTextX = layout.bandX + treatment.padding + (treatment.centered ? layout.textWidth / 2 : 0);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Roof layout={layout} color={options.accent || theme.colors.accent} />
    {layout.pillars.map((block, index) => <StyleCard key={index} x={block.x} y={layout.pillarTop} width={layout.pillarWidth} height={layout.pillarHeight} color={colors[index]} treatment={treatment}>
      <Badge icon={pillars[index].icon} size={treatment.icon} x={block.iconX} y={block.iconY} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={colors[index]} />
      <TitleBlock titleBlock={block.title} x={block.titleX} y={block.titleY} anchor={treatment.centered ? "middle" : "start"} />
      <Points block={block} />
    </StyleCard>)}
    <StyleCard x={layout.bandX} y={layout.foundationTop} width={layout.bandWidth} height={layout.foundationHeight} color={options.accent || theme.colors.accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.foundationText} x={bandTextX} y={layout.foundationTop + treatment.padding} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>
  </g>;
}
