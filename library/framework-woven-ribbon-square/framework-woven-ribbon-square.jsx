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
  measureLines,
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

const SQRT2 = Math.SQRT2;

// Woven square proportions, diagonal ribbon gauge, corner radius, and crossing shadow reach.
const WEAVE = Object.freeze({
  minRibbonWidth: 92,
  gap: 24,
  labelPadX: 16,
  cornerRadius: 15,
  iconSize: 28,
  shadowWidth: 11,
  patchOverlap: 1.5,
  topPad: 8,
  bottomPad: 10,
});

// Outer corner detail cards and horizontal leader geometry.
const CARD = Object.freeze({
  minWidth: 236,
  maxWidth: 268,
  padX: 16,
  padY: 11,
  titleGap: 4,
  radius: 10,
  leaderLength: 28,
  markerGap: 6,
  minRowGap: 22,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

function mirrorXPoints(points, cx) {
  return points.map(([x, y]) => [2 * cx - x, y]);
}

function mirrorYPoints(points, cy) {
  return points.map(([x, y]) => [x, 2 * cy - y]);
}

function rot180Points(points, cx, cy) {
  return points.map(([x, y]) => [2 * cx - x, 2 * cy - y]);
}

// Corner pocket path with a single rounded outer corner at its first vertex.
function cornerPocketPath(corner, pPrev, pNext, pInner, radius) {
  const [cx, cy] = corner;
  const [px, py] = pPrev;
  const [nx, ny] = pNext;
  const [ix, iy] = pInner;

  const dx1 = px - cx;
  const dy1 = py - cy;
  const len1 = Math.hypot(dx1, dy1);
  const r1 = Math.min(radius, len1 * 0.85);
  const a1x = cx + (dx1 / len1) * r1;
  const a1y = cy + (dy1 / len1) * r1;

  const dx2 = nx - cx;
  const dy2 = ny - cy;
  const len2 = Math.hypot(dx2, dy2);
  const r2 = Math.min(radius, len2 * 0.85);
  const a2x = cx + (dx2 / len2) * r2;
  const a2y = cy + (dy2 / len2) * r2;

  return [
    `M${roundCoordinate(a1x)} ${roundCoordinate(a1y)}`,
    `Q${roundCoordinate(cx)} ${roundCoordinate(cy)} ${roundCoordinate(a2x)} ${roundCoordinate(a2y)}`,
    `L${roundCoordinate(nx)} ${roundCoordinate(ny)}`,
    `L${roundCoordinate(ix)} ${roundCoordinate(iy)}`,
    `L${roundCoordinate(px)} ${roundCoordinate(py)}`,
    "Z",
  ].join("");
}

export function layoutWovenRibbonSquare(parameters, measureText, options = {}) {
  const { pillars } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const ribbonLabelStyle = { ...TYPE_SCALE.bodyStrong, size: 13, lineSpacing: 17 };
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure ribbon labels first so the woven square's ribbon gauge holds every label with generous clearance.
  const measuredLabels = pillars.map((pillar) => measureLines([pillar.label], { style: ribbonLabelStyle, measureText }));
  const maxLabelW = Math.max(...measuredLabels.map((m) => m.width));

  const gap = WEAVE.gap;
  const ribbonW = evenCeil(Math.max(WEAVE.minRibbonWidth, maxLabelW + WEAVE.labelPadX * 2 - gap * 0.6));
  const halfSquare = roundCoordinate((ribbonW + gap) * SQRT2);
  const squareSize = evenCeil(halfSquare * 2);
  const R = squareSize / 2;

  // 2. Measure the 4 outer corner detail cards at a shared uniform width and height.
  const cardChrome = CARD.padX * 2;
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...pillars.map((pillar) => {
      const titleW = measureText(pillar.title, cardTitleStyle);
      const descW = measureText(pillar.description, cardDescStyle);
      return Math.ceil(cardChrome + Math.max(titleW, Math.min(descW, CARD.maxWidth - cardChrome)));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - cardChrome;

  const measuredCards = pillars.map((pillar, index) => {
    const titleBlock = wrapLines(pillar.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(pillar.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { index, pillar, labelBlock: measuredLabels[index], titleBlock, descBlock, cardHeight };
  });

  const uniformCardH = Math.max(...measuredCards.map((c) => c.cardHeight));
  const leaderSpan = CARD.leaderLength + geom.spacing * 4;
  const sideGap = CARD.markerGap + markerR * 2 + leaderSpan;

  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + R);
  const rightCardX = evenCeil(cx + R + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  // Ensure vertical height accommodates both the woven square and the two stacked cards on each side.
  const minCardsStackH = uniformCardH * 2 + CARD.minRowGap;
  const bodyH = Math.max(squareSize, minCardsStackH);
  const cy = evenCeil(WEAVE.topPad + bodyH / 2);
  const height = evenCeil(cy + bodyH / 2 + WEAVE.bottomPad);

  const uvToXY = (u, v) => [cx + (u - v) / SQRT2, cy + (u + v) / SQRT2];
  const uvRect = (uMin, uMax, vMin, vMax) => [
    uvToXY(uMin, vMin),
    uvToXY(uMax, vMin),
    uvToXY(uMax, vMax),
    uvToXY(uMin, vMax),
  ];

  // Exact (u, v) band boundaries derived from R = (W + g) * sqrt(2).
  const g = gap;
  const W = ribbonW;
  const u0 = g / 2;
  const u1 = g / 2 + W;
  const uCrease = -(W + 1.5 * g);
  const uEndLong = 2 * W + 1.5 * g;
  const uEndShort = W + 1.5 * g;
  const notchOffset = g / SQRT2;
  const cornerR = Math.min(WEAVE.cornerRadius, notchOffset - 2);

  // Base TL pillar (index 0) geometry: folded corner pocket, bright diagonal ribbon, crease line, and icon center.
  const tlCorner = [cx - R, cy - R];
  const tlTopMeet = [cx - R + notchOffset, cy - R];
  const tlLeftMeet = [cx - R, cy - notchOffset];
  const tlInner = uvToXY(uCrease, -u0);
  const tlCreaseStart = uvToXY(uCrease, u0);
  const tlCreaseEnd = tlLeftMeet;
  const tlRibbonPts = [
    uvToXY(uCrease, u0),
    uvToXY(uEndLong, u0),
    uvToXY(uEndShort, u1),
    uvToXY(uCrease, u1),
  ];
  const tlIconPos = [cx - R + R * 0.21, cy - R + R * 0.43];

  // Build all 4 pillars by exact reflection/rotation so every notch, fold, and ribbon seam aligns to the pixel.
  const transformPoint = (pt, index) => {
    if (index === 0) return pt;
    if (index === 1) return [2 * cx - pt[0], pt[1]];
    if (index === 2) return [pt[0], 2 * cy - pt[1]];
    return [2 * cx - pt[0], 2 * cy - pt[1]];
  };

  const transformPoints = (pts, index) => {
    if (index === 0) return pts;
    if (index === 1) return mirrorXPoints(pts, cx);
    if (index === 2) return mirrorYPoints(pts, cy);
    return rot180Points(pts, cx, cy);
  };

  // Vertical card alignment: pair top cards with top corner pockets and bottom cards with bottom pockets.
  const idealTopCenterY = cy - R * 0.52;
  const idealBotCenterY = cy + R * 0.52;
  const minHalfRowSpan = (uniformCardH + CARD.minRowGap) / 2;
  const topCenterY = roundCoordinate(Math.min(idealTopCenterY, cy - minHalfRowSpan));
  const botCenterY = roundCoordinate(Math.max(idealBotCenterY, cy + minHalfRowSpan));

  // Label centers sit at the 4 compass points (W, S, N, E) where each ribbon passes OVER its neighbor.
  const labelSpecs = [
    { x: roundCoordinate(cx - R * 0.5), y: roundCoordinate(cy), angle: 45 },
    { x: roundCoordinate(cx), y: roundCoordinate(cy + R * 0.5), angle: -45 },
    { x: roundCoordinate(cx), y: roundCoordinate(cy - R * 0.5), angle: -45 },
    { x: roundCoordinate(cx + R * 0.5), y: roundCoordinate(cy), angle: 45 },
  ];

  // Fold crease shadow strips cast onto each darker corner pocket just behind the bright ribbon's fold.
  const creaseShadowDepth = 9;
  const tlCreaseShadowPts = [
    uvToXY(uCrease - creaseShadowDepth, -u0),
    uvToXY(uCrease, -u0),
    uvToXY(uCrease, u1),
    uvToXY(uCrease - creaseShadowDepth, u1),
  ];

  const items = measuredCards.map((card) => {
    const i = card.index;
    const isLeft = i === 0 || i === 2;
    const isTop = i === 0 || i === 1;

    const corner = transformPoint(tlCorner, i);
    const pPrev = transformPoint(tlLeftMeet, i);
    const pNext = transformPoint(tlTopMeet, i);
    const pInner = transformPoint(tlInner, i);
    const pocketD = cornerPocketPath(corner, pPrev, pNext, pInner, cornerR);

    const ribbonPts = transformPoints(tlRibbonPts, i);
    const ribbonD = polyPath(ribbonPts);

    const creaseA = transformPoint(tlCreaseStart, i);
    const creaseB = transformPoint(tlCreaseEnd, i);
    const creaseShadowD = polyPath(transformPoints(tlCreaseShadowPts, i));
    const iconCenter = transformPoint(tlIconPos, i);

    const cardX = isLeft ? leftCardX : rightCardX;
    const cardCenterY = isTop ? topCenterY : botCenterY;
    const cardY = roundCoordinate(cardCenterY - uniformCardH / 2);

    // Anchor the leader cleanly to the outer vertical edge of this pillar's corner pocket.
    const pocketEdgeX = isLeft ? cx - R : cx + R;
    const anchorY = roundCoordinate(Math.max(cy - R + cornerR + 8, Math.min(cy + R - cornerR - 8, cardCenterY)));
    const markerX = roundCoordinate(isLeft ? pocketEdgeX - CARD.markerGap - markerR : pocketEdgeX + CARD.markerGap + markerR);
    const leaderX1 = roundCoordinate(isLeft ? cardX + cardWidth + 2 : markerX + markerR);
    const leaderX2 = roundCoordinate(isLeft ? markerX - markerR : cardX - 2);

    // Gradient endpoints along the ribbon's travel axis so the base ribbon and its over-crossing patch match seamlessly.
    const gradStart = ribbonPts[0];
    const gradEnd = ribbonPts[1];

    return {
      ...card,
      isLeft,
      isTop,
      pocketD,
      ribbonD,
      creaseShadowD,
      crease: {
        x1: roundCoordinate(creaseA[0]),
        y1: roundCoordinate(creaseA[1]),
        x2: roundCoordinate(creaseB[0]),
        y2: roundCoordinate(creaseB[1]),
      },
      iconX: roundCoordinate(iconCenter[0] - WEAVE.iconSize / 2),
      iconY: roundCoordinate(iconCenter[1] - WEAVE.iconSize / 2),
      labelPos: labelSpecs[i],
      cardX,
      cardY,
      cardHeight: uniformCardH,
      anchorY,
      markerX,
      leaderX1,
      leaderX2,
      gradStart: [roundCoordinate(gradStart[0]), roundCoordinate(gradStart[1])],
      gradEnd: [roundCoordinate(gradEnd[0]), roundCoordinate(gradEnd[1])],
    };
  });

  // True cyclic alternating over-and-under weave crossings:
  // 0 (TL) over 2 (BL) | 2 (BL) over 3 (BR) | 3 (BR) over 1 (TR) | 1 (TR) over 0 (TL).
  const sw = WEAVE.shadowWidth;
  const ov = WEAVE.patchOverlap;
  const crossings = [
    {
      over: 0,
      under: 2,
      patchD: polyPath(uvRect(-u1 - ov, -u0 + ov, u0, u1)),
      shadows: [
        { d: polyPath(uvRect(-u1, -u0, u0 - sw, u0)), near: uvToXY(-u0, u0), far: uvToXY(-u0, u0 - sw) },
        { d: polyPath(uvRect(-u1, -u0, u1, u1 + sw)), near: uvToXY(-u0, u1), far: uvToXY(-u0, u1 + sw) },
      ],
    },
    {
      over: 2,
      under: 3,
      patchD: polyPath(uvRect(-u1, -u0, -u1 - ov, -u0 + ov)),
      shadows: [
        { d: polyPath(uvRect(-u1 - sw, -u1, -u1, -u0)), near: uvToXY(-u1, -u0), far: uvToXY(-u1 - sw, -u0) },
        { d: polyPath(uvRect(-u0, -u0 + sw, -u1, -u0)), near: uvToXY(-u0, -u0), far: uvToXY(-u0 + sw, -u0) },
      ],
    },
    {
      over: 3,
      under: 1,
      patchD: polyPath(uvRect(u0 - ov, u1 + ov, -u1, -u0)),
      shadows: [
        { d: polyPath(uvRect(u0, u1, -u1 - sw, -u1)), near: uvToXY(u0, -u1), far: uvToXY(u0, -u1 - sw) },
        { d: polyPath(uvRect(u0, u1, -u0, -u0 + sw)), near: uvToXY(u0, -u0), far: uvToXY(u0, -u0 + sw) },
      ],
    },
    {
      over: 1,
      under: 0,
      patchD: polyPath(uvRect(u0, u1, u0 - ov, u1 + ov)),
      shadows: [
        { d: polyPath(uvRect(u0 - sw, u0, u0, u1)), near: uvToXY(u0, u0), far: uvToXY(u0 - sw, u0) },
        { d: polyPath(uvRect(u1, u1 + sw, u0, u1)), near: uvToXY(u1, u0), far: uvToXY(u1 + sw, u0) },
      ],
    },
  ].map((c, idx) => ({
    ...c,
    id: idx,
    shadows: c.shadows.map((s, sIdx) => ({
      ...s,
      id: `${idx}-${sIdx}`,
      x1: roundCoordinate(s.near[0]),
      y1: roundCoordinate(s.near[1]),
      x2: roundCoordinate(s.far[0]),
      y2: roundCoordinate(s.far[1]),
    })),
  }));

  return {
    width,
    height,
    cx,
    cy,
    R,
    cardWidth,
    items,
    crossings,
  };
}

export function WovenRibbonSquareBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const pillarColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const ribbonGradId = (index, color) => {
    const item = layout.items[index];
    return scopedId("wrs-rib", [index, color, item.gradStart[0], item.gradStart[1], item.gradEnd[0], item.gradEnd[1], isDark ? 1 : 0]);
  };

  const shadowGradId = (shadow) => scopedId("wrs-shd", [shadow.id, shadow.x1, shadow.y1, shadow.x2, shadow.y2, isDark ? 1 : 0]);

  return (
    <g className="framework-woven-ribbon-square">
      <defs>
        {layout.items.map((item) => {
          const color = pillarColors[item.index];
          const lightStop = mixHex(color, "#ffffff", isDark ? 0.08 : 0.12);
          const deepStop = mixHex(color, colors.strong, isDark ? 0.18 : 0.1);
          return (
            <linearGradient
              key={`rib-grad-${item.index}`}
              id={ribbonGradId(item.index, color)}
              x1={item.gradStart[0]}
              y1={item.gradStart[1]}
              x2={item.gradEnd[0]}
              y2={item.gradEnd[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lightStop} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={deepStop} />
            </linearGradient>
          );
        })}

        {layout.items.map((item) => (
          <clipPath key={`pocket-clip-${item.index}`} id={scopedId("wrs-pclip", [item.index, item.cardX, item.cardY])}>
            <path d={item.pocketD} />
          </clipPath>
        ))}

        {layout.crossings.flatMap((c) =>
          c.shadows.map((s) => (
            <linearGradient
              key={`shd-grad-${s.id}`}
              id={shadowGradId(s)}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={colors.strong} stopOpacity={isDark ? 0.34 : 0.24} />
              <stop offset="100%" stopColor={colors.strong} stopOpacity={0} />
            </linearGradient>
          )),
        )}
      </defs>

      {/* Layer 1: Folded darker corner pockets with recessed crease shading and centered icons */}
      {layout.items.map((item) => {
        const color = pillarColors[item.index];
        const pocketFill = mixHex(color, colors.strong, isDark ? 0.44 : 0.36);
        const pocketInk = textOn(pocketFill);
        const clipId = scopedId("wrs-pclip", [item.index, item.cardX, item.cardY]);
        return (
          <g key={`pocket-${item.index}`} className="woven-corner-pocket">
            <path d={item.pocketD} fill={pocketFill} />
            <path d={item.creaseShadowD} fill={colors.strong} fillOpacity={isDark ? 0.24 : 0.14} clipPath={`url(#${clipId})`} />
            <StableIcon icon={item.pillar.icon} x={item.iconX} y={item.iconY} size={WEAVE.iconSize} color={pocketInk} />
          </g>
        );
      })}

      {/* Layer 2: Base full diagonal ribbons */}
      {layout.items.map((item) => {
        const color = pillarColors[item.index];
        const highlightStroke = mixHex(color, "#ffffff", 0.45);
        return (
          <g key={`ribbon-${item.index}`} className="woven-ribbon-base">
            <path d={item.ribbonD} fill={`url(#${ribbonGradId(item.index, color)})`} />
            <line
              x1={item.crease.x1}
              y1={item.crease.y1}
              x2={item.crease.x2}
              y2={item.crease.y2}
              stroke={highlightStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.55}
            />
          </g>
        );
      })}

      {/* Layer 3: True alternating over-crossing patches with cast shadows onto the under-passing strand */}
      {layout.crossings.map((crossing) => {
        const overColor = pillarColors[crossing.over];
        return (
          <g key={`crossing-${crossing.id}`} className="woven-crossing">
            {crossing.shadows.map((s) => (
              <path key={s.id} d={s.d} fill={`url(#${shadowGradId(s)})`} />
            ))}
            <path d={crossing.patchD} fill={`url(#${ribbonGradId(crossing.over, overColor)})`} />
          </g>
        );
      })}

      {/* Layer 4: Rotated diagonal labels centered on each ribbon's unobstructed over-passing span */}
      {layout.items.map((item) => {
        const color = pillarColors[item.index];
        const labelInk = textOn(color);
        const { x, y, angle } = item.labelPos;
        return (
          <g key={`ribbon-label-${item.index}`} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <TextLines
              textLines={item.labelBlock}
              x={0}
              y={roundCoordinate(-item.labelBlock.height / 2)}
              anchor="middle"
              textColor={labelInk}
            />
          </g>
        );
      })}

      {/* Layer 5: Short horizontal leaders and aligned corner detail cards */}
      {layout.items.map((item) => {
        const color = pillarColors[item.index];
        const titleInk = accentShade(color, theme);
        const textX = item.isLeft
          ? roundCoordinate(item.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(item.cardX + CARD.padX);
        const textAnchor = item.isLeft ? "end" : "start";
        const contentH = item.titleBlock.height + CARD.titleGap + item.descBlock.height;
        const titleY = roundCoordinate(item.cardY + (item.cardHeight - contentH) / 2);
        const descY = roundCoordinate(titleY + item.titleBlock.height + CARD.titleGap);

        return (
          <g key={`card-${item.index}`} className="woven-detail-card">
            <Connector
              x1={item.leaderX1}
              y1={item.anchorY}
              x2={item.leaderX2}
              y2={item.anchorY}
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={item.markerX} y={item.anchorY} size="sm" kind="ring" color={color} backdrop={colors.surface} />

            <Surface
              x={item.cardX}
              y={item.cardY}
              width={layout.cardWidth}
              height={item.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={item.titleBlock} x={textX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={textX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
