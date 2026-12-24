import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  Connector,
  DESIGN_STYLE_OPTIONS,
  Marker,
  NumericAxis,
  PlotAnnotation,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxesOverlap,
  castShadow,
  cylinderFaces,
  decimalIntegerGrid,
  diagonalFloorPoint,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  markerExtent,
  measureCallout,
  measureNumericAxis,
  mixHex,
  plotAnnotationCorners,
  prismFaces,
  prismFaceFills,
  roundCoordinate,
  segmentBoxRange,
  shadowFootprint,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// Page-aligned floor diagonals preserve familiar numeric-axis reading; source coordinates never move.
const PLOT = Object.freeze({ width: 420, height: 240, maximumWidth: 700, maximumHeight: 400 });
// The visible roof center is the numeric datum. Base centers shift down by the uniform thickness.
const DISC = Object.freeze({ radius: 38 / Math.SQRT2, height: 8, footprintStep: 7.5, gap: 14 });
// All full caption rectangles and their straight leaders clear actual disc silhouettes and axis labels.
const LABEL = Object.freeze({ width: 210, gap: 12, clearance: 5 });
// The shallow plinth holds the grid, every disc footprint and every cast-shadow footprint.
const FLOOR = Object.freeze({ height: 12, sideInset: 12, backInset: 10, frontInset: 14, corner: 12 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([key, specification]) => [key, specification.default])));

const worldPoint = (x, y) => diagonalFloorPoint([x, -y * Math.sqrt(3)]);
const facePoints = faces => [...faces.top, ...faces.sides.flatMap(side => side.points)];
const pointBounds = points => ({
  left: Math.min(...points.map(point => point[0])),
  right: Math.max(...points.map(point => point[0])),
  top: Math.min(...points.map(point => point[1])),
  bottom: Math.max(...points.map(point => point[1])),
});
const textBounds = entry => {
  const [[left, top], [right, bottom]] = plotAnnotationCorners({
    ...entry, width: entry.text.width, height: entry.text.height,
  });
  return { left, top, right, bottom };
};
const asBox = (bounds, margin = 0) => ({
  x: bounds.left - margin, y: bounds.top - margin,
  width: bounds.right - bounds.left + margin * 2,
  height: bounds.bottom - bounds.top + margin * 2,
});
const corners = bounds => [[bounds.left, bounds.top], [bounds.right, bounds.bottom]];
const polygonArea = points => {
  const { values, exponent } = decimalIntegerGrid(points.flat());
  const twice = points.reduce((sum, point, index) => {
    const next = (index + 1) % points.length;
    return sum + values[index * 2] * values[next * 2 + 1] - values[index * 2 + 1] * values[next * 2];
  }, 0n);
  return Math.abs(Number(`${twice}e${exponent * 2}`)) / 2;
};

export function layoutBubbleFloor(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const { nodes, xAxis, yAxis, valueLabel, prefix, suffix } = parameters;
  const wrap = (text, style, maxWidth = LABEL.width) => wrapLines(text, {
    style, maxWidth, wordCap: Infinity, measureText,
  });
  const numeric = (values, length) => measureNumericAxis(
    values.every(value => value === 0) ? [0, 1] : [0, ...values],
    { language: localize.language, measureText, options: FIXED, length },
  );
  const xNumeric = numeric(nodes.map(node => node.x), PLOT.width);
  const yNumeric = numeric(nodes.map(node => node.y), PLOT.height);
  const formatX = amountFormatter(nodes.map(node => node.x), { suffix: xAxis.unit }, localize.language);
  const formatY = amountFormatter(nodes.map(node => node.y), { suffix: yAxis.unit }, localize.language);
  const formatSize = amountFormatter(nodes.map(node => node.value), { prefix, suffix }, localize.language);
  const xName = wrap([xAxis.label, xAxis.unit].filter(Boolean).join(" · "), textStyle.title, 300);
  const yName = wrap([yAxis.label, yAxis.unit].filter(Boolean).join(" · "), textStyle.title, 260);
  const largest = Math.max(...nodes.map(node => node.value));
  const measured = nodes.map((node, index) => {
    const radius = largest === 0 ? 0 : DISC.radius * Math.sqrt(node.value / largest);
    if (node.value > 0 && radius === 0) {
      throw new TextFitError(`Positive area for ${node.label} is too small to represent beside ${largest}`);
    }
    return {
      ...node, index, radius,
      positionX: xNumeric.scale.position(node.x),
      positionY: yNumeric.scale.position(node.y),
      callout: measureCallout({
        title: `${node.label} · ${formatSize(node.value)}`,
        description: `${xAxis.label}: ${formatX(node.x)}\n${yAxis.label}: ${formatY(node.y)}`,
      }, { maxWidth: LABEL.width, wordCap: 360, measureText,
        style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 4 } }),
    };
  });
  const width = evenCeil(Math.max(PLOT.width, xNumeric.length));
  const height = evenCeil(Math.max(PLOT.height,
    yNumeric.scale.minimumLength(yNumeric.ticks.map(tick => tick.text.height), 14)));
  let factor = 1;
  measured.forEach((node, index) => measured.slice(index + 1).forEach(other => {
    const dx = Math.abs(node.positionX - other.positionX) * width;
    const dy = Math.abs(node.positionY - other.positionY) * height;
    const horizontal = (node.radius + other.radius) * Math.SQRT2 + DISC.gap;
    const vertical = (node.radius + other.radius) * Math.sqrt(2 / 3) + DISC.height * 2 + DISC.gap;
    factor = Math.max(factor, Math.min(dx === 0 ? Infinity : horizontal / dx,
      dy === 0 ? Infinity : vertical / dy));
  }));
  const plotWidth = evenCeil(width * factor);
  const plotHeight = evenCeil(height * factor);
  if (!Number.isFinite(factor) || plotWidth > PLOT.maximumWidth || plotHeight > PLOT.maximumHeight) {
    throw new TextFitError("Supplied bubble positions do not leave clear area footprints within a compact numeric grid");
  }
  const distinctPositions = (values, scale, length, field) => values.forEach((value, index) => {
    values.slice(index + 1).forEach(other => {
      if (value !== other && roundCoordinate(scale.position(value) * length) === roundCoordinate(scale.position(other) * length)) {
        throw new TextFitError(`Distinct ${field} values ${value} and ${other} collapse on the numeric floor`);
      }
    });
  });
  distinctPositions([xNumeric.scale.min, ...nodes.map(node => node.x), xNumeric.scale.max], xNumeric.scale, plotWidth, "X");
  distinctPositions([yNumeric.scale.min, ...nodes.map(node => node.y), yNumeric.scale.max], yNumeric.scale, plotHeight, "Y");

  const projection = isometricProjection({ x: 0, y: 0, ...UNIT });
  const discs = measured.map(node => {
    const worldCenter = worldPoint(node.positionX * plotWidth,
      node.positionY * plotHeight - (node.value > 0 ? DISC.height : 0));
    const footprint = node.radius === 0 ? [worldCenter] : Array.from({ length: 360 / DISC.footprintStep }, (_, index) =>
      floorCirclePoint(worldCenter, node.radius, index * DISC.footprintStep));
    return { ...node, worldCenter, footprint };
  });
  const gridCorners = [[0, 0], [plotWidth, 0], [plotWidth, plotHeight], [0, plotHeight]]
    .map(([x, y]) => worldPoint(x, y));
  const floorPoints = [...gridCorners, ...discs.flatMap(disc => disc.footprint),
    ...discs.filter(disc => disc.value > 0).flatMap(disc => shadowFootprint(projection, disc.footprint, DISC.height))];
  const floorReach = pointBounds(floorPoints.map(point => projection([...point, 0])));
  const left = floorReach.left - FLOOR.sideInset, right = floorReach.right + FLOOR.sideInset;
  const top = floorReach.top - FLOOR.backInset, bottom = floorReach.bottom + FLOOR.frontInset;
  const outline = [
    [left + FLOOR.corner, top], [right - FLOOR.corner, top],
    [right, top + FLOOR.corner], [right, bottom - FLOOR.corner],
    [right - FLOOR.corner, bottom], [left + FLOOR.corner, bottom],
    [left, bottom - FLOOR.corner], [left, top + FLOOR.corner],
  ].map(([x, y]) => worldPoint(x, -y));

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const floor = prismFaces(project, outline, -FLOOR.height, FLOOR.height);
    const floorBounds = pointBounds(facePoints(floor));
    const placed = discs.map(disc => {
      const baseCenter = project([...disc.worldCenter, 0]);
      const center = project([...disc.worldCenter, disc.value > 0 ? DISC.height : 0]);
      const faces = disc.value === 0 ? null : cylinderFaces(project, [...disc.worldCenter, 0], disc.radius, DISC.height);
      const bounds = faces ? pointBounds(facePoints(faces)) : {
        left: center[0] - markerExtent("sm"), right: center[0] + markerExtent("sm"),
        top: center[1] - markerExtent("sm"), bottom: center[1] + markerExtent("sm"),
      };
      const area = faces ? polygonArea(faces.top) : 0;
      if (disc.value > 0 && area === 0) throw new TextFitError(`Positive area for ${disc.label} collapses after projection`);
      return { ...disc, center, baseCenter, faces, bounds, area,
        shadow: faces ? castShadow(project, disc.footprint, 0, DISC.height) : null };
    });
    placed.forEach((disc, index) => placed.slice(index + 1).forEach(other => {
      if (boxesOverlap(disc.bounds, other.bounds, DISC.gap / 2)) {
        throw new TextFitError(`Projected area silhouettes for ${disc.label} and ${other.label} overlap`);
      }
      if (disc.value !== other.value && disc.area === other.area) {
        throw new TextFitError(`Distinct area values for ${disc.label} and ${other.label} collapse after projection`);
      }
    }));
    const xAxisY = floorBounds.bottom + 12;
    const yAxisX = floorBounds.left - 12;
    const xTicks = xNumeric.ticks.map(tick => ({ ...tick,
      x: offsetX + tick.position * plotWidth - tick.text.width / 2,
      y: xAxisY + 8,
    }));
    const yTicks = yNumeric.ticks.map(tick => ({ ...tick,
      x: yAxisX - 10 - tick.text.width,
      y: offsetY - tick.position * plotHeight - tick.text.height / 2,
    }));
    const xTitle = { text: xName, x: offsetX + (plotWidth - xName.width) / 2,
      y: xAxisY + 18 + Math.max(...xTicks.map(tick => tick.text.height)) };
    const yTitle = { text: yName, x: yAxisX - Math.max(...yTicks.map(tick => tick.text.width)) - 10,
      y: offsetY - plotHeight - yName.height - 24 };
    const axisSegments = [
      [[offsetX, xAxisY], [offsetX + plotWidth, xAxisY]],
      [[yAxisX, offsetY], [yAxisX, offsetY - plotHeight]],
      ...xTicks.map(tick => [[offsetX + tick.position * plotWidth, xAxisY], [offsetX + tick.position * plotWidth, xAxisY + 4]]),
      ...yTicks.map(tick => [[yAxisX - 4, offsetY - tick.position * plotHeight], [yAxisX, offsetY - tick.position * plotHeight]]),
    ];
    const axisBounds = [...xTicks, ...yTicks, xTitle, yTitle].map(entry => textBounds(entry));
    const captionBounds = [];
    const leaderSegments = [];
    const labels = placed.map(disc => {
      const flankY = disc.baseCenter[1] - (disc.value === 0 ? 0 : DISC.height / 2);
      const candidates = ["right", "left"].flatMap(side => {
        const anchorX = side === "right" ? disc.bounds.right : disc.bounds.left;
        const x = anchorX + (side === "right" ? LABEL.gap : -LABEL.gap);
        const initialY = flankY - disc.callout.lineY;
        const candidate = {
          side, x, y: initialY, anchorX, anchorY: flankY,
          text: disc.callout.text,
          textX: side === "right" ? x + CALLOUT.gap : x - CALLOUT.gap - disc.callout.text.width,
          width: disc.callout.text.width,
          height: disc.callout.height,
        };
        const initialBounds = textBounds({ x: candidate.textX, y: initialY,
          text: { width: candidate.width, height: candidate.height } });
        const neighbors = [...placed.map(mark => mark.bounds), ...axisBounds, ...captionBounds]
          .filter(bounds => initialBounds.left < bounds.right + LABEL.clearance
            && initialBounds.right > bounds.left - LABEL.clearance);
        const positions = [initialY, ...neighbors.flatMap(bounds => [
          initialY + bounds.top - LABEL.clearance - initialBounds.bottom,
          initialY + bounds.bottom + LABEL.clearance - initialBounds.top,
        ])];
        return positions.map(y => ({ ...candidate, y }));
      }).sort((first, second) => Math.abs(first.y + disc.callout.lineY - flankY)
        - Math.abs(second.y + disc.callout.lineY - flankY));
      const selected = candidates.find(candidate => {
        const bounds = textBounds({ x: candidate.textX, y: candidate.y,
          text: { width: candidate.width, height: candidate.height } });
        if ([...placed.map(mark => mark.bounds), ...axisBounds, ...captionBounds]
          .some(obstacle => boxesOverlap(bounds, obstacle, LABEL.clearance))) return false;
        if ([...axisSegments, ...leaderSegments].some(([first, last]) => segmentBoxRange(first, last, asBox(bounds, LABEL.clearance)))) return false;
        const leader = [[candidate.x, candidate.y + disc.callout.lineY], [candidate.anchorX, candidate.anchorY]];
        if ([...placed.filter(mark => mark.index !== disc.index).map(mark => mark.bounds), ...axisBounds, ...captionBounds]
          .some(obstacle => segmentBoxRange(...leader, asBox(obstacle, LABEL.clearance)))) return false;
        candidate.bounds = bounds;
        candidate.leader = leader;
        return true;
      });
      if (!selected) throw new TextFitError(`No clear direct callout fits ${disc.label} at its actual numeric position`);
      captionBounds.push(selected.bounds);
      leaderSegments.push(selected.leader);
      return { ...selected, index: disc.index, callout: disc.callout };
    });
    return {
      floor, discs: placed, labels, xTicks, yTicks, xTitle, yTitle, axisBounds,
      plotWidth, plotHeight, offsetX, offsetY, xAxisY, yAxisX,
      xNumeric: { ...xNumeric, length: plotWidth },
    };
  };

  const initial = place(0, 0);
  const points = [
    ...facePoints(initial.floor),
    ...initial.discs.flatMap(disc => [...corners(disc.bounds), ...(disc.shadow ?? [])]),
    ...initial.axisBounds.flatMap(corners),
    ...initial.labels.flatMap(label => [...corners(label.bounds), ...label.leader]),
  ];
  const bounds = pointBounds(points);
  const keyText = wrap(`${valueLabel} · ${formatSize(largest)}`, textStyle.title, 300);
  const keyWidth = (largest === 0 ? markerExtent("sm") * 2 : DISC.radius * Math.SQRT2 * 2) + 18 + keyText.width;
  const keyHeight = Math.max(keyText.height, largest === 0 ? markerExtent("sm") * 2 : DISC.radius * Math.sqrt(2 / 3) * 2 + DISC.height);
  const bodyWidth = evenCeil(Math.max(bounds.right - bounds.left, keyWidth) + 28);
  const keyTop = evenCeil(bounds.bottom - bounds.top + 42);
  const keyX = (bodyWidth - keyWidth) / 2 + (largest === 0 ? markerExtent("sm") : DISC.radius * Math.SQRT2);
  const keyY = keyTop + (largest === 0 ? markerExtent("sm") : DISC.radius * Math.sqrt(2 / 3) + DISC.height);
  const keyProjection = isometricProjection({ x: keyX, y: keyY, ...UNIT });
  return {
    ...place(roundCoordinate(14 - bounds.left), roundCoordinate(14 - bounds.top)),
    width: bodyWidth,
    height: evenCeil(keyTop + keyHeight + 14),
    key: {
      text: keyText,
      textX: keyX + (largest === 0 ? markerExtent("sm") : DISC.radius * Math.SQRT2) + 18,
      textY: keyTop + (keyHeight - keyText.height) / 2,
      center: [keyX, keyY],
      faces: largest === 0 ? null : cylinderFaces(keyProjection, [0, 0, 0], DISC.radius, DISC.height),
    },
  };
}

export function BubbleFloorBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const color = mixHex(accent, theme.colors.surface, 0.35);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const floorTop = prismFaceFills(theme.colors.edge, theme).top;
  const grid = <g>
    {layout.xTicks.map(tick => <Connector key={`x-${tick.value}`}
      x1={layout.offsetX + tick.position * layout.plotWidth} y1={layout.offsetY}
      x2={layout.offsetX + tick.position * layout.plotWidth} y2={layout.offsetY - layout.plotHeight}
      lineWidth={1} lineOpacity={0.45} head={false} />)}
    {layout.yTicks.map(tick => <Connector key={`y-${tick.value}`}
      x1={layout.offsetX} y1={layout.offsetY - tick.position * layout.plotHeight}
      x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY - tick.position * layout.plotHeight}
      lineWidth={1} lineOpacity={0.45} head={false} />)}
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={treatment} labels={{ top: grid }} />
    {layout.discs.filter(disc => disc.shadow).map(disc => <SolidShadow key={disc.index} kind="cast" points={disc.shadow} />)}
    {layout.discs.map(disc => disc.faces
      ? <StyleSolid key={disc.index} faces={disc.faces} color={color} treatment={treatment} />
      : <Marker key={disc.index} x={disc.center[0]} y={disc.center[1]} size="sm" kind="hollow"
        color={accent} backdrop={floorTop} />)}
    <NumericAxis axis={layout.xNumeric} x={layout.offsetX} y={layout.xAxisY} />
    <Connector x1={layout.yAxisX} y1={layout.offsetY} x2={layout.yAxisX}
      y2={layout.offsetY - layout.plotHeight} lineWidth={1} head={false} />
    {layout.yTicks.map(tick => <g key={tick.value}>
      <Connector x1={layout.yAxisX - 4} y1={layout.offsetY - tick.position * layout.plotHeight}
        x2={layout.yAxisX} y2={layout.offsetY - tick.position * layout.plotHeight} lineWidth={1} head={false} />
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    {[layout.xTitle, layout.yTitle].map((entry, index) => <TextLines key={index}
      textLines={entry.text} x={entry.x} y={entry.y} />)}
    {layout.labels.map(label => <PlotAnnotation key={label.index}
      x={label.textX} y={label.y} width={label.width} height={label.height}>
      <Callout callout={label.callout} x={label.x} y={label.y} side={label.side}
        anchorX={label.anchorX} anchorY={label.anchorY} route="straight" marker={false} />
    </PlotAnnotation>)}
    {layout.key.faces
      ? <StyleSolid faces={layout.key.faces} color={color} treatment={treatment} />
      : <Marker x={layout.key.center[0]} y={layout.key.center[1]} size="sm" kind="hollow"
        color={accent} backdrop={theme.colors.soft} />}
    <TextLines textLines={layout.key.text} x={layout.key.textX} y={layout.key.textY} />
  </g>;
}
