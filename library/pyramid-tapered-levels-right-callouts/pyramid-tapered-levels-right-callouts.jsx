import React from "react";
import { Connector, Pill, StyleCard, StyleShape, TextLines, evenCeil, itemColors, measurePill, trapezoidPoints, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

const PYRAMID = Object.freeze({ taper: 96, minTopHalfWidth: 12, labelWidth: 220, wordCap: 420, minHeight: 64 });
const CALLOUT = Object.freeze({ width: 260, wordCap: 460, leaderGap: 44, edgeGap: 8 });

export function layoutPyramid(levels, measureText, options, label) {
  const treatment = styleGeometry(options), style = styleText(options);
  const rows = [...levels].reverse();
  const labels = rows.map(level => wrapLines(level.title, { style: style.title, maxWidth: PYRAMID.labelWidth * treatment.textScale, wordCap: PYRAMID.wordCap * treatment.textScale, measureText }));
  const descriptions = rows.map(level => wrapLines(level.description, { style: style.description, maxWidth: CALLOUT.width, wordCap: CALLOUT.wordCap, measureText }));
  const shadow = cardShadowReach(options);
  const corner = { square: 2, rounded: 10, soft: 20 }[options.cardShape];
  const padding = Math.max(treatment.padding, corner);
  const bandHeight = evenCeil(Math.max(PYRAMID.minHeight, ...labels.map(label => label.height + padding * 2), ...descriptions.map(block => block.height + treatment.padding * 2)));
  const pitch = bandHeight + treatment.gap + shadow;
  const pyramidHeight = rows.length * pitch - treatment.gap - shadow;
  const slope = PYRAMID.taper / pyramidHeight;
  const topHalfWidth = Math.ceil(Math.max(PYRAMID.minTopHalfWidth, ...labels.map((label, index) => label.width / 2 + padding * Math.hypot(1, slope) - slope * (index * pitch + (bandHeight - label.height) / 2))));
  const halfWidthAt = y => topHalfWidth + slope * y;
  const axis = Math.ceil(halfWidthAt(pyramidHeight));
  const cardX = axis * 2 + shadow + CALLOUT.leaderGap;
  const cardWidth = evenCeil(Math.max(...descriptions.map(block => block.width)) + treatment.padding * 2);
  const note = measurePill(label("Schematic shape"), { measureText });
  const noteTop = pyramidHeight + shadow + treatment.gap;
  return { width: evenCeil(Math.max(cardX + cardWidth + shadow, note.width)), height: evenCeil(noteTop + note.height), axis, topHalfWidth, slope, pyramidHeight, padding, bandHeight, pitch, cardX, cardWidth, shadow, note, noteTop, treatment, levels: rows.map((row, index) => {
    const top = index * pitch, bottom = top + bandHeight;
    return { title: row.title, top, bottom, center: (top + bottom) / 2, topHalfWidth: halfWidthAt(top), bottomHalfWidth: halfWidthAt(bottom), edge: axis + halfWidthAt((top + bottom) / 2), label: labels[index], description: descriptions[index] };
  }) };
}

function Level({ level, layout, color }) {
  const { axis, treatment, shadow, cardX, cardWidth, bandHeight } = layout;
  const textX = treatment.centered ? axis : axis - level.label.width / 2;
  return <g>
    <StyleShape points={trapezoidPoints({ axis, ...level })} color={color} treatment={treatment}>
      <TextLines textLines={level.label} x={textX} y={level.center - level.label.height / 2} anchor={treatment.centered ? "middle" : "start"} />
    </StyleShape>
    <Connector x1={level.edge + shadow + CALLOUT.edgeGap} y1={level.center} x2={cardX - CALLOUT.edgeGap} y2={level.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <StyleCard x={cardX} y={level.top} width={cardWidth} height={bandHeight} color={color} treatment={treatment}>
      <TextLines textLines={level.description} x={treatment.centered ? cardX + cardWidth / 2 : cardX + treatment.padding} y={level.center - level.description.height / 2} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>
  </g>;
}

export function PyramidBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.levels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.levels.map((level, index) => <Level key={index} level={level} layout={layout} color={colors[index]} />)}
    <Pill pill={layout.note} x={0} y={layout.noteTop} color={theme.colors.muted} variant="tint" />
  </g>;
}
