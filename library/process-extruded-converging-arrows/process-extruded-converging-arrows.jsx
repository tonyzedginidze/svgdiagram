import React from "react";
import {
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  markerExtent,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// 3D extruded rounded arrow silhouette and radial fan angles.
const ARROW = Object.freeze({
  tipX: -54,
  neckX: -134,
  tailX: -202,
  headHalfW: 33,
  shaftHalfW: 14,
  tipRadius: 8,
  barbRadius: 9,
  neckRadius: 9,
  extrudeZ: 18,
  iconCenterX: -102,
  iconSize: 22,
  padX: 12,
  padY: 14,
  spineGap: 16,
});

// Right-hand aligned detail cards and horizontal spine leaders.
const CARD = Object.freeze({
  minWidth: 290,
  maxWidth: 348,
  padX: 16,
  padY: 11,
  titleGap: 4,
  verticalGap: 14,
  radius: 10,
  leaderLength: 26,
});

function sampleFillet(pPrev, pCorner, pNext, radius, steps = 10) {
  const v1x = pPrev[0] - pCorner[0];
  const v1y = pPrev[1] - pCorner[1];
  const v2x = pNext[0] - pCorner[0];
  const v2y = pNext[1] - pCorner[1];
  const l1 = Math.hypot(v1x, v1y);
  const l2 = Math.hypot(v2x, v2y);
  const u1x = v1x / l1;
  const u1y = v1y / l1;
  const u2x = v2x / l2;
  const u2y = v2y / l2;

  const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
  const halfAngle = Math.acos(dot) / 2;
  const tanHalf = Math.tan(halfAngle);
  if (tanHalf < 1e-4) return [pCorner];

  const dist = Math.min(radius / tanHalf, l1 * 0.45, l2 * 0.45);
  const actualR = dist * tanHalf;
  const t1 = [pCorner[0] + u1x * dist, pCorner[1] + u1y * dist];
  const t2 = [pCorner[0] + u2x * dist, pCorner[1] + u2y * dist];

  // Bisector toward arc center.
  const bx = u1x + u2x;
  const by = u1y + u2y;
  const bl = Math.hypot(bx, by);
  const centerDist = actualR / Math.sin(halfAngle);
  const cx = pCorner[0] + (bx / bl) * centerDist;
  const cy = pCorner[1] + (by / bl) * centerDist;

  const a1 = Math.atan2(t1[1] - cy, t1[0] - cx);
  let a2 = Math.atan2(t2[1] - cy, t2[0] - cx);
  let delta = a2 - a1;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a1 + (delta * i) / steps;
    pts.push([cx + actualR * Math.cos(a), cy + actualR * Math.sin(a)]);
  }
  return pts;
}

// Build a smooth closed clockwise contour for one rounded arrow pointing right along +x toward (0, 0).
function buildLocalArrowContour() {
  const { tipX, neckX, tailX, headHalfW, shaftHalfW, tipRadius, barbRadius, neckRadius } = ARROW;

  const pTailTop = [tailX, -shaftHalfW];
  const pNeckTop = [neckX, -shaftHalfW];
  const pBarbTop = [neckX, -headHalfW];
  const pTip = [tipX, 0];
  const pBarbBot = [neckX, headHalfW];
  const pNeckBot = [neckX, shaftHalfW];
  const pTailBot = [tailX, shaftHalfW];

  const pts = [];
  // Semicircular tail cap from bottom (+pi/2) around left (pi) to top (-pi/2).
  const tailSteps = 18;
  for (let i = 0; i <= tailSteps; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / tailSteps;
    pts.push([tailX + shaftHalfW * Math.cos(a), shaftHalfW * Math.sin(a)]);
  }
  pts.push(...sampleFillet(pTailTop, pNeckTop, pBarbTop, neckRadius, 8));
  pts.push(...sampleFillet(pNeckTop, pBarbTop, pTip, barbRadius, 10));
  pts.push(...sampleFillet(pBarbTop, pTip, pBarbBot, tipRadius, 10));
  pts.push(...sampleFillet(pTip, pBarbBot, pNeckBot, barbRadius, 10));
  pts.push(...sampleFillet(pBarbBot, pNeckBot, pTailBot, neckRadius, 8));

  return pts;
}

function rotateAndTranslate(pts, fx, fy, angleRad) {
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  return pts.map(([x, y]) => [fx + x * cosA - y * sinA, fy + x * sinA + y * cosA]);
}

function pointsToClosedPath(pts) {
  return `M${pts.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Extract seamless contiguous front-facing (+y downward) vertical extrusion walls from a clockwise 2D contour.
function buildFrontExtrusionWalls(pts, dz) {
  const n = pts.length;
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    area2 += x1 * y2 - x2 * y1;
  }
  const cw = area2 >= 0 ? pts : [...pts].reverse();

  // In SVG screen coords (+x right, +y down), a clockwise edge faces downward (+y) when dx < 0.
  const isFront = cw.map((p, i) => cw[(i + 1) % n][0] - p[0] < -1e-3);

  // Find a non-front edge to break the cycle cleanly.
  const startOffset = isFront.findIndex((f) => !f);
  const base = startOffset === -1 ? 0 : startOffset;

  const walls = [];
  let i = 0;
  while (i < n) {
    const idx = (base + i) % n;
    if (!isFront[idx]) {
      i++;
      continue;
    }
    const run = [cw[idx]];
    while (i < n && isFront[(base + i) % n]) {
      run.push(cw[(base + i + 1) % n]);
      i++;
    }
    const topPart = run.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`);
    const botPart = [...run].reverse().map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y + dz)}`);
    walls.push(`M${topPart.join("L")}L${botPart.join("L")}Z`);
  }
  return walls;
}

// Positive angle rotates the left-pointing tail (-x) upward (-y), so index 0 sits at the top.
function fanAnglesDeg(count) {
  if (count === 3) return [42, 0, -42];
  if (count === 4) return [54, 18, -18, -54];
  return [58, 29, 0, -29, -58];
}

export function layoutExtrudedConvergingArrows(parameters, measureText, options = {}) {
  const { inputs } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = inputs.length;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure detail cards to share one uniform width and uniform height.
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...inputs.map((item) => {
      const titleW = measureText(item.title, cardTitleStyle);
      const descW = Math.min(measureText(item.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const textMaxW = cardWidth - CARD.padX * 2;

  const measuredCards = inputs.map((item, index) => {
    const titleBlock = wrapLines(item.title, { style: cardTitleStyle, maxWidth: textMaxW, measureText });
    const descBlock = wrapLines(item.description, { style: cardDescStyle, maxWidth: textMaxW, measureText });
    const height = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { index, item, titleBlock, descBlock, cardHeight: height };
  });

  const uniformCardH = Math.max(...measuredCards.map((c) => c.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;
  const totalCardsH = count * uniformCardH + (count - 1) * cardGapY;

  // 2. Compute exact local arrow fan bounds around origin (0, 0) to size the canvas tightly.
  const localContour = buildLocalArrowContour();
  const angles = fanAnglesDeg(count);
  const rawContours = angles.map((deg) => rotateAndTranslate(localContour, 0, 0, (deg * Math.PI) / 180));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const contour of rawContours) {
    for (const [x, y] of contour) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y + ARROW.extrudeZ > maxY) maxY = y + ARROW.extrudeZ;
    }
  }

  const fanHeight = maxY - minY;
  const height = evenCeil(Math.max(fanHeight, totalCardsH) + ARROW.padY * 2);
  const cy = roundCoordinate(height / 2);

  // Align fan vertical center with canvas center.
  const fy = roundCoordinate(cy - (minY + maxY) / 2);
  const fx = evenCeil(ARROW.padX - minX);

  const spineX = evenCeil(fx + maxX + ARROW.spineGap);
  const cardsX = evenCeil(spineX + markerR + CARD.leaderLength + geom.spacing * 4);
  const width = evenCeil(cardsX + cardWidth + 2);

  const cardsTopY = roundCoordinate(cy - totalCardsH / 2);
  const spineTopY = roundCoordinate(Math.min(cardsTopY + 8, fy + minY + 10));
  const spineBotY = roundCoordinate(Math.max(cardsTopY + totalCardsH - 8, fy + maxY - 10));

  // 3. Build final positioned 3D arrows and paired right-side cards.
  const arrows = measuredCards.map((card, index) => {
    const angleRad = (angles[index] * Math.PI) / 180;
    const pts = rotateAndTranslate(localContour, fx, fy, angleRad);
    const topD = pointsToClosedPath(pts);
    const shadowPts = pts.map(([x, y]) => [x + 4, y + ARROW.extrudeZ + 5]);
    const shadowD = pointsToClosedPath(shadowPts);
    const wallDs = buildFrontExtrusionWalls(pts, ARROW.extrudeZ);

    let aMinX = Infinity;
    let aMaxX = -Infinity;
    let aMinY = Infinity;
    let aMaxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < aMinX) aMinX = x;
      if (x > aMaxX) aMaxX = x;
      if (y < aMinY) aMinY = y;
      if (y > aMaxY) aMaxY = y;
    }

    const iconCx = roundCoordinate(fx + ARROW.iconCenterX * Math.cos(angleRad));
    const iconCy = roundCoordinate(fy + ARROW.iconCenterX * Math.sin(angleRad));

    const cardY = roundCoordinate(cardsTopY + index * (uniformCardH + cardGapY));
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
    const leaderX1 = roundCoordinate(spineX + markerR);
    const leaderX2 = roundCoordinate(cardsX - 2);

    return {
      ...card,
      topD,
      shadowD,
      wallDs,
      bounds: { minX: roundCoordinate(aMinX), maxX: roundCoordinate(aMaxX), minY: roundCoordinate(aMinY), maxY: roundCoordinate(aMaxY) },
      iconCx,
      iconCy,
      cardX: cardsX,
      cardY,
      cardHeight: uniformCardH,
      cardMidY,
      leaderX1,
      leaderX2,
    };
  });

  return {
    width,
    height,
    spineX,
    spineTopY,
    spineBotY,
    cardWidth,
    arrows,
  };
}

export function ExtrudedConvergingArrowsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const arrowColors = seriesColors(layout.arrows.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="process-extruded-converging-arrows">
      <defs>
        {layout.arrows.map((arrow, index) => {
          const color = arrowColors[index];
          const topGradId = scopedId("arr-top", [index, color, arrow.bounds.minX, arrow.bounds.minY, isDark ? 1 : 0]);
          const wallGradId = scopedId("arr-wall", [index, color, arrow.bounds.minX, arrow.bounds.maxX, isDark ? 1 : 0]);
          const topLight = mixHex(color, "#ffffff", 0.16);
          const topBase = color;
          const wallMid = mixHex(color, colors.strong, isDark ? 0.34 : 0.28);
          const wallDeep = mixHex(color, colors.strong, isDark ? 0.48 : 0.42);

          return (
            <React.Fragment key={arrow.index}>
              <linearGradient
                id={topGradId}
                x1={arrow.bounds.minX}
                y1={arrow.bounds.minY}
                x2={arrow.bounds.maxX}
                y2={arrow.bounds.maxY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={topLight} />
                <stop offset="100%" stopColor={topBase} />
              </linearGradient>
              <linearGradient
                id={wallGradId}
                x1={arrow.bounds.minX}
                y1={arrow.bounds.minY}
                x2={arrow.bounds.maxX}
                y2={roundCoordinate(arrow.bounds.maxY + ARROW.extrudeZ)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={wallMid} />
                <stop offset="100%" stopColor={wallDeep} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Grounded cast shadows beneath each extruded arrow (Light mode only) */}
      {!isDark ? (
        <g className="arrow-shadows">
          {layout.arrows.map((arrow) => (
            <path key={`shadow-${arrow.index}`} d={arrow.shadowD} fill={colors.strong} fillOpacity={0.07} />
          ))}
        </g>
      ) : null}

      {/* Layer 2: 3D Extruded Converging Arrows painted top-to-bottom */}
      <g className="extruded-arrows">
        {layout.arrows.map((arrow, index) => {
          const color = arrowColors[index];
          const topGradId = scopedId("arr-top", [index, color, arrow.bounds.minX, arrow.bounds.minY, isDark ? 1 : 0]);
          const wallGradId = scopedId("arr-wall", [index, color, arrow.bounds.minX, arrow.bounds.maxX, isDark ? 1 : 0]);
          const rimHighlight = mixHex(color, "#ffffff", 0.42);
          const iconInk = textOn(color);

          return (
            <g key={`arrow-${arrow.index}`} className="extruded-arrow">
              {arrow.wallDs.map((wallD, wIdx) => (
                <path key={wIdx} d={wallD} fill={`url(#${wallGradId})`} />
              ))}
              <path d={arrow.topD} fill={isDark ? color : `url(#${topGradId})`} />
              {!isDark ? (
                <path
                  d={arrow.topD}
                  fill="none"
                  stroke={rimHighlight}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.48}
                />
              ) : null}
              <StableIcon
                icon={arrow.item.icon}
                x={roundCoordinate(arrow.iconCx - ARROW.iconSize / 2)}
                y={roundCoordinate(arrow.iconCy - ARROW.iconSize / 2)}
                size={ARROW.iconSize}
                color={iconInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Vertical convergence spine, markers, leaders, and aligned Surface detail cards */}
      <g className="arrow-detail-column">
        <Connector
          x1={layout.spineX}
          y1={layout.spineTopY}
          x2={layout.spineX}
          y2={layout.spineBotY}
          color={colors.edge}
          lineWidth={LINE_WIDTHS.light}
        />

        {layout.arrows.map((arrow, index) => {
          const color = arrowColors[index];
          const titleInk = accentShade(color, theme);
          const textX = roundCoordinate(arrow.cardX + CARD.padX);
          const titleY = roundCoordinate(arrow.cardY + CARD.padY);
          const descY = roundCoordinate(titleY + arrow.titleBlock.height + CARD.titleGap);

          return (
            <g key={`card-${arrow.index}`} className="arrow-detail-card">
              <Connector
                x1={arrow.leaderX1}
                y1={arrow.cardMidY}
                x2={arrow.leaderX2}
                y2={arrow.cardMidY}
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={layout.spineX} y={arrow.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={arrow.cardX}
                y={arrow.cardY}
                width={layout.cardWidth}
                height={arrow.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <TextLines textLines={arrow.titleBlock} x={textX} y={titleY} textColor={titleInk} />
              <TextLines textLines={arrow.descBlock} x={textX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
