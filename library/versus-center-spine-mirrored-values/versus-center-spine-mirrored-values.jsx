import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, evenCeil, itemColors,
  measureBadgeLabel, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Shared column widths keep the attribute spine at the body's center.
const COLUMN = Object.freeze({ labelMin: 80, labelMax: 132, labelWordCap: 300, valueMin: 150, valueMax: 220, valueWordCap: 380 });

export function layoutMirroredSpine({ sides, attributes }, measureText, options, badgeLabel) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  // Two full-width characters need the larger badge. Keep the compact size for the Latin abbreviation.
  const badge = measureBadgeLabel(badgeLabel, { size: badgeLabel === "VS" ? "md" : "lg", measureText });
  const badgeSize = BADGE_SIZES[badge.size].badgeSize;
  const names = sides.map((side) => wrapLines(side.name, { measureText, style: text.title,
    maxWidth: COLUMN.valueMax - iconSize - gap, wordCap: COLUMN.valueWordCap * textScale }));
  const labels = attributes.map((attribute) => wrapLines(attribute.name, { measureText, style: text.title,
    maxWidth: COLUMN.labelMax * textScale, wordCap: COLUMN.labelWordCap * textScale }));
  const values = attributes.map((attribute) => attribute.values.map((value) => wrapLines(value, {
    measureText, style: text.description, maxWidth: COLUMN.valueMax, wordCap: COLUMN.valueWordCap,
  })));
  const chipWidth = evenCeil(Math.max(COLUMN.labelMin, ...labels.map((block) => block.width)) + padding * 2);
  const cellWidth = evenCeil(Math.max(COLUMN.valueMin, ...values.flat().map((block) => block.width),
    ...names.map((block) => block.width + iconSize + gap)) + padding * 2);
  const rightX = cellWidth + gap * 2 + chipWidth;
  const width = rightX + cellWidth;
  const spineX = width / 2;
  const headerHeight = evenCeil(Math.max(iconSize, badgeSize, ...names.map((block) => block.height)) + padding * 2);
  const chipHeight = evenCeil(Math.max(...labels.map((block) => block.height)) + padding * 2);
  const rowHeight = evenCeil(Math.max(chipHeight, ...values.flat().map((block) => block.height + padding * 2)));
  const rowsTop = headerHeight + gap;
  return {
    width, height: rowsTop + attributes.length * rowHeight + (attributes.length - 1) * gap,
    treatment, chipWidth, chipHeight, cellWidth, rightX, spineX, headerHeight, rowHeight, iconSize, badgeSize,
    badge,
    names,
    rows: attributes.map((_, index) => ({
      top: rowsTop + index * (rowHeight + gap),
      center: rowsTop + index * (rowHeight + gap) + rowHeight / 2,
      label: labels[index], values: values[index],
    })),
  };
}

function Header({ side, index, layout, color }) {
  const { treatment, cellWidth, headerHeight, iconSize } = layout;
  const { padding, gap, centered } = treatment;
  const name = layout.names[index];
  const x = index ? layout.rightX : 0;
  const contentWidth = name.width + gap + iconSize;
  const contentX = centered ? x + (cellWidth - contentWidth) / 2 : index ? x + padding : x + cellWidth - padding - contentWidth;
  const iconX = index ? contentX : contentX + name.width + gap;
  const textX = index ? contentX + iconSize + gap : contentX;
  return <StyleCard x={x} y={0} width={cellWidth} height={headerHeight} color={color} treatment={treatment}>
    <Badge icon={side.icon} size={treatment.icon} x={iconX} y={(headerHeight - iconSize) / 2}
      radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={name} x={textX} y={(headerHeight - name.height) / 2} />
  </StyleCard>;
}

function Row({ row, layout, accents }) {
  const { treatment, cellWidth, rightX, spineX, chipWidth, chipHeight } = layout;
  return <g>
    {row.values.map((block, index) => {
      const x = index ? rightX : 0;
      return <StyleCard key={index} x={x} y={row.top} width={cellWidth} height={layout.rowHeight} color={accents[index]} treatment={treatment}>
        <TextLines textLines={block} x={index ? x + treatment.padding : cellWidth - treatment.padding}
          y={row.center - block.height / 2} anchor={index ? "start" : "end"} />
      </StyleCard>;
    })}
    <Surface x={spineX - chipWidth / 2} y={row.center - chipHeight / 2} width={chipWidth} height={chipHeight} />
    <TextLines textLines={row.label} x={spineX} y={row.center - row.label.height / 2} anchor="middle" />
  </g>;
}

export function MirroredSpineBody({ sides, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(2, { ...options, palette: options.palette || theme.colors.palette });
  const { spineX, headerHeight, rows, badgeSize, chipHeight, treatment } = layout;
  return <g>
    {rows.map((row, index) => <Connector key={index} x1={spineX} x2={spineX}
      y1={index ? rows[index - 1].center + chipHeight / 2 : (headerHeight + badgeSize) / 2}
      y2={row.center - chipHeight / 2} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {sides.map((side, index) => <Header key={index} side={side} index={index} layout={layout} color={accents[index]} />)}
    <Badge label={layout.badge} size={layout.badge.size} x={spineX - badgeSize / 2} y={(headerHeight - badgeSize) / 2} />
    {rows.map((row, index) => <Row key={index} row={row} layout={layout} accents={accents} />)}
  </g>;
}
