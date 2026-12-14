import React from "react";
import {
  BADGE_SIZES, Badge, StyleCard, TitleBlock, evenCeil, itemColors, measureBadgeLabel,
  roundedPolygonPath, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared caption width sets the pitch; a long word widens every segment without colliding with its neighbor.
const CAPTION = Object.freeze({ minWidth: 136, maxWidth: 180, wordCap: 460 });
// Neighboring points and notches follow parallel diagonals, separated by a constant gap.
const CHEVRON = Object.freeze({ height: 56, point: 18, gap: 10, corner: 3, numberSize: "md" });

export function layoutChevrons(steps, measureText, options) {
  const treatment = styleGeometry({ ...options, cardFill: "neutral" });
  const style = styleText(options);
  const captions = steps.map((step) => wrapTitleBlock(step, { maxWidth: CAPTION.maxWidth, wordCap: CAPTION.wordCap * treatment.textScale, measureText, style }));
  const captionWidth = evenCeil(Math.max(CAPTION.minWidth, ...captions.map((caption) => caption.width)));
  const pitch = captionWidth + treatment.gap;
  const span = pitch - CHEVRON.gap;
  const ribbonHeight = CHEVRON.height + treatment.spacing * 6;
  const captionTop = treatment.padding + ribbonHeight + treatment.gap;
  const items = captions.map((caption, index) => {
    const left = treatment.padding + index * pitch;
    const center = left + (span + CHEVRON.point) / 2;
    return { left, center, captionLeft: center - captionWidth / 2, caption, number: measureBadgeLabel(String(index + 1), { size: CHEVRON.numberSize, measureText }) };
  });
  return {
    width: treatment.padding * 2 + (steps.length - 1) * pitch + span + CHEVRON.point,
    height: evenCeil(captionTop + Math.max(...captions.map((caption) => caption.height)) + treatment.padding),
    span, pitch, captionWidth, captionTop, ribbonHeight, treatment, items,
  };
}

function chevronPath(left, layout, first) {
  const top = layout.treatment.padding;
  const middle = top + layout.ribbonHeight / 2;
  const bottom = top + layout.ribbonHeight;
  const outline = [[left, top], [left + layout.span, top], [left + layout.span + CHEVRON.point, middle], [left + layout.span, bottom], [left, bottom]];
  return roundedPolygonPath(first ? outline : [...outline, [left + CHEVRON.point, middle]], CHEVRON.corner);
}

export function ChevronRibbonBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.items.length, { ...options, palette: options.palette || theme.colors.palette });
  const numberSize = BADGE_SIZES[CHEVRON.numberSize].badgeSize;
  const { treatment } = layout;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {layout.items.map((item, index) => <g key={index}>
      <path d={chevronPath(item.left, layout, index === 0)} fill={colors[index]} />
      <Badge label={item.number} size={CHEVRON.numberSize} x={item.center - numberSize / 2} y={treatment.padding + (layout.ribbonHeight - numberSize) / 2} shell={false} radius="full" variant="tint" color={colors[index]} />
      <TitleBlock titleBlock={item.caption} x={treatment.centered ? item.center : item.captionLeft} y={layout.captionTop} anchor={treatment.centered ? "middle" : "start"} />
    </g>)}
  </StyleCard>;
}
