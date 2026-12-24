import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  plotAnnotationCorners,
  amountFormatter,
  boxFaces,
  contactShadow,
  diagonalFloor,
  evenCeil,
  isometricProjection,
  LegendItem,
  measureLegendItem,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Every crossing stands in a band of its own across the page: a column's prisms climb one band left and one row back
// per row, so no prism, top or value ever overlaps another, whatever the heights. A band is at least minWidth, as wide
// as the widest value plus gap, and deep enough per row step that the row names beside the rows clear each other.
const BAND = Object.freeze({ minWidth: 40, gap: 6, rowGap: 5 });
// One footprint for every prism (the band less its gap); only height encodes the value, plotHeight for the largest.
const PRISM = Object.freeze({ plotHeight: 120, valueGap: 6, pastel: 0.4, contactSpread: 0.6 });
// The floor's room behind the cast shadows, in front of the front row and beside everything it holds (in floor units,
// one page pixel across), and the padding of the column names on its front face.
const FLOOR = Object.freeze({ margin: { back: 10, front: 14, side: 10 }, labelPadding: 7 });
// Column names widen for complete words and stay at least columnGap apart; row names stand
// rowGap left of their row.
const LABEL = Object.freeze({ columnMaxWidth: 72, columnGap: 16, rowMaxWidth: 140, rowGap: 8, valueMaxWidth: 120 });
// The keys under the floor: their gap below it and between entries.
const KEY = Object.freeze({ gap: 10, entryGap: 18 });

const SQRT3 = Math.sqrt(3);
const MISSING = "—";

// The common unit the bare values are in, as the amount formatter would attach it: $k, %, € M, hours.
function unitText(prefix = "", suffix = "") {
  const unit = !suffix ? "" : suffix.length === 1 || !prefix ? suffix : ` ${suffix}`;
  return `${prefix}${unit}`;
}

// Floor coordinates: a column's lane runs along u at one v, a row lies at one depth (u + v), the back row first, so a
// lane climbs one band left per row back. A floor point at depth d on the lane line v is [d - v, v].
const floorPoint = (depth, v) => [depth - v, v];
// The floor point under a page point of the projection at the origin (x = u - v, y = (u + v) / sqrt(3)).
const pagePoint = ([x, y]) => [(x + y * SQRT3) / 2, (y * SQRT3 - x) / 2];

export function layoutPrismGrid({ rows, columns, cells, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const rowCount = rows.length;
  const observed = new Map(cells.map((cell) => [`${cell.row}:${cell.column}`, cell.value]));
  const format = amountFormatter(cells.map((cell) => cell.value), undefined, localize.language);
  const valueText = (value) => wrapLines(value === undefined ? MISSING : format(value), { style: style.title, maxWidth: LABEL.valueMaxWidth * geometry.textScale, wordCap: Infinity, measureText });
  const columnNames = columns.map((name) => wrapLines(name, { style: style.description, maxWidth: LABEL.columnMaxWidth, wordCap: Infinity, measureText }));
  const rowNames = rows.map((name) => measureLegendItem({ label: name }, { size: "sm", shape: "square", maxWidth: LABEL.rowMaxWidth, wordCap: Infinity, measureText, style: { title: style.description } }));
  const crossings = rows.flatMap((_, row) => columns.map((_, column) => {
    const value = observed.get(`${row}:${column}`);
    return { row, column, value, label: valueText(value) };
  }));
  const band = evenCeil(Math.max(
    BAND.minWidth,
    ...crossings.map((crossing) => crossing.label.width + BAND.gap),
    ...columnNames.map((name) => (name.width + LABEL.columnGap) / rowCount),
    ...rowNames.map((name) => (name.height + BAND.rowGap) * SQRT3),
  ));
  const side = band - BAND.gap;
  const highest = Math.max(0, ...cells.map((cell) => cell.value));
  const plotHeight = highest === 0 ? 0 : PRISM.plotHeight;
  const floorProjection = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
  const laneV = (column) => -((column * rowCount + rowCount - 1) * band) / 2;
  const rowDepth = (row) => -(rowCount - 1 - row) * band;
  const prisms = crossings.map((crossing) => {
    const [u, v] = floorPoint(rowDepth(crossing.row), laneV(crossing.column));
    const footprint = [[u - side / 4, v - side / 4], [u + side / 4, v - side / 4], [u + side / 4, v + side / 4], [u - side / 4, v + side / 4]];
    const height = crossing.value ? roundCoordinate((crossing.value / highest) * plotHeight) : 0;
    return { ...crossing, at: footprint[0], footprint, height, shadow: height > 0 ? shadowFootprint(floorProjection, footprint, height) : footprint };
  });
  const standing = prisms.flatMap((prism) => prism.footprint), shaded = prisms.flatMap((prism) => prism.shadow);
  // A row name stands on the floor, ending gap left of its row's first prism (x = depth - 2v on the page) and centered
  // on the row (y = depth / sqrt(3)); the floor holds its corners as it holds the footprints.
  const rowLabels = rowNames.map((legendItem, row) => {
    const depth = rowDepth(row), x = depth - 2 * laneV(0) - side / 2 - LABEL.rowGap - legendItem.width, y = depth / SQRT3 - legendItem.height / 2;
    return { legendItem, x, y, corners: [[x, y], [x + legendItem.width, y], [x + legendItem.width, y + legendItem.height], [x, y + legendItem.height]].map(pagePoint) };
  });
  const outline = diagonalFloor([...standing, ...rowLabels.flatMap((label) => label.corners)], shaded, FLOOR.margin);
  const bandHeight = evenCeil(Math.max(...columnNames.map((name) => name.height)) + FLOOR.labelPadding * 2);
  const missingKey = crossings.some((crossing) => crossing.value === undefined) ? measureLines([localize("{0} No data", [MISSING])], { style: TYPE_SCALE.small, measureText }) : null;
  const unit = unitText(prefix, suffix);
  const unitKey = unit ? measureLines([localize("Values in {0}", [unit])], { style: TYPE_SCALE.small, measureText }) : null;

  const place = (project) => {
    const floor = prismFaces(project, outline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontLeft = Math.min(...floor.top.filter(([, y]) => y === frontY).map(([x]) => x));
    const [originX, originY] = project([0, 0, 0]);
    // A column's name centers under its staircase, the middle of its rows' bands.
    const staircase = (column) => project([...floorPoint(rowDepth((rowCount - 1) / 2), laneV(column)), 0])[0];
    const layout = {
      floor,
      columns: columnNames.map((name, column) => ({ textLines: name, x: staircase(column), y: roundCoordinate(frontY + (bandHeight - name.height) / 2) })),
      rows: rowLabels.map(({ legendItem, x, y }) => ({ legendItem, x: roundCoordinate(originX + x), y: roundCoordinate(originY + y) })),
      prisms: prisms.map((prism) => {
        const faces = boxFaces(project, [...prism.at, 0], [side / 2, side / 2, prism.height]);
        const top = Math.min(...faces.top.map(([, y]) => y));
        const [center] = project([prism.at[0] + side / 4, prism.at[1] + side / 4, 0]);
        return {
          row: prism.row,
          value: prism.value,
          faces,
          shadows: prism.height > 0 && {
            cast: prism.shadow.map(([u, v]) => project([u, v, 0])),
            contact: contactShadow(project, prism.footprint, 0, PRISM.contactSpread),
          },
          label: { textLines: prism.label, x: center, y: roundCoordinate(top - PRISM.valueGap - prism.label.height) },
        };
      }),
      keys: [
        missingKey && { kind: "missing", textLines: missingKey },
        unitKey && { kind: "unit", textLines: unitKey },
      ].filter(Boolean).reduce((placed, key) => {
        const x = placed.length ? placed.at(-1).x + placed.at(-1).textLines.width + KEY.entryGap : frontLeft;
        return [...placed, { ...key, x: roundCoordinate(x), y: roundCoordinate(frontY + bandHeight + KEY.gap) }];
      }, []),
    };
    for (const prism of layout.prisms) prism.annotation = { x: prism.label.x - prism.label.textLines.width / 2, y: prism.label.y, width: prism.label.textLines.width, height: prism.label.textLines.height };
    layout.annotations = layout.prisms.map((prism) => prism.annotation);
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }));
  const box = (x, y, width, height) => [[x, y], [x + width, y + height]];
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((face) => face.points),
    ...draft.prisms.flatMap((prism) => [...prism.faces.top, ...prism.faces.left, ...prism.faces.right]),
    ...draft.keys.flatMap((key) => box(key.x, key.y, key.textLines.width, key.textLines.height)),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: 1, unitZ: 1 })),
  };
}

export function PrismGridBody({ layout, options }) {
  const theme = useTheme();
  const rowColors = seriesColors(layout.rows.length, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, PRISM.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const columnNames = <g>{layout.columns.map((column, index) => <TextLines key={index} textLines={column.textLines} x={column.x} y={column.y} anchor="middle" />)}</g>;
  const rowNames = <g>
    {layout.rows.map((row, index) => <LegendItem key={index} legendItem={row.legendItem} x={row.x} y={row.y} color={rowColors[index]} />)}
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ top: rowNames, left: columnNames }} />
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="cast" points={prism.shadows.cast} />)}
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="contact" points={prism.shadows.contact} />)}
    {layout.prisms.map((prism, index) => <g key={index}>
      {prism.value === undefined && <polygon points={prism.faces.top.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />}
      {prism.value === 0 && <StyleSolid faces={{ top: prism.faces.top, sides: [] }} color={rowColors[prism.row]} treatment={paint} />}
      {prism.value > 0 && <StyleSolid faces={prism.faces} color={rowColors[prism.row]} treatment={paint} />}
      <PlotAnnotation {...prism.annotation}>
        <TextLines textLines={prism.label.textLines} x={prism.label.x} y={prism.label.y} anchor="middle" textColor={prism.value === undefined ? theme.colors.muted : undefined} />
      </PlotAnnotation>
    </g>)}
    {layout.keys.map((key) => <TextLines key={key.kind} textLines={key.textLines} x={key.x} y={key.y} textColor={theme.colors.muted} />)}
  </g>;
}
