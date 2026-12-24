import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  LegendItem,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  legendColumns,
  measureLegendItem,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  scopedId,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// One hundred coplanar equal roofs are individually countable; shallow walls add no encoded amount.
const FIELD = Object.freeze({ columns: 10, cell: 1, pitch: 1.2, height: 4, unitX: 13 });
// The side key aligns exact shares while the separate glyph states the common one-percent unit.
const KEY = Object.freeze({ fieldGap: 28, rowGap: 14, unitGap: 20, glyphGap: 12, maxWidth: 180 });
// Three source-order tones stay distinct without assigning favorable or unfavorable meaning.
const RAMP = Object.freeze({ faintest: 0.52, deepest: 0 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const facesPoints = faces => [faces.top, faces.left, faces.right].flat();

export function layoutWaffleBlocks({ segments }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const unit = { unitX: FIELD.unitX, unitY: FIELD.unitX / Math.sqrt(3), unitZ: 1 };
  const format = amountFormatter(segments.map(segment => segment.count), { suffix: "%" }, localize.language);
  const entries = segments.map(segment => measureLegendItem(
    { label: segment.label, value: format(segment.count) },
    { size: "sm", shape: "square", maxWidth: KEY.maxWidth, wordCap: 280, measureText,
      style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 0 } },
  ));
  const columns = legendColumns(entries);
  const unitText = wrapLines(localize.decimal("= 1%"), { style: textStyle.title, maxWidth: 100, measureText });
  const cells = [];
  segments.forEach((segment, segmentIndex) => {
    for (let index = 0; index < segment.count; index++) {
      const ordinal = cells.length;
      cells.push({
        ordinal, segmentIndex,
        row: Math.floor(ordinal / FIELD.columns), column: ordinal % FIELD.columns,
        at: [(ordinal % FIELD.columns) * FIELD.pitch, Math.floor(ordinal / FIELD.columns) * FIELD.pitch, 0],
        size: [FIELD.cell, FIELD.cell, FIELD.height],
      });
    }
  });
  const order = isometricPaintOrder(cells);
  const prototypeProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const prototypeFootprint = [[0, 0], [FIELD.cell, 0], [FIELD.cell, FIELD.cell], [0, FIELD.cell]];
  const prototype = {
    faces: boxFaces(prototypeProjection, [0, 0, 0], [FIELD.cell, FIELD.cell, FIELD.height]),
    shadow: castShadow(prototypeProjection, prototypeFootprint, 0, FIELD.height),
  };
  const translated = (points, [x, y]) => points.map(([pointX, pointY]) => [pointX + x, pointY + y]);
  const placeField = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...unit });
    return order.map(cell => {
      const translation = project(cell.at);
      return { ...cell, translation,
        faces: Object.fromEntries(Object.entries(prototype.faces).map(([name, points]) => [name, translated(points, translation)])),
        shadow: translated(prototype.shadow, translation) };
    });
  };
  const initial = placeField(0, 0);
  const points = initial.flatMap(cell => [...facesPoints(cell.faces), ...cell.shadow]);
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  const fieldHeight = maxY - minY;
  const legendHeight = entries.reduce((height, entry) => height + entry.height, 0) + (entries.length - 1) * KEY.rowGap;
  const glyphHeight = FIELD.unitX * 2 / Math.sqrt(3) + FIELD.height;
  const keyHeight = legendHeight + KEY.unitGap + Math.max(glyphHeight, unitText.height);
  const bodyHeight = Math.max(fieldHeight, keyHeight);
  const keyX = maxX - minX + KEY.fieldGap + 14;
  const keyTop = 14 + (bodyHeight - keyHeight) / 2;
  let rowY = keyTop;
  const rows = entries.map((entry, index) => {
    const row = { entry, index, x: keyX, y: rowY };
    rowY += entry.height + KEY.rowGap;
    return row;
  });
  const unitY = keyTop + legendHeight + KEY.unitGap;
  const glyphProjection = isometricProjection({ x: keyX + FIELD.unitX,
    y: roundCoordinate(unitY + FIELD.height), ...unit });
  const glyph = boxFaces(glyphProjection, [0, 0, 0], [FIELD.cell, FIELD.cell, FIELD.height]);
  const unitLabel = { text: unitText, x: keyX + FIELD.unitX * 2 + KEY.glyphGap,
    y: roundCoordinate(unitY + (glyphHeight - unitText.height) / 2) };
  const keyWidth = Math.max(columns.width, FIELD.unitX * 2 + KEY.glyphGap + unitText.width);
  return {
    cells: placeField(roundCoordinate(14 - minX), roundCoordinate(14 - minY + (bodyHeight - fieldHeight) / 2)),
    rows, columns, glyph, unitLabel, prototype,
    width: evenCeil(keyX + keyWidth + 14),
    height: evenCeil(bodyHeight + 28),
  };
}

export function WaffleBlocksBody({ layout, options }) {
  const theme = useTheme();
  const colors = rampColors(options.accent ?? theme.colors.accent, layout.rows.length, { ...RAMP, theme }).reverse();
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const prototypeIds = colors.map(color => scopedId("waffle-unit", [color, theme.mode,
    theme.colors.surface, theme.colors.strong, FIELD.unitX, FIELD.height]));
  const shadowId = scopedId("waffle-unit-shadow", [theme.mode, theme.colors.strong, FIELD.unitX, FIELD.height]);
  return <g>
    <defs>
      <g id={shadowId}><SolidShadow kind="cast" points={layout.prototype.shadow} /></g>
      {colors.map((color, index) => <g key={prototypeIds[index]} id={prototypeIds[index]}>
        <StyleSolid faces={layout.prototype.faces} color={color} treatment={treatment} />
      </g>)}
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.cells.map(cell => <use key={`shadow-${cell.ordinal}`} href={`#${shadowId}`}
      transform={`translate(${cell.translation[0]} ${cell.translation[1]})`} />)}
    {layout.cells.map(cell => <use key={cell.ordinal} href={`#${prototypeIds[cell.segmentIndex]}`}
      transform={`translate(${cell.translation[0]} ${cell.translation[1]})`} />)}
    {layout.rows.map(row => <LegendItem key={row.index} legendItem={row.entry}
      x={row.x} y={row.y} columns={layout.columns}
      color={prismFaceFills(colors[row.index], theme).top} swatchBorder />)}
    <StyleSolid faces={layout.glyph} color={theme.colors.rule} treatment={treatment} />
    <TextLines textLines={layout.unitLabel.text} x={layout.unitLabel.x} y={layout.unitLabel.y} />
  </g>;
}
