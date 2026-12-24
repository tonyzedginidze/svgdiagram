import React from "react";
import {
  englishLabels,
  amountFormatter,
  castShadow,
  contactShadow,
  evenCeil,
  isometricProjection,
  itemColors,
  mixHex,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen corner-on, so a row runs straight across the page and every front face stands square to the viewer.
// Floor points are [station, back]: station runs across the page in px, back recedes along the floor's -v axis (up and
// to the right on the page), so a strip coming forward runs down and to the left.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// Each ribbon is one solid of one thickness: a column whose height above the strip's top is exactly its amount on one
// scale, folding at its foot into a floor strip. Columns share one width, sized from the widest value; a column's
// shaded side ends `gap` px before the next column's front so no column hides another.
const COLUMN = Object.freeze({ minWidth: 48, valueInset: 14, gap: 8, plotHeight: 190, valueGap: 6, pastel: 0.4, contactSpread: 1.5 });
// The front plate ending each strip holds its category label upright: how long a label may run before wrapping, how far
// one long word may widen it, its padding inside the plate, how much wider than its column a plate flares, and the
// smallest gap between neighbouring plates and the least they spread beyond the column pitch.
const PLATE = Object.freeze({ maxWidth: 104, wordCap: 150, padding: 8, inset: 12, flare: 1.5, gap: 20, spread: 30 });
// How far the strips run forward, in floor px: at least `min`, and long enough that the outermost strip's lit side turns
// across at most `reach` of the run, so every strip keeps a visible side and none turns edge-on.
const RUN = Object.freeze({ min: 96, reach: 0.75 });
// The plinth's thickness and its room behind the shadows, in front of the plates and beside the ribbons, in floor px.
const FLOOR = Object.freeze({ band: 12, margin: { back: 12, front: 18, side: 18 } });

const floorPoint = ([station, back]) => [station / 2, -station / 2 - back];
const stationPoint = ([u, v]) => [2 * u, -v - u];

export function layoutFoldedRibbons({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options), scale = geometry.textScale;
  const format = amountFormatter(bars.map((bar) => bar.value), { prefix, suffix }, localize.language);
  const values = bars.map((bar) => wrapLines(format(bar.value), { style: style.title, maxWidth: PLATE.wordCap * scale, wordCap: PLATE.wordCap * scale, measureText }));
  const labels = bars.map((bar) => wrapLines(bar.label, { style: style.description, maxWidth: PLATE.maxWidth * scale, wordCap: PLATE.wordCap * scale, measureText }));

  const thickness = evenCeil(Math.max(...labels.map((label) => label.height)) + PLATE.padding * 2);
  const width = evenCeil(Math.max(COLUMN.minWidth, ...values.map((value) => value.width + COLUMN.valueInset)));
  const plateWidth = evenCeil(Math.max(width * PLATE.flare, ...labels.map((label) => label.width + PLATE.inset * 2)));
  const columnPitch = width + thickness + COLUMN.gap;
  const platePitch = Math.max(plateWidth + PLATE.gap, columnPitch + PLATE.spread);
  const last = bars.length - 1;
  const columnRow = last * columnPitch + width, plateRow = last * platePitch + plateWidth;
  const flare = (plateRow - columnRow) / 2;
  const run = evenCeil(Math.max(RUN.min, flare / RUN.reach));
  // The plate row shifts right along the run as far as the outermost strip's reach allows, keeping the fan under its columns.
  const plateStart = columnRow / 2 + RUN.reach * run - flare - plateRow / 2;

  const highest = Math.max(...bars.map((bar) => bar.value));
  const plotHeight = highest === 0 ? 0 : COLUMN.plotHeight;
  const ribbons = bars.map((bar, index) => {
    const station = index * columnPitch, plate = roundCoordinate(plateStart + index * platePitch);
    const height = roundCoordinate(valuePosition(bar.value, 0, highest) * plotHeight);
    const column = [[station, 0], [station + width, 0], [station + width, thickness], [station, thickness]].map(floorPoint);
    const strip = [[plate, -run], [plate + plateWidth, -run], [station + width, 0], [station, 0]].map(floorPoint);
    return { plate, height, column, strip };
  });

  const origin = isometricProjection({ x: 0, y: 0, ...UNIT });
  const held = ribbons.flatMap((ribbon) => [
    ...ribbon.column,
    ...ribbon.strip,
    ...shadowFootprint(origin, ribbon.column, thickness + ribbon.height),
    ...shadowFootprint(origin, ribbon.strip, thickness),
  ]).map(stationPoint);
  const stations = held.map(([station]) => station), backs = held.map(([, back]) => back);
  const [left, right] = [Math.min(...stations) - FLOOR.margin.side, Math.max(...stations) + FLOOR.margin.side];
  const [front, rear] = [Math.min(...backs) - FLOOR.margin.front, Math.max(...backs) + FLOOR.margin.back];
  const floorOutline = [[left, front], [right, front], [right, rear], [left, rear]].map(floorPoint);

  const place = (project) => ({
    floor: prismFaces(project, floorOutline, -FLOOR.band, FLOOR.band),
    ribbons: ribbons.map((ribbon, index) => {
      const columnFaces = prismFaces(project, ribbon.column, 0, thickness + ribbon.height);
      const [topBack, topFront] = [columnFaces.top[0], columnFaces.top[2]];
      const valueTop = roundCoordinate(Math.min(...columnFaces.top.map(([, y]) => y)) - COLUMN.valueGap - values[index].height);
      const [plateLeft, plateTop] = project([...floorPoint([ribbon.plate, -run]), thickness]);
      const [plateRight] = project([...floorPoint([ribbon.plate + plateWidth, -run]), thickness]);
      return {
        column: columnFaces,
        strip: prismFaces(project, ribbon.strip, 0, thickness),
        shadows: {
          cast: [castShadow(project, ribbon.column, 0, thickness + ribbon.height), castShadow(project, ribbon.strip, 0, thickness)],
          contact: contactShadow(project, [...ribbon.column, ...ribbon.strip], 0, COLUMN.contactSpread),
        },
        value: values[index],
        valueX: roundCoordinate((topBack[0] + topFront[0]) / 2),
        valueY: valueTop,
        label: labels[index],
        labelX: roundCoordinate((plateLeft + plateRight) / 2),
        labelY: roundCoordinate(plateTop + (thickness - labels[index].height) / 2),
      };
    }),
  });

  const draft = place(origin);
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.ribbons.flatMap((ribbon) => [
      ...ribbon.column.top,
      ...ribbon.column.sides.flatMap((side) => side.points),
      ...ribbon.strip.sides.flatMap((side) => side.points),
      [ribbon.valueX - ribbon.value.width / 2, ribbon.valueY],
      [ribbon.valueX + ribbon.value.width / 2, ribbon.valueY],
    ]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT })),
  };
}

export function FoldedRibbonsBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.ribbons.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} />
    {layout.ribbons.flatMap((ribbon, index) => ribbon.shadows.cast.map((points, part) => <SolidShadow key={`${index}-${part}`} kind="cast" points={points} />))}
    {layout.ribbons.map((ribbon, index) => <SolidShadow key={index} kind="contact" points={ribbon.shadows.contact} />)}
    {layout.ribbons.map((ribbon, index) => {
      const fill = mixHex(colors[index], theme.colors.surface, COLUMN.pastel);
      return <g key={index}>
        <StyleSolid faces={ribbon.column} color={fill} treatment={paint} />
        <StyleSolid faces={ribbon.strip} color={fill} treatment={paint} labels={{ left: <TextLines textLines={ribbon.label} x={ribbon.labelX} y={ribbon.labelY} anchor="middle" /> }} />
      </g>;
    })}
    {layout.ribbons.map((ribbon, index) => <TextLines key={index} textLines={ribbon.value} x={ribbon.valueX} y={ribbon.valueY} anchor="middle" />)}
  </g>;
}
