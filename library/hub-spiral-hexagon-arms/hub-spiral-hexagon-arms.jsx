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
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Central dark hexagon hub and 6-fold logarithmic spiral hexagon arms.
const HEX = Object.freeze({
  hubRadius: 48,
  hubCorner: 8,
  hubTextMaxW: 72,
  primaryRadius: 33,
  primaryDist: 75,
  tailCount: 5,
  shrinkRatio: 0.78,
  tileGap: 4.5,
  baseAngleOffsetDeg: -75,
  initialTurnDeg: -24,
  stepTurnDeg: -16,
  iconSize: 22,
  padY: 16,
});

// Split 3+3 aligned detail cards and non-crossing leaders.
const CARD = Object.freeze({
  minWidth: 218,
  maxWidth: 254,
  padX: 14,
  padY: 11,
  titleGap: 4,
  verticalGap: 18,
  radius: 10,
  sideGap: 38,
  markerGap: 6,
});

// Exact mapping of the 6 clockwise spiral arms to left/right card columns (top-to-bottom).
const ARM_CARDS = Object.freeze([
  { index: 0, side: "left", row: 0 },
  { index: 5, side: "left", row: 1 },
  { index: 4, side: "left", row: 2 },
  { index: 1, side: "right", row: 0 },
  { index: 2, side: "right", row: 1 },
  { index: 3, side: "right", row: 2 },
]);

function hexVertices(cx, cy, radius, rotationDeg = 0) {
  const rot = (rotationDeg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = rot + (Math.PI / 3) * i;
    pts.push([roundCoordinate(cx + radius * Math.cos(a)), roundCoordinate(cy + radius * Math.sin(a))]);
  }
  return pts;
}

function roundedHexPath(cx, cy, radius, cornerRatio = 0.18, rotationDeg = 0) {
  return roundedPolygonPath(hexVertices(cx, cy, radius, rotationDeg), roundCoordinate(radius * cornerRatio));
}

function buildSpiralArmTiles(cx, cy, armIndex, hubGrowth) {
  const baseDeg = HEX.baseAngleOffsetDeg + armIndex * 60;
  const baseRad = (baseDeg * Math.PI) / 180;
  const tiles = [];

  // Tile 0: primary icon hexagon anchored directly against the central hub.
  let px = cx + (HEX.primaryDist + hubGrowth) * Math.cos(baseRad);
  let py = cy + (HEX.primaryDist + hubGrowth) * Math.sin(baseRad);
  let r = HEX.primaryRadius;
  tiles.push({
    step: 0,
    x: roundCoordinate(px),
    y: roundCoordinate(py),
    r: roundCoordinate(r),
    d: roundedHexPath(px, py, r, 0.19, 0),
  });

  // Tiles 1..5: progressively shrinking hexagons stepping along a smooth counter-clockwise spiral.
  let prevR = r;
  for (let s = 1; s <= HEX.tailCount; s++) {
    const nextR = prevR * HEX.shrinkRatio;
    const stepDeg = baseDeg + HEX.initialTurnDeg + (s - 1) * HEX.stepTurnDeg;
    const stepRad = (stepDeg * Math.PI) / 180;
    const dist = prevR * 0.89 + nextR * 0.89 + HEX.tileGap;
    px += dist * Math.cos(stepRad);
    py += dist * Math.sin(stepRad);
    tiles.push({
      step: s,
      x: roundCoordinate(px),
      y: roundCoordinate(py),
      r: roundCoordinate(nextR),
      d: roundedHexPath(px, py, nextR, 0.2, 0),
    });
    prevR = nextR;
  }
  return tiles;
}

export function layoutSpiralHexagonHub(parameters, measureText, options = {}) {
  const { hub, satellites } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const hubLabelStyle = TYPE_SCALE.bodyStrong;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure central hub caption and check it fits inside the dark hexagon.
  const hubLabelBlock = wrapLines(hub.label, {
    style: hubLabelStyle, maxWidth: HEX.hubTextMaxW, wordCap: Infinity, measureText,
  });
  const hubRadius = Math.max(HEX.hubRadius, Math.ceil((Math.hypot(hubLabelBlock.width, hubLabelBlock.height) / 2 + 5) / 0.82));
  const hubGrowth = hubRadius - HEX.hubRadius;

  // 2. Measure all 6 detail cards for uniform width and height.
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...satellites.map((item) => {
      const titleW = measureText(item.title, cardTitleStyle);
      const descW = Math.min(measureText(item.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const textMaxW = cardWidth - CARD.padX * 2;

  const measured = satellites.map((satellite, index) => {
    const titleBlock = wrapLines(satellite.title, { style: cardTitleStyle, maxWidth: textMaxW, measureText });
    const descBlock = wrapLines(satellite.description, { style: cardDescStyle, maxWidth: textMaxW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { index, satellite, titleBlock, descBlock, cardHeight };
  });

  const uniformCardH = Math.max(...measured.map((m) => m.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 4;
  const colH = 3 * uniformCardH + 2 * cardGapY;

  // 3. Measure exact spiral galaxy bounding box around origin (0, 0).
  const rawArms = satellites.map((_, i) => buildSpiralArmTiles(0, 0, i, hubGrowth));
  let minX = -hubRadius;
  let maxX = hubRadius;
  let minY = -hubRadius;
  let maxY = hubRadius;
  for (const arm of rawArms) {
    for (const tile of arm) {
      if (tile.x - tile.r < minX) minX = tile.x - tile.r;
      if (tile.x + tile.r > maxX) maxX = tile.x + tile.r;
      if (tile.y - tile.r < minY) minY = tile.y - tile.r;
      if (tile.y + tile.r > maxY) maxY = tile.y + tile.r;
    }
  }

  const galaxyHalfW = Math.max(Math.abs(minX), Math.abs(maxX));
  const galaxyHalfH = Math.max(Math.abs(minY), Math.abs(maxY));

  const height = evenCeil(Math.max(galaxyHalfH * 2, colH) + HEX.padY * 2);
  const cy = roundCoordinate(height / 2);

  const sideGap = CARD.sideGap + geom.spacing * 5;
  const cx = evenCeil(cardWidth + sideGap + galaxyHalfW);
  const rightCardsX = evenCeil(cx + galaxyHalfW + sideGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  const colStartY = roundCoordinate(cy - colH / 2);

  // 4. Position all 6 arms, cards, and clean non-crossing leaders.
  const arms = ARM_CARDS.map(({ index, side, row }) => {
    const item = measured[index];
    const tiles = buildSpiralArmTiles(cx, cy, index, hubGrowth);
    const cardX = side === "left" ? 1 : rightCardsX;
    const cardY = roundCoordinate(colStartY + row * (uniformCardH + cardGapY));
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
    const sideSign = side === "right" ? 1 : -1;

    // Anchor marker outside the spiral arm: outermost tip on horizontal mid-arms, mid-flank on top/bottom arms.
    const anchorTile = row === 1 ? tiles[tiles.length - 1] : tiles[2];
    const markerX = roundCoordinate(anchorTile.x + sideSign * (anchorTile.r + CARD.markerGap + markerR));
    const markerY = anchorTile.y;
    const cardEdgeX = side === "right" ? roundCoordinate(cardX - 2) : roundCoordinate(cardX + cardWidth + 2);
    const leaderStartX = roundCoordinate(markerX + sideSign * markerR);
    const elbowX = roundCoordinate(cardEdgeX - sideSign * 14);

    const routePoints = Math.abs(markerY - cardMidY) <= 2
      ? [[leaderStartX, cardMidY], [cardEdgeX, cardMidY]]
      : [
          [leaderStartX, markerY],
          [elbowX, markerY],
          [elbowX, cardMidY],
          [cardEdgeX, cardMidY],
        ];

    return {
      ...item,
      side,
      row,
      tiles,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      cardMidY,
      markerX,
      markerY,
      routePoints,
    };
  }).sort((a, b) => a.index - b.index);

  const hubOuterD = roundedHexPath(cx, cy, hubRadius, 0.17, 0);
  const hubInnerD = roundedHexPath(cx, cy, hubRadius - 5, 0.17, 0);

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    hub,
    hubLabelBlock,
    hubRadius,
    hubOuterD,
    hubInnerD,
    arms,
  };
}

export function SpiralHexagonHubBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const armColors = seriesColors(layout.arms.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubFill = isDark ? colors.surface : colors.strong;
  const hubInk = textOn(hubFill);
  const hubGradId = scopedId("hex-hub-grad", [layout.cx, layout.cy, hubFill, isDark ? 1 : 0]);
  const hubLabelY = roundCoordinate(layout.cy - layout.hubLabelBlock.height / 2);

  return (
    <g className="hub-spiral-hexagon-arms">
      <defs>
        <linearGradient
          id={hubGradId}
          x1={layout.cx}
          y1={roundCoordinate(layout.cy - layout.hubRadius)}
          x2={layout.cx}
          y2={roundCoordinate(layout.cy + layout.hubRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={mixHex(hubFill, "#ffffff", 0.08)} />
          <stop offset="100%" stopColor={hubFill} />
        </linearGradient>

        {layout.arms.map((arm, index) => {
          const color = armColors[index];
          const primary = arm.tiles[0];
          const gradId = scopedId("hex-primary", [index, color, primary.x, primary.y, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={arm.index}
              id={gradId}
              x1={primary.x}
              y1={roundCoordinate(primary.y - primary.r)}
              x2={primary.x}
              y2={roundCoordinate(primary.y + primary.r)}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={mixHex(color, "#ffffff", 0.14)} />
              <stop offset="100%" stopColor={mixHex(color, colors.strong, 0.08)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Six logarithmic spiral hexagon arms (diminishing size + tonal fade) */}
      <g className="spiral-hex-arms">
        {layout.arms.map((arm, index) => {
          const color = armColors[index];
          const primary = arm.tiles[0];
          const gradId = scopedId("hex-primary", [index, color, primary.x, primary.y, isDark ? 1 : 0]);
          const fadeTarget = theme.grounds[0].background;
          const iconInk = textOn(color);

          return (
            <g key={`arm-${arm.index}`} className="spiral-hex-arm">
              {arm.tiles.map((tile) => {
                if (tile.step === 0) {
                  return (
                    <g key="tile-0">
                      {!isDark ? (
                        <path d={tile.d} fill={colors.strong} fillOpacity={0.08} transform="translate(0 3)" />
                      ) : null}
                      <path d={tile.d} fill={isDark ? color : `url(#${gradId})`} />
                      {!isDark ? (
                        <path
                          d={tile.d}
                          fill="none"
                          stroke={mixHex(color, "#ffffff", 0.38)}
                          strokeWidth={LINE_WIDTHS.hairline}
                          strokeOpacity={0.45}
                        />
                      ) : null}
                      <StableIcon
                        icon={arm.satellite.icon}
                        x={roundCoordinate(tile.x - HEX.iconSize / 2)}
                        y={roundCoordinate(tile.y - HEX.iconSize / 2)}
                        size={HEX.iconSize}
                        color={iconInk}
                      />
                    </g>
                  );
                }

                // Diminishing tint fade along the spiral tail.
                const fadeAmt = roundCoordinate(tile.step * 0.155);
                const tileFill = mixHex(color, fadeTarget, fadeAmt);
                return <path key={`tile-${tile.step}`} d={tile.d} fill={tileFill} />;
              })}
            </g>
          );
        })}
      </g>

      {/* Layer 2: Central dark rounded-hexagon hub */}
      <g className="spiral-hex-hub">
        {!isDark ? (
          <path d={layout.hubOuterD} fill={colors.strong} fillOpacity={0.14} transform="translate(0 4)" />
        ) : null}
        <path
          d={layout.hubOuterD}
          fill={isDark ? hubFill : `url(#${hubGradId})`}
          stroke={isDark ? colors.accent : colors.surface}
          strokeWidth={isDark ? LINE_WIDTHS.regular : LINE_WIDTHS.hairline}
        />
        <path
          d={layout.hubInnerD}
          fill="none"
          stroke={hubInk}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.22}
        />
        <TextLines textLines={layout.hubLabelBlock} x={layout.cx} y={hubLabelY} anchor="middle" textColor={hubInk} />
      </g>

      {/* Layer 3: Split 3+3 Surface detail cards linked via dotted orthogonal leaders */}
      <g className="spiral-hex-cards">
        {layout.arms.map((arm, index) => {
          const color = armColors[index];
          const titleInk = accentShade(color, theme);
          const textX = roundCoordinate(arm.cardX + CARD.padX);
          const titleY = roundCoordinate(arm.cardY + CARD.padY);
          const descY = roundCoordinate(titleY + arm.titleBlock.height + CARD.titleGap);

          return (
            <g key={`card-${arm.index}`} className="spiral-hex-card">
              <Connector
                points={arm.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={arm.markerX} y={arm.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={arm.cardX}
                y={arm.cardY}
                width={layout.cardWidth}
                height={arm.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <TextLines textLines={arm.titleBlock} x={textX} y={titleY} textColor={titleInk} />
              <TextLines textLines={arm.descBlock} x={textX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
