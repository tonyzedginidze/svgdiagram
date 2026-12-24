import React from "react";
import {
  englishLabels,
  Connector, Marker, SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, markerExtent, measureLines, mixHex, prismFaceFills, roundCoordinate,
  styleGeometry, styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks at the road's front from slightly above and to the right: each px of depth recedes shear px right and
// squash px up. Ramps stay shallower than squash / shear, or their surface would turn away from the viewer.
const VIEW = Object.freeze({ shear: 0.12, squash: 0.42 });
// The road is depth deep; its wall holds the value text with wallPad above and below and wallInset at each side. The value
// range spans plotHeight px. A landing is at least minLanding long and a ramp at least minRun long.
const ROAD = Object.freeze({ depth: 64, wallPad: 5, wallInset: 8, plotHeight: 168, minLanding: 64, minRun: 64, ticks: 4 });
// Each milestone's text column is width wide, gap from its neighbour; its date, title and description stack textGap apart.
const COLUMN = Object.freeze({ width: 124, gap: 18, textGap: 2 });
// A stem leaves stemGap below its text and is at least stemMin long before the highest landing's back edge.
const STEM = Object.freeze({ gap: 6, min: 18, marker: "sm" });
// Tick labels sit gap px left of the gridlines; the value note sits noteGap below the road.
const AXIS = Object.freeze({ gap: 10, noteGap: 16, noteSpace: 6 });

function project(origin, [u, v, z]) {
  return [roundCoordinate(origin.x + u + v * VIEW.shear), roundCoordinate(origin.y - z - v * VIEW.squash)];
}

export function layoutExtrudedRoad({ milestones, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = milestones.map((milestone) => milestone.value);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const valueTexts = values.map((value) => measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText }));
  const texts = milestones.map((milestone) => {
    const date = wrapLines(milestone.date, { style: TYPE_SCALE.bodyStrong, maxWidth: COLUMN.width, wordCap: Infinity, measureText });
    const title = wrapLines(milestone.title, { style: style.title, maxWidth: COLUMN.width, wordCap: Infinity, measureText });
    const description = wrapLines(milestone.description, { style: TYPE_SCALE.small, maxWidth: COLUMN.width, wordCap: Infinity, measureText });
    return { date, title, description, height: date.height + COLUMN.textGap + title.height + COLUMN.textGap + description.height };
  });

  const thickness = evenCeil(Math.max(...valueTexts.map((text) => text.height)) + ROAD.wallPad * 2);
  const landing = evenCeil(Math.max(ROAD.minLanding, ...valueTexts.map((text) => text.width + ROAD.wallInset * 2)));
  const columnWidth = Math.max(COLUMN.width, ...texts.flatMap(({ date, title, description }) => [date.width, title.width, description.width]));
  const pitch = Math.max(Math.ceil(columnWidth) + COLUMN.gap, landing + ROAD.minRun), run = pitch - landing;
  if (ROAD.plotHeight / run >= VIEW.squash / VIEW.shear) throw new Error("A ramp this steep would turn its surface away from the viewer");

  const scale = valueScale(values, { ticks: ROAD.ticks });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }), z: scale.position(value) * ROAD.plotHeight }));
  const axisWidth = Math.ceil(Math.max(...ticks.map((tick) => tick.text.width)));

  const rowHeight = Math.max(...texts.map((text) => text.height));
  const depthRise = ROAD.depth * VIEW.squash;
  const origin = { x: padding + axisWidth + AXIS.gap, y: roundCoordinate(padding + rowHeight + STEM.gap + STEM.min + depthRise + ROAD.plotHeight) };
  const at = (point) => project(origin, point);

  const landings = milestones.map((milestone, index) => {
    const start = index * pitch + run / 2, z = scale.position(milestone.value) * ROAD.plotHeight;
    return { index, start, end: start + landing, z };
  });
  // The road's top edge in [u, z], landing ends joined by ramps, and every face a viewer sees between them.
  const profile = landings.flatMap((item) => [[item.start, item.z], [item.end, item.z]]);
  const surfaces = profile.slice(0, -1).map(([u0, z0], index) => {
    const [u1, z1] = profile[index + 1];
    return { slope: (z1 - z0) / (u1 - u0), points: [at([u0, 0, z0]), at([u1, 0, z1]), at([u1, ROAD.depth, z1]), at([u0, ROAD.depth, z0])] };
  });
  const front = [...profile.map(([u, z]) => at([u, 0, z])), ...[...profile].reverse().map(([u, z]) => at([u, 0, z - thickness]))];
  const [endU, endZ] = profile.at(-1);
  const endCap = [at([endU, 0, endZ]), at([endU, ROAD.depth, endZ]), at([endU, ROAD.depth, endZ - thickness]), at([endU, 0, endZ - thickness])];

  const markerReach = markerExtent(STEM.marker);
  const stops = landings.map((item) => {
    const middle = (item.start + item.end) / 2, text = texts[item.index];
    const [x, y] = at([middle, ROAD.depth / 2, item.z]);
    const [wallX, wallY] = at([middle, 0, item.z]);
    return {
      index: item.index, text, value: valueTexts[item.index], x, y,
      textTop: padding, stemTop: roundCoordinate(padding + text.height + STEM.gap), stemBottom: roundCoordinate(y - markerReach),
      wallX, wallY: roundCoordinate(wallY + thickness / 2 - valueTexts[item.index].height / 2),
    };
  });

  const roadRight = Math.max(...endCap.map(([x]) => x));
  const lines = ticks.map((tick) => ({ ...tick, y: roundCoordinate(origin.y - tick.z) }));
  const gridLeft = padding + axisWidth + AXIS.gap / 2;
  const roadBottom = Math.max(...front.map(([, y]) => y), ...lines.map((line) => line.y + line.text.height / 2));
  const noteLabel = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const noteText = measureLines([localize("Landings evenly spaced: order only, not elapsed time")], { style: TYPE_SCALE.small, measureText });
  const noteY = roundCoordinate(roadBottom + AXIS.noteGap);
  const noteRight = gridLeft + noteLabel.width + AXIS.noteSpace + noteText.width;
  const right = Math.max(roadRight, noteRight, ...stops.map((stop) => stop.x + columnWidth / 2));
  return {
    width: evenCeil(right + padding),
    height: evenCeil(noteY + Math.max(noteLabel.height, noteText.height) + padding),
    surfaces, front, endCap, stops, gridLeft, gridRight: roundCoordinate(roadRight),
    ticks: lines, tickX: padding + axisWidth,
    note: { label: noteLabel, text: noteText, x: gridLeft, y: noteY, textX: roundCoordinate(gridLeft + noteLabel.width + AXIS.noteSpace) },
  };
}

export function ExtrudedRoadBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const fills = prismFaceFills(accent, theme);
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  // A flat stretch takes the lit top; a ramp darkens toward the upright shade by how steeply it tilts.
  const surfaceFill = (slope) => mixHex(fills.top, slope > 0 ? fills.left : fills.right, Math.abs(slope) / Math.hypot(1, slope));
  return <g>
    {layout.ticks.map((tick) => <g key={tick.value}>
      <Connector x1={layout.gridLeft} y1={tick.y} x2={layout.gridRight} y2={tick.y} lineWidth={1} dash={tick.value === 0 ? undefined : "dashed"} />
      <TextLines textLines={tick.text} x={layout.tickX} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    {layout.surfaces.map((surface, index) => <StyleShape key={index} points={surface.points} color={surfaceFill(surface.slope)} treatment={treatment} radius={0} />)}
    <StyleShape points={layout.endCap} color={fills.right} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={layout.front} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {layout.stops.map((stop) => <TextLines key={stop.index} textLines={stop.value} x={stop.wallX} y={stop.wallY} anchor="middle" />)}
    </StyleShape>
    {layout.stops.map((stop) => <g key={stop.index}>
      <Connector x1={stop.x} y1={stop.stemTop} x2={stop.x} y2={stop.stemBottom} lineWidth={1} color={theme.colors.muted} />
      <Marker x={stop.x} y={stop.y} size={STEM.marker} color={accent} />
      <TextLines textLines={stop.text.date} x={stop.x} y={stop.textTop} anchor="middle" textColor={accentShade(accent, theme)} />
      <TextLines textLines={stop.text.title} x={stop.x} y={stop.textTop + stop.text.date.height + COLUMN.textGap} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={stop.text.description} x={stop.x} y={stop.textTop + stop.text.date.height + stop.text.title.height + COLUMN.textGap * 2} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.label} x={layout.note.x} y={layout.note.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.textX} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
