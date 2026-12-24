import React from "react";
import {
  englishLabels,
  Connector,
  PlotAnnotation,
  SolidShadow,
  StyleSolid,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  castShadow,
  contactShadow,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  periodSpan,
  plotAnnotationCorners,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  useTheme,
  wrapLines,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

// Periods read horizontally; task lanes recede up and right on the same projected floor.
const SCHEDULE = Object.freeze({
  margin: 18,
  minimumPeriod: 62,
  periodGap: 16,
  periodPadding: 8,
  labelWidth: 138,
  labelGap: 18,
  rowGap: 18,
  barDepth: 30,
  barHeight: 14,
  floorFront: 18,
  floorBack: 12,
  floorSide: 10,
  contactSpread: 1.5,
});
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const SOLID_TREATMENT = Object.freeze({
  cardFill: "solid",
  borderWeight: "none",
  shadow: "none",
  spacing: "compact",
  cardShape: "square",
});

export function layoutIsometricSchedule(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const periods = parameters.periods.map((period) => wrapLines(period, {
    style: TYPE_SCALE.smallStrong,
    maxWidth: 80,
    wordCap: Infinity,
    measureText,
  }));
  const labels = parameters.initiatives.map((initiative) => wrapTitleBlock({
    title: initiative.title,
    description: initiative.start === initiative.end
      ? initiative.start
      : localize("{0} to {1}", [initiative.start, initiative.end]),
  }, {
    maxWidth: SCHEDULE.labelWidth,
    wordCap: Infinity,
    measureText,
    style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 3 },
  }));
  const periodPitch = evenCeil(Math.max(
    SCHEDULE.minimumPeriod,
    ...periods.map((period) => period.width + SCHEDULE.periodGap),
  ));
  const rowHeight = Math.max(
    SCHEDULE.barDepth * UNIT.unitY + SCHEDULE.barHeight,
    ...labels.map((label) => label.height),
  );
  const lanePitch = evenCeil((rowHeight + SCHEDULE.rowGap) / UNIT.unitY);
  const length = periodPitch * periods.length;
  const bandHeight = evenCeil(Math.max(...periods.map((period) => period.height))
    + SCHEDULE.periodPadding * 2);
  const sourceRows = parameters.initiatives.map((initiative, index) => {
    const { first, last } = periodSpan(parameters.periods, initiative);
    const back = (parameters.initiatives.length - 1 - index) * lanePitch;
    return {
      index,
      label: labels[index],
      first,
      last,
      back,
      start: first * periodPitch,
      end: (last + 1) * periodPitch,
    };
  });
  const floorPoint = ([along, back]) => diagonalFloorPoint([along + back, -back]);
  const footprint = (row) => [
    [row.start, row.back],
    [row.end, row.back],
    [row.end, row.back + SCHEDULE.barDepth],
    [row.start, row.back + SCHEDULE.barDepth],
  ].map(floorPoint);
  const origin = isometricProjection({ x: 0, y: 0, ...UNIT });
  const allShadows = sourceRows.flatMap((row) => shadowFootprint(
    origin,
    footprint(row),
    SCHEDULE.barHeight,
  ));
  const shadowBack = Math.max(...allShadows.map(([u, v]) => -u - v));
  const rear = Math.max(
    shadowBack,
    sourceRows[0].back + SCHEDULE.barDepth,
  ) + SCHEDULE.floorBack;
  const front = -SCHEDULE.floorFront;
  const floorOutline = [
    [-SCHEDULE.floorSide, front],
    [length + SCHEDULE.floorSide, front],
    [length + SCHEDULE.floorSide, rear],
    [-SCHEDULE.floorSide, rear],
  ].map(floorPoint);

  function place(project) {
    const at = (along, back, height = 0) => project([...floorPoint([along, back]), height]);
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = at(0, front)[1];
    const rows = sourceRows.map((row) => {
      const labelRight = at(0, row.back + SCHEDULE.barDepth / 2)[0] - SCHEDULE.labelGap;
      const labelTop = at(0, row.back + SCHEDULE.barDepth / 2)[1]
        - SCHEDULE.barHeight / 2 - row.label.height / 2;
      const annotation = {
        x: roundCoordinate(labelRight - row.label.width),
        y: roundCoordinate(labelTop),
        width: row.label.width,
        height: row.label.height,
      };
      return {
        ...row,
        faces: prismFaces(project, footprint(row), 0, SCHEDULE.barHeight),
        cast: castShadow(project, footprint(row), 0, SCHEDULE.barHeight),
        contact: contactShadow(project, footprint(row), 0, SCHEDULE.contactSpread),
        annotation,
      };
    });
    return {
      floor,
      rows,
      periods: periods.map((textLines, index) => ({
        textLines,
        x: at((index + 0.5) * periodPitch, front)[0],
        y: roundCoordinate(frontY + (bandHeight - textLines.height) / 2),
      })),
      grid: Array.from({ length: periods.length + 1 }, (_, index) => [
        at(index * periodPitch, front),
        at(index * periodPitch, rear),
      ]),
      rowRules: sourceRows.map((row) => [
        at(0, row.back + SCHEDULE.barDepth / 2),
        at(length, row.back + SCHEDULE.barDepth / 2),
      ]),
    };
  }

  const draft = place(origin);
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.rows.flatMap((row) => [
      ...row.faces.top,
      ...row.faces.sides.flatMap((side) => side.points),
      ...row.cast,
      ...row.contact,
      ...plotAnnotationCorners(row.annotation),
    ]),
  ];
  const minX = Math.min(...points.map(([x]) => x));
  const maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  const project = isometricProjection({
    x: roundCoordinate(SCHEDULE.margin - minX),
    y: roundCoordinate(SCHEDULE.margin - minY),
    ...UNIT,
  });
  return {
    ...place(project),
    width: evenCeil(maxX - minX + SCHEDULE.margin * 2),
    height: evenCeil(maxY - minY + SCHEDULE.margin * 2),
    periodPitch,
    barHeight: SCHEDULE.barHeight,
  };
}

export function IsometricScheduleBody({ layout, accent }) {
  const theme = useTheme();
  const treatment = styleGeometry(SOLID_TREATMENT);
  const floorColor = mixHex(theme.colors.edge, theme.colors.surface, 0.55);
  const barColor = mixHex(accent, theme.colors.surface, 0.28);
  const periodLabels = <g>{layout.periods.map((period, index) => (
    <TextLines
      key={index}
      textLines={period.textLines}
      x={period.x}
      y={period.y}
      anchor="middle"
    />
  ))}</g>;
  return <g>
    <StyleSolid
      faces={layout.floor}
      color={floorColor}
      treatment={treatment}
      labels={{ left: periodLabels }}
    />
    {layout.grid.map(([[x1, y1], [x2, y2]], index) => (
      <Connector key={`period-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} />
    ))}
    {layout.rowRules.map(([[x1, y1], [x2, y2]], index) => (
      <Connector key={`row-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} dash="dotted" />
    ))}
    {layout.rows.map((row) => <SolidShadow key={`cast-${row.index}`} points={row.cast} kind="cast" />)}
    {layout.rows.map((row) => <SolidShadow key={`contact-${row.index}`} points={row.contact} kind="contact" />)}
    {layout.rows.map((row) => <StyleSolid
      key={row.index}
      faces={row.faces}
      color={barColor}
      treatment={treatment}
    />)}
    {layout.rows.map((row) => <PlotAnnotation key={row.index} {...row.annotation}>
      <TitleBlock titleBlock={row.label} x={row.annotation.x} y={row.annotation.y} />
    </PlotAnnotation>)}
  </g>;
}
