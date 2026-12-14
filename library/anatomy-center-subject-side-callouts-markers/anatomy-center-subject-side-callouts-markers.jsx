import React from "react";
import {
  BADGE_SIZES, CALLOUT, Badge, Callout, StyleCard, Surface, TitleBlock, evenCeil, itemColors,
  markerExtent, measureCallout, pointOnCircle, roundCoordinate, stackOffsets, styleCardFill, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

// Labels have their own shared annotation surface; the centered subject stays between its marker columns.
const SUBJECT = Object.freeze({ minTextWidth: 112, maxTextWidth: 192, wordCap: 480 });
const LABEL = Object.freeze({ maxWidth: 208, wordCap: 480, leader: 56 });
// Conceptual part anchors surround the symbol, outside the caption's complete horizontal footprint.
const ANCHOR = Object.freeze({ clearance: 8, angleStep: 20, maxArc: 60 });

function sideAngles(count, left) {
  const arc = Math.min(ANCHOR.maxArc, ANCHOR.angleStep * (count - 1));
  return Array.from({ length: count }, (_, index) => (left ? 270 : 90) + (left ? -1 : 1) * (count === 1 ? 0 : index * arc / (count - 1) - arc / 2));
}

export function layoutAnatomy({ subject, callouts }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize, markerRadius = markerExtent(options.markerSize);
  const subjectText = wrapTitleBlock(subject, { maxWidth: SUBJECT.maxTextWidth, wordCap: SUBJECT.wordCap * treatment.textScale, measureText, style });
  const blocks = callouts.map(callout => measureCallout(callout, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap * treatment.textScale, measureText, style }));
  const split = Math.ceil(blocks.length / 2), groups = [blocks.slice(0, split), blocks.slice(split)];
  const columnWidth = Math.max(...blocks.map(block => block.text.width));
  const offsets = groups.map(group => stackOffsets(group.map(block => block.height), treatment.gap));
  const stackHeights = groups.map((group, index) => offsets[index].at(-1) + group.at(-1).height);
  const halfText = Math.max(SUBJECT.minTextWidth, subjectText.width) / 2;
  const radius = evenCeil((Math.max(halfText, iconSize / 2) + markerRadius + ANCHOR.clearance) / Math.cos(ANCHOR.maxArc * Math.PI / 360));
  const verticalReach = radius * Math.sin(ANCHOR.maxArc * Math.PI / 360) + markerRadius;
  const figureHeight = iconSize + treatment.gap + subjectText.height;
  const panelHeight = evenCeil(Math.max(...stackHeights, figureHeight + treatment.padding * 2, verticalReach * 2 + treatment.gap + subjectText.height + treatment.padding * 2) + shadow);
  const panelWidth = evenCeil(radius * 2 + markerRadius * 2 + treatment.padding * 2 + shadow);
  const panelX = treatment.padding + columnWidth + CALLOUT.gap + LABEL.leader;
  const centerX = panelX + (panelWidth - shadow) / 2;
  const figureTop = treatment.padding + (panelHeight - shadow - figureHeight) / 2;
  const centerY = figureTop + iconSize / 2;
  const leftEdge = treatment.padding + columnWidth + CALLOUT.gap;
  const rightEdge = panelX + panelWidth + LABEL.leader;
  const placed = groups.flatMap((group, side) => {
    const left = side === 0, angles = sideAngles(group.length, left);
    const top = treatment.padding + (panelHeight - shadow - stackHeights[side]) / 2;
    return group.map((block, index) => {
      const [markerX, markerY] = pointOnCircle({ cx: centerX, cy: centerY, radius, angle: angles[index] });
      return { index: left ? index : split + index, left, block, x: left ? leftEdge : rightEdge, top: roundCoordinate(top + offsets[side][index]), markerX, markerY };
    });
  });
  return { width: rightEdge + CALLOUT.gap + columnWidth + treatment.padding, height: panelHeight + treatment.padding * 2, panelX, panelTop: treatment.padding, panelWidth, panelHeight, centerX, centerY, subjectText, subjectTextTop: figureTop + iconSize + treatment.gap, iconSize, markerRadius, radius, callouts: placed, treatment, shadow };
}

export function AnatomyBody({ subject, layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const colors = itemColors(layout.callouts.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment, iconSize } = layout;
  const marker = { size: options.markerSize, backdrop: styleCardFill(accent, theme, treatment.options) };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleCard x={layout.panelX} y={layout.panelTop} width={layout.panelWidth} height={layout.panelHeight} color={accent} treatment={treatment}>
      <Badge icon={subject.icon} size={treatment.icon} x={layout.centerX - iconSize / 2} y={layout.centerY - iconSize / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={accent} />
      <TitleBlock titleBlock={layout.subjectText} x={layout.centerX} y={layout.subjectTextTop} anchor="middle" />
    </StyleCard>
    {layout.callouts.map(placed => <Callout key={placed.index} callout={placed.block} x={placed.x} y={placed.top} side={placed.left ? "left" : "right"} anchorX={placed.markerX} anchorY={placed.markerY} route="curve" marker={marker} color={colors[placed.index]} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
  </g>;
}
