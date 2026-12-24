import React from "react";
import {
  englishLabels,
  amountFormatter,
  Connector,
  contactShadow,
  evenCeil,
  isometricProjection,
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
  useTheme,
  valuePosition,
  visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen corner-on, so the period axis runs straight across the page and a rising value always rises on the
// page. Floor points are [station, back]: station runs across the page in px, back recedes along the floor's -v axis
// (up and to the right), the direction every ribbon, lane and the plinth extrude in.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// Each series is a thin wall whose front face stands square to the viewer, its top edge running straight between the
// exact heights at the period stations from one zero floor, extruded depth px back, so its lit top strip and its shaded
// end wall show.
const RIBBON = Object.freeze({ depth: 18, plotHeight: 150, minPlotHeight: 80, pastel: 0.4, contactSpread: 1.5 });
// A top face stays in view only while its edge rises less steeply than the extrusion on the page (30°); every rise is
// kept below this share of that slope, so the lit strip never thins to nothing.
const SLOPE = Object.freeze({ facing: 0.8, limit: 1 / Math.sqrt(3) });
// The gap between neighbouring lanes, grown in steps until every farther top strip and every end label is clear,
// and how far a nearer ribbon must stay below a farther profile.
const LANE = Object.freeze({ minGap: 14, step: 2, maxGap: 600, topClearance: 4 });
// Period stations: the smallest pitch, the room between labels, how long a label may run, and its padding on the plinth.
const PERIOD = Object.freeze({ minPitch: 50, gap: 10, maxWidth: 64, padding: 7 });
// The name and last value past each ribbon's end: gap from its end wall, wrap width, and clearance from everything else.
const END = Object.freeze({ gap: 10, lineGap: 1, maxWidth: 112, clearance: 3 });
// The plinth's room behind the shadows, in front of the nearest lane and beside the ribbons and labels, in floor px.
const FLOOR = Object.freeze({ margin: { back: 10, front: 14, side: 18 } });

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0), 0);
// Whether covers leave the whole polygon in view.
const isClear = (polygon, covers) => !covers.length || partsArea(visibleParts(polygon, covers)) >= ringArea(polygon) - 0.5;
const boxPolygon = ({ left, top, right, bottom }, grow = 0) => [[left - grow, top - grow], [right + grow, top - grow], [right + grow, bottom + grow], [left - grow, bottom + grow]];
const distinctRing = (points) => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});

// Every order of count lanes, the supplied order first.
function laneOrders(count) {
  if (count === 1) return [[0]];
  return laneOrders(count - 1).flatMap((order) => Array.from({ length: count }, (_, at) => [...order.slice(0, at), count - 1, ...order.slice(at)]))
    .sort((a, b) => a.join().localeCompare(b.join()));
}

// How far back the shadow of a solid this tall reaches across the floor.
function shadowReach(project, height) {
  return -Math.min(...shadowFootprint(project, [[0, 0]], height).map(([, v]) => v));
}

// The steepest rise between neighbouring periods, as a share of the highest value.
function steepestRise(series, highest) {
  if (highest === 0) return 0;
  return Math.max(0, ...series.flatMap((entry) => entry.values.slice(1).map((value, index) => (value - entry.values[index]) / highest)));
}

// The [u, v] grid point of a [station, back] floor point, and the floor point under a page point of the unshifted projection.
const floorPoint = ([station, back]) => [station / 2, -station / 2 - back];
const pageFloor = ([x, y]) => [x / UNIT.unitX + y / UNIT.unitY, -y / UNIT.unitY];

export function layoutAreaRibbons({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options), scale = geometry.textScale;
  const format = amountFormatter(series.flatMap((entry) => entry.values), { prefix, suffix }, localize.language);
  const periods = categories.map((label) => wrapLines(label, { style: style.description, maxWidth: PERIOD.maxWidth * scale, wordCap: Infinity, measureText }));
  const ends = series.map((entry) => {
    const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: END.maxWidth * scale, wordCap: Infinity, measureText });
    const name = wrap(entry.name, style.description), value = wrap(format(entry.values.at(-1)), style.title);
    return { name, value, width: Math.max(name.width, value.width), height: name.height + END.lineGap + value.height };
  });

  const highest = Math.max(...series.flatMap((entry) => entry.values));
  const rise = steepestRise(series, highest);
  const facingRise = SLOPE.facing * SLOPE.limit;
  const labelPitch = evenCeil(Math.max(PERIOD.minPitch, ...periods.map((label) => label.width + PERIOD.gap)));
  const plotHeight = highest === 0 ? 0 : Math.max(RIBBON.minPlotHeight, Math.min(RIBBON.plotHeight, rise > 0 ? (facingRise * labelPitch) / rise : RIBBON.plotHeight));
  const pitch = evenCeil(Math.max(labelPitch, (rise * plotHeight) / facingRise));
  const heights = series.map((entry) => entry.values.map((value) => roundCoordinate(valuePosition(value, 0, highest) * plotHeight)));
  const last = categories.length - 1, length = last * pitch;
  const origin = isometricProjection({ x: 0, y: 0, ...UNIT });
  // Lanes recede one behind the other, the first of order farthest back, each RIBBON.depth + gap behind the next.
  const lanesFor = (order, gap) => order.map((seriesIndex, lane) => ({ seriesIndex, back: (order.length - 1 - lane) * (RIBBON.depth + gap) }));

  const ribbonGeometry = (project, lane) => {
    const values = heights[lane.seriesIndex], at = (point, z) => project([...floorPoint(point), z]);
    const front = values.map((height, index) => [[index * pitch, lane.back], height]);
    const back = values.map((height, index) => [[index * pitch, lane.back + RIBBON.depth], height]);
    const start = [0, lane.back], end = [length, lane.back], endBack = [length, lane.back + RIBBON.depth], endHeight = values[last];
    const sides = [{ facing: "left", points: distinctRing([...front.map(([point, height]) => at(point, height)), at(end, 0), at(start, 0)]) }];
    if (endHeight > 0) sides.push({ facing: "right", points: [at(end, 0), at(endBack, 0), at(endBack, endHeight), at(end, endHeight)] });
    const footprint = [start, end, endBack, [0, lane.back + RIBBON.depth]];
    const shadow = [...front.map(([point]) => point), ...[...back].reverse().map(([[station, behind], height]) => [station, behind + shadowReach(project, height)])];
    const label = ends[lane.seriesIndex];
    const [endRight] = at(endBack, 0), [, foot] = at(end, 0);
    const labelTop = roundCoordinate(foot - label.height);
    return {
      faces: { top: [...front, ...[...back].reverse()].map(([point, height]) => at(point, height)), sides: values.some((height) => height > 0) ? sides : [] },
      footprint,
      shadow,
      clearance: [...front.map(([point, height]) => at(point, height)).map(([x, y]) => [x, y + LANE.topClearance]), ...[...back].reverse().map(([point, height]) => at(point, height))],
      box: { left: roundCoordinate(endRight + END.gap), top: labelTop, right: roundCoordinate(endRight + END.gap + label.width), bottom: labelTop + label.height },
    };
  };

  // Whether nearer ribbons leave every farther top strip in view, and every end label clears all ribbons and labels.
  const arrangementFits = (lanes) => {
    const ribbons = lanes.map((lane) => ribbonGeometry(origin, lane));
    const silhouettes = ribbons.map((ribbon) => [ribbon.faces.top, ...ribbon.faces.sides.map((side) => side.points)]);
    const stripsClear = ribbons.every((ribbon, lane) => isClear(ribbon.clearance, silhouettes.slice(lane + 1).flat()));
    const labelsClear = ribbons.every((ribbon, lane) => isClear(boxPolygon(ribbon.box, END.clearance), [
      ...silhouettes.flat(),
      ...ribbons.filter((_, other) => other !== lane).map((other) => boxPolygon(other.box)),
    ]));
    return stripsClear && labelsClear;
  };

  const { lanes } = laneOrders(series.length).map((order) => {
    for (let gap = LANE.minGap; gap <= LANE.maxGap; gap += LANE.step) {
      const candidate = lanesFor(order, gap);
      if (arrangementFits(candidate)) return { gap, lanes: candidate };
    }
    throw new Error("Area ribbons found no lane gap that keeps every top and end label in view");
  }).reduce((best, candidate) => (candidate.gap < best.gap ? candidate : best));

  // The plinth is extruded like the ribbons: a front square to the viewer that holds the period labels, and a back edge
  // behind every shadow, with each end running back along the extrusion.
  const planned = lanes.map((lane) => ribbonGeometry(origin, lane));
  const held = [
    ...planned.flatMap((ribbon) => [...ribbon.footprint, ...ribbon.shadow, ...boxPolygon(ribbon.box).map(pageFloor)]),
    ...periods.flatMap((label, index) => [[index * pitch - label.width / 2, 0], [index * pitch + label.width / 2, 0]]),
  ];
  const stations = held.map(([station]) => station), backs = held.map(([, behind]) => behind);
  const [left, right] = [Math.min(...stations) - FLOOR.margin.side, Math.max(...stations) + FLOOR.margin.side];
  const [front, rear] = [Math.min(...backs) - FLOOR.margin.front, Math.max(...backs) + FLOOR.margin.back];
  const floorOutline = [[left, front], [right, front], [right, rear], [left, rear]].map(floorPoint);
  const backmost = lanes[0].back + RIBBON.depth;
  const labelHeight = Math.max(...periods.map((label) => label.height));
  const bandHeight = evenCeil(labelHeight + PERIOD.padding * 2);

  // Each period's station line runs back from its label on the plinth's front through every lane's station.
  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const at = (point) => project([...floorPoint(point), 0]);
    return {
      floor,
      guides: categories.map((_, index) => [at([index * pitch, front]), at([index * pitch, backmost])]),
      periods: periods.map((label, index) => ({ label, x: at([index * pitch, front])[0], y: roundCoordinate(frontY + (bandHeight - label.height) / 2) })),
      ribbons: lanes.map((lane) => {
        const ribbon = ribbonGeometry(project, lane);
        return {
          seriesIndex: lane.seriesIndex,
          faces: ribbon.faces,
          shadows: ribbon.faces.sides.length > 0 && {
            cast: ribbon.shadow.map((point) => at(point)),
            contact: contactShadow(project, ribbon.footprint.map(floorPoint), 0, RIBBON.contactSpread),
          },
          end: { ...ends[lane.seriesIndex], box: ribbon.box },
        };
      }),
    };
  };

  const draft = place(origin);
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.ribbons.flatMap((ribbon) => [...ribbon.faces.top, ...ribbon.faces.sides.flatMap((side) => side.points), ...boxPolygon(ribbon.end.box)]),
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

function RibbonEnds({ ribbons }) {
  const { colors } = useTheme();
  return ribbons.map((ribbon, index) => <g key={index}>
    <TextLines textLines={ribbon.end.name} x={ribbon.end.box.left} y={ribbon.end.box.top} textColor={colors.muted} />
    <TextLines textLines={ribbon.end.value} x={ribbon.end.box.left} y={ribbon.end.box.top + ribbon.end.name.height + END.lineGap} textColor={colors.strong} />
  </g>);
}

export function AreaRibbonsBody({ layout, options }) {
  const theme = useTheme();
  const colors = layout.ribbons.length > 1
    ? seriesColors(layout.ribbons.length, { palette: options.palette || theme.colors.palette, theme })
    : [options.accent ?? theme.colors.accent];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const periodLabels = <g>{layout.periods.map((period, index) => <TextLines key={index} textLines={period.label} x={period.x} y={period.y} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: periodLabels, top: <RibbonEnds ribbons={layout.ribbons} /> }} />
    {layout.guides.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} />)}
    {layout.ribbons.map((ribbon, index) => ribbon.shadows && <SolidShadow key={index} kind="cast" points={ribbon.shadows.cast} />)}
    {layout.ribbons.map((ribbon, index) => ribbon.shadows && <SolidShadow key={index} kind="contact" points={ribbon.shadows.contact} />)}
    {layout.ribbons.map((ribbon, index) => <StyleSolid key={index} faces={ribbon.faces} color={mixHex(colors[ribbon.seriesIndex], theme.colors.surface, RIBBON.pastel)} treatment={paint} />)}
  </g>;
}
