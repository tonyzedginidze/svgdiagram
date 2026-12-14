import React from "react";
import {
  StyleSolid,
  TextLines,
  TYPE_SCALE,
  evenCeil,
  isometricProjection,
  mixHex,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";

// Front-center station positions are the observations; constant separate material planes resolve the crossings.
const RIBBON = Object.freeze({ thickness: 44, pitch: 112, interval: 236, plateau: 26, lead: 160, tail: 40, nameWidth: 140, padding: 14, samples: 64, layer: 20, headingGap: 18, stationGap: 24, margin: 16 });
const BACK = Object.freeze([-7, -11]);
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });

function intervalPoint(x1, y1, x2, y2, t) {
  const s = 1 - t;
  return [x1 + (x2 - x1) * (1.5 * s * t + t ** 3), y1 + (y2 - y1) * (3 * t ** 2 - 2 * t ** 3)];
}

function profileCenters(values, stations, rankY) {
  const points = [[0, rankY(values[0])], [stations[0] + RIBBON.plateau, rankY(values[0])]];
  for (let interval = 0; interval < 2; interval++) {
    const x1 = stations[interval] + RIBBON.plateau, x2 = stations[interval + 1] - RIBBON.plateau;
    for (let step = 1; step <= RIBBON.samples; step++) points.push(intervalPoint(x1, rankY(values[interval]), x2, rankY(values[interval + 1]), step / RIBBON.samples));
    points.push([stations[interval + 1] + (interval ? RIBBON.tail : RIBBON.plateau), rankY(values[interval + 1])]);
  }
  return points;
}

function profileFaces(project, centers, thickness, layer) {
  const upper = centers.map(([x, y]) => [x, y - thickness / 2]);
  const lower = centers.map(([x, y]) => [x, y + thickness / 2]);
  const at = ([x, y], back = false) => project([x / 2 + layer + (back ? BACK[0] : 0), -x / 2 + layer + (back ? BACK[1] : 0), 2 * layer / Math.sqrt(3) - y]);
  return {
    top: [...upper.map(point => at(point)), ...[...upper].reverse().map(point => at(point, true))],
    sides: [
      { facing: "right", points: [at(upper.at(-1)), at(lower.at(-1)), at(lower.at(-1), true), at(upper.at(-1), true)] },
      { facing: "left", points: [...upper.map(point => at(point)), ...[...lower].reverse().map(point => at(point))] },
    ],
  };
}

export function layoutRankRibbons(parameters, measureText, options) {
  const textStyle = styleText(options);
  const heading = wrapLines(parameters.valueLabel, { style: TYPE_SCALE.bodyStrong, maxWidth: 420, wordCap: Infinity, measureText });
  const periods = parameters.periods.map(period => wrapLines(period, { style: textStyle.title, maxWidth: 160, wordCap: Infinity, measureText }));
  const entries = parameters.series.map(entry => ({ ...entry, nameBlock: wrapLines(entry.name, { style: textStyle.title, maxWidth: RIBBON.nameWidth, wordCap: Infinity, measureText }) }));
  const numerals = [1, 2, 3].map(rank => wrapLines(String(rank), { style: textStyle.title, maxWidth: 40, measureText }));
  const thickness = evenCeil(Math.max(RIBBON.thickness, ...entries.map(entry => entry.nameBlock.height + RIBBON.padding * 2)));
  const pitch = evenCeil(Math.max(RIBBON.pitch, thickness * 2 + 20));
  const lead = evenCeil(Math.max(RIBBON.lead, ...entries.map(entry => entry.nameBlock.width + RIBBON.padding * 2 + 24)));
  const span = evenCeil(Math.max(RIBBON.interval, pitch * 2.1, ...periods.slice(1).map((period, index) => (period.width + periods[index].width) / 2 + 28)));
  const stations = [lead, lead + span, lead + span * 2];
  const headHeight = Math.max(...periods.map(period => period.height));
  const roofReach = -(BACK[0] + BACK[1]) / Math.sqrt(3);
  const firstY = RIBBON.margin + heading.height + RIBBON.headingGap + headHeight + RIBBON.stationGap + thickness / 2 + roofReach;
  const rankY = rank => firstY + (rank - 1) * pitch;
  const project = isometricProjection({ x: RIBBON.margin, y: 0, ...PROJECTION });
  const ribbons = entries.map((entry, index) => {
    const centers = profileCenters(entry.values, stations, rankY);
    return {
      ...entry, centers, faces: profileFaces(project, centers, thickness, index * RIBBON.layer),
      name: { block: entry.nameBlock, x: RIBBON.margin + RIBBON.padding, y: rankY(entry.values[0]) - entry.nameBlock.height / 2 },
      stations: entry.values.map((rank, at) => ({ rank, point: [RIBBON.margin + stations[at], rankY(rank)], block: numerals[rank - 1], x: RIBBON.margin + stations[at], y: rankY(rank) - numerals[rank - 1].height / 2 })),
    };
  });
  const crossings = [];
  for (let interval = 0; interval < 2; interval++) {
    ribbons.forEach((ribbon, index) => ribbons.slice(index + 1).forEach((other, relative) => {
      if ((ribbon.values[interval] - other.values[interval]) * (ribbon.values[interval + 1] - other.values[interval + 1]) >= 0) return;
      const under = index, over = index + 1 + relative;
      crossings.push({ interval, under, over, point: [RIBBON.margin + (stations[interval] + stations[interval + 1]) / 2, (rankY(ribbon.values[interval]) + rankY(other.values[interval])) / 2] });
    }));
  }
  return {
    ribbons, crossings, thickness, pitch,
    stationX: stations.map(x => RIBBON.margin + x), rankY: [1, 2, 3].map(rankY),
    heading: { block: heading, x: RIBBON.margin, y: RIBBON.margin },
    periods: periods.map((block, index) => ({ block, x: RIBBON.margin + stations[index], y: RIBBON.margin + heading.height + RIBBON.headingGap })),
    width: evenCeil(Math.max(RIBBON.margin + stations[2] + RIBBON.tail + BACK[0] - BACK[1], ...periods.map((block, index) => RIBBON.margin + stations[index] + block.width / 2)) + RIBBON.margin),
    height: evenCeil(rankY(3) + thickness / 2 + RIBBON.margin),
  };
}

export function RankRibbonsBody({ layout, options }) {
  const theme = useTheme();
  const treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <PlotAnnotation x={layout.heading.x} y={layout.heading.y} width={layout.heading.block.width} height={layout.heading.block.height}><TextLines textLines={layout.heading.block} x={layout.heading.x} y={layout.heading.y} textColor={theme.colors.strong} /></PlotAnnotation>
    {layout.periods.map((period, index) => <PlotAnnotation key={index} x={(period.x) - period.block.width / 2} y={period.y} width={period.block.width} height={period.block.height}><TextLines textLines={period.block} x={period.x} y={period.y} anchor="middle" textColor={theme.colors.strong} /></PlotAnnotation>)}
    {layout.ribbons.map((ribbon, index) => <StyleSolid key={ribbon.id} faces={ribbon.faces} color={mixHex(options.accents[index], theme.colors.surface, 0.35)} treatment={treatment} labels={{ left: <g>
      <TextLines textLines={ribbon.name.block} x={ribbon.name.x} y={ribbon.name.y} />
      {ribbon.stations.map((station, at) => <TextLines key={at} textLines={station.block} x={station.x} y={station.y} anchor="middle" />)}
    </g> }} />)}
  </g>;
}
