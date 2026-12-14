import React from "react";
import { BADGE_SIZES, Badge, Pill, StyleCard, TitleBlock, anyBoxesOverlap, evenAngles, evenCeil, itemColors, measurePill, placeRadialLabel, pointOnCircle, radialBounds, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

// Equal arrow bands encode recurrence; label cards grow independently of stage meaning.
const BAND = Object.freeze({ gap: 10, tip: 18, minOuterRadius: 144, step: 4 });
const LABEL = Object.freeze({ minWidth: 168, width: 208, wordCap: 340 });
const DEGREES = 180 / Math.PI;

const point = (cx, cy, radius, angle) => pointOnCircle({ cx, cy, radius, angle }).join(" ");

// A ring segment from start to end whose end is a point reaching tip degrees further along the middle of the band and
// whose start is notched by the same amount, so consecutive segments read as arrows chasing each other.
function arrowSegmentPath({ cx, cy, inner, outer, start, end, tip }) {
  const middle = (inner + outer) / 2;
  const large = end - start > 180 ? 1 : 0;
  return `M${point(cx, cy, outer, start)}A${outer} ${outer} 0 ${large} 1 ${point(cx, cy, outer, end)}`
    + `L${point(cx, cy, middle, end + tip)}L${point(cx, cy, inner, end)}`
    + `A${inner} ${inner} 0 ${large} 0 ${point(cx, cy, inner, start)}L${point(cx, cy, middle, start + tip)}Z`;
}


function arrange(count, outer, cx, cy, width, height, gap) {
  const angles = evenAngles(count);
  const discs = [{ x: cx, y: cy, radius: outer + gap }];
  const labels = angles.map((angle) => {
    const middle = angle + 180 / count;
    const [x, y] = pointOnCircle({ cx, cy, radius: outer, angle: middle });
    return placeRadialLabel({ x, y, angle: middle, offset: gap, width, height, discs });
  });
  return { angles, labels };
}

export function layoutDonut(stages, center, measureText, options) {
  const treatment = styleGeometry(options);
  const blocks = stages.map((stage) => wrapTitleBlock(stage, { maxWidth: LABEL.width, wordCap: LABEL.wordCap * treatment.textScale, measureText, style: styleText(options) }));
  const shadow = cardShadowReach(options);
  const cardWidth = evenCeil(Math.max(LABEL.minWidth, ...blocks.map((block) => block.width)) + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil(Math.max(...blocks.map((block) => block.height)) + treatment.padding * 2 + shadow);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const thickness = iconSize + treatment.padding;
  const centerPill = center !== undefined ? measurePill(center, { measureText }) : null;
  const innerMinimum = centerPill ? Math.hypot(centerPill.width / 2, centerPill.height / 2) + treatment.padding : treatment.padding * 2;
  let outer = evenCeil(Math.max(BAND.minOuterRadius, innerMinimum + thickness));
  while (anyBoxesOverlap(arrange(stages.length, outer, 0, 0, cardWidth, cardHeight, treatment.gap).labels, treatment.gap)) outer += BAND.step;
  const bounds = radialBounds(arrange(stages.length, outer, 0, 0, cardWidth, cardHeight, treatment.gap).labels, [{ x: 0, y: 0, radius: outer }]);
  const cx = Math.ceil(-bounds.left), cy = Math.ceil(-bounds.top);
  const middle = outer - thickness / 2;
  return {
    width: Math.ceil(bounds.right + cx), height: Math.ceil(bounds.bottom + cy),
    cx, cy, outer, inner: outer - thickness, middle, cardWidth, cardHeight, iconSize, treatment, shadow,
    gap: (BAND.gap / middle) * DEGREES, tip: (BAND.tip / middle) * DEGREES,
    blocks, centerPill, ...arrange(stages.length, outer, cx, cy, cardWidth, cardHeight, treatment.gap),
  };
}

export function DonutBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  const { cx, cy, outer, inner, middle, gap, tip, angles, labels, blocks, centerPill, treatment, iconSize } = layout;
  const span = 360 / stages.length;
  return <g>
    {angles.map((angle, index) => <path key={index} d={arrowSegmentPath({ cx, cy, inner, outer, start: angle + (gap - tip) / 2, end: angle + span - (gap + tip) / 2, tip })} fill={theme.colors.edge} />)}
    {angles.map((angle, index) => {
      const [x, y] = pointOnCircle({ cx, cy, radius: middle, angle: angle + span / 2 });
      const label = labels[index];
      const faceWidth = layout.cardWidth - layout.shadow;
      return <g key={index}>
        <Badge icon={stages[index].icon} size={treatment.icon} x={roundCoordinate(x - iconSize / 2)} y={roundCoordinate(y - iconSize / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
        <StyleCard x={label.left} y={label.top} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={treatment}>
          <TitleBlock titleBlock={blocks[index]} x={treatment.centered ? label.left + faceWidth / 2 : label.left + treatment.padding} y={roundCoordinate(label.top + (layout.cardHeight - layout.shadow - blocks[index].height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
        </StyleCard>
      </g>;
    })}
    {centerPill && <Pill pill={centerPill} variant="tint" x={roundCoordinate(cx - centerPill.width / 2)} y={roundCoordinate(cy - centerPill.height / 2)} color={theme.colors.muted} />}
  </g>;
}
