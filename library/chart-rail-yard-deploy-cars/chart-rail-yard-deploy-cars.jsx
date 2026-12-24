import React from "react";
import {
  englishLabels,
  LegendItem, PlotAnnotation, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, contactShadow, countShareText,
  evenCeil, isometricProjection, measureLegendItem, mixHex, paletteColor, prismFaces, roundCoordinate, scopedId, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Along the track one counted unit is UNIT.length pixels on every lane; a period is at least UNIT.period wide and holds
// its cars UNIT.gap apart, UNIT.inset in from its boundary ties.
const UNIT = Object.freeze({ length: 12, period: 84, gap: 9, inset: 6 });
// Depth recedes up and to the right from the bed's front edge (depth 0); heights stack bed, ties, rails and cars.
const BED = Object.freeze({ depth: 30, height: 5, lead: 10, tail: 4, shadow: 2 });
// Sleepers across the bed: plain ones every pitch, a darker one on each period boundary, none closer than clearance to it.
const TIE = Object.freeze({ width: 4, boundaryWidth: 6, pitch: 14, near: 2, far: 28, height: 2, clearance: 7 });
// The two running rails, by depth span, standing on the ties.
const RAIL = Object.freeze({ spans: [[19, 22], [8, 11]], height: 4 });
// A railcar body spans both rails and stands on its wheels; seams split its front and roof into one panel per unit.
const CAR = Object.freeze({ near: 5, far: 25, base: 16, height: 20, seamInset: 3 });
// Wheels run on the front rail, upright in its plane, so they draw as true circles; a one-unit car has one centered wheel.
const WHEEL = Object.freeze({ radius: 3.5, inset: 5, depth: 9.5, hub: 1.2 });
// The buffer stop closing each track after the last period.
const BUFFER = Object.freeze({ gap: 6, length: 12, near: 3, far: 27, height: 22 });
const SPACE = Object.freeze({ margin: 16, nameWidth: 140, denseNameWidth: 96, nameGap: 14, columnGap: 22, valueGap: 24, keyItemGap: 20, rowGap: 12, laneGap: 14, axisGap: 10, nameLift: 20 });
const KEY = Object.freeze({ sampleUnits: 3, sampleHeight: 10, sampleGap: 8, maxWidth: 180 });
const COLOR = Object.freeze({ bed: 0.72, tie: 0.45, boundaryTie: 0.2, rail: 0.22, buffer: 0.12, wheel: 0.45, car: 0.1, seam: 0.4 });

const SQRT3 = Math.sqrt(3);
const floorPoint = (along, depth) => [along / 2, -along / 2 - depth];
const slab = (left, right, near, far) => [floorPoint(left, near), floorPoint(right, near), floorPoint(right, far), floorPoint(left, far)];
const LANE_RISE = Math.ceil(Math.max(
  CAR.far / SQRT3 + CAR.base + CAR.height,
  BUFFER.far / SQRT3 + BED.height + BUFFER.height,
  BED.depth / SQRT3 + BED.height,
));

export function layoutRailYard(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const wrap = (text, style, maxWidth) => wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
  const { periods, lanes, events } = parameters;
  const cells = lanes.map((lane) => periods.map((period) => events.filter((event) => event.lane === lane && event.period === period)));
  const cellLength = (cell) => cell.reduce((sum, event) => sum + event.count * UNIT.length, 0) + (cell.length - 1) * UNIT.gap + 2 * UNIT.inset;
  const periodWidth = evenCeil(Math.max(UNIT.period, ...cells.flat().filter((cell) => cell.length).map(cellLength)));
  const length = periodWidth * periods.length;
  const bufferStart = length + BUFFER.gap;
  const bedEnd = bufferStart + BUFFER.length + BED.tail;

  const names = lanes.map((lane) => wrap(lane, textStyle.title, periods.length === 7 ? SPACE.denseNameWidth : SPACE.nameWidth));
  const nameColumn = Math.max(...names.map(({ width }) => width));
  const trackX = evenCeil(SPACE.margin + nameColumn + SPACE.nameGap + BED.lead);
  const trackRight = trackX + bedEnd + BED.depth;

  const totals = cells.map((row) => {
    const laneEvents = row.flat();
    const negative = laneEvents.filter(({ kind }) => kind === "negative").length;
    return { total: laneEvents.length, negative };
  });
  const values = totals.map(({ total, negative }) => [
    wrap(String(total), textStyle.title, 120),
    wrap(total ? `${negative} · ${countShareText(negative, total, localize.language)}` : countShareText(negative, total, localize.language), textStyle.title, 160),
  ]);
  const headers = [parameters.totalLabel, parameters.negativeLabel].map((label) => wrap(label, TYPE_SCALE.smallStrong, 110));
  const columnWidths = [0, 1].map((column) => Math.max(headers[column].width, ...values.map((row) => row[column].width)));
  const columnCenters = [];
  let columnX = trackRight + SPACE.columnGap;
  for (const width of columnWidths) {
    columnCenters.push(roundCoordinate(columnX + width / 2));
    columnX += width + SPACE.valueGap;
  }
  const columnsRight = columnX - SPACE.valueGap;

  const keyStyle = { title: TYPE_SCALE.body, description: TYPE_SCALE.small, gap: 0 };
  const outcomeKeys = [parameters.positiveLabel, parameters.negativeLabel].map((label) => measureLegendItem({ label }, {
    size: "sm", shape: "bar", maxWidth: KEY.maxWidth, wordCap: Infinity, measureText, style: keyStyle,
  }));
  const countKey = wrap(parameters.countLabel, TYPE_SCALE.body, KEY.maxWidth);
  const sampleWidth = KEY.sampleUnits * UNIT.length;
  let keyX = trackX - BED.lead;
  const keys = outcomeKeys.map((legendItem, index) => {
    const item = { legendItem, kind: index ? "negative" : "positive", x: keyX };
    keyX += legendItem.width + SPACE.keyItemGap;
    return item;
  });
  const sample = { x: keyX, width: sampleWidth, text: countKey, textX: keyX + sampleWidth + KEY.sampleGap };
  const keyRight = sample.textX + countKey.width;
  const keyHeight = Math.max(countKey.height, ...outcomeKeys.map(({ height }) => height));
  const keyY = SPACE.margin;
  const headerHeight = Math.max(...headers.map(({ height }) => height));
  const headersShareRow = keyRight + SPACE.keyItemGap <= trackRight + SPACE.columnGap;
  const headerBottom = headersShareRow ? keyY + keyHeight : keyY + keyHeight + SPACE.rowGap + headerHeight;
  const headerY = headerBottom - headerHeight;

  const nameHeight = Math.max(...names.map(({ height }) => height), ...values.flat().map(({ height }) => height));
  const pitch = evenCeil(Math.max(LANE_RISE + SPACE.laneGap, nameHeight + SPACE.laneGap));
  const firstLaneY = evenCeil(headerBottom + SPACE.rowGap + LANE_RISE);

  const tiePositions = [];
  const boundaries = periods.map((_, index) => index * periodWidth).concat(length);
  for (let along = -BED.lead + TIE.pitch / 2; along + TIE.width <= bufferStart; along += TIE.pitch) {
    const center = along + TIE.width / 2;
    if (boundaries.every((boundary) => Math.abs(boundary - center) >= TIE.clearance)) tiePositions.push(roundCoordinate(along));
  }
  const origin = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
  const tie = prismFaces(origin, slab(0, TIE.width, TIE.near, TIE.far), BED.height, TIE.height);
  const boundaryTie = prismFaces(origin, slab(-TIE.boundaryWidth / 2, TIE.boundaryWidth / 2, TIE.near, TIE.far), BED.height, TIE.height);
  const wheelCenter = origin([...floorPoint(0, WHEEL.depth), BED.height + TIE.height + RAIL.height + WHEEL.radius]);

  const laneLayouts = lanes.map((lane, index) => {
    const y = firstLaneY + index * pitch;
    const project = isometricProjection({ x: trackX, y, unitX: 1, unitZ: 1 });
    const bedFootprint = slab(-BED.lead, bedEnd, 0, BED.depth);
    const cars = cells[index].flatMap((cell, period) => {
      let cursor = period * periodWidth + UNIT.inset;
      return cell.map((event) => {
        const start = cursor, end = start + event.count * UNIT.length;
        cursor = end + UNIT.gap;
        const top = CAR.base + CAR.height;
        const seams = Array.from({ length: event.count - 1 }, (_, unit) => {
          const along = start + (unit + 1) * UNIT.length;
          return [
            project([...floorPoint(along, CAR.near), CAR.base + CAR.seamInset]),
            project([...floorPoint(along, CAR.near), top]),
            project([...floorPoint(along, CAR.far), top]),
          ];
        });
        const span = end - start;
        const wheels = span >= 2 * (WHEEL.inset + WHEEL.radius) + 2 ? [start + WHEEL.inset, end - WHEEL.inset] : [(start + end) / 2];
        return {
          kind: event.kind,
          faces: prismFaces(project, slab(start, end, CAR.near, CAR.far), CAR.base, CAR.height),
          seams,
          wheels: wheels.map((along) => [roundCoordinate(trackX + along + wheelCenter[0]), roundCoordinate(y + wheelCenter[1])]),
        };
      });
    });
    const nameCenter = y - SPACE.nameLift;
    return {
      lane,
      y,
      shadow: contactShadow(project, bedFootprint, 0, BED.shadow),
      bed: prismFaces(project, bedFootprint, 0, BED.height),
      ties: tiePositions.map((along) => [trackX + along, y]),
      boundaryTies: boundaries.map((along) => [trackX + along, y]),
      rails: RAIL.spans.map(([near, far]) => prismFaces(project, slab(-BED.lead + 2, bufferStart, near, far), BED.height + TIE.height, RAIL.height)),
      buffer: prismFaces(project, slab(bufferStart, bufferStart + BUFFER.length, BUFFER.near, BUFFER.far), BED.height, BUFFER.height),
      cars,
      name: { text: names[index], x: SPACE.margin, y: roundCoordinate(nameCenter - names[index].height / 2) },
      values: values[index].map((text, column) => ({ text, x: columnCenters[column], y: roundCoordinate(nameCenter - text.height / 2) })),
    };
  });

  const axisY = laneLayouts.at(-1).y + BED.shadow + SPACE.axisGap;
  const periodLabels = periods.map((period, index) => {
    const text = wrap(period, TYPE_SCALE.smallStrong, periodWidth - 8);
    return { text, x: trackX + roundCoordinate((index + 0.5) * periodWidth), y: axisY };
  });
  const axisHeight = Math.max(...periodLabels.map(({ text }) => text.height));
  const width = evenCeil(Math.max(columnsRight, keyRight) + SPACE.margin);
  const height = evenCeil(axisY + axisHeight + SPACE.margin);
  if (width > 1000) throw new TextFitError("The tracks, their cars and the derived totals exceed a compact rail yard; shorten lane names or lower the largest batch per period");
  return {
    width, height, unit: UNIT.length, tie, boundaryTie, lanes: laneLayouts, periodLabels,
    keys: keys.map((item) => ({ ...item, y: keyY + (keyHeight - item.legendItem.height) / 2 })),
    sample: { ...sample, y: keyY + (keyHeight - KEY.sampleHeight) / 2, height: KEY.sampleHeight, textY: keyY + (keyHeight - countKey.height) / 2 },
    headers: headers.map((text, column) => ({ text, x: columnCenters[column], y: headerY + headerHeight - text.height })),
  };
}

const facePoints = (faces) => [faces.top, ...faces.sides.map(({ points }) => points)].flat();
const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function RailYardBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const slate = paletteColor("slate");
  const palette = {
    bed: mixHex(slate, colors.surface, COLOR.bed),
    tie: mixHex(slate, colors.surface, COLOR.tie),
    boundaryTie: mixHex(slate, colors.strong, COLOR.boundaryTie),
    rail: mixHex(slate, colors.surface, COLOR.rail),
    buffer: mixHex(paletteColor("amber"), colors.surface, COLOR.buffer),
    wheel: mixHex(slate, colors.strong, COLOR.wheel),
    hub: mixHex(slate, colors.surface, COLOR.tie),
  };
  const cars = {
    positive: mixHex(STATUS_TONES.positive, colors.surface, COLOR.car),
    negative: mixHex(STATUS_TONES.negative, colors.surface, COLOR.car),
  };
  const seamColor = (kind) => mixHex(cars[kind], colors.strong, COLOR.seam);
  const track = layout.lanes[0];
  const ids = {
    track: scopedId("rail-yard-track", [palette.bed, facePoints(track.bed).flat(), track.boundaryTies.flat()]),
    tie: scopedId("rail-yard-tie", [palette.tie, facePoints(layout.tie).flat()]),
    boundaryTie: scopedId("rail-yard-boundary-tie", [palette.boundaryTie, facePoints(layout.boundaryTie).flat()]),
  };
  const { sample } = layout;
  return <g>
    <defs>
      <g id={ids.tie}><StyleSolid faces={layout.tie} color={palette.tie} treatment={paint} /></g>
      <g id={ids.boundaryTie}><StyleSolid faces={layout.boundaryTie} color={palette.boundaryTie} treatment={paint} /></g>
      <g id={ids.track}>
        <SolidShadow points={track.shadow} kind="contact" />
        <StyleSolid faces={track.bed} color={palette.bed} treatment={paint} />
        {track.ties.map(([x, y], index) => <use key={index} href={`#${ids.tie}`} transform={`translate(${x} ${y})`} />)}
        {track.boundaryTies.map(([x, y], index) => <use key={index} href={`#${ids.boundaryTie}`} transform={`translate(${x} ${y})`} />)}
        {track.rails.map((rail, index) => <StyleSolid key={index} faces={rail} color={palette.rail} treatment={paint} />)}
        <StyleSolid faces={track.buffer} color={palette.buffer} treatment={paint} />
      </g>
    </defs>
    {layout.keys.map((item) => (
      <PlotAnnotation key={item.kind} x={item.x} y={item.y} width={item.legendItem.width} height={item.legendItem.height}>
        <LegendItem legendItem={item.legendItem} x={item.x} y={item.y} color={cars[item.kind]} />
      </PlotAnnotation>
    ))}
    <rect x={sample.x} y={sample.y} width={sample.width} height={sample.height} rx={1.5} fill={palette.rail} />
    {Array.from({ length: KEY.sampleUnits - 1 }, (_, unit) => {
      const x = sample.x + (unit + 1) * layout.unit;
      return <line key={unit} x1={x} y1={sample.y + 2} x2={x} y2={sample.y + sample.height} stroke={palette.wheel} strokeWidth={1} />;
    })}
    <PlotAnnotation x={sample.textX} y={sample.textY} width={sample.text.width} height={sample.text.height}>
      <TextLines textLines={sample.text} x={sample.textX} y={sample.textY} textColor={colors.strong} />
    </PlotAnnotation>
    {layout.headers.map((header, column) => (
      <PlotAnnotation key={column} x={header.x - header.text.width / 2} y={header.y} width={header.text.width} height={header.text.height}>
        <TextLines textLines={header.text} x={header.x} y={header.y} anchor="middle" textColor={colors.muted} />
      </PlotAnnotation>
    ))}
    {layout.lanes.map((lane) => <g key={lane.lane}>
      <use href={`#${ids.track}`} y={roundCoordinate(lane.y - track.y)} />
      {lane.cars.map((car, index) => <g key={index}>
        {car.wheels.map(([x, y], wheel) => <g key={wheel}>
          <circle cx={x} cy={y} r={WHEEL.radius} fill={palette.wheel} />
          <circle cx={x} cy={y} r={WHEEL.hub} fill={palette.hub} />
        </g>)}
        <StyleSolid faces={car.faces} color={cars[car.kind]} treatment={paint} />
        {car.seams.map((seam, at) => (
          <polyline key={at} points={pointList(seam)} fill="none" stroke={seamColor(car.kind)} strokeWidth={1} strokeLinejoin="round" />
        ))}
      </g>)}
      <PlotAnnotation x={lane.name.x} y={lane.name.y} width={lane.name.text.width} height={lane.name.text.height}>
        <TextLines textLines={lane.name.text} x={lane.name.x} y={lane.name.y} textColor={colors.strong} />
      </PlotAnnotation>
      {lane.values.map((value, column) => (
        <PlotAnnotation key={column} x={value.x - value.text.width / 2} y={value.y} width={value.text.width} height={value.text.height}>
          <TextLines textLines={value.text} x={value.x} y={value.y} anchor="middle" textColor={colors.strong} />
        </PlotAnnotation>
      ))}
    </g>)}
    {layout.periodLabels.map((label, index) => (
      <PlotAnnotation key={index} x={label.x - label.text.width / 2} y={label.y} width={label.text.width} height={label.text.height}>
        <TextLines textLines={label.text} x={label.x} y={label.y} anchor="middle" textColor={colors.muted} />
      </PlotAnnotation>
    ))}
  </g>;
}
