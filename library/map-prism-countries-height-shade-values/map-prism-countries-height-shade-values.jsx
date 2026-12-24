import React from "react";
import {
  englishLabels,
  ColorScale, PlotAnnotation, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, evenCeil, extrudedWalls, geographicMap, measureColorScale,
  measureLines, mixHex, placePointLabels, plotAnnotationCorners, roundCoordinate, styleGeometry, useTheme, valuePosition, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The map: its projected width, the room it keeps around the framed countries, how far the ground is tilted away (the
// share of its depth that stays on the page), the tallest solid, and the smallest island that is raised with its country.
// raisedShare is the smallest island, as a share of its country's largest landmass, that is raised with it: smaller
// islands lie flat in the country's shade instead of standing as needles.
const MAP = Object.freeze({ width: 640, padding: 26, tilt: 0.7, maxHeight: 62, raised: 6, raisedShare: 0.05 });
// Paint: how far the lowest shade and flat neighbors are mixed toward the surface, how far the two kinds of wall are
// shaded toward the ink, and the rim that separates one top from the next.
const PAINT = Object.freeze({ lowest: 0.8, neighbor: 0.76, wallLight: 0.2, wallDark: 0.36, rimWidth: 0.8 });
// A country's label: how wide it may run, how far one long word may widen it, the dot on the solid's top, the room
// between dot and label, how much further a label may sit on a leader, and the room labels may take outside the map.
const LABEL = Object.freeze({ maxWidth: 108, wordCap: Infinity, dot: 3, gap: 5, leader: 26, margin: 26, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 }) });
// The key under the map: the room above it, under its heading, and between the scale and its note.
const KEY = Object.freeze({ gap: 12, headingGap: 8, noteGap: 24 });

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const ringPath = (ring) => `${ring.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join("")}Z`;

export function layoutPrismMap({ valueLabel, unit, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const map = geographicMap({ width: MAP.width, projection: "azimuthalEqualArea", focus: nodes.map((node) => node.id), padding: MAP.padding });
  const values = nodes.map((node) => node.value), lowest = Math.min(...values), highest = Math.max(...values);
  const format = amountFormatter(values, undefined, localize.language), valueOf = new Map(nodes.map((node) => [node.id, node.value]));
  const heightOf = (value) => (highest > 0 ? roundCoordinate((MAP.maxHeight * value) / highest) : 0);
  const ground = ([x, y]) => [roundCoordinate(x), roundCoordinate(y * MAP.tilt)];
  // Rings keep one copy of each corner: a closing copy of the first point would add an edge without length.
  const outline = (polygon) => {
    const ring = polygon[0].map(ground);
    return ring.filter(([x, y], index) => {
      const [nextX, nextY] = ring[(index + 1) % ring.length];
      return x !== nextX || y !== nextY;
    });
  };

  const flat = [], solids = [];
  for (const feature of map.features) {
    const rings = feature.polygons.map(outline).filter((ring) => ring.length >= 3 && ringArea(ring) > 0);
    if (!valueOf.has(feature.id)) {
      flat.push(...rings);
      continue;
    }
    const value = valueOf.get(feature.id), height = heightOf(value);
    const mainland = Math.max(...rings.map(ringArea));
    const tall = rings.filter((ring) => height > 0 && ringArea(ring) >= Math.max(MAP.raised, mainland * MAP.raisedShare)), low = rings.filter((ring) => !tall.includes(ring));
    const lift = ([x, y]) => [x, roundCoordinate(y - height)];
    const tops = tall.map((ring) => ring.map(lift));
    const walls = tops.flatMap((top) => extrudedWalls(top, [0, height]));
    const [anchorX, anchorY] = ground(feature.anchor);
    solids.push({
      id: feature.id, name: feature.name, value, height,
      share: lowest === highest ? 1 : valuePosition(value, lowest, highest),
      south: Math.max(...rings.flat().map(([, y]) => y)),
      low, tops,
      lit: walls.filter((wall) => wall.facing === "top").map((wall) => wall.points), shaded: walls.filter((wall) => wall.facing !== "top").map((wall) => wall.points),
      anchor: [anchorX, roundCoordinate(anchorY - height)],
    });
  }
  // Seen from the south, a solid can only cover what lies north of it: paint from the north.
  solids.sort((first, second) => first.south - second.south);

  const labelStyle = { style: LABEL.style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText };
  const mapHeight = roundCoordinate(map.height * MAP.tilt);
  const bounds = { x: -LABEL.margin, y: -MAP.maxHeight - LABEL.margin, width: map.width + LABEL.margin * 2, height: mapHeight + MAP.maxHeight + LABEL.margin * 2 };
  const labelled = placePointLabels(solids.map((solid) => ({
    key: solid.id, x: solid.anchor[0], y: solid.anchor[1], reach: LABEL.dot + 1,
    text: wrapTitleBlock({ title: localize(solid.name), description: format(solid.value) }, labelStyle),
  })), { bounds, gap: LABEL.gap, round: true, leader: LABEL.leader });

  const annotations = labelled.map((point) => plotAnnotationCorners({ x: point.label.x, y: point.label.y, width: point.text.width, height: point.text.height }));
  const extents = [[0, 0], [map.width, mapHeight], ...solids.flatMap((solid) => solid.tops.flat()), ...annotations.flat()];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([x]) => x)), bottom = Math.max(...extents.map(([, y]) => y));
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);

  const heading = wrapEyebrow(`${valueLabel} (${unit})`, { maxWidth: MAP.width, measureText });
  const keyY = roundCoordinate(bottom + dy + KEY.gap), scaleY = keyY + heading.height + KEY.headingGap;
  const ranged = lowest !== highest;
  const colorScale = ranged ? measureColorScale({ low: format(lowest), high: format(highest) }, { measureText }) : null;
  const note = measureLines([localize("Height and shade are proportional to the value")], { style: TYPE_SCALE.small, measureText });
  const scaleWidth = colorScale ? colorScale.width + KEY.noteGap : 0, scaleHeight = Math.max(colorScale?.height ?? 0, note.height);
  return {
    width: evenCeil(Math.max(right - left + pad * 2, pad * 2 + scaleWidth + note.width)),
    height: evenCeil(scaleY + scaleHeight + pad),
    shift: [dx, dy],
    frame: { width: map.width, height: mapHeight },
    flat: flat.map(ringPath).join(""),
    solids: solids.map((solid) => ({
      id: solid.id, share: solid.share,
      low: solid.low.map(ringPath).join(""), tops: solid.tops.map(ringPath).join(""),
      lit: solid.lit.map(ringPath).join(""), shaded: solid.shaded.map(ringPath).join(""),
      dot: [roundCoordinate(solid.anchor[0] + dx), roundCoordinate(solid.anchor[1] + dy)],
    })),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: point.leader.first.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))), last: point.leader.last.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))) },
    })),
    key: {
      heading, x: pad, y: keyY,
      scale: colorScale && { colorScale, x: pad, y: roundCoordinate(scaleY + (scaleHeight - colorScale.height) / 2) },
      note: { textLines: note, x: pad + scaleWidth, y: roundCoordinate(scaleY + (scaleHeight - note.height) / 2) },
    },
  };
}

export function PrismMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const low = mixHex(accent, theme.colors.surface, PAINT.lowest), neighbor = mixHex(theme.colors.muted, theme.colors.surface, PAINT.neighbor);
  const shade = (share) => mixHex(low, accent, share);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <path className="map-neighbors" d={layout.flat} fill={neighbor} stroke={theme.colors.soft} strokeWidth={PAINT.rimWidth} strokeLinejoin="round" />
      {layout.solids.map((solid) => {
        const top = shade(solid.share);
        return <g key={solid.id} className="map-prism">
          {solid.low && <path d={solid.low} fill={top} stroke={theme.colors.soft} strokeWidth={PAINT.rimWidth} strokeLinejoin="round" />}
          {solid.lit && <path d={solid.lit} fill={mixHex(top, theme.colors.strong, PAINT.wallLight)} />}
          {solid.shaded && <path d={solid.shaded} fill={mixHex(top, theme.colors.strong, PAINT.wallDark)} />}
          {solid.tops && <path d={solid.tops} fill={top} stroke={mixHex(top, theme.colors.surface, 0.55)} strokeWidth={PAINT.rimWidth} strokeLinejoin="round" />}
        </g>;
      })}
    </g>
    {layout.solids.map((solid) => <circle key={solid.id} cx={solid.dot[0]} cy={solid.dot[1]} r={LABEL.dot} fill={theme.colors.strong} stroke={theme.colors.surface} strokeWidth={1} />)}
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <line x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} stroke={theme.colors.strong} strokeWidth={1} />}
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}>
        <TitleBlock titleBlock={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>)}
    <TextLines textLines={layout.key.heading} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
    {layout.key.scale && <ColorScale colorScale={layout.key.scale.colorScale} x={layout.key.scale.x} y={layout.key.scale.y} lowColor={low} highColor={accent} />}
    <TextLines textLines={layout.key.note.textLines} x={layout.key.note.x} y={layout.key.note.y} textColor={theme.colors.muted} />
  </g>;
}
