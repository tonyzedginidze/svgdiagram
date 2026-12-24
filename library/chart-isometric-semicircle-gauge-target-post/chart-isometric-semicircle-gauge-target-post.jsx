import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, PlotAnnotation, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines,
  amountFormatter, boxFaces, castShadow, cylinderFaces, evenAngles, evenCeil, floorCirclePoint, isometricProjection,
  mixHex, plotAnnotationCorners, pointOnCircle, ringSectorFaces, ringSectorPaintOrder, roundCoordinate,
  shadowFootprint, styleGeometry, useTheme, valuePosition, wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// A continuous half-ring uses the same supplied bounds for its colored arc and its independent target post.
const RING = Object.freeze({ inner: 108, band: 38, height: 22, baseHeight: 14, start: 270, sweep: 180 });
const POST = Object.freeze({ width: 7, height: 38, outside: 12 });
const CENTER = Object.freeze({ width: 230, gap: 8, margin: 12, maxInner: 190 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).map(([name, specification]) => [name, specification.default])));
const solidPoints = faces => faces.sides ? [...faces.top, ...faces.sides.flatMap(side => side.points)] : [faces.top, faces.left, faces.right].flat();

export function layoutSemicircleGauge(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const format = amountFormatter([parameters.start, parameters.end, parameters.value, parameters.target], parameters, localize.language);
  const wrap = (value, style, maxWidth) => wrapLines(value, { style, maxWidth, wordCap: Infinity, measureText });
  const current = wrap(format(parameters.value), TYPE_SCALE.display, CENTER.width);
  const label = wrap(parameters.label, textStyle.title, CENTER.width);
  const target = wrap(`${parameters.targetLabel} ${format(parameters.target)}`, TYPE_SCALE.body, CENTER.width);
  const bounds = [parameters.start, parameters.end].map(value => wrap(format(value), TYPE_SCALE.smallStrong, 150));
  const centerWidth = Math.max(current.width, label.width, target.width);
  const inner = evenCeil(Math.max(RING.inner, (centerWidth / 2 + CENTER.margin) / Math.SQRT2));
  if (inner > CENTER.maxInner) throw new TextFitError("The complete current value and unit cannot fit the compact gauge center; express the supplied measure in a shorter unit");
  const outer = inner + RING.band;
  const fraction = valuePosition(parameters.value, parameters.start, parameters.end);
  const boundary = RING.start + fraction * RING.sweep;
  const targetAngle = RING.start + valuePosition(parameters.target, parameters.start, parameters.end) * RING.sweep;
  if ((parameters.value !== parameters.start && boundary === RING.start) || (parameters.value !== parameters.end && boundary === RING.start + RING.sweep)) {
    throw new TextFitError("The supplied current value creates a positive arc span that collapses in the bounded projection");
  }
  if ((parameters.target !== parameters.start && targetAngle === RING.start) || (parameters.target !== parameters.end && targetAngle === RING.start + RING.sweep)) {
    throw new TextFitError("The supplied target collapses onto a different bound in the bounded projection");
  }
  const targetPoint = floorCirclePoint([0, 0], outer + POST.outside, targetAngle);
  const post = { at: [targetPoint[0] - POST.width / 2, targetPoint[1] - POST.width / 2, RING.baseHeight], size: [POST.width, POST.width, POST.height] };
  const postFootprint = [[post.at[0], post.at[1]], [post.at[0] + POST.width, post.at[1]], [post.at[0] + POST.width, post.at[1] + POST.width], [post.at[0], post.at[1] + POST.width]];
  const circle = evenAngles(48).map(angle => pointOnCircle({ cx: 0, cy: 0, radius: outer, angle }));
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const shadowWorld = [...shadowFootprint(draft, circle, RING.height), ...shadowFootprint(draft, postFootprint, POST.height)];
  const centerHeight = current.height + label.height + target.height + CENTER.gap * 2;
  const centerReach = Math.hypot((centerWidth / 2 + CENTER.margin) / Math.SQRT2, Math.max(10, centerHeight - 10 + CENTER.margin) / Math.sqrt(2 / 3));
  const floorRadius = evenCeil(Math.max(centerReach, ...shadowWorld.map(([u, v]) => Math.hypot(u, v))) + 8);
  const sectors = [
    ...(fraction > 0 ? [{ kind: "current", startAngle: RING.start, endAngle: boundary }] : []),
    ...(fraction < 1 ? [{ kind: "remaining", startAngle: boundary, endAngle: RING.start + RING.sweep }] : []),
  ];
  const place = offset => {
    const project = isometricProjection({ ...offset, ...UNIT });
    const pieces = ringSectorPaintOrder(sectors).map(sector => {
      const faces = ringSectorFaces(project, [0, 0, RING.baseHeight], inner, outer, sector.startAngle, sector.endAngle, RING.height);
      if (!faces) throw new TextFitError(`The ${sector.kind} arc has a positive supplied span that collapses in projection`);
      return { ...sector, faces };
    });
    const centerTop = offset.y - RING.baseHeight - RING.height + 12;
    const endpoint = (index) => {
      const [u, v] = floorCirclePoint([0, 0], (inner + outer) / 2, RING.start + index * RING.sweep);
      const [x, y] = project([u, v, RING.baseHeight]);
      return { text: bounds[index], x: x - bounds[index].width / 2, y: y + 10 };
    };
    return {
      floor: cylinderFaces(project, [0, 0, 0], floorRadius, RING.baseHeight),
      pieces,
      post: boxFaces(project, post.at, post.size),
      ringShadow: castShadow(project, circle, RING.baseHeight, RING.height),
      postShadow: castShadow(project, postFootprint, RING.baseHeight, POST.height),
      endpoints: [endpoint(0), endpoint(1)],
      center: { x: offset.x, y: centerTop, width: centerWidth, height: centerHeight },
    };
  };
  const initial = place({ x: 0, y: 0 });
  const points = [
    ...solidPoints(initial.floor), ...solidPoints(initial.post), ...initial.pieces.flatMap(piece => solidPoints(piece.faces)),
    ...initial.ringShadow, ...initial.postShadow,
    ...initial.endpoints.flatMap(endpoint => plotAnnotationCorners({ ...endpoint, width: endpoint.text.width, height: endpoint.text.height })),
    [initial.center.x - centerWidth / 2, initial.center.y], [initial.center.x + centerWidth / 2, initial.center.y + centerHeight],
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return { ...place({ x: roundCoordinate(12 - minX), y: roundCoordinate(12 - minY) }), width: evenCeil(maxX - minX + 24), height: evenCeil(maxY - minY + 24), current, label, target, fraction, targetAngle };
}

function GaugeReadout({ layout }) {
  return <g>
    <TextLines textLines={layout.current} x={layout.center.x} y={layout.center.y} anchor="middle" />
    <TextLines textLines={layout.label} x={layout.center.x} y={layout.center.y + layout.current.height + CENTER.gap} anchor="middle" />
    <TextLines textLines={layout.target} x={layout.center.x} y={layout.center.y + layout.current.height + layout.label.height + CENTER.gap * 2} anchor="middle" />
  </g>;
}

export function SemicircleGaugeBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const currentColor = mixHex(accent, theme.colors.surface, 0.3);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={treatment} labels={{ top: <GaugeReadout layout={layout} /> }} />
    <SolidShadow kind="cast" points={layout.ringShadow} />
    <SolidShadow kind="cast" points={layout.postShadow} />
    {layout.pieces.map(piece => <StyleSolid key={piece.kind} faces={piece.faces} color={piece.kind === "current" ? currentColor : mixHex(theme.colors.rule, theme.colors.surface, 0.65)} treatment={treatment} />)}
    <StyleSolid faces={layout.post} color={theme.colors.strong} treatment={treatment} />
    {layout.endpoints.map((endpoint, index) => <PlotAnnotation key={index} x={endpoint.x} y={endpoint.y} width={endpoint.text.width} height={endpoint.text.height}><TextLines textLines={endpoint.text} x={endpoint.x} y={endpoint.y} /></PlotAnnotation>)}
  </g>;
}
