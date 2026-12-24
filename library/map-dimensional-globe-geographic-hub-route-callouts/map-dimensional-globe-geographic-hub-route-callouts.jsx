import React from "react";
import {
  englishLabels,
  Connector,
  Marker,
  Surface,
  TYPE_SCALE,
  TitleBlock,
  markerExtent,
  segmentBoxRange,
  TextFitError,
  mixHex,
  placePointLabels,
  roundCoordinate,
  useTheme,
  wrapTitleBlock,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";
import { LAND_RINGS, PLACES, projectPlace } from "./geography.js";

const GLOBE = Object.freeze({ radius: 224, margin: 16, labelGap: 12 });
const extent = markerExtent("md", "ring");
const cubicPoint = (points, t) => {
  const u = 1 - t;
  return [0, 1].map(axis => u ** 3 * points[0][axis] + 3 * u ** 2 * t * points[1][axis]
    + 3 * u * t ** 2 * points[2][axis] + t ** 3 * points[3][axis]);
};

export function layoutGlobe({ nodes, edges }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const measured = nodes.map(node => {
    const place = PLACES.find(place => place.id === node.id), projected = projectPlace(place.coordinates);
    const text = wrapTitleBlock({ title: localize(place.name), description: node.description }, {
      style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 3 },
      maxWidth: 124, wordCap: 220, measureText,
    });
    return { key: node.id, ...place, projected, text, reach: extent };
  });
  const radius = GLOBE.radius;
  const margin = Math.max(GLOBE.margin, ...measured.map(({ text }) => Math.max(text.width, text.height) / 2 + extent + GLOBE.labelGap));
  const center = radius + margin, size = center * 2;
  const points = measured.map(({ projected, ...point }) => ({ ...point,
    x: center + radius * projected.x, y: center + radius * projected.y, visibility: projected.visibility,
  }));
  for (const [index, point] of points.entries()) for (const other of points.slice(index + 1)) {
    if (Math.hypot(other.x - point.x, other.y - point.y) < point.reach + other.reach) {
      throw new TextFitError(`The exact ${point.name} and ${other.name} markers overlap at their supplied positions`);
    }
  }
  const routes = edges.map(edge => {
    const from = points.find(point => point.id === edge.from), to = points.find(point => point.id === edge.to);
    const horizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
    const sign = horizontal ? Math.sign(to.x - from.x) : Math.sign(to.y - from.y);
    const first = horizontal ? [from.x + sign * (extent + 1), from.y] : [from.x, from.y + sign * (extent + 1)];
    const last = horizontal ? [to.x - sign * (extent + 1), to.y] : [to.x, to.y - sign * (extent + 1)];
    const direction = horizontal ? [sign, 0] : [0, sign];
    const base = [roundCoordinate(last[0] - direction[0] * 9), roundCoordinate(last[1] - direction[1] * 9)];
    const middle = horizontal ? (first[0] + base[0]) / 2 : (first[1] + base[1]) / 2;
    const controls = horizontal ? [first, [middle, first[1]], [middle, base[1]], base]
      : [first, [first[0], middle], [base[0], middle], base];
    const sampled = Array.from({ length: 49 }, (_, index) => cubicPoint(controls, index / 48));
    const segments = sampled.slice(1).map((last, index) => ({ first: sampled[index], last }));
    const head = [last, [last[0] - direction[0] * 9 - direction[1] * 4, last[1] - direction[1] * 9 + direction[0] * 4],
      [last[0] - direction[0] * 9 + direction[1] * 4, last[1] - direction[1] * 9 - direction[0] * 4]];
    return { ...edge, first, last, base, controls, sampled, segments, head, orientation: horizontal ? "horizontal" : "vertical" };
  });
  for (const route of routes) for (const point of points) {
    if (point.id === route.from || point.id === route.to) continue;
    const reach = extent + 5;
    const obstacle = { x: point.x - reach, y: point.y - reach, width: reach * 2, height: reach * 2 };
    if (route.segments.some(segment => segmentBoxRange(segment.first, segment.last, obstacle)) || route.head.some((first, index) => segmentBoxRange(first, route.head[(index + 1) % 3], obstacle))) throw new TextFitError(`The supplied connection crosses the exact ${point.name} marker`);
  }
  const labels = placePointLabels(points, {
    bounds: { x: 0, y: 0, width: size, height: size }, reach: extent, gap: GLOBE.labelGap,
    obstacles: routes.flatMap(route => [...route.segments, ...route.head.map((first, index) => ({ first, last: route.head[(index + 1) % 3] }))]), round: true,
  });
  const land = LAND_RINGS.map(ring => ring.map(([x, y], index) =>
    `${index ? "L" : "M"}${roundCoordinate(center + x * radius)} ${roundCoordinate(center + y * radius)}`).join("") + "Z").join("");
  return { width: size, height: size, margin, center, radius, points, routes, labels, land };
}

export function GlobeBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const ocean = mixHex(accent, theme.colors.surface, 0.88);
  const land = mixHex(accent, theme.colors.surface, 0.67);
  return <g>
    <Surface x={layout.margin} y={layout.margin} width={layout.radius * 2} height={layout.radius * 2}
      radius="full" fill={ocean} border={false} lift={false}  />
    <path className="globe-land" d={layout.land} fill={land} fillRule="nonzero" />
    {layout.routes.map(route => <Connector key={`${route.from}-${route.to}`} x1={route.first[0]} y1={route.first[1]}
      x2={route.last[0]} y2={route.last[1]} route="curve" orientation={route.orientation}
      lineWidth={2} color={accent} head={{ length: 9, halfWidth: 4 }} />)}
    {layout.points.map(point => <Marker key={point.id} x={point.x} y={point.y} size="md" kind="ring"
      color={accent} finish="flat" depth="flat" backdrop={land} />)}
    {layout.labels.map(point => <PlotAnnotation key={point.id} x={point.label.x} y={point.label.y} width={point.text.width} height={point.text.height}><TitleBlock titleBlock={point.text} x={point.label.x} y={point.label.y}
      textColor={theme.colors.strong} mutedColor={theme.colors.muted} /></PlotAnnotation>)}
  </g>;
}
