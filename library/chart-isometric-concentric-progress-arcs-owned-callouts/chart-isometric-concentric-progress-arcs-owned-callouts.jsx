import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  DESIGN_STYLE_OPTIONS,
  PlotAnnotation,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxesOverlap,
  evenCeil,
  floorCirclePoint,
  intersectParts,
  isometricProjection,
  measureCallout,
  measureLines,
  mixHex,
  plotAnnotationCorners,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  segmentBoxRange,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// Every independent track shares one exact zero angle and a 270-degree full sweep.
const TRACK = Object.freeze({ inner: 44, band: 24, gap: 18, height: 8, start: 135, sweep: 270 });
// Readable single-line callouts occupy the open quarter; their pitch follows the actual track starts.
const LABEL = Object.freeze({ width: 220, gap: 18, clearance: 5, endpointGap: 10 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));

const solidPoints = faces => [...faces.top, ...faces.sides.flatMap(side => side.points)];
const annotationBounds = entry => {
  const [[left, top], [right, bottom]] = plotAnnotationCorners(entry);
  return { left, top, right, bottom };
};
const box = bounds => ({ x: bounds.left, y: bounds.top,
  width: bounds.right - bounds.left, height: bounds.bottom - bounds.top });

export function layoutConcentricProgress({ rows }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const format = amountFormatter(rows.map(row => row.value), { suffix: "%" }, localize.language);
  const captionExtent = plotAnnotationCorners({ x: 0, y: 0, width: 1, height: textStyle.title.lineSpacing });
  const radialPitch = evenCeil(Math.max(TRACK.band + TRACK.gap,
    (captionExtent[1][1] - captionExtent[0][1] + LABEL.clearance) * Math.sqrt(3)));
  const measured = rows.map((row, index) => {
    const inner = TRACK.inner + (rows.length - index - 1) * radialPitch;
    const outer = inner + TRACK.band;
    const boundary = TRACK.start + row.value / 100 * TRACK.sweep;
    if ((row.value > 0 && boundary === TRACK.start)
      || (row.value < 100 && boundary === TRACK.start + TRACK.sweep)) {
      throw new TextFitError(`The supplied percentage for ${row.title} collapses onto a different angular endpoint`);
    }
    const title = `${row.title} · ${format(row.value)}`;
    const titleWidth = measureLines([title], { style: textStyle.title, measureText }).width;
    const calloutWidth = Math.max(LABEL.width, titleWidth);
    const callout = measureCallout({ title }, {
      maxWidth: calloutWidth,
      wordCap: calloutWidth,
      measureText,
      style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 0 },
    });
    if (callout.text.title.lines.length !== 1) {
      throw new TextFitError(`The complete goal and percentage for ${row.title} need one readable callout line`);
    }
    return { ...row, index, inner, outer, boundary, callout };
  });
  const endLabels = [localize.decimal("0%"), localize.decimal("100%")].map(text => wrapLines(text, {
    style: TYPE_SCALE.smallStrong, maxWidth: 100, measureText,
  }));
  const outer = measured[0].outer;

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const tracks = measured.map(row => {
      const sectors = [
        ...(row.value > 0 ? [{ kind: "progress", startAngle: TRACK.start, endAngle: row.boundary }] : []),
        ...(row.value < 100 ? [{ kind: "remaining", startAngle: row.boundary, endAngle: TRACK.start + TRACK.sweep }] : []),
      ];
      const boundaryVertices = [row.inner, row.outer].flatMap(radius => [0, TRACK.height]
        .map(z => project([...floorCirclePoint([0, 0], radius, row.boundary), z])));
      const boundaryKeys = new Set(boundaryVertices.map(point => point.join(",")));
      const pieces = ringSectorPaintOrder(sectors).map(sector => {
        const faces = ringSectorFaces(project, [0, 0, 0], row.inner, row.outer,
          sector.startAngle, sector.endAngle, TRACK.height);
        if (!faces || !intersectParts(faces.top, faces.top).length) {
          throw new TextFitError(`The ${sector.kind} span for ${row.title} collapses after projection`);
        }
        if (row.value > 0 && row.value < 100) {
          faces.sides = faces.sides.filter(side => !side.points.every(point => boundaryKeys.has(point.join(","))));
        }
        return { ...sector, faces };
      });
      const anchor = project([...floorCirclePoint([0, 0], (row.inner + row.outer) / 2, TRACK.start), TRACK.height]);
      const x = offsetX + outer + LABEL.gap;
      const y = roundCoordinate(anchor[1] - row.callout.lineY);
      const textX = x + CALLOUT.gap;
      const bounds = annotationBounds({ x: textX, y, width: row.callout.text.width, height: row.callout.height });
      return { ...row, pieces, anchor, x, y, textX, bounds,
        leader: [[x, y + row.callout.lineY], anchor] };
    });
    const endpoints = endLabels.map((text, index) => {
      const angle = TRACK.start + index * TRACK.sweep;
      const point = project([...floorCirclePoint([0, 0], outer, angle), TRACK.height]);
      const entry = { text, x: point[0] + LABEL.endpointGap,
        y: index === 0 ? point[1] + TRACK.height + LABEL.endpointGap
          : point[1] - text.height - LABEL.endpointGap };
      return { ...entry, bounds: annotationBounds({ ...entry, width: text.width, height: text.height }) };
    });
    const polygons = tracks.flatMap(track => track.pieces.flatMap(piece => [piece.faces.top, ...piece.faces.sides.map(side => side.points)]));
    tracks.forEach((track, index) => {
      const labelBox = box(track.bounds);
      const clearsSilhouettes = polygons.every(polygon => !intersectParts(
        [[labelBox.x - LABEL.clearance, labelBox.y - LABEL.clearance],
          [labelBox.x + labelBox.width + LABEL.clearance, labelBox.y - LABEL.clearance],
          [labelBox.x + labelBox.width + LABEL.clearance, labelBox.y + labelBox.height + LABEL.clearance],
          [labelBox.x - LABEL.clearance, labelBox.y + labelBox.height + LABEL.clearance]], polygon,
      ).length);
      if (!clearsSilhouettes || tracks.some((other, otherIndex) => otherIndex !== index
        && boxesOverlap(track.bounds, other.bounds, LABEL.clearance))) {
        throw new TextFitError(`The complete label for ${track.title} has no clear space beside its track`);
      }
      if (endpoints.some(endpoint => boxesOverlap(track.bounds, endpoint.bounds, LABEL.clearance))) {
        throw new TextFitError(`The label for ${track.title} crosses a shared percentage endpoint`);
      }
      tracks.filter(other => other.index !== track.index).forEach(other => {
        if (segmentBoxRange(...track.leader, box(other.bounds))) {
          throw new TextFitError(`The leader for ${track.title} crosses the label for ${other.title}`);
        }
      });
    });
    return { tracks, endpoints };
  };

  const initial = place(0, 0);
  const points = [
    ...initial.tracks.flatMap(track => track.pieces.flatMap(piece => solidPoints(piece.faces))),
    ...initial.tracks.flatMap(track => [[track.bounds.left, track.bounds.top], [track.bounds.right, track.bounds.bottom], ...track.leader]),
    ...initial.endpoints.flatMap(endpoint => [[endpoint.bounds.left, endpoint.bounds.top], [endpoint.bounds.right, endpoint.bounds.bottom]]),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(roundCoordinate(14 - minX), roundCoordinate(14 - minY)),
    width: evenCeil(maxX - minX + 28),
    height: evenCeil(maxY - minY + 28),
  };
}

export function ConcentricProgressBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const progress = mixHex(accent, theme.colors.surface, 0.25);
  const remaining = mixHex(theme.colors.rule, theme.colors.surface, 0.45);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.tracks.flatMap(track => track.pieces.map(piece => <StyleSolid
      key={`${track.index}-${piece.kind}`} faces={piece.faces}
      color={piece.kind === "progress" ? progress : remaining} treatment={treatment} />))}
    {layout.tracks.map(track => <PlotAnnotation key={track.index} x={track.textX} y={track.y}
      width={track.callout.text.width} height={track.callout.height}>
      <Callout callout={track.callout} x={track.x} y={track.y} side="right"
        anchorX={track.anchor[0]} anchorY={track.anchor[1]} route="straight" marker={false} />
    </PlotAnnotation>)}
    {layout.endpoints.map((endpoint, index) => <PlotAnnotation key={index}
      x={endpoint.x} y={endpoint.y} width={endpoint.text.width} height={endpoint.text.height}>
      <TextLines textLines={endpoint.text} x={endpoint.x} y={endpoint.y} />
    </PlotAnnotation>)}
  </g>;
}
