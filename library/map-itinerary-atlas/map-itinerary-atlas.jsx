import React from "react";
import {
  Connector, Marker, Surface, TextFitError, TitleBlock, evenCeil, geographicMap, markerExtent,
  mixHex, readableInk, seriesColors, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const ATLAS = { size: 202, gap: 12, padding: 12 };
const END_KINDS = ["hollow", "solid"];
const PIN_REACH = END_KINDS.reduce((reach, kind) => reach + markerExtent("sm", kind), 0);
const RAD = Math.PI / 180;
const LAND_TICKS_PER_PIXEL = 10;

function midpoint(a, b) {
  const vectors = [a, b].map(({ latitude, longitude }) => {
    const lat = latitude * RAD, lon = longitude * RAD;
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  });
  const [x, y, z] = vectors[0].map((value, axis) => value + vectors[1][axis]);
  if (Math.hypot(x, y, z) === 0) throw new TextFitError("The route midpoint cannot be resolved at atlas precision");
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

function pathDelta(ticks) {
  const value = String(ticks / LAND_TICKS_PER_PIXEL).replace(/^(-?)0\./, "$1.");
  return ticks < 0 ? value : ` ${value}`;
}

function compactLandPath(features) {
  return features.flatMap(({ polygons }) => polygons.flatMap((polygon) => polygon.map((ring) => {
    const [[x, y], ...points] = ring.map(([x, y]) => [Math.round(x * LAND_TICKS_PER_PIXEL), Math.round(y * LAND_TICKS_PER_PIXEL)]);
    let lastX = x, lastY = y;
    const steps = points.map(([nextX, nextY]) => {
      const step = pathDelta(nextX - lastX) + pathDelta(nextY - lastY);
      lastX = nextX;
      lastY = nextY;
      return step;
    });
    return `M${x / LAND_TICKS_PER_PIXEL} ${y / LAND_TICKS_PER_PIXEL}l${steps.join("").trimStart()}Z`;
  }))).join("");
}

export function layoutItineraryAtlas({ nodes }, measureText, options, label) {
  const style = styleText(options);
  const maxWidth = ATLAS.size - 2 * ATLAS.padding;
  const legs = nodes.slice(1).map((to, index) => {
    const from = nodes[index];
    const map = geographicMap({
      width: ATLAS.size, height: ATLAS.size, projection: "orthographic", center: midpoint(from, to), padding: ATLAS.padding,
    });
    const ends = [from, to].map(({ longitude, latitude }) => [longitude, latitude]);
    const points = ends.map(map.point);
    if (points.some((point) => !point)) throw new TextFitError(`Leg ${index + 1} is too close to antipodal to resolve both endpoints at atlas precision`);
    const path = map.route(...ends);
    if (!path) throw new TextFitError(`Leg ${index + 1} has no measurable arc at atlas precision`);
    const separation = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1]);
    const close = separation < PIN_REACH + 2;
    const title = label("{from} to {to}", { from: from.label, to: to.label });
    const block = wrapTitleBlock({
      eyebrow: label("Leg {number}", { number: index + 1 }), title,
      description: close ? label("Endpoints are close at this globe scale") : undefined,
    }, {
      measureText, style, maxWidth,
      wordCap: Math.ceil(Math.max(maxWidth, measureText(from.label, style.title), measureText(to.label, style.title))),
    });
    const land = compactLandPath(map.features);
    return { map, land, points, path, block, close };
  });
  const page = evenCeil(Math.max(ATLAS.size, ...legs.map(({ block }) => block.width + 2 * ATLAS.padding)));
  return {
    legs, page,
    width: legs.length * page + (legs.length - 1) * ATLAS.gap,
    height: evenCeil(ATLAS.size + 24 + Math.max(...legs.map(({ block }) => block.height))),
  };
}

export function ItineraryAtlasBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { legs, page, height } = layout;
  const inks = seriesColors(legs.length, { theme, palette: colors.palette });
  return <g>{legs.map(({ map, land, path, points, block, close }, index) => {
    const hue = inks[index];
    const landFill = mixHex(hue, colors.surface, 0.79);
    const routeInk = [colors.soft, colors.surface, landFill]
      .reduce((mark, fill) => readableInk(mark, colors.contrast, fill, 3), hue);
    return <g key={index} transform={`translate(${index * (page + ATLAS.gap)} 0)`}>
      <Surface x={0} y={0} width={page} height={height} fill={colors.soft} border={false} />
      <g transform={`translate(${(page - ATLAS.size) / 2} 0)`}>
        <path d={map.outline} fill={colors.surface} stroke={colors.edge} />
        <path d={map.graticule} fill="none" stroke={colors.edge} strokeWidth={0.7} />
        <path d={land} fill={landFill} />
        <path d={path} fill="none" stroke={routeInk} strokeWidth={2.5} />
        {points.map(([x, y], endpoint) => close
          ? <circle key={endpoint} cx={x} cy={y} r={endpoint ? 2 : 3}
            fill={endpoint ? routeInk : colors.surface} stroke={routeInk} strokeWidth={0.7} />
          : <Marker key={endpoint} x={x} y={y} size="sm" color={routeInk} kind={END_KINDS[endpoint]} />)}
      </g>
      <Connector x1={ATLAS.padding} x2={page - ATLAS.padding} y1={ATLAS.size} y2={ATLAS.size}
        color={routeInk} lineWidth={1} head={{ length: 5, halfWidth: 4 }} headStyle="open" />
      <TitleBlock titleBlock={block} x={ATLAS.padding} y={ATLAS.size + 10} />
    </g>;
  })}</g>;
}
