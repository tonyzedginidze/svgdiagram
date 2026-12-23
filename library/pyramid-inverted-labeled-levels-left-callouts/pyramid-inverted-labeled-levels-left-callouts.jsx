import React from "react";
import { Connector, Pill, StyleShape, TextLines, evenCeil, itemColors, measurePill, roundCoordinate, trapezoidPoints, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

const PYRAMID = Object.freeze({ slope: 0.42, minHeight: 64, titleWidth: 220, descriptionWidth: 280, wordCap: 440, leaderLength: 40, leaderGap: 8 });

export function layoutInvertedPyramid(levels, measureText, options, label) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const radius = { square: 2, rounded: 10, soft: 20 }[options.cardShape];
  const shadow = cardShadowReach(options);
  const labels = levels.map(level => wrapLines(level.title, { style: style.title, maxWidth: PYRAMID.titleWidth, wordCap: PYRAMID.wordCap * treatment.textScale, measureText }));
  const descriptions = levels.map(level => wrapLines(level.description, { style: style.description, maxWidth: PYRAMID.descriptionWidth, wordCap: PYRAMID.wordCap * treatment.textScale, measureText }));
  const levelHeight = evenCeil(Math.max(PYRAMID.minHeight, ...labels.map(label => label.height + treatment.padding * 2 + radius), ...descriptions.map(description => description.height + treatment.padding * 2)));
  const pitch = levelHeight + shadow + treatment.gap;
  const shapeHeight = levels.length * pitch - shadow - treatment.gap;
  const tipHalfWidth = Math.ceil(Math.max(12, ...labels.map((label, index) => label.width / 2 + treatment.padding + radius - PYRAMID.slope * (shapeHeight - index * pitch - (levelHeight + label.height) / 2))));
  const halfWidthAt = y => roundCoordinate(tipHalfWidth + PYRAMID.slope * (shapeHeight - y));
  const textRight = Math.ceil(Math.max(...descriptions.map(description => description.width)));
  const topHalfWidth = halfWidthAt(0);
  const axis = textRight + PYRAMID.leaderGap * 2 + PYRAMID.leaderLength + topHalfWidth;
  const measured = levels.map((level, index) => {
    const top = index * pitch;
    const center = top + levelHeight / 2;
    const label = labels[index], description = descriptions[index];
    return { level, index, label, description, top, bottom: top + levelHeight, center, topHalfWidth: halfWidthAt(top), bottomHalfWidth: halfWidthAt(top + levelHeight), edge: halfWidthAt(center), labelLeft: axis - label.width / 2, labelTop: center - label.height / 2, descriptionLeft: textRight - description.width, descriptionTop: center - description.height / 2, leaderStart: textRight + PYRAMID.leaderGap, leaderEnd: axis - halfWidthAt(center) - PYRAMID.leaderGap };
  });
  const note = measurePill(label("Schematic shape"), { measureText });
  const noteTop = shapeHeight + shadow + treatment.gap;
  return { width: Math.max(axis + topHalfWidth + shadow, note.width), height: noteTop + note.height, axis, textRight, levels: measured, note, noteTop, treatment, shadow, radius, levelHeight, shapeHeight, slope: PYRAMID.slope };
}

function Level({ level, layout, color }) {
  const { axis, treatment } = layout;
  return <g>
    <StyleShape points={trapezoidPoints({ axis, ...level })} color={color} treatment={treatment}>
      <TextLines textLines={level.label} x={treatment.centered ? axis : level.labelLeft} y={level.labelTop} anchor={treatment.centered ? "middle" : "start"} />
    </StyleShape>
    <Connector x1={level.leaderStart} y1={level.center} x2={level.leaderEnd} y2={level.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <TextLines textLines={level.description} x={layout.textRight} y={level.descriptionTop} anchor="end" />
  </g>;
}
export function InvertedPyramidBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.levels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.levels.map(level => <Level key={level.index} level={level} layout={layout} color={colors[level.index]} />)}
    <Pill variant="tint" pill={layout.note} x={0} y={layout.noteTop} color={theme.colors.muted} />
  </g>;
}
