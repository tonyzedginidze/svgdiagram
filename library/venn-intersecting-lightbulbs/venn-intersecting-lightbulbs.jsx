import React from "react";
import {
  BULLET, BULLET_GEOMETRY, Bullet, Connector, Marker, Surface, TYPE_SCALE, TextFitError, TextLines, accentPaint, contrastRatio,
  evenCeil, markerExtent, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Two symmetrically tilted pear-shaped glass lightbulbs: circular upper domes of radius R centered at (±centerRatio * R, 0),
// tilted ±tiltDeg so their Edison screw bases angle outward and their upper domes intersect in an exact symmetric circular
// vesica (since shoulderDeg + tiltDeg = 60° and centerRatio > cos 60° = 0.50, the tapered glass necks stay strictly clear of
// the central lens).
const BULB = Object.freeze({
  minRadius: 112,
  maxRadius: 310,
  radiusStep: 2,
  centerRatio: 0.54,
  tiltDeg: 28,
  shoulderDeg: 32,
  neckRatio: 0.43,
  neckDrop: 1.38,
  shoulderPull: 0.42,
  neckPull: 0.34,
  strokeWidth: 2.2,
  lensPad: 11,
  lobeOuterPad: 13,
  lobeLensPad: 11,
  lobeFilamentGap: 14,
  lobeYRatio: -0.24,
  highlightRatio: 0.88,
  highlightWidth: 4.5,
  glintArcOffset: 5,
  glintArcSpan: 4,
});

// Internal glass press stem, diverging lead-in wires, and a 4-turn helical tungsten filament positioned in each bulb's
// lower-outer cavity below the lobe title and clear of the overlap lens.
const FILAMENT = Object.freeze({
  stemTopRatio: 0.94,
  stemBaseHalf: 0.21,
  stemTopHalf: 0.085,
  pinchRx: 0.105,
  pinchRy: 0.04,
  wireBaseHalf: 0.052,
  wireTopHalf: 0.22,
  wireTopY: 0.50,
  turns: 4,
  loopRadius: 0.044,
  archHeight: 0.032,
  samples: 64,
  strokeWidth: 2.2,
  wireWidth: 1.4,
  anchorRadius: 2.2,
});

// Stepped metallic Edison screw base in each bulb's local coordinates below neckBottom: collar flange, 3 gently slanted
// helical screw thread bands over a recessed barrel, dark vitrite insulator taper, and metallic contact dome.
const BASE = Object.freeze({
  collarOutset: 2.5,
  collarHeight: 7,
  collarRadius: 3.5,
  bands: 3,
  bandHeight: 9.5,
  bandPitch: 12.5,
  bandNarrow: 2.5,
  bandSlant: 1.8,
  bandRadius: 4.5,
  insulatorHeight: 11,
  insulatorBottomNarrow: 11,
  tipHeight: 9,
  tipInset: 3,
});

// Five geometric radial light-burst ticks fanning symmetrically above the twin-dome crown, clearing both domes by gap px.
const RAYS = Object.freeze({
  gap: 12,
  strokeWidth: 3.2,
  specs: Object.freeze([
    { deg: -42, length: 18 },
    { deg: -21, length: 22 },
    { deg: 0, length: 30 },
    { deg: 21, length: 22 },
    { deg: 42, length: 18 },
  ]),
});

// Flanking point cards anchored horizontally to each bulb's outer dome shoulder, plus a centered synthesis callout card
// below the intersection lens and a quiet schematic note.
const CALLOUT = Object.freeze({
  shoulderAngleDeg: 12,
  leaderGap: 36,
  baseClearance: 20,
  pointWidth: 204,
  pointWordCap: 244,
  minCardWidth: 176,
  cardPadX: 14,
  cardPadY: 12,
  rowGap: 8,
  marker: "md",
  overlapMarker: "sm",
  overlapWidth: 292,
  overlapWordCap: 336,
  minOverlapWidth: 216,
  overlapPadX: 16,
  overlapPadY: 11,
  overlapGap: 14,
  noteText: "Schematic areas",
  noteGap: 10,
});

// Cylindrical metallic shading stops for the screw base collar, helical threads, and contact tip.
const METAL_SHADE = Object.freeze({
  leftRim: 0.20,
  litAt: 0.30,
  litMix: 0.56,
  midAt: 0.56,
  coreAt: 0.84,
  coreMix: 0.30,
  bounceMix: 0.18,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const degToRad = (deg) => (deg * Math.PI) / 180;

function rotateLocal(cx, cy, angleRad, lx, ly) {
  const cos = Math.cos(angleRad), sin = Math.sin(angleRad);
  return [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos];
}

// Checks whether a centered text block fits inside the symmetric circular vesica with BULB.lensPad clearance from both arcs.
function lensFits(R, block) {
  const c = R * BULB.centerRatio;
  const innerR = R - BULB.lensPad;
  const halfW = block.width / 2, halfH = block.height / 2;
  return halfH < innerR && Math.hypot(c + halfW, halfH) <= innerR;
}

// Computes the tightest guaranteed-clear horizontal span inside the left bulb's non-overlapping upper-outer dome cavity
// across the title's full height, plus vertical clearance above the tilted filament coil.
function leftLobePlacement(R, block) {
  const c = R * BULB.centerRatio;
  const cy = R * BULB.lobeYRatio;
  const top = cy - block.height / 2, bottom = cy + block.height / 2;
  const outerR = R - BULB.lobeOuterPad;
  const lensR = R + BULB.lobeLensPad;
  if (Math.abs(top) >= outerR || Math.abs(bottom) >= outerR) return { fits: false };
  const sampleYs = top < 0 && bottom > 0 ? [top, 0, bottom] : [top, bottom];
  const minX = Math.max(...sampleYs.map((y) => -c - Math.sqrt(Math.max(0, outerR * outerR - y * y))));
  const maxX = Math.min(...sampleYs.map((y) => c - Math.sqrt(Math.max(0, lensR * lensR - y * y))));
  const tiltRad = degToRad(BULB.tiltDeg);
  const coilMinLocalY = FILAMENT.wireTopY - 2 * FILAMENT.loopRadius - FILAMENT.archHeight;
  const [, filamentTopY] = rotateLocal(-c, 0, tiltRad, -FILAMENT.wireTopHalf * R, coilMinLocalY * R);
  const fits = (maxX - minX >= block.width) && (bottom + BULB.lobeFilamentGap <= filamentTopY);
  return { fits, centerX: (minX + maxX) / 2, top, bottom };
}

function solveBulbRadius(leftTitle, rightTitle, overlapTitle) {
  for (let R = BULB.minRadius; R <= BULB.maxRadius; R += BULB.radiusStep) {
    const leftPlace = leftLobePlacement(R, leftTitle);
    const rightPlace = leftLobePlacement(R, rightTitle);
    if (lensFits(R, overlapTitle) && leftPlace.fits && rightPlace.fits) {
      return { R, leftPlace, rightPlace };
    }
  }
  throw new TextFitError("Bulb or overlap title is too wide to fit cleanly inside the lightbulb lobes and intersection lens");
}

function buildGlassPath(R) {
  const shoulder = degToRad(BULB.shoulderDeg);
  const sx = R * Math.cos(shoulder), sy = R * Math.sin(shoulder);
  const neckHalf = R * BULB.neckRatio, neckBottom = R * BULB.neckDrop;
  const t1 = R * BULB.shoulderPull, t2 = R * BULB.neckPull;
  const rc1 = [sx - t1 * Math.sin(shoulder), sy + t1 * Math.cos(shoulder)];
  const rc2 = [neckHalf, neckBottom - t2];
  const lc1 = [-neckHalf, neckBottom - t2];
  const lc2 = [-sx + t1 * Math.sin(shoulder), sy + t1 * Math.cos(shoulder)];
  return `M${pt(-sx, sy)}A${R} ${R} 0 1 1 ${pt(sx, sy)}C${pt(...rc1)} ${pt(...rc2)} ${pt(neckHalf, neckBottom)}L${pt(-neckHalf, neckBottom)}C${pt(...lc1)} ${pt(...lc2)} ${pt(-sx, sy)}Z`;
}

// Parametric 4-turn trochoid spring coil between the two lead-in wire posts, plus tapered glass stem mount and wires.
function buildFilamentAssembly(R) {
  const neckBottom = R * BULB.neckDrop;
  const stemTopY = R * FILAMENT.stemTopRatio;
  const baseHalf = R * FILAMENT.stemBaseHalf, topHalf = R * FILAMENT.stemTopHalf;
  const stemPath = `M${pt(-baseHalf, neckBottom)}C${pt(-baseHalf * 0.72, neckBottom - R * 0.14)} ${pt(-topHalf, stemTopY + R * 0.16)} ${pt(-topHalf, stemTopY)}L${pt(topHalf, stemTopY)}C${pt(topHalf, stemTopY + R * 0.16)} ${pt(baseHalf * 0.72, neckBottom - R * 0.14)} ${pt(baseHalf, neckBottom)}Z`;
  const exhaustLine = `M${pt(0, neckBottom - 2)}L${pt(0, stemTopY + R * 0.05)}`;
  const pinch = { cx: 0, cy: roundCoordinate(stemTopY), rx: roundCoordinate(R * FILAMENT.pinchRx), ry: roundCoordinate(R * FILAMENT.pinchRy) };

  const wireBaseX = R * FILAMENT.wireBaseHalf, wireTopX = R * FILAMENT.wireTopHalf, wireTopY = R * FILAMENT.wireTopY;
  const wires = [-1, 1].map((side) => `M${pt(side * wireBaseX, stemTopY)}Q${pt(side * wireBaseX * 1.4, (stemTopY + wireTopY) / 2)} ${pt(side * wireTopX, wireTopY)}`);
  const anchors = [-1, 1].map((side) => ({ cx: roundCoordinate(side * wireTopX), cy: roundCoordinate(wireTopY) }));

  const loopR = R * FILAMENT.loopRadius, arch = R * FILAMENT.archHeight, span = wireTopX * 2;
  const coilPoints = Array.from({ length: FILAMENT.samples + 1 }, (_, index) => {
    const u = index / FILAMENT.samples;
    const phase = 2 * Math.PI * FILAMENT.turns * u;
    const x = -wireTopX + span * u - loopR * Math.sin(phase);
    const y = wireTopY - arch * Math.sin(Math.PI * u) - loopR * (1 - Math.cos(phase));
    return pt(x, y);
  });
  const coilPath = `M${coilPoints.join("L")}`;
  return { stemPath, exhaustLine, pinch, wires, anchors, coilPath };
}

// Stepped metallic Edison screw base geometry in local coordinates, plus its extreme local vertices for world bounding.
function buildScrewBase(R) {
  const neckHalf = R * BULB.neckRatio, neckBottom = R * BULB.neckDrop;
  const collarHalf = neckHalf + BASE.collarOutset;
  const collar = {
    x: roundCoordinate(-collarHalf),
    y: roundCoordinate(neckBottom - 1),
    width: roundCoordinate(collarHalf * 2),
    height: BASE.collarHeight,
  };
  const firstBandTop = neckBottom + BASE.collarHeight - 1;
  const bands = Array.from({ length: BASE.bands }, (_, index) => {
    const half = neckHalf - index * BASE.bandNarrow;
    const top = firstBandTop + index * BASE.bandPitch;
    const bottom = top + BASE.bandHeight;
    const slant = BASE.bandSlant;
    const r = BASE.bandRadius;
    // Rounded canted rib mimicking a real Edison screw thread turn.
    const path = `M${pt(-half + r, top - slant)}L${pt(half - r, top + slant)}`
      + `Q${pt(half, top + slant)} ${pt(half, top + slant + r)}`
      + `L${pt(half, bottom + slant - r)}`
      + `Q${pt(half, bottom + slant)} ${pt(half - r, bottom + slant)}`
      + `L${pt(-half + r, bottom - slant)}`
      + `Q${pt(-half, bottom - slant)} ${pt(-half, bottom - slant - r)}`
      + `L${pt(-half, top - slant + r)}`
      + `Q${pt(-half, top - slant)} ${pt(-half + r, top - slant)}Z`;
    const highlight = `M${pt(-half + r + 3, top - slant + 2.2)}L${pt(half * 0.25, top + slant * 0.25 + 2.2)}`;
    return { path, highlight, half, top, bottom };
  });

  const lastBand = bands.at(-1);
  const barrelTop = firstBandTop - 1;
  const barrelBottom = lastBand.bottom + BASE.bandSlant;
  const barrelTopHalf = neckHalf - 2.5, barrelBottomHalf = lastBand.half - 3;
  const barrelPath = `M${pt(-barrelTopHalf, barrelTop)}L${pt(barrelTopHalf, barrelTop)}L${pt(barrelBottomHalf, barrelBottom)}L${pt(-barrelBottomHalf, barrelBottom)}Z`;

  const insulatorTop = barrelBottom - 1;
  const insulatorBottom = insulatorTop + BASE.insulatorHeight;
  const insTopHalf = barrelBottomHalf, insBottomHalf = Math.max(10, barrelBottomHalf - BASE.insulatorBottomNarrow);
  const insulatorPath = `M${pt(-insTopHalf, insulatorTop)}L${pt(insTopHalf, insulatorTop)}L${pt(insBottomHalf, insulatorBottom)}L${pt(-insBottomHalf, insulatorBottom)}Z`;

  const tipHalf = Math.max(7, insBottomHalf - BASE.tipInset);
  const tipBottom = insulatorBottom + BASE.tipHeight;
  const tipPath = `M${pt(-tipHalf, insulatorBottom - 0.5)}L${pt(tipHalf, insulatorBottom - 0.5)}Q${pt(tipHalf * 0.72, tipBottom)} ${pt(0, tipBottom)}Q${pt(-tipHalf * 0.72, tipBottom)} ${pt(-tipHalf, insulatorBottom - 0.5)}Z`;

  const extremeLocalPoints = [
    [-collarHalf, collar.y], [collarHalf, collar.y],
    [-collarHalf, collar.y + collar.height], [collarHalf, collar.y + collar.height],
    [-lastBand.half, lastBand.bottom - BASE.bandSlant], [lastBand.half, lastBand.bottom + BASE.bandSlant],
    [-insBottomHalf, insulatorBottom], [insBottomHalf, insulatorBottom],
    [-tipHalf, tipBottom], [0, tipBottom], [tipHalf, tipBottom],
  ];
  return { collar, barrelPath, bands, insulatorPath, tipPath, extremeLocalPoints, bottomLocalY: tipBottom };
}

// World-space circular specular arc along the upper-outer dome shoulder, strictly above the lobe title.
function specularArc(cx, R, startDeg, endDeg) {
  const r = R * BULB.highlightRatio;
  const a0 = degToRad(startDeg), a1 = degToRad(endDeg);
  return `M${pt(cx + r * Math.cos(a0), r * Math.sin(a0))}A${roundCoordinate(r)} ${roundCoordinate(r)} 0 0 1 ${pt(cx + r * Math.cos(a1), r * Math.sin(a1))}`;
}

// Radial light-burst ticks clearing both intersecting dome circles by RAYS.gap.
function buildRays(R, centerSep) {
  return RAYS.specs.map(({ deg, length }) => {
    const rad = degToRad(deg);
    const ux = Math.sin(rad), uy = -Math.cos(rad);
    const surfaceDist = centerSep * Math.abs(ux) + Math.sqrt(Math.max(0, R * R - (centerSep * uy) ** 2));
    const d0 = surfaceDist + RAYS.gap, d1 = d0 + length;
    return {
      x1: roundCoordinate(ux * d0),
      y1: roundCoordinate(uy * d0),
      x2: roundCoordinate(ux * d1),
      y2: roundCoordinate(uy * d1),
    };
  });
}

function measurePointCard(points, maxWidth, wordCap, rowGap, padX, padY, measureText) {
  const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const wrapped = points.map((point) => wrapLines(point, { style: TYPE_SCALE.small, maxWidth, wordCap, measureText }));
  const contentWidth = Math.max(...wrapped.map((block) => block.width)) + indent;
  const contentHeight = wrapped.reduce((sum, block) => sum + block.height, 0) + rowGap * Math.max(0, wrapped.length - 1);
  return {
    wrapped,
    indent,
    width: Math.max(CALLOUT.minCardWidth, Math.ceil(contentWidth) + padX * 2),
    height: Math.ceil(contentHeight) + padY * 2,
  };
}

export function layoutLightbulbVenn({ left, right, overlap }, measureText, options = {}, label) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const titleWrapMax = Math.round(98 * Math.max(1, textScale));
  const titleWordCap = Math.round(220 * Math.max(1, textScale));

  const leftTitle = wrapLines(left.title, { style: style.title, maxWidth: titleWrapMax, wordCap: titleWordCap, measureText });
  const rightTitle = wrapLines(right.title, { style: style.title, maxWidth: titleWrapMax, wordCap: titleWordCap, measureText });
  const overlapTitle = wrapLines(overlap.title, { style: TYPE_SCALE.bodyStrong, maxWidth: 88, wordCap: 212, measureText });

  const { R, leftPlace, rightPlace } = solveBulbRadius(leftTitle, rightTitle, overlapTitle);
  const centerSep = roundCoordinate(R * BULB.centerRatio);
  const lensHalfH = roundCoordinate(Math.sqrt(Math.max(0, R * R - centerSep * centerSep)));
  const lensPath = `M${pt(0, -lensHalfH)}A${R} ${R} 0 0 1 ${pt(0, lensHalfH)}A${R} ${R} 0 0 1 ${pt(0, -lensHalfH)}Z`;

  const glassPath = buildGlassPath(R);
  const filament = buildFilamentAssembly(R);
  const screwBase = buildScrewBase(R);
  const rays = buildRays(R, centerSep);

  // World bounds of the two symmetrically tilted screw bases and domes.
  const tiltRad = degToRad(BULB.tiltDeg);
  const leftWorldPts = screwBase.extremeLocalPoints.map(([lx, ly]) => rotateLocal(-centerSep, 0, tiltRad, lx, ly));
  const rightWorldPts = screwBase.extremeLocalPoints.map(([lx, ly]) => rotateLocal(centerSep, 0, -tiltRad, lx, ly));
  const bulbOuterX = Math.max(centerSep + R, ...leftWorldPts.map(([x]) => Math.abs(x)), ...rightWorldPts.map(([x]) => Math.abs(x)));
  const bulbBottomY = Math.max(lensHalfH, ...leftWorldPts.map(([, y]) => y), ...rightWorldPts.map(([, y]) => y));

  const bulbs = [
    {
      side: -1,
      cx: -centerSep,
      tiltDeg: BULB.tiltDeg,
      title: leftTitle,
      titleX: roundCoordinate(leftPlace.centerX),
      titleY: roundCoordinate(leftPlace.top),
      highlight: specularArc(-centerSep, R, 222, 254),
      glint: specularArc(-centerSep, R, 212, 217),
    },
    {
      side: 1,
      cx: centerSep,
      tiltDeg: -BULB.tiltDeg,
      title: rightTitle,
      titleX: roundCoordinate(-rightPlace.centerX),
      titleY: roundCoordinate(rightPlace.top),
      highlight: specularArc(centerSep, R, 286, 318),
      glint: specularArc(centerSep, R, 323, 328),
    },
  ];

  // Flanking point cards anchored horizontally to each bulb's outer dome shoulder.
  const cardPadX = CALLOUT.cardPadX + spacing * 2;
  const cardPadY = CALLOUT.cardPadY + spacing * 2;
  const rowGap = CALLOUT.rowGap + spacing * 2;
  const pointWordCap = Math.round(CALLOUT.pointWordCap * Math.max(1, textScale));
  const leftMeasured = measurePointCard(left.points, CALLOUT.pointWidth, pointWordCap, rowGap, cardPadX, cardPadY, measureText);
  const rightMeasured = measurePointCard(right.points, CALLOUT.pointWidth, pointWordCap, rowGap, cardPadX, cardPadY, measureText);
  const sideCardWidth = Math.max(leftMeasured.width, rightMeasured.width);

  const shoulderRad = degToRad(CALLOUT.shoulderAngleDeg);
  const markerAbsX = roundCoordinate(centerSep + R * Math.cos(shoulderRad));
  const markerY = roundCoordinate(-R * Math.sin(shoulderRad));
  const sideMarkerReach = markerExtent(CALLOUT.marker);
  const sideCardInnerX = roundCoordinate(Math.max(markerAbsX + CALLOUT.leaderGap + spacing * 6, bulbOuterX + CALLOUT.baseClearance));

  const sideCards = [
    { side: -1, measured: leftMeasured },
    { side: 1, measured: rightMeasured },
  ].map(({ side, measured }) => {
    const x = side < 0 ? roundCoordinate(-sideCardInnerX - sideCardWidth) : sideCardInnerX;
    const y = roundCoordinate(markerY - measured.height / 2);
    let rowY = y + cardPadY;
    const rows = measured.wrapped.map((block) => {
      const currentY = roundCoordinate(rowY);
      rowY += block.height + rowGap;
      return {
        block,
        bulletX: roundCoordinate(x + cardPadX),
        textX: roundCoordinate(x + cardPadX + measured.indent),
        y: currentY,
      };
    });
    const markerX = side * markerAbsX;
    return {
      side,
      x,
      y,
      width: sideCardWidth,
      height: measured.height,
      rows,
      marker: { x: markerX, y: markerY },
      connector: {
        x1: roundCoordinate(markerX + side * sideMarkerReach),
        y1: markerY,
        x2: roundCoordinate(side * sideCardInnerX),
        y2: markerY,
      },
    };
  });

  // Centered overlap synthesis card below the tilted screw bases, linked cleanly to the lens bottom vertex.
  const overlapPadX = CALLOUT.overlapPadX + spacing * 2;
  const overlapPadY = CALLOUT.overlapPadY + spacing * 2;
  const overlapDesc = wrapLines(overlap.description, {
    style: TYPE_SCALE.small,
    maxWidth: CALLOUT.overlapWidth,
    wordCap: Math.round(CALLOUT.overlapWordCap * Math.max(1, textScale)),
    measureText,
  });
  const overlapCardWidth = Math.max(CALLOUT.minOverlapWidth, Math.ceil(overlapDesc.width) + overlapPadX * 2);
  const overlapCardHeight = Math.ceil(overlapDesc.height) + overlapPadY * 2;
  const overlapCardY = roundCoordinate(bulbBottomY + CALLOUT.overlapGap + spacing * 3);
  const overlapCard = {
    x: roundCoordinate(-overlapCardWidth / 2),
    y: overlapCardY,
    width: overlapCardWidth,
    height: overlapCardHeight,
    description: overlapDesc,
    textY: roundCoordinate(overlapCardY + overlapPadY),
    marker: { x: 0, y: lensHalfH },
    connector: {
      x1: 0,
      y1: roundCoordinate(lensHalfH + markerExtent(CALLOUT.overlapMarker)),
      x2: 0,
      y2: overlapCardY,
    },
  };

  const note = wrapLines(label(CALLOUT.noteText), { style: TYPE_SCALE.small, maxWidth: Math.max(overlapCardWidth, 240), measureText });
  const noteY = roundCoordinate(overlapCardY + overlapCardHeight + CALLOUT.noteGap);

  const halfWidth = Math.max(
    sideCardInnerX + sideCardWidth,
    overlapCardWidth / 2,
    note.width / 2,
    ...rays.map((ray) => Math.max(Math.abs(ray.x1), Math.abs(ray.x2)) + RAYS.strokeWidth),
  );
  const topEdge = Math.min(
    -R - BULB.strokeWidth,
    ...rays.map((ray) => Math.min(ray.y1, ray.y2) - RAYS.strokeWidth),
    ...sideCards.map((card) => card.y),
  );
  const bottomEdge = Math.max(
    noteY + note.height,
    ...sideCards.map((card) => card.y + card.height),
  );

  return {
    width: evenCeil(halfWidth * 2 + padding * 2),
    height: evenCeil(bottomEdge - topEdge + padding * 2),
    shiftX: roundCoordinate(padding + halfWidth),
    shiftY: roundCoordinate(padding - topEdge),
    radius: R,
    centerSep,
    lensHalfH,
    lensPath,
    overlapTitle,
    overlapTitleY: roundCoordinate(-overlapTitle.height / 2),
    glassPath,
    filament,
    screwBase,
    rays,
    bulbs,
    sideCards,
    overlapCard,
    note,
    noteY,
  };
}

function metalStops(base, light, ink) {
  return [
    [0, mixHex(base, ink, METAL_SHADE.leftRim)],
    [METAL_SHADE.litAt, mixHex(base, light, METAL_SHADE.litMix)],
    [METAL_SHADE.midAt, base],
    [METAL_SHADE.coreAt, mixHex(base, ink, METAL_SHADE.coreMix)],
    [1, mixHex(base, ink, METAL_SHADE.bounceMix)],
  ];
}

// Builds contrast-safe vertical gradient stops for the central lens so textOn(base) maintains >= 4.5:1 across the full lens.
function lensGradientStops(base, light, ink, labelInk) {
  const safeMix = (target, ratio) => {
    const mixed = mixHex(base, target, ratio);
    return contrastRatio(mixed, labelInk) >= 4.6 ? mixed : base;
  };
  return [
    [0, safeMix(light, 0.14)],
    [0.52, base],
    [1, safeMix(ink, 0.09)],
  ];
}

function LinearGradientDef({ id, stops, x1 = "0", y1 = "0", x2 = "1", y2 = "0" }) {
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function LightbulbVennBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;

  const tones = seriesColors(3, { palette: options.palette || colors.palette, theme });
  const sidePaints = [accentPaint(tones[0], "tint", theme), accentPaint(tones[1], "tint", theme)];
  const lensTone = tones[2];
  const lensInk = textOn(lensTone);
  const lensStroke = mixHex(lensTone, ink, dark ? 0.14 : 0.22);

  // Neutral metallic tones for the Edison screw bases, derived from theme roles.
  const metalBase = dark ? mixHex(colors.edge, colors.muted, 0.35) : mixHex(colors.edge, colors.muted, 0.26);
  const metalThread = dark ? mixHex(colors.edge, colors.strong, 0.12) : mixHex(colors.edge, colors.muted, 0.18);
  const barrelFill = dark ? mixHex(colors.surface, colors.edge, 0.35) : mixHex(colors.muted, colors.strong, 0.28);
  const insulatorFill = dark ? mixHex(colors.surface, colors.edge, 0.55) : mixHex(colors.strong, colors.muted, 0.22);
  const metalEdge = dark ? colors.edge : mixHex(colors.muted, colors.strong, 0.22);

  const makeGrad = (prefix, stops, coords) => ({
    id: scopedId(prefix, [coords?.x1 ?? 0, coords?.y1 ?? 0, coords?.x2 ?? 1, coords?.y2 ?? 0, ...stops.map(([, color]) => color)]),
    stops,
    coords,
  });

  const glassGrads = sidePaints.map((paint, index) => makeGrad(
    `bulb-glass-${index}`,
    [
      [0, mixHex(paint.fill, light, 0.42)],
      [0.62, paint.fill],
      [1, mixHex(paint.fill, tones[index], 0.14)],
    ],
    { x1: "0.25", y1: "0", x2: "0.75", y2: "1" },
  ));
  const lensGrad = makeGrad("bulb-lens", lensGradientStops(lensTone, light, ink, lensInk), { x1: "0", y1: "0", x2: "0", y2: "1" });
  const collarGrad = makeGrad("bulb-collar", metalStops(metalBase, light, ink));
  const threadGrad = makeGrad("bulb-thread", metalStops(metalThread, light, ink));
  const tipGrad = makeGrad("bulb-tip", metalStops(mixHex(metalBase, colors.muted, 0.15), light, ink));

  const allGrads = [...glassGrads, lensGrad, collarGrad, threadGrad, tipGrad];
  const uniqueGrads = [...new Map(allGrads.map((grad) => [grad.id, grad])).values()];

  const { filament, screwBase, overlapCard } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueGrads.map((grad) => <LinearGradientDef key={grad.id} id={grad.id} stops={grad.stops} {...grad.coords} />)}
      </defs>}

      {layout.sideCards.map((card, index) => (
        <Connector key={`side-link-${index}`} {...card.connector} cap="round" />
      ))}
      <Connector {...overlapCard.connector} cap="round" />

      {layout.bulbs.map((bulb, index) => {
        const tone = tones[index];
        const paint = sidePaints[index];
        const stemStroke = mixHex(tone, colors.line, 0.58);
        const wireStroke = dark ? mixHex(tone, colors.strong, 0.35) : mixHex(tone, colors.muted, 0.45);
        const coilStroke = dark ? mixHex(tone, colors.strong, 0.25) : paint.text;
        return <g key={`bulb-${index}`} transform={`translate(${bulb.cx} 0) rotate(${bulb.tiltDeg})`}>
          <path d={layout.glassPath} fill={dark ? paint.fill : `url(#${glassGrads[index].id})`} />

          <path d={filament.stemPath} fill={colors.surface} fillOpacity={dark ? 0.3 : 0.58} stroke={stemStroke} strokeWidth={1.1} strokeLinejoin="round" />
          <path d={filament.exhaustLine} fill="none" stroke={stemStroke} strokeOpacity={0.55} strokeWidth={1} strokeLinecap="round" />
          <ellipse {...filament.pinch} fill={colors.surface} fillOpacity={dark ? 0.45 : 0.72} stroke={stemStroke} strokeWidth={1} />

          {filament.wires.map((wire, wireIndex) => (
            <path key={wireIndex} d={wire} fill="none" stroke={wireStroke} strokeWidth={FILAMENT.wireWidth} strokeLinecap="round" />
          ))}
          <path d={filament.coilPath} fill="none" stroke={coilStroke} strokeWidth={FILAMENT.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          {!dark && <path d={filament.coilPath} fill="none" stroke={light} strokeOpacity={0.42} strokeWidth={0.75} strokeLinecap="round" strokeLinejoin="round" />}
          {filament.anchors.map((anchor, anchorIndex) => (
            <circle key={anchorIndex} cx={anchor.cx} cy={anchor.cy} r={FILAMENT.anchorRadius} fill={coilStroke} />
          ))}

          <path d={screwBase.barrelPath} fill={barrelFill} stroke={metalEdge} strokeWidth={0.9} />
          <path d={screwBase.insulatorPath} fill={insulatorFill} stroke={metalEdge} strokeWidth={0.9} strokeLinejoin="round" />
          <path d={screwBase.tipPath} fill={dark ? metalBase : `url(#${tipGrad.id})`} stroke={metalEdge} strokeWidth={0.9} strokeLinejoin="round" />
          <rect
            x={screwBase.collar.x}
            y={screwBase.collar.y}
            width={screwBase.collar.width}
            height={screwBase.collar.height}
            rx={BASE.collarRadius}
            fill={dark ? metalBase : `url(#${collarGrad.id})`}
            stroke={metalEdge}
            strokeWidth={0.9}
          />
          {screwBase.bands.map((band, bandIndex) => <g key={bandIndex}>
            <path d={band.path} fill={dark ? metalThread : `url(#${threadGrad.id})`} stroke={metalEdge} strokeWidth={0.9} strokeLinejoin="round" />
            {!dark && <path d={band.highlight} fill="none" stroke={light} strokeOpacity={0.52} strokeWidth={1.1} strokeLinecap="round" />}
          </g>)}
        </g>;
      })}

      <path d={layout.lensPath} fill={dark ? lensTone : `url(#${lensGrad.id})`} stroke={lensStroke} strokeWidth={1.5} strokeLinejoin="round" />

      {layout.bulbs.map((bulb, index) => (
        <g key={`bulb-rim-${index}`}>
          {!dark && <g>
            <path d={bulb.highlight} fill="none" stroke={light} strokeOpacity={0.68} strokeWidth={BULB.highlightWidth} strokeLinecap="round" />
            <path d={bulb.glint} fill="none" stroke={light} strokeOpacity={0.58} strokeWidth={BULB.highlightWidth} strokeLinecap="round" />
          </g>}
          <g transform={`translate(${bulb.cx} 0) rotate(${bulb.tiltDeg})`}>
            <path d={layout.glassPath} fill="none" stroke={tones[index]} strokeWidth={BULB.strokeWidth} strokeLinejoin="round" />
          </g>
        </g>
      ))}

      {layout.rays.map((ray, index) => (
        <line key={`ray-${index}`} {...ray} stroke={lensTone} strokeWidth={RAYS.strokeWidth} strokeLinecap="round" />
      ))}

      {layout.bulbs.map((bulb, index) => (
        <TextLines key={`lobe-title-${index}`} textLines={bulb.title} x={bulb.titleX} y={bulb.titleY} anchor="middle" textColor={sidePaints[index].text} />
      ))}
      <TextLines textLines={layout.overlapTitle} x={0} y={layout.overlapTitleY} anchor="middle" textColor={lensInk} />

      {layout.sideCards.map((card, index) => {
        const tone = tones[index];
        return <g key={`side-card-${index}`}>
          <Marker x={card.marker.x} y={card.marker.y} size={CALLOUT.marker} color={tone} backdrop={sidePaints[index].fill} />
          <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
          {card.rows.map((row, rowIndex) => <g key={rowIndex}>
            <Bullet x={row.bulletX} y={row.y} lineSpacing={row.block.style.lineSpacing} color={tone} />
            <TextLines textLines={row.block} x={row.textX} y={row.y} textColor={colors.body} />
          </g>)}
        </g>;
      })}

      <Marker x={overlapCard.marker.x} y={overlapCard.marker.y} size={CALLOUT.overlapMarker} color={lensTone} backdrop={lensTone} />
      <Surface x={overlapCard.x} y={overlapCard.y} width={overlapCard.width} height={overlapCard.height} />
      <TextLines textLines={overlapCard.description} x={0} y={overlapCard.textY} anchor="middle" textColor={colors.body} />

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
