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

// Central circular hub, recessed socket collars, and 3D foreshortened radial cylinders.
const HUB = Object.freeze({
  discRadius: 112,
  innerRingRadius: 62,
  iconSize: 30,
  iconGap: 6,
  labelMaxWidth: 96,
  socketRadius: 84,
  baseRadius: 84,
  capRadius: 162,
  aspect: 0.72,
  baseHalfWidth: 23,
  capHalfWidth: 30,
  socketPad: 6,
  capIconSize: 22,
  padY: 12,
});

// Split left/right aligned detail cards and leader connectors.
const CARD = Object.freeze({
  minWidth: 214,
  maxWidth: 248,
  padX: 14,
  padY: 10,
  titleGap: 4,
  verticalGap: 14,
  radius: 10,
  leaderGap: 42,
  markerGap: 6,
});

function toWorld(cx, cy, cosA, sinA, s, p) {
  return [
    roundCoordinate(cx + s * cosA - p * sinA),
    roundCoordinate(cy + s * sinA + p * cosA),
  ];
}

function buildCylinderGeometry(cx, cy, angleRad, config) {
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const { baseRadius, capRadius, aspect, baseHalfWidth, capHalfWidth, socketPad } = config;
  const aBase = baseHalfWidth * aspect;
  const bBase = baseHalfWidth;
  const aCap = capHalfWidth * aspect;
  const bCap = capHalfWidth;

  // Exact common external tangent angle for two coaxial ellipses sharing aspect ratio k = a / b.
  const cosPhi = -(aCap - aBase) / (capRadius - baseRadius);
  const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));

  const sBaseT = baseRadius + aBase * cosPhi;
  const pBaseT = bBase * sinPhi;
  const sCapT = capRadius + aCap * cosPhi;
  const pCapT = bCap * sinPhi;

  const capTop = toWorld(cx, cy, cosA, sinA, sCapT, pCapT);
  const capBot = toWorld(cx, cy, cosA, sinA, sCapT, -pCapT);
  const baseTop = toWorld(cx, cy, cosA, sinA, sBaseT, pBaseT);
  const baseBot = toWorld(cx, cy, cosA, sinA, sBaseT, -pBaseT);
  const angleDeg = roundCoordinate((angleRad * 180) / Math.PI);

  // Barrel silhouette path: cap top tangent -> base top tangent -> back base arc -> base bot tangent -> cap bot tangent -> cap arc.
  const barrelD = [
    `M${capTop[0]} ${capTop[1]}`,
    `L${baseTop[0]} ${baseTop[1]}`,
    `A${roundCoordinate(aBase)} ${roundCoordinate(bBase)} ${angleDeg} 0 1 ${baseBot[0]} ${baseBot[1]}`,
    `L${capBot[0]} ${capBot[1]}`,
    `A${roundCoordinate(aCap)} ${roundCoordinate(bCap)} ${angleDeg} 0 0 ${capTop[0]} ${capTop[1]}Z`,
  ].join(" ");

  const capCenter = toWorld(cx, cy, cosA, sinA, capRadius, 0);
  const baseCenter = toWorld(cx, cy, cosA, sinA, baseRadius, 0);

  // Perpendicular gradient endpoints across the cylinder barrel for 3D specular shading.
  const gradStart = toWorld(cx, cy, cosA, sinA, (baseRadius + capRadius) / 2, -bCap);
  const gradEnd = toWorld(cx, cy, cosA, sinA, (baseRadius + capRadius) / 2, bCap);

  // Axial depth gradient endpoints along the cylinder barrel (darker at socket, brighter near cap).
  const axialStart = toWorld(cx, cy, cosA, sinA, baseRadius - aBase, 0);
  const axialEnd = toWorld(cx, cy, cosA, sinA, capRadius, 0);

  return {
    angleRad,
    angleDeg,
    cosA,
    sinA,
    barrelD,
    capCenter,
    baseCenter,
    aCap: roundCoordinate(aCap),
    bCap: roundCoordinate(bCap),
    aBase: roundCoordinate(aBase),
    bBase: roundCoordinate(bBase),
    aSocket: roundCoordinate((bBase + socketPad) * aspect),
    bSocket: roundCoordinate(bBase + socketPad),
    gradStart,
    gradEnd,
    axialStart,
    axialEnd,
  };
}

export function layoutRadialCylinderHub(parameters, measureText, options = {}) {
  const { hub, satellites } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = satellites.length;

  const markerR = markerExtent("sm", "ring");
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const hubLabelStyle = TYPE_SCALE.smallStrong;

  // 1. Measure central hub icon + caption and verify it fits cleanly inside the inner hub ring.
  const hubLabelBlock = wrapLines(hub.label, {
    style: hubLabelStyle, maxWidth: HUB.labelMaxWidth, wordCap: Infinity, measureText,
  });
  const hubContentH = HUB.iconSize + HUB.iconGap + hubLabelBlock.height;
  const hubInnerRadius = Math.max(HUB.innerRingRadius, Math.ceil(Math.hypot(
    Math.max(HUB.iconSize, hubLabelBlock.width) / 2,
    hubContentH / 2,
  )) + 4);
  const hubGrowth = hubInnerRadius - HUB.innerRingRadius;
  // Scale cylinder widths gently when fewer or more spokes are present so sockets never crowd.
  const halfWidthScale = count <= 5 ? 1.12 : count === 6 ? 1.06 : 1;
  const cylConfig = {
    baseRadius: HUB.baseRadius + hubGrowth,
    capRadius: HUB.capRadius + hubGrowth,
    aspect: HUB.aspect,
    baseHalfWidth: roundCoordinate(HUB.baseHalfWidth * halfWidthScale),
    capHalfWidth: roundCoordinate(HUB.capHalfWidth * halfWidthScale),
    socketPad: HUB.socketPad,
  };

  // 2. Measure all detail cards to share one uniform width and height.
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
    // Clockwise from 12 o'clock, offset by half a step so right/left halves stay balanced.
    const angleRad = -Math.PI / 2 + ((index + 0.5) * Math.PI * 2) / count;
    const side = Math.cos(angleRad) >= 0 ? "right" : "left";
    return { index, satellite, titleBlock, descBlock, cardHeight, angleRad, side };
  });

  const uniformCardH = Math.max(...measured.map((item) => item.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;

  const rightItems = measured.filter((item) => item.side === "right").sort((a, b) => Math.sin(a.angleRad) - Math.sin(b.angleRad));
  const leftItems = measured.filter((item) => item.side === "left").sort((a, b) => Math.sin(a.angleRad) - Math.sin(b.angleRad));

  const maxColCount = Math.max(rightItems.length, leftItems.length);
  const maxColH = maxColCount * uniformCardH + Math.max(0, maxColCount - 1) * cardGapY;

  // 3. Overall radial footprint and canvas dimensions.
  const radialReach = cylConfig.capRadius + cylConfig.capHalfWidth + 6;
  const height = evenCeil(Math.max(radialReach * 2, maxColH) + HUB.padY * 2);
  const cy = roundCoordinate(height / 2);

  const leaderGap = CARD.leaderGap + geom.spacing * 6;
  const cx = evenCeil(cardWidth + leaderGap + radialReach);
  const rightCardsX = evenCeil(cx + radialReach + leaderGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  // 4. Position left and right card stacks vertically centered against the hub.
  const placeColumn = (items, cardX) => {
    const colH = items.length * uniformCardH + Math.max(0, items.length - 1) * cardGapY;
    const startY = roundCoordinate(cy - colH / 2);
    return items.map((item, row) => {
      const cardY = roundCoordinate(startY + row * (uniformCardH + cardGapY));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const cyl = buildCylinderGeometry(cx, cy, item.angleRad, cylConfig);

      // Compute horizontal outer extent of the tilted front cap ellipse at its own center Y.
      const capHorizHalfW = Math.hypot(cyl.aCap * cyl.cosA, cyl.bCap * cyl.sinA);
      const sideSign = item.side === "right" ? 1 : -1;
      const capOuterX = roundCoordinate(cyl.capCenter[0] + sideSign * capHorizHalfW);
      const capMidY = cyl.capCenter[1];
      const markerX = roundCoordinate(capOuterX + sideSign * (CARD.markerGap + markerR));
      const cardEdgeX = item.side === "right" ? roundCoordinate(cardX - 2) : roundCoordinate(cardX + cardWidth + 2);
      const leaderStartX = roundCoordinate(markerX + sideSign * markerR);
      const elbowX = roundCoordinate(cardEdgeX - sideSign * 14);

      const routePoints = Math.abs(capMidY - cardMidY) <= 2
        ? [[leaderStartX, cardMidY], [cardEdgeX, cardMidY]]
        : [
            [leaderStartX, capMidY],
            [elbowX, capMidY],
            [elbowX, cardMidY],
            [cardEdgeX, cardMidY],
          ];

      return {
        ...item,
        cyl,
        cardX,
        cardY,
        cardHeight: uniformCardH,
        cardMidY,
        markerX,
        markerY: capMidY,
        routePoints,
      };
    });
  };

  const spokes = [...placeColumn(rightItems, rightCardsX), ...placeColumn(leftItems, 1)].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    hub,
    hubLabelBlock,
    hubContentH,
    hubInnerRadius,
    hubDiscRadius: HUB.discRadius + hubGrowth,
    socketRadius: HUB.socketRadius + hubGrowth,
    spokes,
  };
}

export function RadialCylinderHubBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const spokeColors = seriesColors(layout.spokes.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubGradId = scopedId("cyl-hub-grad", [layout.cx, layout.cy, colors.surface, colors.soft, isDark ? 1 : 0]);
  const hubIconY = roundCoordinate(layout.cy - layout.hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + HUB.iconSize + HUB.iconGap);

  return (
    <g className="hub-radial-cylinder-spokes">
      <defs>
        <linearGradient
          id={hubGradId}
          x1={layout.cx}
          y1={roundCoordinate(layout.cy - layout.hubDiscRadius)}
          x2={layout.cx}
          y2={roundCoordinate(layout.cy + layout.hubDiscRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={colors.surface} />
          <stop offset="100%" stopColor={colors.soft} />
        </linearGradient>

        {layout.spokes.map((spoke, index) => {
          const color = spokeColors[index];
          const barrelGradId = scopedId("cyl-barrel", [index, color, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);
          const axialGradId = scopedId("cyl-axial", [index, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);
          const capGradId = scopedId("cyl-cap", [index, color, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);

          const darkFlank = mixHex(color, colors.strong, isDark ? 0.32 : 0.36);
          const midShade = mixHex(color, colors.strong, isDark ? 0.16 : 0.14);
          const specular = mixHex(color, "#ffffff", isDark ? 0.12 : 0.18);
          const capLight = mixHex(color, "#ffffff", 0.16);
          const capDark = mixHex(color, colors.strong, 0.08);

          return (
            <React.Fragment key={spoke.index}>
              <linearGradient
                id={barrelGradId}
                x1={spoke.cyl.gradStart[0]}
                y1={spoke.cyl.gradStart[1]}
                x2={spoke.cyl.gradEnd[0]}
                y2={spoke.cyl.gradEnd[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={darkFlank} />
                <stop offset="32%" stopColor={specular} />
                <stop offset="68%" stopColor={color} />
                <stop offset="100%" stopColor={midShade} />
              </linearGradient>

              <linearGradient
                id={axialGradId}
                x1={spoke.cyl.axialStart[0]}
                y1={spoke.cyl.axialStart[1]}
                x2={spoke.cyl.axialEnd[0]}
                y2={spoke.cyl.axialEnd[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={colors.strong} stopOpacity={isDark ? 0.28 : 0.26} />
                <stop offset="45%" stopColor={colors.strong} stopOpacity={0.04} />
                <stop offset="100%" stopColor={colors.strong} stopOpacity={0} />
              </linearGradient>

              <linearGradient
                id={capGradId}
                x1={spoke.cyl.capCenter[0]}
                y1={roundCoordinate(spoke.cyl.capCenter[1] - spoke.cyl.bCap)}
                x2={spoke.cyl.capCenter[0]}
                y2={roundCoordinate(spoke.cyl.capCenter[1] + spoke.cyl.bCap)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={capLight} />
                <stop offset="100%" stopColor={capDark} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Central circular hub disc with contact shadow and recessed socket collars */}
      <g className="radial-hub-disc">
        {!isDark ? (
          <>
            <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 7)} r={layout.hubDiscRadius + 2} fill={colors.strong} fillOpacity={0.05} />
            <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 3)} r={layout.hubDiscRadius} fill={colors.strong} fillOpacity={0.08} />
          </>
        ) : null}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubDiscRadius}
          fill={isDark ? colors.surface : `url(#${hubGradId})`}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />

        {/* Recessed elliptical sockets where each cylinder plugs into the hub */}
        {layout.spokes.map((spoke) => (
          <g key={`socket-${spoke.index}`} transform={`translate(${spoke.cyl.baseCenter[0]} ${spoke.cyl.baseCenter[1]}) rotate(${spoke.cyl.angleDeg})`}>
            <ellipse
              cx={0}
              cy={0}
              rx={spoke.cyl.aSocket}
              ry={spoke.cyl.bSocket}
              fill={colors.soft}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <ellipse
              cx={0}
              cy={0}
              rx={roundCoordinate(spoke.cyl.aBase + 2)}
              ry={roundCoordinate(spoke.cyl.bBase + 2)}
              fill={colors.strong}
              fillOpacity={isDark ? 0.25 : 0.08}
            />
          </g>
        ))}

        {/* Inner hub medallion ring, icon, and measured label */}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubInnerRadius}
          fill={colors.surface}
          stroke={colors.rule}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.65}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - HUB.iconSize / 2)}
          y={hubIconY}
          size={HUB.iconSize}
          color={colors.accent}
        />
        <TextLines
          textLines={layout.hubLabelBlock}
          x={layout.cx}
          y={hubLabelY}
          anchor="middle"
          textColor={colors.strong}
        />
      </g>

      {/* Layer 2: Projected 3D radial cylinders (barrel + axial depth shade + bevel-rimmed front cap + upright icon) */}
      <g className="radial-cylinder-spokes">
        {layout.spokes.map((spoke, index) => {
          const color = spokeColors[index];
          const barrelGradId = scopedId("cyl-barrel", [index, color, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);
          const axialGradId = scopedId("cyl-axial", [index, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);
          const capGradId = scopedId("cyl-cap", [index, color, spoke.cyl.capCenter[0], spoke.cyl.capCenter[1], isDark ? 1 : 0]);
          const capRimColor = isDark ? mixHex(color, "#ffffff", 0.3) : colors.surface;
          const iconInk = textOn(color);

          return (
            <g key={`cyl-${spoke.index}`} className="radial-cylinder">
              <path d={spoke.cyl.barrelD} fill={`url(#${barrelGradId})`} />
              <path d={spoke.cyl.barrelD} fill={`url(#${axialGradId})`} />
              <g transform={`translate(${spoke.cyl.capCenter[0]} ${spoke.cyl.capCenter[1]}) rotate(${spoke.cyl.angleDeg})`}>
                <ellipse
                  cx={0}
                  cy={0}
                  rx={spoke.cyl.aCap}
                  ry={spoke.cyl.bCap}
                  fill={isDark ? color : `url(#${capGradId})`}
                  stroke={capRimColor}
                  strokeWidth={LINE_WIDTHS.regular}
                />
              </g>
              <StableIcon
                icon={spoke.satellite.icon}
                x={roundCoordinate(spoke.cyl.capCenter[0] - HUB.capIconSize / 2)}
                y={roundCoordinate(spoke.cyl.capCenter[1] - HUB.capIconSize / 2)}
                size={HUB.capIconSize}
                color={iconInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Elbow leaders, cap-edge markers, and aligned split detail cards */}
      <g className="radial-detail-cards">
        {layout.spokes.map((spoke, index) => {
          const color = spokeColors[index];
          const titleInk = accentShade(color, theme);
          const textX = roundCoordinate(spoke.cardX + CARD.padX);
          const titleY = roundCoordinate(spoke.cardY + CARD.padY);
          const descY = roundCoordinate(titleY + spoke.titleBlock.height + CARD.titleGap);

          return (
            <g key={`card-${spoke.index}`} className="radial-detail-card">
              <Connector
                points={spoke.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={spoke.markerX} y={spoke.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={spoke.cardX}
                y={spoke.cardY}
                width={layout.cardWidth}
                height={spoke.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <TextLines textLines={spoke.titleBlock} x={textX} y={titleY} textColor={titleInk} />
              <TextLines textLines={spoke.descBlock} x={textX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
