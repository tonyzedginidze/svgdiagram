import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, isometricPaintOrder,
  isometricProjection, rampColors, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across the floor; a unit of height spans as many page px as a floor edge, so cubes are cubes.
const CELL = Object.freeze({ unitX: 16 });
const UNIT_Z = (CELL.unitX * 2) / Math.sqrt(3);
// Each cube is inset this much of its cell on every side; levels float gap cube heights apart.
const CUBE = Object.freeze({ inset: 0.06 });
const LEVEL = Object.freeze({ gap: 1.5 });
// The base's floor shadows: contact spread in cells around its footprint.
const SHADOW = Object.freeze({ contact: 0.1 });
// Level colors run from the accent at the top to this much of the way toward the surface at the base.
const RAMP = Object.freeze({ faintest: 0.6 });
// Label text wraps at width px (wordCap for one long word); rows keep spread px apart and sit reach px right of the
// widest level; the ratio, count and text columns sit columnGap apart, leaders stop leaderGap short of the first and
// start in a dot.
const LABEL = Object.freeze({ width: 270, wordCap: 320, spread: 10, reach: 28, columnGap: 14, leaderGap: 8, lineGap: 2, headerGap: 6, dot: 3 });
// The key sits gap px below the pyramid, its swatch cubeGap before its text and entries itemGap apart.
const KEY = Object.freeze({ gap: 18, cubeGap: 8, itemGap: 22 });

const CUBE_EDGE = 1 - CUBE.inset * 2;

// A level's cubes as a near-square grid, columns along u and rows along v: the front rows fill first and the
// unfilled slots are left at the back corner, so the visible front edges show the full grid.
function levelGrid(cubes) {
  const columns = Math.ceil(Math.sqrt(cubes)), rows = Math.ceil(cubes / columns);
  const slots = [];
  for (let row = rows - 1; row >= 0; row--) for (let column = columns - 1; column >= 0; column--) slots.push([column, row]);
  return { columns, rows, cells: slots.slice(0, cubes) };
}

function buildPyramid({ markValue, levels }) {
  const lastLevel = levels.length - 1;
  return levels.map((level, index) => {
    const grid = levelGrid(level.count / markValue), z = (lastLevel - index) * (1 + LEVEL.gap);
    const u0 = -grid.columns / 2, v0 = -grid.rows / 2;
    return {
      index, z, grid, footprint: [[u0, v0], [-u0, v0], [-u0, -v0], [u0, -v0]],
      boxes: grid.cells.map(([column, row]) => ({ level: index, at: [u0 + column + CUBE.inset, v0 + row + CUBE.inset, z], size: [CUBE_EDGE, CUBE_EDGE, CUBE_EDGE] })),
      anchor: [-u0 - CUBE.inset, v0 + CUBE.inset, z + CUBE_EDGE / 2],
    };
  });
}

const projectionAt = (x, y) => isometricProjection({ x, y, unitX: CELL.unitX, unitZ: UNIT_Z });
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function projectPyramid(pyramid, project) {
  const base = pyramid.at(-1);
  const shadows = { cast: castShadow(project, base.footprint, 0, CUBE_EDGE), contact: contactShadow(project, base.footprint, 0, SHADOW.contact) };
  const cubes = isometricPaintOrder(pyramid.flatMap((level) => level.boxes)).map((box) => ({ level: box.level, at: project(box.at), faces: boxFaces(project, box.at, box.size) }));
  const extent = extentOf([...cubes.flatMap((cube) => facePoints(cube.faces)), ...shadows.cast, ...shadows.contact]);
  return { shadows, cubes, anchors: pyramid.map((level) => project(level.anchor)), extent };
}

// The ratio of a level's count to the top level's, exact when it has at most one decimal and otherwise rounded to one.
function ratioText(count, top) {
  const exact = (count * 10) % top === 0, value = Math.round((count * 10) / top) / 10;
  return { text: `1 : ${exact ? value : `~${value}`}`, rounded: !exact };
}

function measureRow(level, top, format, style, measureText, localize) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const heading = wrap(level.label, style.title), description = wrap(level.description, TYPE_SCALE.small);
  const ratio = ratioText(level.count, top);
  return {
    heading, description, ratio, ratioLines: wrap(localize.decimal(ratio.text), style.title), countLines: wrap(format(level.count), style.title),
    width: Math.ceil(Math.max(heading.width, description.width)), height: heading.height + LABEL.lineGap + description.height, descriptionTop: heading.height + LABEL.lineGap,
  };
}

export function layoutUnitCubeSeverityPyramid(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, markValue, levels } = parameters;
  const format = amountFormatter([...levels.map((level) => level.count), markValue], undefined, localize.language);
  const pyramid = buildPyramid(parameters);
  const rows = levels.map((level) => measureRow(level, levels[0].count, format, style, measureText, localize));
  const header = wrapEyebrow(localize("Ratio to top"), { maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const countHeader = wrapEyebrow(unit, { maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const ratioWidth = Math.ceil(Math.max(header.width, ...rows.map((row) => row.ratioLines.width)));
  const countWidth = Math.ceil(Math.max(countHeader.width, ...rows.map((row) => row.countLines.width)));
  const titleMiddle = style.title.lineSpacing / 2;

  const draft = projectPyramid(pyramid, projectionAt(0, 0));
  const project = projectionAt(padding - draft.extent.minX, padding + Math.max(header.height, countHeader.height) + LABEL.headerGap - draft.extent.minY);
  const solids = projectPyramid(pyramid, project);
  const ratioLeft = Math.ceil(Math.max(...solids.anchors.map(([x]) => x)) + LABEL.reach), countRight = ratioLeft + ratioWidth + LABEL.columnGap + countWidth;
  const textLeft = countRight + LABEL.columnGap;
  const tops = spreadLabels(rows.map((row, index) => ({ center: solids.anchors[index][1] - titleMiddle + row.height / 2, height: row.height })), {
    top: padding + Math.max(header.height, countHeader.height) + LABEL.headerGap, gap: LABEL.spread,
  });
  const labels = rows.map((row, index) => ({ ...row, top: tops[index], anchor: solids.anchors[index], leaderY: roundCoordinate(tops[index] + titleMiddle) }));

  const keyStyle = TYPE_SCALE.small, rounded = rows.some((row) => row.ratio.rounded);
  const keyTexts = [localize.countedUnit(unit).legend(format(markValue)), ...(rounded ? [localize("~ rounded to one decimal")] : [])]
    .map((text) => wrapLines(text, { style: keyStyle, maxWidth: LABEL.wordCap, wordCap: Infinity, measureText }));
  const swatch = boxFaces(projectionAt(0, 0), [0, 0, 0], [CUBE_EDGE, CUBE_EDGE, CUBE_EDGE]), swatchExtent = extentOf(facePoints(swatch));
  const swatchHeight = swatchExtent.maxY - swatchExtent.minY, keyTop = solids.extent.maxY + KEY.gap, rowHeight = Math.max(swatchHeight, keyStyle.lineSpacing);
  let keyX = solids.extent.minX;
  const swatchAt = [roundCoordinate(keyX - swatchExtent.minX), roundCoordinate(keyTop + (rowHeight - swatchHeight) / 2 - swatchExtent.minY)];
  keyX += swatchExtent.maxX - swatchExtent.minX + KEY.cubeGap;
  const keyEntries = keyTexts.map((lines) => {
    const entry = { lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });

  const right = Math.max(solids.extent.maxX, textLeft + Math.max(...rows.map((row) => row.width)), keyX - KEY.itemGap);
  const bottom = Math.max(keyTop + rowHeight, ...labels.map((label) => label.top + label.height));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    solids, labels, ratioLeft, ratioRight: ratioLeft + ratioWidth, countRight, textLeft,
    headers: { ratio: header, count: countHeader, top: roundCoordinate(Math.min(...tops) - LABEL.headerGap - Math.max(header.height, countHeader.height)) },
    swatch: { faces: swatch, at: swatchAt }, keyEntries, levelCount: levels.length,
  };
}

export function UnitCubeSeverityPyramidBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const ramp = rampColors(accent, layout.levelCount, { faintest: RAMP.faintest, theme }).reverse();
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, labels, swatch } = layout;
  const cubeId = (index) => scopedId("severity-cube", [ramp[index], CUBE_EDGE, ...swatch.faces.top.flat()]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {ramp.map((color, index) => <g key={index} id={cubeId(index)}><StyleSolid faces={swatch.faces} color={color} treatment={paint} /></g>)}
    </defs>
    <SolidShadow points={solids.shadows.cast} kind="cast" />
    <SolidShadow points={solids.shadows.contact} kind="contact" />
    {solids.cubes.map((cube, index) => <use key={index} href={`#${cubeId(cube.level)}`} x={cube.at[0]} y={cube.at[1]} />)}
    <TextLines textLines={layout.headers.ratio} x={layout.ratioRight} y={layout.headers.top} anchor="end" textColor={colors.muted} />
    <TextLines textLines={layout.headers.count} x={layout.countRight} y={layout.headers.top} anchor="end" textColor={colors.muted} />
    {labels.map((label, index) => <g key={index}>
      <Connector x1={label.anchor[0] + LABEL.dot} y1={label.anchor[1]} x2={layout.ratioLeft - LABEL.leaderGap} y2={label.leaderY} color={colors.muted} lineWidth={1} />
      <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={colors.strong} />
      <TextLines textLines={label.ratioLines} x={layout.ratioRight} y={label.top} anchor="end" textColor={accentShade(accent, theme)} />
      <TextLines textLines={label.heading} x={layout.textLeft} y={label.top} textColor={colors.strong} />
      <TextLines textLines={label.countLines} x={layout.countRight} y={label.top} anchor="end" textColor={colors.strong} />
      <TextLines textLines={label.description} x={layout.textLeft} y={label.top + label.descriptionTop} textColor={colors.muted} />
    </g>)}
    <use href={`#${cubeId(0)}`} x={swatch.at[0]} y={swatch.at[1]} />
    {layout.keyEntries.map((entry, index) => <TextLines key={index} textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />)}
  </g>;
}
