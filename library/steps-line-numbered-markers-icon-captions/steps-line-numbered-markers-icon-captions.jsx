import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, TitleBlock, evenCeil, itemColors, measureBadgeLabel,
  styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

// Measured captions determine equal columns; the final arrow fits inside the last column.
const COLUMN = Object.freeze({ minWidth: 132, maxWidth: 176, wordCap: 360 });
const LINE = Object.freeze({ arrowReach: 24 });
const NUMBER_SIZE = "md";

export function layoutLineSteps(steps, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const captions = steps.map((step) => wrapTitleBlock(step, {
    maxWidth: COLUMN.maxWidth * treatment.textScale,
    wordCap: COLUMN.wordCap * treatment.textScale,
    measureText, style,
  }));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...captions.map((caption) => caption.width)));
  const pitch = columnWidth + treatment.gap;
  const numberSize = BADGE_SIZES[NUMBER_SIZE].badgeSize;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const line = treatment.padding + numberSize / 2;
  const iconTop = treatment.padding + numberSize + treatment.gap;
  const captionTop = iconTop + iconSize + treatment.gap;
  const shadow = cardShadowReach(options);
  const items = captions.map((caption, index) => ({
    left: treatment.padding + index * pitch,
    center: treatment.padding + columnWidth / 2 + index * pitch,
    caption,
    number: measureBadgeLabel(String(index + 1), { size: NUMBER_SIZE, measureText }),
  }));
  return {
    treatment, columnWidth, numberSize, iconSize, line, iconTop, captionTop, items,
    lineEnd: items.at(-1).center + numberSize / 2 + LINE.arrowReach,
    width: evenCeil(treatment.padding * 2 + steps.length * pitch - treatment.gap + shadow),
    height: evenCeil(captionTop + Math.max(...captions.map((caption) => caption.height)) + treatment.padding + shadow),
  };
}

export function LineStepsBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  const { treatment, numberSize, iconSize, items } = layout;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {items.map((item, index) => <Connector key={index}
      x1={item.center + numberSize / 2} y1={layout.line}
      x2={index < items.length - 1 ? items[index + 1].center - numberSize / 2 : layout.lineEnd} y2={layout.line}
      lineWidth={treatment.lineWidth} dash={treatment.dash} head={index === items.length - 1} />)}
    {items.map((item, index) => <g key={index}>
      <Badge label={item.number} size={NUMBER_SIZE} x={item.center - numberSize / 2} y={treatment.padding}
        radius="full" shell={false} color={colors[index]} variant="solid" />
      <Badge icon={steps[index].icon} size={treatment.icon} x={item.center - iconSize / 2} y={layout.iconTop}
        color={colors[index]} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} />
      <TitleBlock titleBlock={item.caption} x={treatment.centered ? item.center : item.left} y={layout.captionTop}
        anchor={treatment.centered ? "middle" : "start"} />
    </g>)}
  </StyleCard>;
}
