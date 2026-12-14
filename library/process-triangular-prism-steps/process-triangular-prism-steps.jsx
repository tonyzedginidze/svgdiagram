import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  markerExtent,
  measurePill,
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

// Oblique 3D triangular prism basis vectors and diagonal staircase step offsets.
const PRISM = Object.freeze({
  baseX: 112,
  baseY: -14,
  apexX: 46,
  apexY: -102,
  depthX: -38,
  depthY: -22,
  stepX: -80,
  stepY: -56,
  iconSize: 28,
  iconGap: 4,
  numeralSize: 17,
  padY: 16,
});

// Flanking Surface detail cards and horizontal leaders.
const CARD = Object.freeze({
  minWidth: 224,
  maxWidth: 260,
  padX: 14,
  padY: 11,
  pillGap: 8,
  titleGap: 6,
  verticalGap: 18,
  radius: 10,
  sideGap: 36,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutTriangularPrismSteps(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = steps.length;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure step pills and detail cards to share one uniform width and height.
  const measured = steps.map((step, index) => {
    const number = String(index + 1).padStart(2, "0");
    const pill = measurePill(number, { size: "sm", measureText });
    return { index, number, step, pill };
  });

  const maxPillW = Math.max(...measured.map((m) => m.pill.width));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...measured.map((m) => {
      const titleW = maxPillW + CARD.pillGap + measureText(m.step.title, cardTitleStyle);
      const descW = Math.min(measureText(m.step.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const cards = measured.map((m) => {
    const titleBlock = wrapLines(m.step.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(m.step.description, { style: cardDescStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(m.pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { ...m, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...cards.map((c) => c.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;

  // 2. Compute raw bounds of the ascending prism staircase relative to prism 0 front-bottom-left (0, 0).
  const rawPrisms = cards.map((card) => {
    const ox = card.index * PRISM.stepX;
    const oy = card.index * PRISM.stepY;
    const fl = [ox, oy];
    const fr = [ox + PRISM.baseX, oy + PRISM.baseY];
    const fa = [ox + PRISM.apexX, oy + PRISM.apexY];
    const bl = [ox + PRISM.depthX, oy + PRISM.depthY];
    const ba = [ox + PRISM.apexX + PRISM.depthX, oy + PRISM.apexY + PRISM.depthY];
    return { fl, fr, fa, bl, ba };
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of rawPrisms) {
    for (const [x, y] of [p.fl, p.fr, p.fa, p.bl, p.ba]) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const prismSpanW = maxX - minX;
  const prismSpanH = maxY - minY;

  // Assign sides so leaders never cross any prism:
  // Index 0 (bottom-right foot) and Index count-1 (top-left summit) sit on the LEFT;
  // all middle steps (1 .. count-2) sit cleanly on the RIGHT.
  const sideOf = (index) => (index === 0 || index === count - 1 ? "left" : "right");
  const rightIndices = cards.filter((c) => sideOf(c.index) === "right").map((c) => c.index).sort((a, b) => b - a);
  const rightColH = rightIndices.length * uniformCardH + Math.max(0, rightIndices.length - 1) * cardGapY;
  const leftColH = 2 * uniformCardH + cardGapY;

  const sideGap = CARD.sideGap + geom.spacing * 5;
  const prismOriginX = evenCeil(cardWidth + sideGap - minX);
  const rightCardsX = evenCeil(prismOriginX + maxX + sideGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  const height = evenCeil(Math.max(prismSpanH + 14, rightColH, leftColH) + PRISM.padY * 2);
  const prismOriginY = roundCoordinate((height - prismSpanH) / 2 - minY);

  const bevelAngleDeg = roundCoordinate((Math.atan2(-PRISM.depthY, -PRISM.depthX) * 180) / Math.PI);

  // 3. Build positioned 3D prism faces, cast shadows, and leader anchors.
  const prisms = cards.map((card) => {
    const ox = prismOriginX + card.index * PRISM.stepX;
    const oy = prismOriginY + card.index * PRISM.stepY;
    const fl = [ox, oy];
    const fr = [ox + PRISM.baseX, oy + PRISM.baseY];
    const fa = [ox + PRISM.apexX, oy + PRISM.apexY];
    const bl = [ox + PRISM.depthX, oy + PRISM.depthY];
    const ba = [ox + PRISM.apexX + PRISM.depthX, oy + PRISM.apexY + PRISM.depthY];

    const frontD = polyPath([fl, fa, fr]);
    const leftD = polyPath([bl, ba, fa, fl]);
    const floorShadowD = polyPath([
      [bl[0] - 4, bl[1] + 8],
      [fl[0], fl[1] + 9],
      [fr[0] + 5, fr[1] + 7],
      [bl[0] + PRISM.baseX * 0.6, bl[1] + PRISM.baseY * 0.6 + 6],
    ]);

    // Cast shadow projected by the next frontward prism (index - 1) onto this prism's front face.
    const castShadowD = card.index > 0
      ? polyPath([
          [prismOriginX + (card.index - 1) * PRISM.stepX + PRISM.depthX - 10, prismOriginY + (card.index - 1) * PRISM.stepY + PRISM.depthY - 4],
          [prismOriginX + (card.index - 1) * PRISM.stepX + PRISM.apexX + PRISM.depthX - 10, prismOriginY + (card.index - 1) * PRISM.stepY + PRISM.apexY + PRISM.depthY - 4],
          [prismOriginX + (card.index - 1) * PRISM.stepX + PRISM.apexX + PRISM.depthX + 4, prismOriginY + (card.index - 1) * PRISM.stepY + PRISM.apexY + PRISM.depthY + 6],
          [prismOriginX + (card.index - 1) * PRISM.stepX + PRISM.depthX + 4, prismOriginY + (card.index - 1) * PRISM.stepY + PRISM.depthY + 6],
        ])
      : null;

    const iconCy = roundCoordinate(fl[1] * 0.36 + fr[1] * 0.36 + fa[1] * 0.28);
    const iconHalf = PRISM.iconSize / 2;
    const iconCenterX = fl[0] * 0.34 + fr[0] * 0.36 + fa[0] * 0.3;
    const foregroundBevelFoot = [ox - PRISM.stepX + PRISM.depthX, oy - PRISM.stepY + PRISM.depthY];
    const bevelAtIconBottom = foregroundBevelFoot[0] + PRISM.apexX * (iconCy + iconHalf - foregroundBevelFoot[1]) / PRISM.apexY;
    const iconCx = roundCoordinate(card.index === 0
      ? iconCenterX
      : Math.min(iconCenterX, bevelAtIconBottom - iconHalf - PRISM.iconGap));

    // Left bevel face lower-foot anchor for the tilted step numeral.
    const numCx = roundCoordinate(bl[0] * 0.44 + fl[0] * 0.42 + ba[0] * 0.07 + fa[0] * 0.07);
    const numCy = roundCoordinate(bl[1] * 0.44 + fl[1] * 0.42 + ba[1] * 0.07 + fa[1] * 0.07);

    return {
      ...card,
      side: sideOf(card.index),
      fl,
      fr,
      fa,
      bl,
      ba,
      frontD,
      leftD,
      floorShadowD,
      castShadowD,
      iconCx,
      iconCy,
      numCx,
      numCy,
    };
  });

  // 4. Position left and right cards cleanly aligned to their target prisms with zero crossing leaders.
  const placeSideCard = (prism, targetAnchorY, cardX, clampMinY, clampMaxY) => {
    const cardMidY = roundCoordinate(Math.max(clampMinY, Math.min(clampMaxY, targetAnchorY)));
    const cardY = roundCoordinate(cardMidY - uniformCardH / 2);

    let anchorX;
    let anchorY = cardMidY;
    if (prism.side === "left") {
      if (prism.index === 0) {
        // Bottom-right prism (01): attach cleanly to its lower-left foot BL -> FL (strictly below prism 02).
        const t = Math.max(0.15, Math.min(0.85, (anchorY - prism.bl[1]) / (prism.fl[1] - prism.bl[1])));
        anchorX = roundCoordinate(prism.bl[0] + t * (prism.fl[0] - prism.bl[0]));
        anchorY = roundCoordinate(prism.bl[1] + t * (prism.fl[1] - prism.bl[1]));
      } else {
        // Top-left summit prism: attach cleanly to its outer left edge BL -> BA.
        const t = Math.max(0.2, Math.min(0.8, (anchorY - prism.bl[1]) / (prism.ba[1] - prism.bl[1])));
        anchorX = roundCoordinate(prism.bl[0] + t * (prism.ba[0] - prism.bl[0]));
        anchorY = roundCoordinate(prism.bl[1] + t * (prism.ba[1] - prism.bl[1]));
      }
      const markerX = roundCoordinate(anchorX - CARD.markerGap - markerR);
      const cardEdgeX = roundCoordinate(cardX + cardWidth + 2);
      const leaderEndX = roundCoordinate(markerX - markerR);
      const elbowX = roundCoordinate(cardEdgeX + 14);
      const routePoints = Math.abs(anchorY - cardMidY) <= 2
        ? [[cardEdgeX, cardMidY], [leaderEndX, cardMidY]]
        : [[cardEdgeX, cardMidY], [elbowX, cardMidY], [elbowX, anchorY], [leaderEndX, anchorY]];
      return { ...prism, cardX, cardY, cardHeight: uniformCardH, cardMidY, markerX, markerY: anchorY, routePoints };
    }

    // Right side middle prisms: attach strictly on the exposed upper-right shoulder (above the frontward prism's apex).
    const t = 0.24;
    anchorX = roundCoordinate(prism.fa[0] + t * (prism.fr[0] - prism.fa[0]));
    anchorY = roundCoordinate(prism.fa[1] + t * (prism.fr[1] - prism.fa[1]));
    const markerX = roundCoordinate(anchorX + CARD.markerGap + markerR);
    const cardEdgeX = roundCoordinate(cardX - 2);
    const leaderStartX = roundCoordinate(markerX + markerR);
    const elbowX = roundCoordinate(cardEdgeX - 18);
    const routePoints = Math.abs(anchorY - cardMidY) <= 2
      ? [[leaderStartX, cardMidY], [cardEdgeX, cardMidY]]
      : [[leaderStartX, anchorY], [elbowX, anchorY], [elbowX, cardMidY], [cardEdgeX, cardMidY]];
    return { ...prism, cardX, cardY, cardHeight: uniformCardH, cardMidY, markerX, markerY: anchorY, routePoints };
  };

  const halfH = uniformCardH / 2;
  const topPrism = prisms[count - 1];
  const botPrism = prisms[0];
  const topLeftCard = placeSideCard(topPrism, (topPrism.ba[1] + topPrism.bl[1]) / 2, 1, PRISM.padY + halfH, height / 2 - cardGapY / 2 - halfH);
  const botLeftCard = placeSideCard(botPrism, (botPrism.bl[1] + botPrism.fl[1]) / 2, 1, height / 2 + cardGapY / 2 + halfH, height - PRISM.padY - halfH);

  // Stack right-side cards cleanly centered around the exposed upper shoulders of the right-side prisms.
  const rightPrisms = rightIndices.map((idx) => prisms[idx]);
  const firstShoulderY = rightPrisms[0].fa[1] + 0.24 * (rightPrisms[0].fr[1] - rightPrisms[0].fa[1]);
  const lastShoulderY = rightPrisms.at(-1).fa[1] + 0.24 * (rightPrisms.at(-1).fr[1] - rightPrisms.at(-1).fa[1]);
  const rightMidAnchor = (firstShoulderY + lastShoulderY) / 2;
  const rightStartY = roundCoordinate(Math.max(PRISM.padY, Math.min(height - PRISM.padY - rightColH, rightMidAnchor - rightColH / 2)));
  const rightCards = rightPrisms.map((prism, row) => {
    const midY = roundCoordinate(rightStartY + row * (uniformCardH + cardGapY) + halfH);
    return placeSideCard(prism, midY, rightCardsX, midY, midY);
  });

  const finalPrisms = [botLeftCard, ...rightCards, topLeftCard].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cardWidth,
    bevelAngleDeg,
    prisms: finalPrisms,
  };
}

export function TriangularPrismStepsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const prismColors = seriesColors(layout.prisms.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Paint prisms back-to-front (highest index / top-left summit first, index 0 / front-most last).
  const paintOrder = [...layout.prisms].reverse();

  return (
    <g className="process-triangular-prism-steps">
      <defs>
        {layout.prisms.map((prism, index) => {
          const color = prismColors[index];
          const frontGradId = scopedId("tprism-front", [index, color, prism.fa[1], prism.fl[1], isDark ? 1 : 0]);
          const leftGradId = scopedId("tprism-left", [index, color, prism.ba[1], prism.fl[1], isDark ? 1 : 0]);
          const frontClipId = scopedId("tprism-clip", [index, prism.fl[0], prism.fl[1]]);

          const frontLight = mixHex(color, "#ffffff", 0.14);
          const frontDark = mixHex(color, colors.strong, 0.06);
          const leftTop = mixHex(color, colors.strong, isDark ? 0.28 : 0.24);
          const leftBot = mixHex(color, colors.strong, isDark ? 0.42 : 0.36);

          return (
            <React.Fragment key={prism.index}>
              <linearGradient id={frontGradId} x1={prism.fa[0]} y1={prism.fa[1]} x2={prism.fr[0]} y2={prism.fl[1]} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={frontLight} />
                <stop offset="100%" stopColor={frontDark} />
              </linearGradient>
              <linearGradient id={leftGradId} x1={prism.ba[0]} y1={prism.ba[1]} x2={prism.fl[0]} y2={prism.fl[1]} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={leftTop} />
                <stop offset="100%" stopColor={leftBot} />
              </linearGradient>
              <clipPath id={frontClipId}>
                <path d={prism.frontD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Grounded base shadows beneath each prism (Light mode only) */}
      {!isDark ? (
        <g className="tprism-floor-shadows">
          {paintOrder.map((prism) => (
            <path key={`floor-${prism.index}`} d={prism.floorShadowD} fill={colors.strong} fillOpacity={0.07} />
          ))}
        </g>
      ) : null}

      {/* Layer 2: 3D Triangular Prisms painted back-to-front */}
      <g className="tprism-solids">
        {paintOrder.map((prism) => {
          const color = prismColors[prism.index];
          const frontGradId = scopedId("tprism-front", [prism.index, color, prism.fa[1], prism.fl[1], isDark ? 1 : 0]);
          const leftGradId = scopedId("tprism-left", [prism.index, color, prism.ba[1], prism.fl[1], isDark ? 1 : 0]);
          const frontClipId = scopedId("tprism-clip", [prism.index, prism.fl[0], prism.fl[1]]);
          const ridgeHighlight = mixHex(color, "#ffffff", 0.48);
          const frontInk = textOn(color);
          const leftInk = textOn(mixHex(color, colors.strong, 0.3));

          return (
            <g key={`prism-${prism.index}`} className="tprism-step">
              {/* Shaded left rectangular bevel face */}
              <path d={prism.leftD} fill={`url(#${leftGradId})`} />

              {/* Lit front triangular face */}
              <path d={prism.frontD} fill={isDark ? color : `url(#${frontGradId})`} />

              {/* Inter-prism cast shadow from the prism immediately in front */}
              {prism.castShadowD && !isDark ? (
                <g clipPath={`url(#${frontClipId})`}>
                  <path d={prism.castShadowD} fill={colors.strong} fillOpacity={0.14} />
                </g>
              ) : null}

              {/* Crisp specular ridge highlight separating left bevel and front triangle */}
              {!isDark ? (
                <line
                  x1={roundCoordinate(prism.fl[0])}
                  y1={roundCoordinate(prism.fl[1])}
                  x2={roundCoordinate(prism.fa[0])}
                  y2={roundCoordinate(prism.fa[1])}
                  stroke={ridgeHighlight}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.55}
                />
              ) : null}

              {/* Tilted step numeral on the shaded left bevel foot */}
              <text
                x={prism.numCx}
                y={prism.numCy}
                transform={`rotate(${layout.bevelAngleDeg} ${prism.numCx} ${prism.numCy})`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={PRISM.numeralSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={leftInk}
              >
                {prism.number}
              </text>

              {/* Centered upright icon on the lit front triangular face */}
              <StableIcon
                icon={prism.step.icon}
                x={roundCoordinate(prism.iconCx - PRISM.iconSize / 2)}
                y={roundCoordinate(prism.iconCy - PRISM.iconSize / 2)}
                size={PRISM.iconSize}
                color={frontInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Linked Surface detail cards with numbered Pills and dotted Connectors */}
      <g className="tprism-detail-cards">
        {layout.prisms.map((prism, index) => {
          const color = prismColors[index];
          const titleInk = accentShade(color, theme);
          const pillX = roundCoordinate(prism.cardX + CARD.padX);
          const headerTopY = roundCoordinate(prism.cardY + CARD.padY);
          const pillY = roundCoordinate(headerTopY + (prism.headerH - prism.pill.height) / 2);
          const titleX = roundCoordinate(pillX + prism.pill.width + CARD.pillGap);
          const titleY = roundCoordinate(headerTopY + (prism.headerH - prism.titleBlock.height) / 2);
          const descY = roundCoordinate(headerTopY + prism.headerH + CARD.titleGap);

          return (
            <g key={`card-${prism.index}`} className="tprism-detail-card">
              <Connector
                points={prism.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={prism.markerX} y={prism.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={prism.cardX}
                y={prism.cardY}
                width={layout.cardWidth}
                height={prism.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <Pill x={pillX} y={pillY} pill={prism.pill} color={color} variant="tint" />
              <TextLines textLines={prism.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
              <TextLines textLines={prism.descBlock} x={pillX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
