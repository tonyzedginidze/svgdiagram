import React from "react";
import {
  englishLabels,
  Callout,
  Connector,
  Pill,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  amountFormatter,
  boxesOverlap,
  contactShadow,
  evenCeil,
  isometricProjection,
  markerExtent,
  measureCallout,
  measureLines,
  measurePill,
  mixHex,
  prismFaces,
  rampColors,
  roundCoordinate,
  styleGeometry,
  useTheme,
  valuePosition,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

const SQRT3 = Math.sqrt(3);
// The floor each input axis spans (px along u or v), widened up to maxSpan when close samples need room for their tick
// labels, and the height the whole value scale stands, from its lowest tick to its highest.
const PLOT = Object.freeze({ span: 300, maxSpan: 440, height: 190 });
// The shared light, from above and the +v side ([u, v, z], normalized): a level facet is lit like a box top, a facet
// turned toward +v like a box's left face, one turned toward +u like its shaded right face.
const LIGHT = (() => {
  const toward = [-0.45, 0.75, 1], length = Math.hypot(...toward);
  return Object.freeze({ u: toward[0] / length, v: toward[1] / length, z: toward[2] / length });
})();
// How far a facet's band color moves toward the light at a level facet's brightness (lit, as prismFaceFills' top) and
// at most when turned further toward the light; and toward shade at a +u face's brightness (shaded) and at most.
const SHADE = Object.freeze({ lit: 0.35, litMax: 0.5, shaded: 0.12, shadedMax: 0.24 });
// About how many value-scale ticks bound the shaded bands, and the lowest band's mix toward the card surface.
const BANDS = Object.freeze({ ticks: 6, faintest: 0.74 });
// Mesh lines along the exact grid: their ink opacity and width; seam is a same-color stroke closing hairline gaps
// between neighbouring facets.
const MESH = Object.freeze({ opacity: 0.24, width: 0.75, seam: 0.6, rimOpacity: 0.75 });
// The base plate: its thickness, its margin behind and left of the block, and its tick strips along the two front
// edges (tick length, the clear inset around each upright label, the least gap between neighbouring labels).
const PLATE = Object.freeze({ thickness: 10, edge: 12, tick: 6, inset: 5, labelGap: 6, contact: 3 });
// Axis titles sit this far below the plate's front faces and wrap within maxWidth.
const AXIS_TITLE = Object.freeze({ gap: 8, maxWidth: 220 });
// The band key: its step per band at least, bar thickness, and the gaps between its title, bar and tick labels.
const KEY = Object.freeze({ step: 34, thickness: 10, gap: 6, labelGap: 8 });
// The peak callout: its horizontal reach from the peak, the least rise of its leader, its wrap width, and the clearance
// kept from the block and the key.
const PEAK = Object.freeze({ reach: 30, rise: 36, maxWidth: 220, clearance: 14, marker: "md" });

// Clips a convex [u, v, z] polygon to the side of a height level that keep accepts.
function clipLevel(polygon, level, above) {
  const inside = (point) => (above ? point[2] >= level : point[2] <= level);
  return polygon.flatMap((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const kept = inside(point) ? [point] : [];
    if (inside(point) === inside(next)) return kept;
    const t = (level - point[2]) / (next[2] - point[2]);
    return [...kept, point.map((value, axis) => value + (next[axis] - value) * t)];
  });
}

const pageArea = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

const distinct = (points) => points.filter((point, index) => {
  const previous = points[(index - 1 + points.length) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});

// The parts of a convex polygon in each band between consecutive levels, projected, tagged with band index and the
// brightness the light gives the face.
function bandPieces(project, polygon, levels, brightness) {
  return levels.slice(1).flatMap((top, band) => {
    const part = clipLevel(clipLevel(polygon, levels[band], true), top, false);
    if (part.length < 3) return [];
    const points = distinct(part.map(project));
    return points.length >= 3 && pageArea(points) > 0.25 ? [{ band, brightness, points }] : [];
  });
}

// A facet's brightness under the light: its upward unit normal dotted with the light.
function facetBrightness([a, b, c]) {
  const ab = b.map((value, axis) => value - a[axis]), ac = c.map((value, axis) => value - a[axis]);
  let normal = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  if (normal[2] < 0) normal = normal.map((value) => -value);
  const length = Math.hypot(...normal);
  return (normal[0] * LIGHT.u + normal[1] * LIGHT.v + normal[2] * LIGHT.z) / length;
}

// One upright tick label: measured text, or the peak's input as a pill.
function tickLabel(text, peak, measureText) {
  if (peak) {
    const pill = measurePill(text, { size: "sm", measureText });
    return { pill, width: pill.width, height: pill.height };
  }
  const textLines = measureLines([text], { style: TYPE_SCALE.smallStrong, measureText });
  return { textLines, width: Math.ceil(textLines.width), height: textLines.height };
}

// The floor length an axis needs so neighbouring upright labels along its isometric edge clear each other: a step of d
// moves a label d across and d / sqrt(3) down the page, so either distance may separate them.
function axisSpan(samples, labels, name) {
  const range = samples.at(-1) - samples[0];
  const need = Math.max(...samples.slice(1).map((value, index) => {
    const [first, second] = [labels[index], labels[index + 1]];
    const apart = Math.min((first.width + second.width) / 2 + PLATE.labelGap, ((first.height + second.height) / 2 + PLATE.labelGap) * SQRT3);
    return (apart * range) / (value - samples[index]);
  }));
  const span = evenCeil(Math.max(PLOT.span, need));
  if (span > PLOT.maxSpan) throw new TextFitError(`${name} tick labels are too wide for how close their sample values sit; shorten the values' digits or space the samples more evenly`);
  return span;
}

const uprightReach = (block) => (block.width + block.height * SQRT3) / 2;
const axisText = (axis) => (axis.unit ? `${axis.label} (${axis.unit})` : axis.label);

export function layoutResponseSurface({ xAxis, yAxis, columns, rows, valueLabel, unit, cells }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const grid = rows.map(() => columns.map(() => 0));
  cells.forEach((cell) => { grid[cell.row][cell.column] = cell.value; });
  const values = cells.map((cell) => cell.value);
  const peak = cells.reduce((highest, cell) => (cell.value > highest.value ? cell : highest));
  const scale = valueScale(values, { ticks: BANDS.ticks });
  const heightOf = (value) => valuePosition(value, scale.min, scale.max) * PLOT.height;
  const levels = scale.ticks.map(heightOf);

  const formatX = amountFormatter(columns, undefined, localize.language), formatY = amountFormatter(rows, undefined, localize.language);
  const xLabels = columns.map((value, column) => tickLabel(formatX(value), column === peak.column, measureText));
  const yLabels = rows.map((value, row) => tickLabel(formatY(value), row === peak.row, measureText));
  const U = axisSpan(columns, xLabels, "Column"), V = axisSpan(rows, yLabels, "Row");
  const strip = PLATE.tick + evenCeil(Math.max(...[...xLabels, ...yLabels].map(uprightReach)) + PLATE.inset * 2);
  const uOf = (column) => ((columns[column] - columns[0]) / (columns.at(-1) - columns[0])) * U;
  // Row values rise toward the right along the front-right edge, so the lowest row sits at the front (v = V).
  const vOf = (row) => ((rows.at(-1) - rows[row]) / (rows.at(-1) - rows[0])) * V;
  const vertex = (row, column) => [uOf(column), vOf(row), heightOf(grid[row][column])];
  const project = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
  const lastRow = rows.length - 1, lastColumn = columns.length - 1;

  // Quads between neighbouring rows and columns, painted back to front (by u + v). Each splits along its
  // back-right/front-left diagonal into a back and a front triangle, so the front one always paints last.
  const quads = rows.slice(1).flatMap((_, row) => columns.slice(1).map((__, column) => {
    const [frontLeft, frontRight, backRight, backLeft] = [vertex(row, column), vertex(row, column + 1), vertex(row + 1, column + 1), vertex(row + 1, column)];
    return { row, column, depth: (frontLeft[0] + frontRight[0]) / 2 + (frontLeft[1] + backLeft[1]) / 2, corners: [backLeft, backRight, frontRight, frontLeft] };
  })).sort((a, b) => a.depth - b.depth);
  const paintIndex = new Map(quads.map((quad, index) => [`${quad.row}:${quad.column}`, index]));

  // The peak's grid lines out to the two front walls: down its column to the front row, along its row to the last column.
  const traces = [
    ...Array.from({ length: peak.row }, (_, step) => {
      const row = peak.row - step;
      return { from: [row, peak.column], to: [row - 1, peak.column], quads: [`${row - 1}:${peak.column - 1}`, `${row - 1}:${peak.column}`] };
    }),
    ...Array.from({ length: lastColumn - peak.column }, (_, step) => {
      const column = peak.column + step;
      return { from: [peak.row, column], to: [peak.row, column + 1], quads: [`${peak.row - 1}:${column}`, `${peak.row}:${column}`] };
    }),
  ].map((trace) => ({
    at: Math.max(...trace.quads.filter((key) => paintIndex.has(key)).map((key) => paintIndex.get(key))),
    points: [project(vertex(...trace.from)), project(vertex(...trace.to))],
  }));

  const facets = quads.map((quad, index) => {
    const [backLeft, backRight, frontRight, frontLeft] = quad.corners;
    const triangles = [[backLeft, backRight, frontLeft], [backRight, frontRight, frontLeft]];
    return {
      pieces: triangles.flatMap((triangle) => bandPieces(project, triangle, levels, facetBrightness(triangle))),
      edges: quad.corners.map(project),
      traces: traces.filter((trace) => trace.at === index).map((trace) => trace.points),
    };
  });

  // The two front walls, one convex strip per grid step so each band clips cleanly: the +v wall under the front row,
  // the +u wall under the last column.
  const leftStrips = columns.slice(1).map((_, column) => [[uOf(column), V, 0], [uOf(column + 1), V, 0], vertex(0, column + 1), vertex(0, column)]);
  const rightStrips = rows.slice(1).map((_, row) => [[U, vOf(row), 0], [U, vOf(row + 1), 0], vertex(row + 1, lastColumn), vertex(row, lastColumn)]);
  const walls = [
    ...leftStrips.flatMap((strip) => bandPieces(project, strip, levels, LIGHT.v)),
    ...rightStrips.flatMap((strip) => bandPieces(project, strip, levels, LIGHT.u)),
  ];
  const wallLines = [
    ...columns.slice(1, -1).map((_, index) => [project([uOf(index + 1), V, 0]), project(vertex(0, index + 1))]),
    ...rows.slice(1, -1).map((_, index) => [project([U, vOf(index + 1), 0]), project(vertex(index + 1, lastColumn))]),
  ];
  const rim = [...columns.map((_, column) => project(vertex(0, column))), ...rows.slice(1).map((_, row) => project(vertex(row + 1, lastColumn)))];
  const drops = [
    [project(vertex(0, peak.column)), project([uOf(peak.column), V, 0])],
    [project(vertex(peak.row, lastColumn)), project([U, vOf(peak.row), 0])],
  ].filter(([from, to]) => from[1] !== to[1]);

  const plateOutline = [[-PLATE.edge, -PLATE.edge], [U + strip, -PLATE.edge], [U + strip, V + strip], [-PLATE.edge, V + strip]];
  const plate = prismFaces(project, plateOutline, -PLATE.thickness, PLATE.thickness);
  const labelAt = (block, [x, y], peakTick) => ({ ...block, peakTick, x: roundCoordinate(block.pill ? x - block.width / 2 : x), y: roundCoordinate(y - block.height / 2) });
  const labelBand = PLATE.tick + (strip - PLATE.tick) / 2;
  const ticks = [
    ...columns.map((_, column) => ({ peakTick: column === peak.column, points: [project([uOf(column), V, 0]), project([uOf(column), V + PLATE.tick, 0])] })),
    ...rows.map((_, row) => ({ peakTick: row === peak.row, points: [project([U, vOf(row), 0]), project([U + PLATE.tick, vOf(row), 0])] })),
  ];
  const tickLabels = [
    ...xLabels.map((block, column) => labelAt(block, project([uOf(column), V + labelBand, 0]), column === peak.column)),
    ...yLabels.map((block, row) => labelAt(block, project([U + labelBand, vOf(row), 0]), row === peak.row)),
  ];
  const shadow = contactShadow(project, [[0, 0], [U, 0], [U, V], [0, V]], 0, PLATE.contact);

  const titleBlock = (axis, at) => {
    const textLines = wrapLines(axisText(axis), { style: TYPE_SCALE.smallStrong, maxWidth: AXIS_TITLE.maxWidth, measureText });
    const [x, y] = project(at);
    return { textLines, x: roundCoordinate(x), y: roundCoordinate(y + AXIS_TITLE.gap + textLines.width / 2 / SQRT3) };
  };
  const axisTitles = [titleBlock(xAxis, [U / 2, V + strip, -PLATE.thickness]), titleBlock(yAxis, [U + strip, V / 2, -PLATE.thickness])];

  // Everything solid on the page, for the key's and the callout's clearance and for the body's bounds.
  const solidPoints = [
    ...facets.flatMap((facet) => facet.edges),
    ...plate.top,
    ...plate.sides.flatMap((side) => side.points),
  ];
  const steps = [...columns.slice(1).map((value, index) => uOf(index + 1) - uOf(index)), ...rows.slice(1).map((value, index) => vOf(index) - vOf(index + 1))];
  const slack = Math.max(...steps) * 2;
  const clearTop = (left, right) => Math.min(...solidPoints.filter(([x]) => x >= left - slack && x <= right + slack).map(([, y]) => y));
  const minX = Math.min(...solidPoints.map(([x]) => x)), maxX = Math.max(...solidPoints.map(([x]) => x));

  const formatValue = amountFormatter(values, { suffix: unit }, localize.language);
  const formatXUnit = amountFormatter(columns, { suffix: xAxis.unit }, localize.language), formatYUnit = amountFormatter(rows, { suffix: yAxis.unit }, localize.language);
  const callout = measureCallout({
    title: formatValue(peak.value),
    description: `${xAxis.label} ${formatXUnit(columns[peak.column])} · ${yAxis.label} ${formatYUnit(rows[peak.row])}`,
  }, { maxWidth: PEAK.maxWidth, measureText });
  const [anchorX, anchorY] = project(vertex(peak.row, peak.column));
  const side = anchorX <= (minX + maxX) / 2 ? "right" : "left";
  const calloutX = side === "right" ? anchorX + PEAK.reach : anchorX - PEAK.reach;
  const calloutLeft = side === "right" ? calloutX : calloutX - callout.width;
  const calloutY = roundCoordinate(Math.min(clearTop(calloutLeft, calloutLeft + callout.width) - PEAK.clearance - callout.height, anchorY - PEAK.rise - callout.lineY));
  const calloutBox = { left: calloutLeft, top: calloutY, right: calloutLeft + callout.width, bottom: calloutY + callout.height };

  const keyTitle = measureLines([unit ? `${valueLabel} (${unit})` : valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const formatTick = amountFormatter(scale.ticks, undefined, localize.language);
  const keyTicks = scale.ticks.map((tick) => measureLines([formatTick(tick)], { style: TYPE_SCALE.small, measureText }));
  const step = evenCeil(Math.max(KEY.step, ...keyTicks.map((tick) => tick.width + KEY.labelGap)));
  const barInset = Math.ceil(keyTicks[0].width / 2);
  const keyWidth = Math.ceil(Math.max(keyTitle.width, barInset + step * (levels.length - 1) + keyTicks.at(-1).width / 2));
  const keyHeight = keyTitle.height + KEY.gap + KEY.thickness + KEY.gap + keyTicks[0].height;
  const keyX = roundCoordinate(side === "right" ? minX : maxX - keyWidth);
  let keyY = roundCoordinate(clearTop(keyX, keyX + keyWidth) - PEAK.clearance - keyHeight);
  if (boxesOverlap({ left: keyX, top: keyY, right: keyX + keyWidth, bottom: keyY + keyHeight }, calloutBox, PEAK.clearance)) keyY = roundCoordinate(calloutBox.top - PEAK.clearance - keyHeight);
  const barX = keyX + barInset, barY = keyY + keyTitle.height + KEY.gap;
  const key = {
    title: { textLines: keyTitle, x: keyX, y: keyY },
    steps: levels.slice(1).map((_, band) => ({ band, x: barX + band * step, y: barY, width: step, height: KEY.thickness })),
    ticks: keyTicks.map((textLines, index) => ({ textLines, x: barX + index * step, y: barY + KEY.thickness + KEY.gap })),
  };

  const markerReach = markerExtent(PEAK.marker);
  const boxes = [
    ...solidPoints.map(([x, y]) => ({ left: x, top: y, right: x, bottom: y })),
    ...tickLabels.map((label) => ({ left: label.pill ? label.x : label.x - label.width / 2, top: label.y, right: label.pill ? label.x + label.width : label.x + label.width / 2, bottom: label.y + label.height })),
    ...axisTitles.map((title) => ({ left: title.x - title.textLines.width / 2, top: title.y, right: title.x + title.textLines.width / 2, bottom: title.y + title.textLines.height })),
    calloutBox,
    { left: keyX, top: keyY, right: keyX + keyWidth, bottom: keyY + keyHeight },
    { left: anchorX - markerReach, top: anchorY - markerReach, right: anchorX + markerReach, bottom: anchorY + markerReach },
  ];
  const left = Math.min(...boxes.map((box) => box.left)), top = Math.min(...boxes.map((box) => box.top));
  const right = Math.max(...boxes.map((box) => box.right)), bottom = Math.max(...boxes.map((box) => box.bottom));
  const pad = geometry.padding;
  return {
    width: evenCeil(right - left + pad * 2),
    height: evenCeil(bottom - top + pad * 2),
    offset: { x: roundCoordinate(pad - left), y: roundCoordinate(pad - top) },
    bandCount: levels.length - 1,
    plate,
    shadow,
    ticks,
    tickLabels,
    facets,
    walls,
    wallLines,
    rim,
    drops,
    axisTitles,
    key,
    peak: { callout, side, x: calloutX, y: calloutY, anchorX, anchorY },
  };
}

const pathOf = (points) => `M${points.map((point) => point.join(",")).join("L")}Z`;
const lineOf = (points) => points.map((point) => point.join(",")).join(" ");

export function ResponseSurfaceBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const trace = accentShade(accent, theme);
  const bands = layout.bandCount > 1 ? rampColors(accent, layout.bandCount, { faintest: BANDS.faintest, theme }) : [accent];
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const lit = (color, brightness) => (brightness >= LIGHT.v
    ? mixHex(color, light, Math.min(SHADE.litMax, (SHADE.lit * (brightness - LIGHT.v)) / (LIGHT.z - LIGHT.v)))
    : mixHex(color, shade, Math.min(SHADE.shadedMax, (SHADE.shaded * (LIGHT.v - brightness)) / (LIGHT.v - LIGHT.u))));
  const piece = (part, index) => {
    const fill = lit(bands[part.band], part.brightness);
    return <path key={index} d={pathOf(part.points)} fill={fill} stroke={fill} strokeWidth={MESH.seam} strokeLinejoin="round" />;
  };
  const meshInk = { stroke: theme.colors.strong, strokeOpacity: MESH.opacity, strokeWidth: MESH.width, fill: "none", strokeLinejoin: "round" };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const strip = <g>
    {layout.ticks.map((tick, index) => {
      const [[x1, y1], [x2, y2]] = tick.points;
      return <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={tick.peakTick ? trace : theme.colors.faint} lineWidth={1} />;
    })}
    {layout.tickLabels.map((label, index) => (label.pill
      ? <Pill key={index} pill={label.pill} x={label.x} y={label.y} color={accent} />
      : <TextLines key={index} textLines={label.textLines} x={label.x} y={label.y} anchor="middle" textColor={theme.colors.body} />))}
  </g>;
  const { key, peak } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.offset.x} ${layout.offset.y})`}>
      <StyleSolid faces={layout.plate} color={theme.colors.edge} treatment={paint} labels={{ top: strip }} />
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.facets.map((facet, index) => <g key={index}>
        {facet.pieces.map(piece)}
        <path d={pathOf(facet.edges)} {...meshInk} />
        {facet.traces.map(([[x1, y1], [x2, y2]], step) => <Connector key={step} x1={x1} y1={y1} x2={x2} y2={y2} color={trace} lineWidth={2} />)}
      </g>)}
      <g>{layout.walls.map(piece)}</g>
      {layout.wallLines.map((points, index) => <polyline key={index} points={lineOf(points)} {...meshInk} />)}
      {theme.mode !== "dark" && <polyline points={lineOf(layout.rim)} fill="none" stroke={theme.colors.surface} strokeOpacity={MESH.rimOpacity} strokeWidth={1} strokeLinejoin="round" strokeLinecap="round" />}
      {layout.drops.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={trace} lineWidth={1.5} dash="dashed" />)}
      <TextLines textLines={key.title.textLines} x={key.title.x} y={key.title.y} textColor={theme.colors.strong} />
      {key.steps.map((step) => <rect key={step.band} x={step.x} y={step.y} width={step.width} height={step.height} fill={lit(bands[step.band], LIGHT.z)} />)}
      {key.ticks.map((tick, index) => <TextLines key={index} textLines={tick.textLines} x={tick.x} y={tick.y} anchor="middle" textColor={theme.colors.muted} />)}
      {layout.axisTitles.map((title, index) => <TextLines key={index} textLines={title.textLines} x={title.x} y={title.y} anchor="middle" textColor={theme.colors.strong} />)}
      <Callout callout={peak.callout} x={peak.x} y={peak.y} side={peak.side} anchorX={peak.anchorX} anchorY={peak.anchorY} marker={{ size: PEAK.marker }} color={accent} lineColor={trace} />
    </g>
  </g>;
}
