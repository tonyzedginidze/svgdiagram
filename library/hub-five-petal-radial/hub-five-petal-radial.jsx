import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, arcPath, evenCeil, mixHex,
  roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Five-fold radial blossom geometry around (0, 0). Five equal curved petals fan out at 72-degree intervals with exact
// parallel inter-petal channels (2 * halfGap wide from inner rim to outer arc), each cradled by a sculpted accent calyx
// cuff hugging its inner arc and lower radial flanks.
const BLOSSOM = Object.freeze({
  count: 5,
  halfSectorDeg: 36,
  hubRadius: 62,
  orbitalRadius: 74,
  orbitalHalfSpanDeg: 27,
  orbitalWidth: 3.5,
  innerRadius: 90,
  baseOuterRadius: 278,
  maxOuterRadius: 342,
  outerStep: 12,
  halfGap: 7,
  cuffThickness: 11,
  cuffSpan: 64,
  outerCornerR: 22,
  innerCornerR: 15,
  arcSamples: 32,
  cornerSamples: 6,
  shadowDrop: 3,
  shadowOpacity: 0.055,
  borderWidth: 1,
});

// Content inside each petal: circular icon badge stacked over centered title and description, checked for strict
// clearance against the petal's actual curved inner boundary and accent calyx cuff.
const CONTENT = Object.freeze({
  badge: "md",
  badgeGap: 8,
  titleGap: 4,
  maxTextWidth: 146,
  insetMargin: 12,
  hubTextMargin: 12,
  hubMaxWidth: 96,
});

// Directional shading for each petal's sculpted accent calyx cuff and soft-tinted petal body.
const SHADE = Object.freeze({
  cuffLit: 0.24,
  cuffDark: 0.18,
  cuffRimOpacity: 0.48,
  petalOuterMix: 0.84,
  petalInnerMix: 0.93,
  petalBorderMix: 0.52,
  darkPetalMix: 0.78,
  darkBorderMix: 0.55,
});

const NOTE = Object.freeze({ text: "Petal areas are schematic", gap: 18 });

// Clockwise from top-left (degrees clockwise from 12 o'clock): symmetrical 2-top, 2-flank, 1-bottom blossom.
const PETAL_ANGLES = Object.freeze([-36, 36, 108, 180, -108]);

const DEG = Math.PI / 180;
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function polarClockwise(radius, angleDeg) {
  const rad = angleDeg * DEG;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
}

function rotatePoint([x, y], angleDeg) {
  const rad = angleDeg * DEG;
  const c = Math.cos(rad), s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

function samplePolarArc(radius, startDeg, endDeg, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = startDeg + ((endDeg - startDeg) * index) / steps;
    return polarClockwise(radius, angle);
  });
}

function quadFillet(entry, corner, exit, steps = BLOSSOM.cornerSamples) {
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

// Point along a straight radial flank shifted inward from the nominal spoke (side = -1 left, +1 right) by `gap`.
function flankPoint(radius, side, gap) {
  const shiftDeg = Math.asin(gap / radius) / DEG;
  return polarClockwise(radius, side * (BLOSSOM.halfSectorDeg - shiftDeg));
}

// Build a canonical petal sector centered on 12 o'clock (bisector along -y) with exact parallel inter-petal channels.
function buildCanonicalPetal(innerR, outerR, gap, { outerCornerR, innerCornerR }) {
  const shiftOut = Math.asin(gap / outerR) / DEG;
  const shiftIn = Math.asin(gap / innerR) / DEG;
  const outStart = -BLOSSOM.halfSectorDeg + shiftOut;
  const outEnd = BLOSSOM.halfSectorDeg - shiftOut;
  const inStart = -BLOSSOM.halfSectorDeg + shiftIn;
  const inEnd = BLOSSOM.halfSectorDeg - shiftIn;

  const outTrimDeg = (outerCornerR / outerR) / DEG;
  const inTrimDeg = (innerCornerR / innerR) / DEG;

  const outLeftCorner = polarClockwise(outerR, outStart);
  const outRightCorner = polarClockwise(outerR, outEnd);
  const inRightCorner = polarClockwise(innerR, inEnd);
  const inLeftCorner = polarClockwise(innerR, inStart);

  // Unit vector pointing radially outward along each shifted straight flank.
  const leftDir = [outLeftCorner[0] - inLeftCorner[0], outLeftCorner[1] - inLeftCorner[1]];
  const leftLen = Math.hypot(...leftDir);
  const rightDir = [outRightCorner[0] - inRightCorner[0], outRightCorner[1] - inRightCorner[1]];
  const rightLen = Math.hypot(...rightDir);
  const stepAlong = (origin, dir, len, dist) => [origin[0] + (dir[0] / len) * dist, origin[1] + (dir[1] / len) * dist];

  const outerArc = samplePolarArc(outerR, outStart + outTrimDeg, outEnd - outTrimDeg, BLOSSOM.arcSamples);
  const innerArc = samplePolarArc(innerR, inEnd - inTrimDeg, inStart + inTrimDeg, BLOSSOM.arcSamples);

  return dedupePolygon([
    ...quadFillet(stepAlong(outLeftCorner, leftDir, leftLen, -outerCornerR), outLeftCorner, outerArc[0]),
    ...outerArc.slice(1, -1),
    ...quadFillet(outerArc.at(-1), outRightCorner, stepAlong(outRightCorner, rightDir, rightLen, -outerCornerR)),
    ...quadFillet(stepAlong(inRightCorner, rightDir, rightLen, innerCornerR), inRightCorner, innerArc[0]),
    ...innerArc.slice(1, -1),
    ...quadFillet(innerArc.at(-1), inLeftCorner, stepAlong(inLeftCorner, leftDir, leftLen, innerCornerR)),
  ]);
}

// Build the sculpted U-shaped accent calyx cuff hugging the inner arc and lower radial flanks of the canonical petal.
function buildCanonicalCuff(innerR, gap, thickness, span) {
  const cuffOuterR = innerR + span;
  const cuffInnerR = innerR + thickness;
  const innerGap = gap + thickness;
  const inCornerOuter = BLOSSOM.innerCornerR;
  const inCornerInner = Math.max(5, BLOSSOM.innerCornerR - thickness * 0.45);

  const shiftInOut = Math.asin(gap / innerR) / DEG;
  const shiftInIn = Math.asin(innerGap / cuffInnerR) / DEG;
  const inStartOut = -BLOSSOM.halfSectorDeg + shiftInOut;
  const inEndOut = BLOSSOM.halfSectorDeg - shiftInOut;
  const inStartIn = -BLOSSOM.halfSectorDeg + shiftInIn;
  const inEndIn = BLOSSOM.halfSectorDeg - shiftInIn;

  const inTrimOut = (inCornerOuter / innerR) / DEG;
  const inTrimIn = (inCornerInner / cuffInnerR) / DEG;

  const outerLeftTip = flankPoint(cuffOuterR, -1, gap);
  const outerRightTip = flankPoint(cuffOuterR, 1, gap);
  const innerLeftTip = flankPoint(cuffOuterR, -1, innerGap);
  const innerRightTip = flankPoint(cuffOuterR, 1, innerGap);

  const inLeftOut = polarClockwise(innerR, inStartOut);
  const inRightOut = polarClockwise(innerR, inEndOut);
  const inLeftIn = polarClockwise(cuffInnerR, inStartIn);
  const inRightIn = polarClockwise(cuffInnerR, inEndIn);

  const leftDirOut = [outerLeftTip[0] - inLeftOut[0], outerLeftTip[1] - inLeftOut[1]];
  const leftLenOut = Math.hypot(...leftDirOut);
  const rightDirOut = [outerRightTip[0] - inRightOut[0], outerRightTip[1] - inRightOut[1]];
  const rightLenOut = Math.hypot(...rightDirOut);

  const leftDirIn = [innerLeftTip[0] - inLeftIn[0], innerLeftTip[1] - inLeftIn[1]];
  const leftLenIn = Math.hypot(...leftDirIn);
  const rightDirIn = [innerRightTip[0] - inRightIn[0], innerRightTip[1] - inRightIn[1]];
  const rightLenIn = Math.hypot(...rightDirIn);

  const stepAlong = (origin, dir, len, dist) => [origin[0] + (dir[0] / len) * dist, origin[1] + (dir[1] / len) * dist];

  const outerInnerArc = samplePolarArc(innerR, inStartOut + inTrimOut, inEndOut - inTrimOut, BLOSSOM.arcSamples);
  const innerInnerArc = samplePolarArc(cuffInnerR, inEndIn - inTrimIn, inStartIn + inTrimIn, BLOSSOM.arcSamples);

  // Outward semicircular caps at both cuff tips along the radial flanks.
  const leftCapCenter = [(outerLeftTip[0] + innerLeftTip[0]) / 2, (outerLeftTip[1] + innerLeftTip[1]) / 2];
  const rightCapCenter = [(outerRightTip[0] + innerRightTip[0]) / 2, (outerRightTip[1] + innerRightTip[1]) / 2];
  const sampleCap = (center, from, outDir, outLen) => {
    const rx = from[0] - center[0], ry = from[1] - center[1];
    const r = Math.hypot(rx, ry);
    const ox = (outDir[0] / outLen) * r, oy = (outDir[1] / outLen) * r;
    return Array.from({ length: 7 }, (_, i) => {
      const a = (Math.PI * i) / 6;
      return [center[0] + rx * Math.cos(a) + ox * Math.sin(a), center[1] + ry * Math.cos(a) + oy * Math.sin(a)];
    });
  };

  const rightCap = sampleCap(rightCapCenter, outerRightTip, rightDirOut, rightLenOut);
  const leftCap = sampleCap(leftCapCenter, innerLeftTip, leftDirOut, leftLenOut);

  const innerRimLine = dedupePolygon([
    innerRightTip,
    ...quadFillet(stepAlong(inRightIn, rightDirIn, rightLenIn, inCornerInner), inRightIn, innerInnerArc[0]),
    ...innerInnerArc.slice(1, -1),
    ...quadFillet(innerInnerArc.at(-1), inLeftIn, stepAlong(inLeftIn, leftDirIn, leftLenIn, inCornerInner)),
    innerLeftTip,
  ]);

  const polygon = dedupePolygon([
    outerLeftTip,
    ...quadFillet(stepAlong(inLeftOut, leftDirOut, leftLenOut, inCornerOuter), inLeftOut, outerInnerArc[0]),
    ...outerInnerArc.slice(1, -1),
    ...quadFillet(outerInnerArc.at(-1), inRightOut, stepAlong(inRightOut, rightDirOut, rightLenOut, inCornerOuter)),
    outerRightTip,
    ...rightCap.slice(1, -1),
    ...innerRimLine,
    ...leftCap.slice(1, -1),
  ]);

  return { polygon, innerRimLine };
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

function minClearanceToPolygon(box, polygon) {
  const { left, right, top, bottom } = box;
  const midX = (left + right) / 2, midY = (top + bottom) / 2;
  const samples = [
    [left, top], [midX, top], [right, top],
    [left, midY], [right, midY],
    [left, bottom], [midX, bottom], [right, bottom],
  ];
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

// Search near a petal's radial center for the upright content box position with maximum clearance from all curved walls.
function placeInPetal(usablePolygon, angleDeg, innerR, outerR, boxWidth, boxHeight) {
  const midR = (innerR + outerR) / 2 + 4;
  const [baseX, baseY] = polarClockwise(midR, angleDeg);
  let best = null;
  for (let dx = -24; dx <= 24; dx += 4) {
    for (let dy = -24; dy <= 24; dy += 4) {
      const cx = baseX + dx;
      const cy = baseY + dy;
      const box = { left: cx - boxWidth / 2, right: cx + boxWidth / 2, top: cy - boxHeight / 2, bottom: cy + boxHeight / 2 };
      const clearance = minClearanceToPolygon(box, usablePolygon);
      if (clearance < CONTENT.insetMargin) continue;
      // Prefer maximum clearance, breaking ties toward the petal's natural radial center.
      const score = clearance - Math.hypot(dx, dy) * 0.08;
      if (!best || score > best.score) best = { cx, cy, clearance, score };
    }
  }
  return best;
}

function resolveBlossom(blocks, hubRadius) {
  const badgeSize = BADGE_SIZES[CONTENT.badge].badgeSize;
  const inset = hubRadius - BLOSSOM.hubRadius;
  const innerRadius = BLOSSOM.innerRadius + inset;
  const cuffInnerR = innerRadius + BLOSSOM.cuffThickness;
  const minOuterRadius = BLOSSOM.baseOuterRadius + inset;
  const maxOuterRadius = Math.max(BLOSSOM.maxOuterRadius + inset, minOuterRadius + Math.ceil(Math.max(...blocks.map(({ width, height }) => Math.hypot(width, height)))));

  for (let outerR = minOuterRadius; outerR <= maxOuterRadius; outerR += BLOSSOM.outerStep) {
    const canonicalPetal = buildCanonicalPetal(innerRadius, outerR, BLOSSOM.halfGap, {
      outerCornerR: BLOSSOM.outerCornerR,
      innerCornerR: BLOSSOM.innerCornerR,
    });
    const canonicalUsable = buildCanonicalPetal(cuffInnerR, outerR, BLOSSOM.halfGap + BLOSSOM.cuffThickness * 0.45, {
      outerCornerR: BLOSSOM.outerCornerR,
      innerCornerR: Math.max(6, BLOSSOM.innerCornerR - 4),
    });
    const canonicalCuff = buildCanonicalCuff(innerRadius, BLOSSOM.halfGap, BLOSSOM.cuffThickness, BLOSSOM.cuffSpan);

    const petals = [];
    let allFit = true;
    for (let index = 0; index < BLOSSOM.count; index += 1) {
      const angle = PETAL_ANGLES[index];
      const block = blocks[index];
      const outerPoly = canonicalPetal.map((pt) => rotatePoint(pt, angle));
      const usablePoly = canonicalUsable.map((pt) => rotatePoint(pt, angle));
      const cuffPoly = canonicalCuff.polygon.map((pt) => rotatePoint(pt, angle));
      const cuffRim = canonicalCuff.innerRimLine.map((pt) => rotatePoint(pt, angle));

      const placement = placeInPetal(usablePoly, angle, cuffInnerR, outerR, block.width, block.height);
      if (!placement) {
        allFit = false;
        break;
      }

      const cx = roundCoordinate(placement.cx);
      const topY = roundCoordinate(placement.cy - block.height / 2);
      const badge = { x: roundCoordinate(cx - badgeSize / 2), y: topY };
      const titleY = roundCoordinate(topY + badgeSize + CONTENT.badgeGap);
      const descriptionY = roundCoordinate(titleY + block.title.height + CONTENT.titleGap);
      const xs = outerPoly.map(([x]) => x);
      const ys = outerPoly.map(([, y]) => y);

      petals.push({
        index,
        angle,
        outerPath: pointsPath(outerPoly),
        cuffPath: pointsPath(cuffPoly),
        cuffRimPath: pointsPath(cuffRim, false),
        orbitalPath: arcPath({
          cx: 0,
          cy: 0,
          radius: BLOSSOM.orbitalRadius + inset + inset + inset,
          start: angle - BLOSSOM.orbitalHalfSpanDeg,
          end: angle + BLOSSOM.orbitalHalfSpanDeg,
        }),
        cx,
        badge,
        titleY,
        descriptionY,
        block,
        bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + BLOSSOM.shadowDrop },
      });
    }
    if (allFit) return { petals, outerR };
  }
  throw new TextFitError("Segment copy is too large to fit cleanly inside the five radial petals");
}

export function layoutFivePetalRadial({ center, segments }, measureText, options = {}, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const badgeSize = BADGE_SIZES[CONTENT.badge].badgeSize;

  const centerLabel = wrapLines(center, { style: style.title, maxWidth: CONTENT.hubMaxWidth, wordCap: Infinity, measureText });
  const centerReach = Math.hypot(centerLabel.width / 2, centerLabel.height / 2);
  const hubRadius = Math.max(BLOSSOM.hubRadius, evenCeil(centerReach + CONTENT.hubTextMargin));

  const blocks = segments.map((segment) => {
    const title = wrapLines(segment.title, { style: style.title, maxWidth: CONTENT.maxTextWidth, wordCap: Infinity, measureText });
    const description = wrapLines(segment.description, { style: TYPE_SCALE.small, maxWidth: CONTENT.maxTextWidth, wordCap: Infinity, measureText });
    return {
      title,
      description,
      width: Math.ceil(Math.max(badgeSize, title.width, description.width)),
      height: badgeSize + CONTENT.badgeGap + title.height + CONTENT.titleGap + description.height,
    };
  });

  const { petals } = resolveBlossom(blocks, hubRadius);
  const left = Math.min(...petals.map((p) => p.bounds.left));
  const right = Math.max(...petals.map((p) => p.bounds.right));
  const top = Math.min(...petals.map((p) => p.bounds.top));
  const petalsBottom = Math.max(...petals.map((p) => p.bounds.bottom));

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(right - left, 260), measureText });
  const noteY = roundCoordinate(petalsBottom + NOTE.gap);
  const bottom = noteY + note.height;

  const extentLeft = Math.min(left - 2, -note.width / 2);
  const extentRight = Math.max(right + 2, note.width / 2);

  return {
    hubRadius,
    width: evenCeil(extentRight - extentLeft + padding * 2),
    height: evenCeil(bottom - (top - 2) + padding * 2),
    shiftX: roundCoordinate(padding - extentLeft),
    shiftY: roundCoordinate(padding - (top - 2)),
    petals,
    centerLabel,
    centerY: roundCoordinate(-centerLabel.height / 2),
    note,
    noteY,
    icons: segments.map((segment) => segment.icon),
  };
}

export function FivePetalRadialBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.petals.length, { palette: options.palette || colors.palette, theme });

  const paints = layout.petals.map((petal) => {
    const tone = tones[petal.index];
    const cuffStops = [
      [0, mixHex(tone, light, SHADE.cuffLit)],
      [0.52, tone],
      [1, mixHex(tone, ink, SHADE.cuffDark)],
    ];
    const petalStops = [
      [0, mixHex(tone, colors.surface, SHADE.petalOuterMix)],
      [1, mixHex(tone, colors.surface, SHADE.petalInnerMix)],
    ];
    return {
      tone,
      petalBorder: dark ? mixHex(tone, colors.edge, SHADE.darkBorderMix) : mixHex(tone, colors.surface, SHADE.petalBorderMix),
      darkPetalFill: mixHex(tone, colors.surface, SHADE.darkPetalMix),
      cuffGrad: { id: scopedId("petal-cuff", cuffStops.map(([, c]) => c)), stops: cuffStops },
      petalGrad: { id: scopedId("petal-fill", petalStops.map(([, c]) => c)), stops: petalStops },
    };
  });

  const uniqueGrads = [...new Map(paints.flatMap((p) => [p.cuffGrad, p.petalGrad]).map((g) => [g.id, g])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueGrads.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.12" y1="0.08" x2="0.88" y2="0.92">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
      </defs>}

      {layout.petals.map((petal) => {
        const paint = paints[petal.index];
        return <g key={petal.index}>
          {!dark && <path d={petal.outerPath} transform={`translate(0 ${BLOSSOM.shadowDrop})`} fill={colors.strong} fillOpacity={BLOSSOM.shadowOpacity} />}
          <path d={petal.outerPath} fill={dark ? paint.darkPetalFill : `url(#${paint.petalGrad.id})`} stroke={paint.petalBorder} strokeWidth={BLOSSOM.borderWidth} strokeLinejoin="round" />
          <path d={petal.cuffPath} fill={dark ? paint.tone : `url(#${paint.cuffGrad.id})`} />
          {!dark && <path d={petal.cuffRimPath} fill="none" stroke={light} strokeOpacity={SHADE.cuffRimOpacity} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />}
          <Badge icon={layout.icons[petal.index]} size={CONTENT.badge} x={petal.badge.x} y={petal.badge.y} radius="full" color={paint.tone} />
          <TextLines textLines={petal.block.title} x={petal.cx} y={petal.titleY} anchor="middle" textColor={accentShade(paint.tone, theme)} />
          <TextLines textLines={petal.block.description} x={petal.cx} y={petal.descriptionY} anchor="middle" textColor={colors.muted} />
        </g>;
      })}

      <g>
        {layout.petals.map((petal) => (
          <path key={petal.index} d={petal.orbitalPath} fill="none" stroke={tones[petal.index]} strokeWidth={BLOSSOM.orbitalWidth} strokeLinecap="round" />
        ))}
        {!dark && <circle cx={0} cy={BLOSSOM.shadowDrop} r={layout.hubRadius} fill={colors.strong} fillOpacity={BLOSSOM.shadowOpacity} />}
        <circle cx={0} cy={0} r={layout.hubRadius} fill={colors.surface} stroke={colors.edge} strokeWidth={BLOSSOM.borderWidth} />
        <TextLines textLines={layout.centerLabel} x={0} y={layout.centerY} anchor="middle" textColor={colors.strong} />
      </g>

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
