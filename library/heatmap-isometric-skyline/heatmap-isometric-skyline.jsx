import React from "react";
import {
  englishLabels,
  ColorScale,
  LegendItem,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  isometricProjection,
  measureColorScale,
  measureLegendItem,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// One square footprint for every prism: at least minSide, and wide enough that the widest value stands upright inside
// its roof's diamond with inset to spare. Prisms stand gap apart, so each roof shows past its front neighbours.
const PRISM = Object.freeze({ minSide: 36, gap: 12, inset: 3, plotHeight: 84, contactSpread: 0.6 });
// The lowest value's share toward the card surface; the highest takes the accent itself.
const FADE = 0.8;
// The plinth: its thickness, its margin behind the prisms and their shadows, and the inset around the names that stand
// upright on the strips along its two front edges.
const FLOOR = Object.freeze({ thickness: 14, edge: 10, labelInset: 5 });
const LABEL = Object.freeze({ maxWidth: 96, rowGap: 4 });
// The shade key under the plinth's left face.
const KEY = Object.freeze({ gap: 10, constantWidth: 140 });

const SQRT3 = Math.sqrt(3);
// The width of floor, along u or v, whose projected band holds an upright block.
const uprightReach = (block) => (block.width + block.height * SQRT3) / 2;

export function layoutSkyline({ rows, columns, cells }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const values = cells.map((cell) => cell.value);
  const lowest = Math.min(...values), highest = Math.max(...values);
  const format = amountFormatter(values, undefined, localize.language);
  const name = (label) => wrapLines(label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText });
  const rowNames = rows.map(name), columnNames = columns.map(name);
  const names = [...rowNames, ...columnNames];
  const measured = cells.map((cell) => ({ ...cell, label: measureLines([format(cell.value)], { style: style.title, measureText }), intensity: valuePosition(cell.value, lowest, highest) }));
  const side = evenCeil(Math.max(PRISM.minSide, ...measured.map((cell) => uprightReach(cell.label) + PRISM.inset * 2)));
  const pitch = evenCeil(Math.max(side + PRISM.gap, ...names.map((block) => (block.height + LABEL.rowGap) * SQRT3)));
  const strip = evenCeil(Math.max(...names.map(uprightReach)) + FLOOR.labelInset * 2);
  const depthU = (rows.length - 1) * pitch + side, depthV = (columns.length - 1) * pitch + side;
  const origin = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
  const prisms = measured.map((cell) => {
    const at = [cell.row * pitch, (columns.length - 1 - cell.column) * pitch];
    const footprint = [[at[0], at[1]], [at[0] + side, at[1]], [at[0] + side, at[1] + side], [at[0], at[1] + side]];
    const height = highest === 0 ? 0 : roundCoordinate((cell.value / highest) * PRISM.plotHeight);
    return { ...cell, at, footprint, height, shadow: height > 0 ? shadowFootprint(origin, footprint, height) : null };
  }).sort((a, b) => a.at[0] + a.at[1] - (b.at[0] + b.at[1]));
  const shadowBack = Math.min(0, ...prisms.flatMap((prism) => (prism.shadow ?? []).map(([, v]) => v)));
  const bounds = { uMin: -FLOOR.edge, uMax: depthU + strip, vMin: shadowBack - FLOOR.edge, vMax: depthV + strip };
  const outline = [[bounds.uMin, bounds.vMin], [bounds.uMax, bounds.vMin], [bounds.uMax, bounds.vMax], [bounds.uMin, bounds.vMax]];
  const constant = lowest === highest;
  const scale = constant ? null : measureColorScale({ low: format(lowest), high: format(highest) }, { measureText });
  const constantKey = constant ? measureLegendItem({ label: format(lowest), description: localize("All observed values") }, {
    size: "sm", shape: "square", maxWidth: KEY.constantWidth, measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small },
  }) : null;
  const key = scale ?? constantKey;

  const place = (project) => {
    const floor = prismFaces(project, outline, -FLOOR.thickness, FLOOR.thickness);
    const centered = (block, point) => {
      const [x, y] = project([...point, 0]);
      return { textLines: block, x, y: roundCoordinate(y - block.height / 2) };
    };
    const [leftX, leftY] = project([bounds.uMin, bounds.vMax, -FLOOR.thickness]);
    const [frontX, frontY] = project([bounds.uMax, bounds.vMax, -FLOOR.thickness]);
    const keyRight = Math.min(leftX + key.width, frontX);
    return {
      floor,
      rowNames: rowNames.map((block, row) => centered(block, [row * pitch + side / 2, depthV + strip / 2])),
      columnNames: columnNames.map((block, column) => centered(block, [depthU + strip / 2, (columns.length - 1 - column) * pitch + side / 2])),
      prisms: prisms.map((prism) => {
        const [x, y] = project([prism.at[0] + side / 2, prism.at[1] + side / 2, prism.height]);
        return {
          intensity: prism.intensity,
          height: prism.height,
          faces: boxFaces(project, [...prism.at, 0], [side, side, prism.height]),
          shadows: prism.shadow && {
            cast: prism.shadow.map(([u, v]) => project([u, v, 0])),
            contact: contactShadow(project, prism.footprint, 0, PRISM.contactSpread),
          },
          label: { textLines: prism.label, x, y: roundCoordinate(y - prism.label.height / 2) },
        };
      }),
      key: { x: leftX, y: roundCoordinate(Math.max(frontY - key.height, leftY + (keyRight - leftX) / SQRT3 + KEY.gap)) },
    };
  };

  const draft = place(origin);
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((face) => face.points),
    ...draft.prisms.flatMap((prism) => [...prism.faces.top, ...prism.faces.left, ...prism.faces.right]),
    [draft.key.x, draft.key.y],
    [draft.key.x + key.width, draft.key.y + key.height],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    scale,
    constantKey,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: 1, unitZ: 1 })),
  };
}

export function SkylineBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const shade = (intensity) => mixHex(accent, theme.colors.surface, FADE * (1 - intensity));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>
    {[...layout.rowNames, ...layout.columnNames].map((label, index) => <TextLines key={index} textLines={label.textLines} x={label.x} y={label.y} anchor="middle" />)}
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ top: names }} />
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="cast" points={prism.shadows.cast} />)}
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="contact" points={prism.shadows.contact} />)}
    {layout.prisms.map((prism, index) => {
      const value = <TextLines textLines={prism.label.textLines} x={prism.label.x} y={prism.label.y} anchor="middle" />;
      const faces = prism.height > 0 ? prism.faces : { top: prism.faces.top, sides: [] };
      return <StyleSolid key={index} faces={faces} color={shade(prism.intensity)} treatment={paint} labels={{ top: value }} />;
    })}
    {layout.constantKey
      ? <LegendItem legendItem={layout.constantKey} x={layout.key.x} y={layout.key.y} color={shade(0)} />
      : <ColorScale colorScale={layout.scale} x={layout.key.x} y={layout.key.y} lowColor={shade(0)} highColor={shade(1)} />}
  </g>;
}
