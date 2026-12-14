import React from "react";
import { BADGE_SIZES, Badge, Connector, StyleCard, TextLines, TitleBlock, anyBoxesOverlap, evenAngles, evenCeil, itemColors, placeRadialLabel, pointOnCircle, radialBounds, roundCoordinate, styleGeometry, styleText, useTheme, withTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

// The hub encloses the measured icon and outcome; radial spokes leave its circular edge.
const HUB = Object.freeze({ maxWidth: 140, wordCap: 320, minRadius: 68 });
// Equal clockwise arrows encode recurrence; gaps and heads remain visible at every driver count.
const ARC = Object.freeze({ baseWidth: 8, gap: 24, spokeLength: 44, step: 4 });
const LABEL = Object.freeze({ minWidth: 140, maxWidth: 184, wordCap: 340 });
const DEGREES = 180 / Math.PI;

function arrange(count, rim, cx, cy, width, height, reach) {
  const span = 360 / count;
  const discs = [{ x: cx, y: cy, radius: rim + reach }];
  return evenAngles(count).map((start) => {
    const middle = start + span / 2;
    const [x, y] = pointOnCircle({ cx, cy, radius: rim, angle: middle });
    return { start, middle, label: placeRadialLabel({ x, y, angle: middle, offset: reach, width, height, discs }) };
  });
}

export function layoutFlywheel(hub, drivers, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const title = wrapLines(hub.title, { style: style.title, maxWidth: HUB.maxWidth, wordCap: HUB.wordCap * treatment.textScale, measureText });
  const hubHeight = iconSize + treatment.gap / 2 + title.height;
  const hubRadius = evenCeil(Math.max(HUB.minRadius, Math.hypot(Math.max(title.width, iconSize) / 2, hubHeight / 2) + treatment.padding));
  const blocks = drivers.map((driver) => wrapTitleBlock(driver, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap * treatment.textScale, measureText, style }));
  const cardWidth = evenCeil(Math.max(LABEL.minWidth, ...blocks.map((block) => block.width)) + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil(Math.max(...blocks.map((block) => block.height)) + treatment.padding * 2 + shadow);
  const arcWidth = ARC.baseWidth + treatment.lineWidth * 2;
  const head = { length: arcWidth * 2, halfWidth: arcWidth * 1.25 };
  const reach = head.halfWidth + treatment.gap;
  let rim = hubRadius + shadow * 2 + ARC.spokeLength + arcWidth / 2;
  while (anyBoxesOverlap(arrange(drivers.length, rim, 0, 0, cardWidth, cardHeight, reach).map((arc) => arc.label), treatment.gap)) rim += ARC.step;
  const bounds = radialBounds(arrange(drivers.length, rim, 0, 0, cardWidth, cardHeight, reach).map((arc) => arc.label), [{ x: 0, y: 0, radius: rim + head.halfWidth }]);
  const cx = Math.ceil(-bounds.left), cy = Math.ceil(-bounds.top);
  return { width: Math.ceil(bounds.right + cx), height: Math.ceil(bounds.bottom + cy), cx, cy, rim, span: 360 / drivers.length, gap: ARC.gap / rim * DEGREES, hub: { title, height: hubHeight, radius: hubRadius }, blocks, cardWidth, cardHeight, iconSize, shadow, treatment, arcWidth, head, arcs: arrange(drivers.length, rim, cx, cy, cardWidth, cardHeight, reach) };
}

function Hub({ hub, layout, color }) {
  const theme = useTheme();
  const { cx, cy, iconSize, treatment, shadow } = layout;
  const { radius, title, height } = layout.hub;
  const top = roundCoordinate(cy - height / 2);
  const textLeft = cx - title.width / 2;
  return withTheme({ ...theme, radius, colors: { ...theme.colors, surface: theme.colors.edge } }, <StyleCard x={cx - radius} y={cy - radius} width={radius * 2 + shadow} height={radius * 2 + shadow} color={color} treatment={treatment}>
    {withTheme(theme, <Badge icon={hub.icon} size={treatment.icon} x={cx - iconSize / 2} y={top} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />)}
    <TextLines textLines={title} x={treatment.centered ? cx : textLeft} y={roundCoordinate(top + iconSize + treatment.gap / 2)} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>);
}

export function FlywheelBody({ hub, drivers, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(drivers.length, { ...options, palette: options.palette || theme.colors.palette });
  const { cx, cy, rim, span, gap, arcs, blocks, treatment, shadow } = layout;
  const spokeStart = layout.hub.radius + shadow * 2 + treatment.gap / 2;
  const spokeEnd = rim - layout.arcWidth / 2 - treatment.gap / 2;
  return <g>
    {arcs.map((arc, index) => {
      const [x1, y1] = pointOnCircle({ cx, cy, radius: spokeStart, angle: arc.middle });
      const [x2, y2] = pointOnCircle({ cx, cy, radius: spokeEnd, angle: arc.middle });
      return <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={treatment.lineWidth} dash={treatment.dash} />;
    })}
    <Hub hub={hub} layout={layout} color={options.accent || theme.colors.accent} />
    {arcs.map((arc, index) => <g key={index}>
      <Connector route="arc" arc={{ cx, cy, radius: rim, start: arc.start + gap / 2, end: arc.start + span - gap / 2 }} color={colors[index]} lineWidth={layout.arcWidth} cap="round" head={layout.head} />
      <StyleCard x={arc.label.left} y={arc.label.top} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={treatment}>
        <TitleBlock titleBlock={blocks[index]} x={treatment.centered ? arc.label.left + (layout.cardWidth - shadow) / 2 : arc.label.left + treatment.padding} y={roundCoordinate(arc.label.top + (layout.cardHeight - shadow - blocks[index].height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>
    </g>)}
  </g>;
}
