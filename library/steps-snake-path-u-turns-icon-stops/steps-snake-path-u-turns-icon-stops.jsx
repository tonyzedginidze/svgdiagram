import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, StyleCard, TextLines, TitleBlock, TYPE_SCALE, evenCeil,
  itemColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const COLUMN = Object.freeze({ minWidth: 144, textWidth: 176, wordCap: 360 });
const PATH = Object.freeze({ gutter: 28, clearance: 4, radius: 20 });

export function layoutSnake(steps, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const columns = options.columns;
  const rows = Math.ceil(steps.length / columns);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const captions = steps.map((step) => wrapTitleBlock(step, {
    maxWidth: COLUMN.textWidth * treatment.textScale, wordCap: COLUMN.wordCap * treatment.textScale,
    measureText, style,
  }));
  const labels = steps.map((_, index) => wrapLines(localize("Step {0}", [index + 1]), {
    maxWidth: COLUMN.minWidth, measureText, style: TYPE_SCALE.smallStrong,
  }));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...captions.map((caption) => caption.width), ...labels.map((label) => label.width)));
  const pitch = columnWidth + treatment.gap;
  const labelOffset = iconSize + treatment.gap;
  const captionOffset = labelOffset + Math.max(...labels.map((label) => label.height)) + style.gap;
  const rowHeight = captionOffset + Math.max(...captions.map((caption) => caption.height));
  const rowPitch = rowHeight + treatment.gap * 2;
  const shadow = cardShadowReach(options);
  const left = treatment.padding + PATH.gutter;
  const items = captions.map((caption, index) => {
    const row = Math.floor(index / columns);
    const direction = row % 2 ? -1 : 1;
    const column = direction === 1 ? index % columns : columns - 1 - index % columns;
    const x = left + column * pitch;
    const y = treatment.padding + row * rowPitch;
    return { row, column, direction, left: x, top: y, center: x + columnWidth / 2, line: y + iconSize / 2, caption, label: labels[index] };
  });
  const reach = iconSize / 2 + PATH.clearance;
  const routes = items.slice(0, -1).map((item, index) => {
    const next = items[index + 1];
    const start = [item.center + item.direction * reach, item.line];
    if (item.row === next.row) return { points: [start, [next.center - item.direction * reach, next.line]] };
    const outside = item.direction === 1 ? left + columns * pitch - treatment.gap + PATH.gutter : treatment.padding;
    return { points: [start, [outside, item.line], [outside, next.line], [next.center + item.direction * reach, next.line]] };
  });
  return {
    treatment, columns, rows, columnWidth, rowHeight, rowPitch, iconSize, labelOffset, captionOffset, items, routes,
    width: evenCeil(treatment.padding * 2 + PATH.gutter * 2 + columns * pitch - treatment.gap + shadow),
    height: evenCeil(treatment.padding * 2 + (rows - 1) * rowPitch + rowHeight + shadow),
  };
}

export function SnakeBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  const { treatment, iconSize } = layout;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {layout.routes.map((route, index) => <Connector key={index} route="orthogonal" points={route.points}
      radius={PATH.radius} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {layout.items.map((item, index) => <g key={index}>
      <Badge icon={steps[index].icon} size={treatment.icon} x={item.center - iconSize / 2} y={item.top}
        color={colors[index]} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} />
      <TextLines textLines={item.label} x={item.center} y={item.top + layout.labelOffset} anchor="middle" />
      <TitleBlock titleBlock={item.caption} x={treatment.centered ? item.center : item.left} y={item.top + layout.captionOffset}
        anchor={treatment.centered ? "middle" : "start"} />
    </g>)}
  </StyleCard>;
}
