import React from "react";
import {
  BADGE_SIZES, Badge, Surface, TYPE_SCALE, TextFitError, TextLines, contrastRatio, evenCeil, mixHex, rampColors,
  roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Zigzag interlocking diamond chain geometry. Each regular step occupies a 45-degree rotated square of side `side`
// separated from its neighbors by an exact uniform diagonal channel (2 * halfGap) with a C1-continuous tangent-arc
// interlocking tongue protruding forward into the next tile's matching concave pocket.
const TILE = Object.freeze({
  side: 188,
  halfGap: 4,
  bevel: 4,
  extrudeY: 6,
  seamOverlap: 1,
  cornerR: 16,
  tipCornerR: 16,
  barbCornerR: 10,
  notchCornerR: 8,
  bumpHeadR: 12,
  bumpFilletR: 11,
  bumpRise: 3,
  arrowReach: 134,
  arrowNotchU: 50,
  filletSamples: 8,
  headSamples: 20,
  cornerSamples: 6,
  outlineWidth: 1,
});

// Content stacked inside each diamond: circular icon badge, step numeral eyebrow, title, and concise description,
// checked against each tile's actual inner bevel polygon so text never touches tapered diagonal edges or pockets.
const CONTENT = Object.freeze({
  badge: "sm",
  badgeGap: 4,
  numGap: 2,
  titleGap: 3,
  titleMaxWidth: 132,
  descMaxWidth: 100,
  minMargin: 5,
  arrowShiftX: 14,
});

// Upper-left directional lighting across each beveled diamond tile: chamfer rim brightens on lit upper-left slopes
// and deepens toward lower-right; inner pillowed face carries a radial highlight; skirts shade downward-facing edges.
const SHADE = Object.freeze({
  lightDir: Object.freeze([-0.72, -0.69]),
  crestThreshold: 0.24,
  bevelLit: 0.4,
  bevelMid: 0.1,
  bevelDark: 0.22,
  pillowLit: 0.24,
  pillowDark: 0.12,
  skirtLit: 0.16,
  skirtMid: 0.3,
  skirtDark: 0.44,
  crestOpacity: 0.54,
  crestWidth: 1.15,
  recessOpacity: 0.18,
  recessWidth: 1,
  outlineDark: 0.24,
  darkRimLift: 0.16,
  darkSkirtMix: 0.44,
  rampFaintest: 0.72,
  shadowDrop: 10,
  shadowRy: 6,
  shadowOpacity: 0.055,
});

const SQRT2 = Math.SQRT2;
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function sampleArc(cx, cy, radius, startAngle, endAngle, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = startAngle + ((endAngle - startAngle) * index) / steps;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

function quadFillet(entry, corner, exit, steps = TILE.cornerSamples) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [u * u * entry[0] + 2 * u * t * corner[0] + t * t * exit[0], u * u * entry[1] + 2 * u * t * corner[1] + t * t * exit[1]];
  });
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

// Convert diamond-local (u, v) coordinates (u along up-right 45 deg, v along down-right 45 deg) to screen offsets.
const uvToScreen = ([u, v]) => [(u + v) / SQRT2, (-u + v) / SQRT2];

// Analytical C1-continuous interlocking tongue (+1) or pocket (-1) along a diamond edge of length `side`,
// shifted inward from the nominal shared seam by `inset` (halfGap for outer rim, halfGap + bevel for inner face).
function seamWavePoints(sign, inset, side) {
  const mid = side / 2;
  const rHead = TILE.bumpHeadR;
  const rFillet = TILE.bumpFilletR;
  const rise = TILE.bumpRise;
  const dy = rise - rFillet;
  const dx = Math.sqrt((rHead + rFillet) ** 2 - dy ** 2);
  const alpha = Math.atan2(dy, dx);

  const headR = sign > 0 ? rHead - inset : rHead + inset;
  const filletR = sign > 0 ? rFillet + inset : rFillet - inset;
  if (headR <= 1 || filletR <= 0.5) throw new Error(`Diamond seam offset ${inset} collapses arc radii`);

  const leftFillet = sign > 0
    ? sampleArc(mid - dx, rFillet, filletR, -Math.PI / 2, alpha, TILE.filletSamples)
    : sampleArc(mid - dx, -rFillet, filletR, Math.PI / 2, -alpha, TILE.filletSamples);

  const head = sign > 0
    ? sampleArc(mid, rise, headR, Math.PI + alpha, -alpha, TILE.headSamples)
    : sampleArc(mid, -rise, headR, Math.PI - alpha, 2 * Math.PI + alpha, TILE.headSamples);

  const rightFillet = sign > 0
    ? sampleArc(mid + dx, rFillet, filletR, Math.PI - alpha, (3 * Math.PI) / 2, TILE.filletSamples)
    : sampleArc(mid + dx, -rFillet, filletR, -Math.PI + alpha, -(3 * Math.PI) / 2, TILE.filletSamples);

  return [...leftFillet, ...head.slice(1, -1), ...rightFillet];
}

// Map a seam wave along one of the 4 diamond edges in (u, v) space, traversing clockwise:
// edge 0 = upper-left (v = -h, u: -h -> +h, outward -v)
// edge 1 = upper-right (u = +h, v: -h -> +h, outward +u)
// edge 2 = lower-right (v = +h, u: +h -> -h, outward +v)
// edge 3 = lower-left (u = -h, v: +h -> -h, outward -u)
function diamondEdgePoints(edgeIndex, sign, inset, side) {
  const h = side / 2;
  const raw = seamWavePoints(sign, inset, side);
  if (edgeIndex === 0) return raw.map(([s, off]) => [-h + s, -h - off]);
  if (edgeIndex === 1) return raw.map(([s, off]) => [h + off, -h + s]);
  if (edgeIndex === 2) return raw.map(([s, off]) => [h - s, h + off]);
  return raw.map(([s, off]) => [-h - off, h - s]);
}

// Build a regular diamond tile polygon in screen offsets around (0, 0) with specified edge signs [e0, e1, e2, e3]
// (0 = flat, +1 = protruding tongue, -1 = recessed pocket) and uniform inward inset `inset`.
function buildDiamondPolygon(signs, inset, cornerR, side) {
  const h = side / 2 - inset;
  const cornersUV = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const dirsUV = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  const pointsUV = [];
  for (let edge = 0; edge < 4; edge += 1) {
    const corner = cornersUV[edge];
    const prevDir = dirsUV[(edge + 3) % 4];
    const nextDir = dirsUV[edge];
    const entry = [corner[0] - prevDir[0] * cornerR, corner[1] - prevDir[1] * cornerR];
    const exit = [corner[0] + nextDir[0] * cornerR, corner[1] + nextDir[1] * cornerR];
    pointsUV.push(...quadFillet(entry, corner, exit));
    if (signs[edge] !== 0) pointsUV.push(...diamondEdgePoints(edge, signs[edge], inset, side));
  }
  return dedupePolygon(pointsUV.map(uvToScreen));
}

// Build the terminal barbed 45-degree arrow capstone around (0, 0). When `pointingUp` is true (even step count, final
// tile in upper row), the arrow points 45 deg up-right with socket on edge 3 (lower-left); when false (odd step count,
// final tile in lower row), it mirrors vertically to point 45 deg down-right with socket on edge 0 (upper-left).
function buildArrowPolygon(inset, pointingUp, side) {
  const h = side / 2 - inset;
  const reach = TILE.arrowReach * side / TILE.side - inset;
  const notchU = TILE.arrowNotchU * side / TILE.side;
  const notchScreen = uvToScreen([notchU, -h]);
  const barbDist = reach + notchScreen[1];
  const topBarbTip = [notchScreen[0] - barbDist, -reach];
  const tip = [reach, -reach];
  const botBarbTip = [reach, -topBarbTip[0]];
  const botNotch = uvToScreen([notchU, h]);
  const bottomCorner = uvToScreen([-h, h]);
  const leftCorner = uvToScreen([-h, -h]);

  const rTip = Math.max(4, TILE.tipCornerR - inset * 0.5);
  const rBarb = Math.max(3, TILE.barbCornerR - inset * 0.4);
  const rNotch = TILE.notchCornerR + inset * 0.4;
  const rBack = Math.max(4, TILE.cornerR - inset * 0.5);

  const stepToward = (from, to, dist) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
    return [from[0] + (dx / len) * dist, from[1] + (dy / len) * dist];
  };

  const socketPts = diamondEdgePoints(3, -1, inset, side).map(uvToScreen);

  const upPoly = dedupePolygon([
    ...quadFillet(stepToward(leftCorner, bottomCorner, rBack), leftCorner, stepToward(leftCorner, notchScreen, rBack)),
    ...quadFillet(stepToward(notchScreen, leftCorner, rNotch), notchScreen, stepToward(notchScreen, topBarbTip, rNotch)),
    ...quadFillet(stepToward(topBarbTip, notchScreen, rBarb), topBarbTip, stepToward(topBarbTip, tip, rBarb)),
    ...quadFillet(stepToward(tip, topBarbTip, rTip), tip, stepToward(tip, botBarbTip, rTip)),
    ...quadFillet(stepToward(botBarbTip, tip, rBarb), botBarbTip, stepToward(botBarbTip, botNotch, rBarb)),
    ...quadFillet(stepToward(botNotch, botBarbTip, rNotch), botNotch, stepToward(botNotch, bottomCorner, rNotch)),
    ...quadFillet(stepToward(bottomCorner, botNotch, rBack), bottomCorner, stepToward(bottomCorner, leftCorner, rBack)),
    ...socketPts,
  ]);

  if (pointingUp) return upPoly;
  // Mirror across y = 0 and reverse to preserve clockwise winding order.
  return upPoly.map(([x, y]) => [x, -y]).reverse();
}

function translatePolygon(points, dx, dy) {
  return points.map(([x, y]) => [x + dx, y + dy]);
}

// Extract every contiguous downward-facing edge run (dx < 0 on a clockwise polygon in screen space) and extrude each
// run downward by extrudeY to form the 3D thickness skirts on lower diamond edges, tongues, and arrow barbs.
function buildSkirtPaths(polygon, extrudeY) {
  const downward = polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    return b[0] - a[0] < -0.02;
  });
  const firstBreak = downward.findIndex((down) => !down);
  if (firstBreak === -1) return [];

  const runs = [];
  let current = [];
  for (let step = 0; step < polygon.length; step += 1) {
    const index = (firstBreak + 1 + step) % polygon.length;
    if (downward[index]) {
      if (!current.length) current.push(polygon[index]);
      current.push(polygon[(index + 1) % polygon.length]);
    } else if (current.length >= 2) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length >= 2) runs.push(current);

  return runs.map((run) => {
    const tuckedTop = run.map(([x, y]) => [x, y - TILE.seamOverlap]);
    const droppedBottom = [...run].reverse().map(([x, y]) => [x, y + extrudeY]);
    return pointsPath([...tuckedTop, ...droppedBottom]);
  });
}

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

function pointInPolygon([px, py], polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distPointToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function minBoxClearance(box, polygon) {
  const { left, right, top, bottom } = box;
  const midX = (left + right) / 2, midY = (top + bottom) / 2;
  const samples = [[left, top], [midX, top], [right, top], [left, midY], [right, midY], [left, bottom], [midX, bottom], [right, bottom]];
  let minDist = Infinity;
  for (const pt of samples) {
    if (!pointInPolygon(pt, polygon)) return -1;
    for (let i = 0; i < polygon.length; i += 1) {
      const d = distPointToSegment(pt, polygon[i], polygon[(i + 1) % polygon.length]);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function placeInTile(inner, baseX, baseY, badgeSize, numeral, title, description) {
  const totalH = badgeSize + CONTENT.badgeGap + numeral.height + CONTENT.numGap + title.height + CONTENT.titleGap + description.height;
  let best = null;
  for (let dx = -16; dx <= 16; dx += 4) {
    for (let dy = -20; dy <= 16; dy += 4) {
      const cx = baseX + dx;
      const cy = baseY + dy;
      const topY = cy - totalH / 2;
      const numY = topY + badgeSize + CONTENT.badgeGap;
      const titleY = numY + numeral.height + CONTENT.numGap;
      const descY = titleY + title.height + CONTENT.titleGap;
      const boxes = [
        { left: cx - badgeSize / 2, right: cx + badgeSize / 2, top: topY, bottom: topY + badgeSize },
        { left: cx - title.width / 2, right: cx + title.width / 2, top: titleY, bottom: titleY + title.height },
        { left: cx - description.width / 2, right: cx + description.width / 2, top: descY, bottom: descY + description.height },
      ];
      const clearance = Math.min(...boxes.map((box) => minBoxClearance(box, inner)));
      if (clearance < CONTENT.minMargin) continue;
      const score = clearance - Math.hypot(dx, dy) * 0.12;
      if (!best || score > best.score) {
        best = {
          cx: roundCoordinate(cx),
          topY: roundCoordinate(topY),
          numY: roundCoordinate(numY),
          titleY: roundCoordinate(titleY),
          descY: roundCoordinate(descY),
          score,
        };
      }
    }
  }
  return best;
}

export function layoutZigzagDiamond({ steps }, measureText, options = {}) {
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const badgeSize = BADGE_SIZES[CONTENT.badge].badgeSize;
  const copy = steps.map((step, index) => ({
    numeral: wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.eyebrow, maxWidth: 40, measureText }),
    title: wrapLines(step.title, { style: style.title, maxWidth: CONTENT.titleMaxWidth, wordCap: Infinity, measureText }),
    description: wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: CONTENT.descMaxWidth, wordCap: Infinity, measureText }),
  }));
  const maxContentSpan = Math.max(...copy.map(({ numeral, title, description }) =>
    Math.max(badgeSize, title.width, description.width)
    + badgeSize + CONTENT.badgeGap + numeral.height + CONTENT.numGap + title.height + CONTENT.titleGap + description.height));
  const side = evenCeil(Math.max(TILE.side, (maxContentSpan + CONTENT.minMargin * 4) / SQRT2 + TILE.bevel * 2));
  const stepPitch = side / SQRT2;

  const tiles = steps.map((step, index) => {
    const isLast = index === steps.length - 1;
    const isHigh = index % 2 === 1;
    const cx = roundCoordinate(index * stepPitch);
    const cy = roundCoordinate(isHigh ? -stepPitch / 2 : stepPitch / 2);

    let outerLocal, innerLocal;
    if (isLast) {
      outerLocal = buildArrowPolygon(TILE.halfGap, isHigh, side);
      innerLocal = buildArrowPolygon(TILE.halfGap + TILE.bevel, isHigh, side);
    } else {
      // Edge indices: 0 = upper-left, 1 = upper-right, 2 = lower-right, 3 = lower-left.
      // Low step (even): receives from prev on edge 0 (unless index 0), sends to next on edge 1.
      // High step (odd): receives from prev on edge 3, sends to next on edge 2.
      const signs = isHigh
        ? [0, 0, 1, -1]
        : [index === 0 ? 0 : -1, 1, 0, 0];
      outerLocal = buildDiamondPolygon(signs, TILE.halfGap, TILE.cornerR, side);
      innerLocal = buildDiamondPolygon(signs, TILE.halfGap + TILE.bevel, Math.max(5, TILE.cornerR - TILE.bevel), side);
    }

    const outer = translatePolygon(outerLocal, cx, cy);
    const inner = translatePolygon(innerLocal, cx, cy);

    const { numeral, title, description } = copy[index];

    const baseX = cx + (isLast ? CONTENT.arrowShiftX : 0);
    const baseY = cy + (isLast ? (isHigh ? -8 : 8) : 0);
    const placed = placeInTile(inner, baseX, baseY, badgeSize, numeral, title, description);
    if (!placed) {
      throw new TextFitError(`Step ${index + 1} ("${step.title}") does not fit cleanly inside its diamond tile`);
    }
    const { cx: contentCx, topY, numY, titleY, descY } = placed;

    const xs = outer.map(([x]) => x);
    const ys = outer.map(([, y]) => y);
    return {
      index,
      isLast,
      isHigh,
      cx,
      cy,
      outerPath: pointsPath(outer),
      innerPath: pointsPath(inner),
      skirtPaths: buildSkirtPaths(outer, TILE.extrudeY),
      crestPaths: litCrestPaths(inner),
      contentCx,
      badge: { x: roundCoordinate(contentCx - badgeSize / 2), y: topY },
      numeral,
      numY,
      title,
      titleY,
      description,
      descY,
      icon: step.icon,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + TILE.extrudeY },
    };
  });

  // Paint upper row before lower row so downward skirts naturally layer back-to-front.
  const paintOrder = [...tiles].sort((a, b) => (a.isHigh === b.isHigh ? a.index - b.index : a.isHigh ? -1 : 1));
  const left = Math.min(...tiles.map((t) => t.bounds.left));
  const right = Math.max(...tiles.map((t) => t.bounds.right));
  const top = Math.min(...tiles.map((t) => t.bounds.top));
  const bottom = Math.max(...tiles.map((t) => t.bounds.bottom));
  const shadowCy = roundCoordinate(bottom + SHADE.shadowDrop);
  const shadowBottom = shadowCy + SHADE.shadowRy;

  return {
    width: evenCeil(right - left + 4 + padding * 2),
    height: evenCeil(shadowBottom - (top - 2) + padding * 2),
    shiftX: roundCoordinate(padding - (left - 2)),
    shiftY: roundCoordinate(padding - (top - 2)),
    tiles: paintOrder,
    shadow: { cx: roundCoordinate((left + right) / 2), cy: shadowCy, rx: roundCoordinate((right - left) * 0.42), ry: SHADE.shadowRy },
  };
}

function readableMuted(fill, primary) {
  const candidate = mixHex(primary, fill, 0.22);
  return contrastRatio(candidate, fill) >= 4.5 ? candidate : primary;
}

export function ZigzagDiamondBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const accent = options.accent || colors.accent;

  const tones = options.colors === "palette"
    ? seriesColors(layout.tiles.length, { palette: options.palette || colors.palette, theme })
    : rampColors(accent, layout.tiles.length, { faintest: SHADE.rampFaintest, deepest: 0, theme });

  const paints = new Map(layout.tiles.map((tile) => {
    const tone = tones[tile.index];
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
    // Evaluate text contrast against the pillowed face base and worst-case gradient end.
    const titleInk = textOn(tone);
    const descInk = readableMuted(tone, titleInk);
    const numInk = readableMuted(tone, titleInk);
    return [tile.index, {
      tone,
      titleInk,
      descInk,
      numInk,
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      darkSkirt: mixHex(tone, colors.surface, SHADE.darkSkirtMix),
      bevelGrad: { id: scopedId("zzd-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("zzd-pillow", pillowStops.map(([, c]) => c)), stops: pillowStops },
      skirtGrad: { id: scopedId("zzd-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
    }];
  }));

  const uniqueLinear = [...new Map([...paints.values()].flatMap((p) => [p.bevelGrad, p.skirtGrad]).map((g) => [g.id, g])).values()];
  const uniqueRadial = [...new Map([...paints.values()].map((p) => [p.pillowGrad.id, p.pillowGrad])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueLinear.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.1" y1="0.06" x2="0.92" y2="0.94">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
        {uniqueRadial.map((grad) => (
          <radialGradient key={grad.id} id={grad.id} cx="0.32" cy="0.28" r="0.82" fx="0.32" fy="0.28">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </radialGradient>
        ))}
      </defs>}

      {!dark && <ellipse cx={layout.shadow.cx} cy={layout.shadow.cy} rx={layout.shadow.rx} ry={layout.shadow.ry} fill={colors.strong} fillOpacity={SHADE.shadowOpacity} />}

      {layout.tiles.map((tile) => {
        const paint = paints.get(tile.index);
        return <g key={tile.index}>
          {tile.skirtPaths.map((d, at) => (
            <path key={at} d={d} fill={dark ? paint.darkSkirt : `url(#${paint.skirtGrad.id})`} />
          ))}
          <path d={tile.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={TILE.outlineWidth} strokeLinejoin="round" />
          <path d={tile.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={SHADE.recessWidth} strokeLinejoin="round" />
          {!dark && tile.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={tile.icon} size={CONTENT.badge} x={tile.badge.x} y={tile.badge.y} radius="full" color={options.colors === "palette" ? paint.tone : accent} />
          <TextLines textLines={tile.numeral} x={tile.contentCx} y={tile.numY} anchor="middle" textColor={paint.numInk} />
          <TextLines textLines={tile.title} x={tile.contentCx} y={tile.titleY} anchor="middle" textColor={paint.titleInk} />
          <TextLines textLines={tile.description} x={tile.contentCx} y={tile.descY} anchor="middle" textColor={paint.descInk} />
        </g>;
      })}
    </g>
  </g>;
}
