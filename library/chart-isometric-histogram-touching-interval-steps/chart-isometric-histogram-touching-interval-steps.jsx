import React from "react";
import {
  englishLabels,
  Connector,
  DESIGN_STYLE_OPTIONS,
  PlotAnnotation,
  SOLID_FACE_RADIUS,
  StyleShape,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  evenCeil,
  isometricProjection,
  measureLines,
  measureNumericAxis,
  plotAnnotationCorners,
  prismFaceFills,
  prismFaces,
  roundCoordinate,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// The common zero edge and every count-height datum are on the front plane; depth adds no amount.
const PLOT = Object.freeze({ height: 220, minimumBin: 92, depth: 24, tick: 5, axisGap: 12 });
// Counts sit inside their own front interval when it is tall enough, otherwise just above its actual roof.
const LABEL = Object.freeze({ inset: 8, gap: 8, clearance: 6, maximumWidth: 300 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const frontPoint = (x, z) => [x / 2, -x / 2, z];
const allPoints = faces => [...faces.top, ...faces.sides.flatMap(side => side.points)];

export function layoutHistogramSteps({ bins, label, prefix, suffix }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const edges = [bins[0].start, ...bins.map(bin => bin.end)];
  const formatBoundary = amountFormatter(edges, undefined, localize.language);
  const formatCount = amountFormatter(bins.map(bin => bin.count), undefined, localize.language);
  const boundaries = edges.map(value => ({ value,
    text: measureLines([formatBoundary(value)], { style: TYPE_SCALE.small, measureText }) }));
  const counts = bins.map(bin => measureLines([formatCount(bin.count)], { style: textStyle.title, measureText }));
  const countTitle = measureLines([localize("Count")], { style: TYPE_SCALE.smallStrong, measureText });
  const axisTitle = wrapLines([label, [prefix, suffix].filter(Boolean).join("")].filter(Boolean).join(" · "), {
    style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.maximumWidth, wordCap: 440, measureText,
  });
  const numeric = measureNumericAxis(bins.every(bin => bin.count === 0) ? [0, 1] : [0, ...bins.map(bin => bin.count)], { language: localize.language,
    measureText, options: FIXED, length: PLOT.height,
  });
  const plotHeight = evenCeil(Math.max(PLOT.height,
    numeric.scale.minimumLength(numeric.ticks.map(tick => tick.text.height), 14)));
  const level = count => numeric.scale.position(count) * plotHeight;
  const binWidth = evenCeil(Math.max(PLOT.minimumBin,
    ...counts.map(count => count.width + (PLOT.depth + LABEL.clearance) * 2),
    ...boundaries.slice(1).map((boundary, index) => (boundary.text.width + boundaries[index].text.width) / 2 + PLOT.axisGap),
    axisTitle.width / bins.length));
  const plotWidth = bins.length * binWidth;
  bins.forEach((bin, index) => {
    if (bin.count > 0 && roundCoordinate(level(bin.count)) === 0) {
      throw new TextFitError(`Positive count in bin ${index + 1} collapses onto zero on the shared scale`);
    }
    bins.slice(index + 1).forEach(other => {
      if (bin.count !== other.count && roundCoordinate(level(bin.count)) === roundCoordinate(level(other.count))) {
        throw new TextFitError(`Distinct supplied counts ${bin.count} and ${other.count} collapse onto one height`);
      }
    });
  });
  const runs = [];
  bins.forEach((bin, index) => {
    if (bin.count === 0) return;
    const previous = runs.at(-1);
    if (previous?.at(-1) === index - 1) previous.push(index);
    else runs.push([index]);
  });

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const columns = bins.map((bin, index) => {
      const height = level(bin.count), left = index * binWidth, right = (index + 1) * binWidth;
      const frontLeft = frontPoint(left, 0), frontRight = frontPoint(right, 0);
      const footprint = [[frontLeft[0], frontLeft[1]], [frontRight[0], frontRight[1]],
        [frontRight[0], frontRight[1] - PLOT.depth], [frontLeft[0], frontLeft[1] - PLOT.depth]];
      const faces = bin.count === 0 ? null : prismFaces(project, footprint, 0, height);
      const inside = height >= counts[index].height + LABEL.inset * 2;
      return { index, bin, height, left: offsetX + left, right: offsetX + right,
        faces,
        roof: faces ? { ...faces, sides: faces.sides.filter(side => side.facing === "right") } : null,
        inside,
        count: { text: counts[index], x: offsetX + (left + right - counts[index].width) / 2,
          y: inside ? offsetY - height + LABEL.inset : offsetY - height
            - (bin.count > 0 ? PLOT.depth / Math.sqrt(3) : 0) - LABEL.gap - counts[index].height },
      };
    });
    const fronts = runs.map(indices => {
      const source = [[indices[0] * binWidth, 0], [indices[0] * binWidth, level(bins[indices[0]].count)]];
      indices.forEach((index, position) => {
        source.push([(index + 1) * binWidth, level(bins[index].count)]);
        const next = indices[position + 1];
        if (next !== undefined && bins[next].count !== bins[index].count) {
          source.push([(index + 1) * binWidth, level(bins[next].count)]);
        }
      });
      source.push([(indices.at(-1) + 1) * binWidth, 0]);
      return { indices, points: source.map(([x, height]) => project(frontPoint(x, height))) };
    });
    const xBoundaries = boundaries.map((boundary, index) => ({ ...boundary,
      x: offsetX + index * binWidth, y: offsetY + PLOT.tick + LABEL.gap }));
    const yTicks = numeric.ticks.map(tick => ({ ...tick,
      x: offsetX - PLOT.axisGap - tick.text.width,
      y: offsetY - tick.position * plotHeight - tick.text.height / 2 }));
    return {
      columns, fronts, xBoundaries, yTicks, offsetX, offsetY, plotHeight, plotWidth,
      countTitle: { text: countTitle, x: offsetX - PLOT.axisGap - countTitle.width,
        y: offsetY - plotHeight - countTitle.height - 16 },
      axisTitle: { text: axisTitle, x: offsetX + (plotWidth - axisTitle.width) / 2,
        y: offsetY + PLOT.tick + LABEL.gap + Math.max(...boundaries.map(boundary => boundary.text.height)) + 14 },
    };
  };
  const initial = place(0, 0);
  const points = [
    ...initial.columns.flatMap(column => column.faces ? allPoints(column.faces) : []),
    ...initial.columns.flatMap(column => plotAnnotationCorners({ ...column.count,
      width: column.count.text.width, height: column.count.text.height })),
    ...initial.xBoundaries.flatMap(boundary => [[boundary.x - boundary.text.width / 2, boundary.y],
      [boundary.x + boundary.text.width / 2, boundary.y + boundary.text.height]]),
    ...[...initial.yTicks, initial.countTitle, initial.axisTitle].flatMap(entry => [[entry.x, entry.y],
      [entry.x + entry.text.width, entry.y + entry.text.height]]),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(roundCoordinate(14 - minX), roundCoordinate(14 - minY)),
    width: evenCeil(maxX - minX + 28),
    height: evenCeil(maxY - minY + 28),
  };
}

export function HistogramStepsBody({ layout, options }) {
  const theme = useTheme();
  const color = options.accent ?? theme.colors.accent;
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.yTicks.map(tick => <g key={tick.value}>
      <Connector x1={layout.offsetX} y1={layout.offsetY - tick.position * layout.plotHeight}
        x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY - tick.position * layout.plotHeight}
        lineWidth={1} lineOpacity={0.25} head={false} />
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    {layout.columns.filter(column => column.roof).map(column => <StyleSolid key={column.index}
      faces={column.roof} color={color} treatment={treatment} />)}
    {layout.fronts.map((front, index) => <StyleShape key={index} points={front.points}
      color={prismFaceFills(color, theme).left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {front.indices.filter(index => layout.columns[index].inside).map(index => <TextLines key={index}
        textLines={layout.columns[index].count.text} x={layout.columns[index].count.x}
        y={layout.columns[index].count.y} />)}
    </StyleShape>)}
    {layout.columns.filter(column => !column.inside).map(column => <PlotAnnotation key={column.index}
      x={column.count.x} y={column.count.y} width={column.count.text.width} height={column.count.text.height}>
      <TextLines textLines={column.count.text} x={column.count.x} y={column.count.y} />
    </PlotAnnotation>)}
    <Connector x1={layout.offsetX} y1={layout.offsetY}
      x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY} lineWidth={1} head={false} />
    {layout.xBoundaries.map((boundary, index) => <g key={index}>
      <Connector x1={boundary.x} y1={layout.offsetY} x2={boundary.x}
        y2={layout.offsetY + PLOT.tick} lineWidth={1} head={false} />
      <TextLines textLines={boundary.text} x={boundary.x} y={boundary.y}
        anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {[layout.countTitle, layout.axisTitle].map((entry, index) => <TextLines key={index}
      textLines={entry.text} x={entry.x} y={entry.y} />)}
  </g>;
}
