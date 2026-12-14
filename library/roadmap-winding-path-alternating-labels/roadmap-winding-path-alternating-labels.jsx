import React from "react";
import {
  Connector, Marker, StyleCard, TextLines, TitleBlock, TYPE_SCALE, accentPaint,
  evenCeil, itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

export function layoutWindingPath(milestones, measureText, options) {
  const treatment = styleGeometry(options);
  const wordCap = 360 * treatment.textScale;
  const wrap = (maxWidth) => milestones.map((milestone) => wrapTitleBlock(milestone, { maxWidth, wordCap, measureText, style: styleText(options) }));
  const datesAt = (maxWidth) => milestones.map((milestone) => milestone.date ? wrapLines(milestone.date, { style: TYPE_SCALE.bodyStrong, maxWidth, wordCap, measureText }) : null);
  const labelWidth = evenCeil(Math.max(140, ...wrap(196 * treatment.textScale).map((block) => block.width), ...datesAt(196 * treatment.textScale).map((date) => date?.width ?? 0)));
  const blocks = wrap(labelWidth);
  const dates = datesAt(labelWidth);
  const extent = markerExtent(options.markerSize, options.markerKind);
  const roadWidth = 10 + treatment.lineWidth * 2;
  const pitch = evenCeil(Math.max(112, (labelWidth + treatment.gap) / 2));
  const labelHeight = (index) => blocks[index].height + (dates[index] ? dates[index].height + 6 : 0);
  const sideHeight = (upper) => Math.max(...milestones.map((_, index) => (index % 2 === 0) === upper ? labelHeight(index) : 0));
  const upperLevel = treatment.padding + sideHeight(true) + treatment.gap + extent;
  const lowerLevel = upperLevel + 72 + treatment.spacing * 12;
  const items = milestones.map((_, index) => {
    const upper = index % 2 === 0;
    const x = treatment.padding + labelWidth / 2 + index * pitch;
    const y = upper ? upperLevel : lowerLevel;
    const date = dates[index];
    const near = upper ? y - extent - treatment.gap : y + extent + treatment.gap;
    return {
      x, y, upper, date, block: blocks[index],
      textX: treatment.centered ? x : x - labelWidth / 2,
      dateTop: date ? (upper ? near - date.height : near) : null,
      blockTop: upper ? near - labelHeight(index) : near + (date ? date.height + 6 : 0),
    };
  });
  const middle = (upperLevel + lowerLevel) / 2;
  const start = { x: treatment.padding, y: middle };
  const end = { x: items.at(-1).x + labelWidth / 2, y: middle };
  const points = [start, ...items, end];
  const segments = points.slice(1).map((to, index) => ({
    x1: points[index].x + (index ? extent : 0), y1: points[index].y,
    x2: to.x - (index < items.length ? extent : 0), y2: to.y,
  }));
  const shadow = cardShadowReach(options);
  return {
    treatment, labelWidth, extent, roadWidth, items, segments,
    width: evenCeil(end.x + treatment.padding + shadow),
    height: evenCeil(lowerLevel + extent + treatment.gap + sideHeight(false) + treatment.padding + shadow),
  };
}

export function WindingPathBody({ milestones, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(milestones.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  const anchor = treatment.centered ? "middle" : "start";
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {layout.segments.map((segment, index) => <g key={index}>
      <Connector {...segment} route="curve" lineWidth={layout.roadWidth} color={theme.colors.edge} />
      <Connector {...segment} route="curve" lineWidth={treatment.lineWidth} dash={treatment.dash} color={theme.colors.surface} />
    </g>)}
    {layout.items.map((item, index) => <g key={index}>
      <Marker x={item.x} y={item.y} size={options.markerSize} kind={options.markerKind} color={colors[index]} />
      {item.date && <TextLines textLines={item.date} x={item.textX} y={item.dateTop} anchor={anchor} textColor={accentPaint(colors[index], "outline", theme).text} />}
      <TitleBlock titleBlock={item.block} x={item.textX} y={item.blockTop} anchor={anchor} />
    </g>)}
  </StyleCard>;
}
