import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, interiorLabelPoint, markerExtent, mixHex,
  roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted heart contour in centered px around the cross-channel intersection (0, 0). Two C1-continuous cubic Beziers
// trace the right half from the top cleft through the broad rounded lobe and sweeping lower flank to the tip; the left
// half mirrors them across x = 0. Cross-channel gaps split the heart into four chamfered, extruded 3D quadrant tiles.
const HEART = Object.freeze({
  upper: Object.freeze([[0, -96], [30, -162], [166, -166], [162, -14]]),
  lower: Object.freeze([[162, -14], [160, 62], [64, 108], [0, 162]]),
  samples: 44,
  halfGapX: 6,
  halfGapY: 8,
  extrudeY: 7,
  seamOverlap: 1,
  bevel: 5.5,
  innerCornerRadius: 7,
  outerCornerRadius: 5,
  tipCornerRadius: 4,
  cornerSamples: 6,
  badge: "lg",
  badgeInset: 10,
  outlineWidth: 1,
});

// Upper-left directional lighting across each beveled tile: chamfer rim brightens on the lit upper-left slope and
// deepens toward the lower-right; the inset pillowed face carries a radial highlight toward its lit crown; the
// extruded thickness skirt shades smoothly across its curved underside.
const SHADE = Object.freeze({
  lightDir: Object.freeze([-0.72, -0.69]),
  crestThreshold: 0.24,
  bevelLit: 0.44,
  bevelMid: 0.12,
  bevelDark: 0.24,
  pillowLit: 0.3,
  pillowDark: 0.16,
  skirtLit: 0.14,
  skirtMid: 0.3,
  skirtDark: 0.44,
  crestOpacity: 0.56,
  crestWidth: 1.15,
  recessOpacity: 0.2,
  recessWidth: 1,
  outlineDark: 0.28,
  darkRimLift: 0.18,
  darkSkirtMix: 0.46,
});

// Flat layered contact shadow centered below the heart's extruded bottom tips, grounding the floating form without blur.
const SHADOW = Object.freeze({
  gap: 14,
  outerRx: 66,
  outerRy: 7.5,
  outerOpacity: 0.055,
  innerRx: 36,
  innerRy: 4,
  innerOpacity: 0.085,
});

// Flanking callout columns: markers sit on the exact outer heart contour at each quadrant's visual anchor height,
// leaders stop outside the marker extent and run straight or through a clean orthogonal elbow to aligned text columns.
const CALLOUT = Object.freeze({
  gap: 44,
  elbow: 16,
  text: 204,
  wordCap: 244,
  lineGap: 4,
  spread: 20,
  marker: "md",
  textGap: 10,
});

const NOTE = Object.freeze({ text: "Quadrant areas are schematic", gap: 16 });

// Quadrant slots in reading order: top-left, top-right, bottom-left, bottom-right.
const SLOTS = Object.freeze([
  Object.freeze({ key: "top-left", side: -1, row: -1 }),
  Object.freeze({ key: "top-right", side: 1, row: -1 }),
  Object.freeze({ key: "bottom-left", side: -1, row: 1 }),
  Object.freeze({ key: "bottom-right", side: 1, row: 1 }),
]);

const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function cubicPoint([p0, p1, p2, p3], t) {
  const u = 1 - t;
  return [0, 1].map((axis) => u ** 3 * p0[axis] + 3 * u ** 2 * t * p1[axis] + 3 * u * t ** 2 * p2[axis] + t ** 3 * p3[axis]);
}

function cubicTangent([p0, p1, p2, p3], t) {
  const u = 1 - t;
  return [0, 1].map((axis) => 3 * u ** 2 * (p1[axis] - p0[axis]) + 6 * u * t * (p2[axis] - p1[axis]) + 3 * t ** 2 * (p3[axis] - p2[axis]));
}

// Sample the right half of the heart from top cleft to bottom tip with exact unit inward normals.
function sampleRightContour() {
  const segments = [HEART.upper, HEART.lower];
  const samples = [];
  segments.forEach((curve, segIndex) => {
    const start = segIndex === 0 ? 0 : 1;
    for (let step = start; step <= HEART.samples; step += 1) {
      const t = step / HEART.samples;
      const point = cubicPoint(curve, t);
      const [tx, ty] = cubicTangent(curve, t);
      const length = Math.hypot(tx, ty);
      // Curve runs clockwise around the right half (cleft -> lobe -> flank -> tip), so inward normal is (-ty, tx).
      samples.push({ point, normal: [-ty / length, tx / length] });
    }
  });
  return samples;
}

function offsetContour(samples, inset) {
  return samples.map(({ point: [x, y], normal: [nx, ny] }) => [x + nx * inset, y + ny * inset]);
}

// First crossing of a polyline with a coordinate threshold along axis (0 = x, 1 = y).
function crossingAt(points, axis, value, fromEnd = false) {
  const other = 1 - axis;
  const order = fromEnd ? Array.from({ length: points.length - 1 }, (_, i) => points.length - 1 - i) : Array.from({ length: points.length - 1 }, (_, i) => i + 1);
  for (const index of order) {
    const a = points[index - 1], b = points[index];
    if ((a[axis] - value) * (b[axis] - value) <= 0 && a[axis] !== b[axis]) {
      const ratio = (value - a[axis]) / (b[axis] - a[axis]);
      return { index, ratio, point: axis === 0 ? [value, a[other] + (b[other] - a[other]) * ratio] : [a[other] + (b[other] - a[other]) * ratio, value] };
    }
  }
  throw new Error(`Contour does not cross axis ${axis} at ${value}`);
}

function quadFillet(entry, corner, exit, steps = HEART.cornerSamples) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [u * u * entry[0] + 2 * u * t * corner[0] + t * t * exit[0], u * u * entry[1] + 2 * u * t * corner[1] + t * t * exit[1]];
  });
}

// Trim distance along a polyline from its start or end so a sharp junction can be replaced with a clean quadratic fillet.
function trimPolyline(points, distance, fromEnd = false) {
  if (distance <= 0) return { trimmed: points, cutPoint: fromEnd ? points.at(-1) : points[0] };
  const list = fromEnd ? [...points].reverse() : points;
  let remaining = distance;
  for (let index = 1; index < list.length; index += 1) {
    const a = list[index - 1], b = list[index];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= segLen && segLen > 0) {
      const ratio = remaining / segLen;
      const cut = [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
      const rest = [cut, ...list.slice(index)];
      return { trimmed: fromEnd ? rest.reverse() : rest, cutPoint: cut };
    }
    remaining -= segLen;
  }
  throw new Error("Polyline shorter than corner fillet");
}

function dedupePolygon(points) {
  const clean = [];
  for (const point of points) {
    const prev = clean.at(-1);
    if (!prev || Math.hypot(point[0] - prev[0], point[1] - prev[1]) > 0.05) clean.push(point);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean.at(-1)[0], clean[0][1] - clean.at(-1)[1]) <= 0.05) clean.pop();
  return clean;
}

// Build one clockwise right-side quadrant polygon (top when row < 0, bottom when row > 0) clipped to x >= minX and
// y <= maxY (top) or y >= minY (bottom), with smooth fillets at its three channel junctions.
function buildRightQuadrant(curvePoints, row, { minX, splitY, innerR, outerR, tipR }) {
  const split = crossingAt(curvePoints, 1, splitY);
  if (row < 0) {
    const cleft = crossingAt(curvePoints, 0, minX);
    const arc = [cleft.point, ...curvePoints.slice(cleft.index, split.index), split.point];
    const startTrim = trimPolyline(arc, tipR, false);
    const bothTrim = trimPolyline(startTrim.trimmed, outerR, true);
    const cleftCorner = cleft.point;
    const outerCorner = split.point;
    const centerCorner = [minX, splitY];
    return dedupePolygon([
      ...quadFillet([minX, cleftCorner[1] + tipR], cleftCorner, startTrim.cutPoint),
      ...bothTrim.trimmed.slice(1, -1),
      ...quadFillet(bothTrim.cutPoint, outerCorner, [outerCorner[0] - outerR, splitY]),
      ...quadFillet([minX + innerR, splitY], centerCorner, [minX, splitY - innerR]),
    ]);
  }
  const tip = crossingAt(curvePoints, 0, minX, true);
  const arc = [split.point, ...curvePoints.slice(split.index, tip.index), tip.point];
  const startTrim = trimPolyline(arc, outerR, false);
  const bothTrim = trimPolyline(startTrim.trimmed, tipR, true);
  const centerCorner = [minX, splitY];
  const outerCorner = split.point;
  const tipCorner = tip.point;
  return dedupePolygon([
    ...quadFillet([minX, splitY + innerR], centerCorner, [minX + innerR, splitY]),
    ...quadFillet([outerCorner[0] - outerR, splitY], outerCorner, startTrim.cutPoint),
    ...bothTrim.trimmed.slice(1, -1),
    ...quadFillet(bothTrim.cutPoint, tipCorner, [minX, tipCorner[1] - tipR]),
  ]);
}

// Mirror a clockwise right-side polygon across x = 0 while preserving clockwise winding order.
function mirrorClockwise(points) {
  return points.map(([x, y]) => [-x, y]).reverse();
}

// Extract the exposed lower silhouette of a clockwise polygon from its rightmost vertex down around the bottom to its
// leftmost vertex, then extrude it downward by extrudeY to form the solid 3D thickness skirt.
function buildSkirt(polygon, extrudeY) {
  let leftIndex = 0, rightIndex = 0;
  polygon.forEach(([x, y], index) => {
    if (x < polygon[leftIndex][0] || (x === polygon[leftIndex][0] && y > polygon[leftIndex][1])) leftIndex = index;
    if (x > polygon[rightIndex][0] || (x === polygon[rightIndex][0] && y > polygon[rightIndex][1])) rightIndex = index;
  });
  // Moving forward around a clockwise polygon from rightmost to leftmost traces the lower boundary.
  const lower = [];
  for (let i = rightIndex; ; i = (i + 1) % polygon.length) {
    lower.push(polygon[i]);
    if (i === leftIndex) break;
  }
  const tuckedTop = lower.map(([x, y]) => [x, y - HEART.seamOverlap]);
  const droppedBottom = [...lower].reverse().map(([x, y]) => [x, y + extrudeY]);
  return pointsPath([...tuckedTop, ...droppedBottom]);
}

// Contiguous upper-left lit crest runs on a clockwise polygon whose outward normals catch the directional light.
function litCrestPaths(polygon) {
  const [lx, ly] = SHADE.lightDir;
  const litEdges = polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 0.01) return false;
    const nx = dy / len, ny = -dx / len;
    return nx * lx + ny * ly >= SHADE.crestThreshold;
  });
  const firstBreak = litEdges.findIndex((lit) => !lit);
  if (firstBreak === -1) return [pointsPath(polygon, true)];
  const runs = [];
  let current = [];
  for (let step = 0; step < polygon.length; step += 1) {
    const index = (firstBreak + 1 + step) % polygon.length;
    if (litEdges[index]) {
      if (!current.length) current.push(polygon[index]);
      current.push(polygon[(index + 1) % polygon.length]);
    } else if (current.length >= 2) {
      runs.push(pointsPath(current, false));
      current = [];
    }
  }
  if (current.length >= 2) runs.push(pointsPath(current, false));
  return runs;
}

// Find the outermost x on a clockwise polygon at horizontal height y (rightmost for side > 0, leftmost for side < 0).
function outerEdgeX(polygon, y, side) {
  const hits = [];
  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) {
      const ratio = (y - a[1]) / (b[1] - a[1]);
      hits.push(a[0] + (b[0] - a[0]) * ratio);
    }
  }
  if (!hits.length) throw new Error(`Quadrant contour does not span y=${y}`);
  return side > 0 ? Math.max(...hits) : Math.min(...hits);
}

function buildHeartGeometry() {
  const rightSamples = sampleRightContour();
  const rightOuterCurve = rightSamples.map(({ point }) => point);
  const rightInnerCurve = offsetContour(rightSamples, HEART.bevel);

  const outerConfig = (row) => ({
    minX: HEART.halfGapX,
    splitY: row * HEART.halfGapY,
    innerR: HEART.innerCornerRadius,
    outerR: HEART.outerCornerRadius,
    tipR: HEART.tipCornerRadius,
  });
  const innerConfig = (row) => ({
    minX: HEART.halfGapX + HEART.bevel,
    splitY: row * (HEART.halfGapY + HEART.bevel),
    innerR: Math.max(2, HEART.innerCornerRadius - HEART.bevel * 0.45),
    outerR: Math.max(2, HEART.outerCornerRadius - HEART.bevel * 0.45),
    tipR: Math.max(2, HEART.tipCornerRadius - HEART.bevel * 0.45),
  });

  const rightOuter = { "-1": buildRightQuadrant(rightOuterCurve, -1, outerConfig(-1)), 1: buildRightQuadrant(rightOuterCurve, 1, outerConfig(1)) };
  const rightInner = { "-1": buildRightQuadrant(rightInnerCurve, -1, innerConfig(-1)), 1: buildRightQuadrant(rightInnerCurve, 1, innerConfig(1)) };

  const badgeSize = BADGE_SIZES[HEART.badge].badgeSize;
  const rightCenters = {
    "-1": interiorLabelPoint([[rightInner[-1]]]),
    1: interiorLabelPoint([[rightInner[1]]]),
  };
  for (const row of [-1, 1]) {
    if (rightCenters[row].clearance < badgeSize / 2 + HEART.badgeInset) {
      throw new Error(`Heart quadrant row ${row} cannot fit its ${HEART.badge} badge cleanly`);
    }
  }

  const pieces = SLOTS.map((slot, index) => {
    const outer = slot.side > 0 ? rightOuter[slot.row] : mirrorClockwise(rightOuter[slot.row]);
    const inner = slot.side > 0 ? rightInner[slot.row] : mirrorClockwise(rightInner[slot.row]);
    const center = rightCenters[slot.row];
    const badgeCenter = [roundCoordinate(slot.side * center.x), roundCoordinate(center.y)];
    const anchorY = badgeCenter[1];
    const anchorX = roundCoordinate(outerEdgeX(outer, anchorY, slot.side));
    const ys = outer.map(([, y]) => y);
    const xs = outer.map(([x]) => x);
    return {
      index,
      ...slot,
      outerPath: pointsPath(outer),
      innerPath: pointsPath(inner),
      skirtPath: buildSkirt(outer, HEART.extrudeY),
      crestPaths: litCrestPaths(inner),
      badge: { x: roundCoordinate(badgeCenter[0] - badgeSize / 2), y: roundCoordinate(badgeCenter[1] - badgeSize / 2) },
      anchor: { x: anchorX, y: anchorY },
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + HEART.extrudeY },
    };
  });

  const maxHalfWidth = Math.max(...pieces.map((piece) => Math.max(Math.abs(piece.bounds.left), Math.abs(piece.bounds.right))));
  const heartTop = Math.min(...pieces.map((piece) => piece.bounds.top));
  const heartBottom = Math.max(...pieces.map((piece) => piece.bounds.bottom));
  return { pieces, maxHalfWidth, heartTop, heartBottom };
}

export function layoutQuarteredHeart({ quadrants }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const heart = buildHeartGeometry();

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = quadrants.map((quadrant) => {
    const title = wrapLines(quadrant.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const description = wrapLines(quadrant.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const markerReach = markerExtent(CALLOUT.marker);
  const columnEdge = roundCoordinate(heart.maxHalfWidth + CALLOUT.gap + spacing * 4);
  const rowGap = CALLOUT.spread + spacing * 6;

  const labels = [-1, 1].flatMap((side) => {
    const members = heart.pieces.filter((piece) => piece.side === side);
    const tops = spreadLabels(
      members.map((piece) => ({ center: piece.anchor.y, height: blocks[piece.index].height })),
      { top: -Infinity, gap: rowGap },
    );
    return members.map((piece, order) => {
      const block = blocks[piece.index];
      const top = roundCoordinate(tops[order]);
      const labelCenterY = roundCoordinate(top + block.height / 2);
      const markerX = piece.anchor.x;
      const markerY = piece.anchor.y;
      const textX = roundCoordinate(side * columnEdge);
      const startX = roundCoordinate(markerX + side * markerReach);
      const endX = roundCoordinate(textX - side * CALLOUT.textGap);
      const elbowX = roundCoordinate(endX - side * CALLOUT.elbow);
      const bend = Math.abs(labelCenterY - markerY) >= 1;
      return {
        index: piece.index,
        side,
        block,
        anchor: side > 0 ? "start" : "end",
        textX,
        titleY: top,
        descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap),
        top,
        bottom: top + block.height,
        marker: { x: markerX, y: markerY },
        leader: bend
          ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, labelCenterY], [endX, labelCenterY]] }
          : { x1: startX, y1: markerY, x2: endX, y2: markerY },
      };
    });
  }).sort((a, b) => a.index - b.index);

  const shadowCy = roundCoordinate(heart.heartBottom + SHADOW.gap);
  const shadowBottom = shadowCy + SHADOW.outerRy;
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(heart.maxHalfWidth * 2, 260), measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), heart.maxHalfWidth + 2, note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), heart.maxHalfWidth + 2, note.width / 2);
  const top = Math.min(heart.heartTop - 2, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    pieces: heart.pieces,
    shadowCy,
    labels,
    note,
    noteY,
    icons: quadrants.map((quadrant) => quadrant.icon),
  };
}

export function QuarteredHeartBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.pieces.length, { palette: options.palette || colors.palette, theme });

  const paints = layout.pieces.map((piece) => {
    const tone = tones[piece.index];
    const bevelStops = [
      [0, mixHex(tone, light, SHADE.bevelLit)],
      [0.48, mixHex(tone, light, SHADE.bevelMid)],
      [1, mixHex(tone, ink, SHADE.bevelDark)],
    ];
    const pillowStops = [
      [0, mixHex(tone, light, SHADE.pillowLit)],
      [0.54, tone],
      [1, mixHex(tone, ink, SHADE.pillowDark)],
    ];
    const skirtStops = [
      [0, mixHex(tone, ink, SHADE.skirtLit)],
      [0.48, mixHex(tone, ink, SHADE.skirtMid)],
      [1, mixHex(tone, ink, SHADE.skirtDark)],
    ];
    const radialCx = piece.side < 0 ? "0.34" : "0.28";
    const radialCy = piece.row < 0 ? "0.3" : "0.24";
    return {
      tone,
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      darkSkirt: mixHex(tone, colors.surface, SHADE.darkSkirtMix),
      bevelGrad: { id: scopedId("heart-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("heart-pillow", [radialCx, radialCy, ...pillowStops.map(([, c]) => c)]), cx: radialCx, cy: radialCy, stops: pillowStops },
      skirtGrad: { id: scopedId("heart-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
    };
  });

  const uniqueLinear = [...new Map(paints.flatMap((p) => [p.bevelGrad, p.skirtGrad]).map((g) => [g.id, g])).values()];
  const uniqueRadial = [...new Map(paints.map((p) => [p.pillowGrad.id, p.pillowGrad])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueLinear.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.1" y1="0.05" x2="0.92" y2="0.95">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
        {uniqueRadial.map((grad) => (
          <radialGradient key={grad.id} id={grad.id} cx={grad.cx} cy={grad.cy} r="0.82" fx={grad.cx} fy={grad.cy}>
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </radialGradient>
        ))}
      </defs>}

      {!dark && <g>
        <ellipse cx={0} cy={layout.shadowCy} rx={SHADOW.outerRx} ry={SHADOW.outerRy} fill={colors.strong} fillOpacity={SHADOW.outerOpacity} />
        <ellipse cx={0} cy={layout.shadowCy} rx={SHADOW.innerRx} ry={SHADOW.innerRy} fill={colors.strong} fillOpacity={SHADOW.innerOpacity} />
      </g>}

      {layout.pieces.map((piece) => {
        const paint = paints[piece.index];
        return <g key={piece.key}>
          <path d={piece.skirtPath} fill={dark ? paint.darkSkirt : `url(#${paint.skirtGrad.id})`} />
          <path d={piece.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={HEART.outlineWidth} strokeLinejoin="round" />
          <path d={piece.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={SHADE.recessWidth} strokeLinejoin="round" />
          {!dark && piece.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={layout.icons[piece.index]} size={HEART.badge} x={piece.badge.x} y={piece.badge.y} radius="full" color={paint.tone} />
        </g>;
      })}

      {layout.labels.map((label) => (
        label.leader.points
          ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
          : <Connector key={label.index} {...label.leader} cap="round" />
      ))}

      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} backdrop={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
