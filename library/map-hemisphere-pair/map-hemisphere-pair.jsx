import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TextFitError, TitleBlock, amountFormatter, evenCeil, geographicMap, markerExtent,
  measureMarkerLabel, mixHex, placePointLabels, readableInk, segmentBoxRange, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const SIZE = 262;
const MAP_PADDING = 39;
const PIN_REACH = markerExtent("lg", "solid");
const DOT_RADIUS = 2.5;
const maps = [-90, 90].map((longitude) => geographicMap({
  width: SIZE, height: SIZE, projection: "orthographic", center: [longitude, 0], padding: MAP_PADDING,
}));

function pinLeader(point) {
  const x = point.label.x + PIN_REACH;
  const y = point.label.y + PIN_REACH;
  const length = Math.hypot(x - point.x, y - point.y);
  const dx = (x - point.x) / length, dy = (y - point.y) / length;
  return {
    x, y,
    first: [point.x + dx * DOT_RADIUS, point.y + dy * DOT_RADIUS],
    last: [x - dx * PIN_REACH, y - dy * PIN_REACH],
  };
}

function locatePins(entries) {
  const points = entries.map((entry, index) => {
    const [x, y] = entry.at;
    const nearAnother = entries.some(({ at }, i) => i !== index && Math.hypot(at[0] - x, at[1] - y) < PIN_REACH * 2 + 4);
    return {
      ...entry, x, y, reach: nearAnother ? DOT_RADIUS : PIN_REACH,
      ...(nearAnother && { text: { width: PIN_REACH * 2, height: PIN_REACH * 2 } }),
    };
  });
  const satisfies = (positions) => positions.every((point) => {
    const { first, last } = pinLeader(point);
    return positions.every((other) => point === other || !segmentBoxRange(first, last, other.label));
  });
  const labels = placePointLabels(points, {
    bounds: { x: 2, y: 2, width: SIZE - 4, height: SIZE - 4 },
    gap: 5, leader: 30, round: true, acceptLayout: satisfies,
  });
  const offsets = new Map(labels.map((point) => [point.index, pinLeader(point)]));
  return points.map((point) => ({ ...point, offset: offsets.get(point.index) }));
}

export function layoutHemispherePair({ nodes, unit, valueLabel }, measureText, options, localize = englishLabels) {
  const format = amountFormatter(nodes.map(({ value }) => value), { suffix: unit }, localize.language);
  const style = styleText(options);
  const fit = (title, description, maxWidth) =>
    wrapTitleBlock({ title, description }, {
      measureText, style, maxWidth,
      wordCap: Math.ceil(Math.max(maxWidth, measureText(title, style.title), description ? measureText(description, style.description) : 0)),
    });
  const entries = nodes.map(({ longitude, latitude, label, value }, index) => {
    const side = longitude < 0 ? 0 : 1;
    const at = maps[side].point([longitude, latitude]);
    if (!at) throw new TextFitError(`${label} cannot be shown at its exact coordinates on the hemisphere`);
    return {
      side, at, index,
      key: measureMarkerLabel(String(index + 1), { size: "lg", measureText }),
      block: fit(label, format(value), 155),
    };
  });
  const hemispheres = maps.map((map, side) => ({ map, pins: locatePins(entries.filter((entry) => entry.side === side)) }));
  const heading = fit(valueLabel, undefined, 280);
  const col = evenCeil(Math.max(SIZE, (heading.width + 28) / 2, ...entries.map(({ block }) => block.width + 70)));
  const row = Math.max(PIN_REACH * 2, ...entries.map(({ block }) => block.height)) + 14;
  return {
    entries, hemispheres, heading, col, row, width: col * 2,
    height: evenCeil(SIZE + heading.height + Math.ceil(entries.length / 2) * row + 20),
  };
}

export function HemispherePairBody({ layout }) {
  const { colors } = useTheme();
  const { entries, hemispheres, heading, col, row, width, height } = layout;
  const land = mixHex(colors.accent, colors.surface, 0.75);
  const markerInk = [colors.surface, colors.soft, land].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent,
  );
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {hemispheres.map(({ map, pins }, index) => <g key={index} transform={`translate(${index * col + (col - SIZE) / 2} 0)`}>
      <path d={map.outline} fill={colors.surface} stroke={colors.edge} />
      <path d={map.graticule} fill="none" stroke={colors.edge} strokeWidth={0.7} />
      <path d={map.features.map(({ path }) => path).join("")} fill={land} />
      <path d={map.borders} fill="none" stroke={colors.surface} strokeWidth={0.6} />
      {pins.map(({ x, y, offset, index }) => offset && <g key={index}>
        <Connector x1={offset.first[0]} y1={offset.first[1]} x2={offset.last[0]} y2={offset.last[1]} color={markerInk} lineWidth={1} />
        <circle cx={x} cy={y} r={DOT_RADIUS} fill={markerInk} />
      </g>)}
      {pins.map(({ index, x, y, key, offset }) =>
        <Marker key={index} x={offset?.x ?? x} y={offset?.y ?? y} size="lg" color={markerInk} label={key} kind="solid" />)}
    </g>)}
    <TitleBlock titleBlock={heading} x={14} y={SIZE} />
    {entries.map(({ key, block }, index) => {
      const x = index % 2 * col + 15, y = SIZE + heading.height + 10 + Math.floor(index / 2) * row;
      return <g key={index}>
        <Marker x={x + 14} y={y + row / 2} size="lg" color={markerInk} label={key} kind="solid" />
        <TitleBlock titleBlock={block} x={x + 38} y={y + (row - block.height) / 2} />
      </g>;
    })}
  </g>;
}
