import React from "react";
import { BADGE_SIZES, Badge, Pill, StyleShape, TitleBlock, evenCeil, itemColors, measureBadgeLabel, measurePill, roundCoordinate, trapezoidPoints, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

const PYRAMID = Object.freeze({ slope: 0.42, minHeight: 64, apexTextWidth: 220, baseTextWidth: 300, wordCap: 440, badgeGap: 8, badgeSize: "md" });

export function layoutNumberedPyramid(levels, measureText, options, label) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const radius = { square: 2, rounded: 10, soft: 20 }[options.cardShape];
  const shadow = cardShadowReach(options);
  const badgeSize = BADGE_SIZES[PYRAMID.badgeSize].badgeSize;
  const rows = levels.map((level, sourceIndex) => ({ level, sourceIndex, number: measureBadgeLabel(String(sourceIndex + 1), { size: PYRAMID.badgeSize, measureText }) })).reverse();
  const blocks = rows.map(({ level }, index) => wrapTitleBlock(level, { maxWidth: PYRAMID.apexTextWidth + (PYRAMID.baseTextWidth - PYRAMID.apexTextWidth) * index / (rows.length - 1), wordCap: PYRAMID.wordCap * treatment.textScale, measureText, style }));
  const levelHeight = evenCeil(Math.max(PYRAMID.minHeight, ...blocks.map(block => block.height + treatment.padding * 2 + radius)));
  const pitch = levelHeight + shadow + treatment.gap;
  const shapeHeight = rows.length * pitch - shadow - treatment.gap;
  const topHalfWidth = Math.ceil(Math.max(12, ...blocks.map((block, index) => block.width / 2 + treatment.padding + radius - PYRAMID.slope * (index * pitch + (levelHeight - block.height) / 2))));
  const halfWidthAt = y => roundCoordinate(topHalfWidth + PYRAMID.slope * y);
  const baseHalfWidth = halfWidthAt(shapeHeight);
  const axis = Math.ceil(Math.max(baseHalfWidth, halfWidthAt(shapeHeight - levelHeight / 2) + PYRAMID.badgeGap + badgeSize));
  const measured = rows.map((row, index) => {
    const top = index * pitch;
    const center = top + levelHeight / 2;
    const block = blocks[index];
    return { ...row, block, top, bottom: top + levelHeight, center, topHalfWidth: halfWidthAt(top), bottomHalfWidth: halfWidthAt(top + levelHeight), edge: halfWidthAt(center), textLeft: axis - block.width / 2, textTop: center - block.height / 2, badgeLeft: axis - halfWidthAt(center) - PYRAMID.badgeGap - badgeSize, badgeTop: center - badgeSize / 2 };
  });
  const note = measurePill(label("Schematic shape"), { measureText });
  const noteTop = shapeHeight + shadow + treatment.gap;
  return { width: Math.max(axis + baseHalfWidth + shadow, note.width), height: noteTop + note.height, axis, levels: measured, note, noteTop, treatment, shadow, radius, badgeSize, levelHeight, shapeHeight, slope: PYRAMID.slope };
}

function Level({ level, layout, color }) {
  const { axis, treatment } = layout;
  return <g>
    <StyleShape points={trapezoidPoints({ axis, ...level })} color={color} treatment={treatment}>
      <TitleBlock titleBlock={level.block} x={treatment.centered ? axis : level.textLeft} y={level.textTop} anchor={treatment.centered ? "middle" : "start"} />
    </StyleShape>
    <Badge label={level.number} size={PYRAMID.badgeSize} radius="full" variant="tint" color={color} x={level.badgeLeft} y={level.badgeTop} />
  </g>;
}
export function NumberedPyramidBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.levels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.levels.map(level => <Level key={level.sourceIndex} level={level} layout={layout} color={colors[level.sourceIndex]} />)}
    <Pill variant="tint" pill={layout.note} x={0} y={layout.noteTop} color={theme.colors.muted} />
  </g>;
}
