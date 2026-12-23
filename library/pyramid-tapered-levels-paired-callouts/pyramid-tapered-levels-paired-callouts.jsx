import React from "react";
import {
  Connector, Pill, StyleCard, StyleShape, TextLines, cardShadowReach, evenCeil, itemColors,
  measurePill, roundCoordinate, styleGeometry, styleText, trapezoidPoints, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const PYRAMID = Object.freeze({ taper: 64, labelWidth: 168, wordCap: 380, minHeight: 64 });
const CALLOUT = Object.freeze({ width: 220, wordCap: 420, minWidth: 96, leaderGap: 40, clearance: 6 });

export function layoutPairedPyramid({ sides, levels }, measureText, options, label) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const headers = sides.map(side => measurePill(side.name, { measureText }));
  const rows = levels.map((level, sourceIndex) => ({
    sourceIndex,
    title: wrapLines(level.title, { style: style.title, maxWidth: PYRAMID.labelWidth * treatment.textScale, wordCap: PYRAMID.wordCap * treatment.textScale, measureText }),
    values: level.values.map(value => wrapLines(value, { style: style.description, maxWidth: CALLOUT.width * treatment.textScale, wordCap: CALLOUT.wordCap * treatment.textScale, measureText })),
  })).reverse();
  const cardWidth = evenCeil(Math.max(CALLOUT.minWidth, ...headers.map(header => header.width), ...rows.flatMap(row => row.values.map(value => value.width + 2 * treatment.padding))));
  const bandHeight = evenCeil(Math.max(PYRAMID.minHeight, ...rows.flatMap(row => [row.title, ...row.values].map(block => block.height + 2 * treatment.padding))));
  const pitch = bandHeight + treatment.gap + shadow;
  const shapeHeight = rows.length * pitch - treatment.gap - shadow;
  const headerHeight = Math.max(...headers.map(header => header.height));
  const shapeTop = headerHeight + treatment.gap;
  const corner = { square: 2, rounded: 10, soft: 20 }[options.cardShape];
  const topHalfWidth = evenCeil(Math.max(...rows.map(row => row.title.width / 2)) + treatment.padding + corner);
  const baseHalfWidth = topHalfWidth + PYRAMID.taper;
  const axis = cardWidth + shadow + CALLOUT.leaderGap + baseHalfWidth;
  const rightX = axis + baseHalfWidth + shadow + CALLOUT.leaderGap;
  const halfWidthAt = y => roundCoordinate(topHalfWidth + PYRAMID.taper * y / shapeHeight);
  const positioned = rows.map((row, index) => {
    const y = index * pitch, top = shapeTop + y, bottom = top + bandHeight, center = top + bandHeight / 2;
    const halfWidth = halfWidthAt(y + bandHeight / 2);
    return {
      ...row, top, bottom, center, topHalfWidth: halfWidthAt(y), bottomHalfWidth: halfWidthAt(y + bandHeight),
      leaders: [
        { x1: cardWidth + shadow + CALLOUT.clearance, x2: axis - halfWidth - CALLOUT.clearance },
        { x1: axis + halfWidth + shadow + CALLOUT.clearance, x2: rightX - CALLOUT.clearance },
      ],
    };
  });
  const note = measurePill(label("Schematic shape"), { measureText });
  const noteTop = shapeTop + shapeHeight + shadow + treatment.gap;
  return {
    width: evenCeil(rightX + cardWidth + shadow), height: evenCeil(noteTop + note.height),
    headers, headerHeight, cardWidth, bandHeight, shapeTop, shapeHeight, axis, rightX, shadow, treatment,
    levels: positioned, note, noteTop,
  };
}

function PairedLevel({ level, layout, color }) {
  const { treatment, axis, rightX, cardWidth, bandHeight } = layout;
  const anchor = treatment.centered ? "middle" : "start";
  return <g>
    {level.leaders.map((leader, index) => <Connector key={index} {...leader} y1={level.center} y2={level.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    <StyleShape points={trapezoidPoints({ axis, ...level })} color={color} treatment={treatment}>
      <TextLines textLines={level.title} x={treatment.centered ? axis : axis - level.title.width / 2} y={level.center - level.title.height / 2} anchor={anchor} />
    </StyleShape>
    {level.values.map((value, side) => {
      const x = side === 0 ? 0 : rightX;
      return <StyleCard key={side} x={x} y={level.top} width={cardWidth + layout.shadow} height={bandHeight + layout.shadow} color={color} treatment={treatment}>
        <TextLines textLines={value} x={x + (treatment.centered ? cardWidth / 2 : treatment.padding)} y={level.center - value.height / 2} anchor={anchor} />
      </StyleCard>;
    })}
  </g>;
}

export function PairedPyramidBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.levels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.headers.map((header, side) => <Pill key={side} pill={header} x={(side === 0 ? 0 : layout.rightX) + (layout.cardWidth - header.width) / 2} y={(layout.headerHeight - header.height) / 2} color={theme.colors.muted} variant="tint" />)}
    {layout.levels.map(level => <PairedLevel key={level.sourceIndex} level={level} layout={layout} color={colors[level.sourceIndex]} />)}
    <Pill pill={layout.note} x={layout.axis - layout.note.width / 2} y={layout.noteTop} color={theme.colors.muted} variant="tint" />
  </g>;
}
