import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Pill, StyleCard, TitleBlock, anyBoxesOverlap, evenAngles, evenCeil, itemColors,
  measurePill, placeRadialLabel, pointOnCircle, radialBounds, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

// Labels remain outside the node ring; equal spacing expresses recurrence rather than time.
const LABEL = Object.freeze({ minWidth: 160, width: 208, wordCap: 340 });
// Arrow tips clear every badge shape, with enough exposed arc to show direction.
const RING = Object.freeze({ minRadius: 104, step: 4, arrowGap: 8, minArc: 36 });
const DEGREES = 180 / Math.PI;

function arrange(count, radius, cx, cy, width, height, extent, gap) {
  const nodes = evenAngles(count).map((angle) => {
    const [x, y] = pointOnCircle({ cx, cy, radius, angle });
    return { angle, x, y };
  });
  const discs = [{ x: cx, y: cy, radius: radius + gap }, ...nodes.map(({ x, y }) => ({ x, y, radius: extent + gap }))];
  const labels = nodes.map((node) => placeRadialLabel({ x: node.x, y: node.y, angle: node.angle, offset: extent + gap, width, height, discs }));
  return { nodes, labels };
}

export function layoutRing(stages, center, measureText, options) {
  const treatment = styleGeometry(options);
  const blocks = stages.map((stage) => wrapTitleBlock(stage, { maxWidth: LABEL.width, wordCap: LABEL.wordCap * treatment.textScale, measureText, style: styleText(options) }));
  const shadow = cardShadowReach(options);
  const cardWidth = evenCeil(Math.max(LABEL.minWidth, ...blocks.map((block) => block.width)) + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil(Math.max(...blocks.map((block) => block.height)) + treatment.padding * 2 + shadow);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const extent = iconSize / Math.SQRT2;
  const centerPill = center !== undefined ? measurePill(center, { measureText }) : null;
  const centerRadius = centerPill ? Math.hypot(centerPill.width / 2, centerPill.height / 2) + treatment.padding + extent : 0;
  let radius = evenCeil(Math.max(RING.minRadius, centerRadius, stages.length * (RING.minArc + 2 * (extent + RING.arrowGap)) / (2 * Math.PI)));
  const arcGap = (r) => 2 * Math.asin((extent + RING.arrowGap) / (2 * r));
  while (radius * (2 * Math.PI / stages.length - 2 * arcGap(radius)) < RING.minArc || anyBoxesOverlap(arrange(stages.length, radius, 0, 0, cardWidth, cardHeight, extent, treatment.gap).labels, treatment.gap)) radius += RING.step;
  const bounds = radialBounds(arrange(stages.length, radius, 0, 0, cardWidth, cardHeight, extent, treatment.gap).labels, [{ x: 0, y: 0, radius: radius + extent }]);
  const cx = Math.ceil(-bounds.left), cy = Math.ceil(-bounds.top);
  return {
    width: Math.ceil(bounds.right + cx), height: Math.ceil(bounds.bottom + cy), cx, cy, radius,
    cardWidth, cardHeight, iconSize, extent, treatment, shadow, gap: arcGap(radius) * DEGREES,
    blocks, centerPill, ...arrange(stages.length, radius, cx, cy, cardWidth, cardHeight, extent, treatment.gap),
  };
}

export function RingBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  const { cx, cy, radius, gap, nodes, labels, blocks, centerPill, treatment, iconSize } = layout;
  return <g>
    {nodes.map((node, index) => <Connector key={index} route="arc" arc={{ cx, cy, radius, start: node.angle + gap, end: (nodes[index + 1]?.angle ?? nodes[0].angle + 360) - gap }} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {nodes.map((node, index) => {
      const label = labels[index];
      const faceWidth = layout.cardWidth - layout.shadow;
      return <g key={index}>
        <Badge icon={stages[index].icon} size={treatment.icon} x={roundCoordinate(node.x - iconSize / 2)} y={roundCoordinate(node.y - iconSize / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
        <StyleCard x={label.left} y={label.top} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={treatment}>
          <TitleBlock titleBlock={blocks[index]} x={treatment.centered ? label.left + faceWidth / 2 : label.left + treatment.padding} y={roundCoordinate(label.top + (layout.cardHeight - layout.shadow - blocks[index].height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
        </StyleCard>
      </g>;
    })}
    {centerPill && <Pill pill={centerPill} variant="tint" x={roundCoordinate(cx - centerPill.width / 2)} y={roundCoordinate(cy - centerPill.height / 2)} color={theme.colors.muted} />}
  </g>;
}
