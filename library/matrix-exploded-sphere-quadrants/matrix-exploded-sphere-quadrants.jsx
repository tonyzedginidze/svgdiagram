import React from "react";
import {
  Connector,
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
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Exploded 3D quarter-sphere dome geometry and cross-gap dimensions.
const SPHERE = Object.freeze({
  radius: 132,
  gap: 8,
  cutDepth: 22,
  iconSize: 28,
  iconGap: 6,
  padY: 16,
  shadowOffsetY: 12,
});

// Flanking corner Surface cards and rim-anchored horizontal leaders.
const CARD = Object.freeze({
  minWidth: 214,
  maxWidth: 242,
  padX: 14,
  padY: 11,
  pillGap: 8,
  titleGap: 6,
  radius: 10,
  rowGap: 22,
  sideGap: 30,
  markerGap: 8,
  padXOuter: 8,
});

// Z-order quadrant slots: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right.
const QUADRANT_SLOTS = Object.freeze([
  { sx: -1, sy: -1, side: "left", row: "top" },
  { sx: 1, sy: -1, side: "right", row: "top" },
  { sx: -1, sy: 1, side: "left", row: "bottom" },
  { sx: 1, sy: 1, side: "right", row: "bottom" },
]);

function buildQuarterSpherePaths(ox, oy, sx, sy, R, d) {
  const bx = roundCoordinate(ox);
  const by = roundCoordinate(oy);
  const fx = roundCoordinate(ox + sx * d);
  const fy = roundCoordinate(oy + sy * d);
  const vx = bx;
  const vy = roundCoordinate(oy + sy * R);
  const hx = roundCoordinate(ox + sx * R);
  const hy = by;

  // Quadratic control points for the curved meridian ridges bowing smoothly out to F.
  const vCtrlX = roundCoordinate(ox + sx * d * 0.94);
  const vCtrlY = roundCoordinate(oy + sy * R * 0.56);
  const hCtrlX = roundCoordinate(ox + sx * R * 0.56);
  const hCtrlY = roundCoordinate(oy + sy * d * 0.94);

  // Outer quarter-sphere circular arc sweep from V_tip(0, sy*R) to H_tip(sx*R, 0):
  // Clockwise (1) for top-right (1,-1) and bottom-left (-1,1); counter-clockwise (0) for top-left (-1,-1) and bottom-right (1,1).
  const outerSweep = sx * sy < 0 ? 1 : 0;

  const verticalCutD = [
    `M ${bx} ${by}`,
    `L ${vx} ${vy}`,
    `Q ${vCtrlX} ${vCtrlY} ${fx} ${fy}`,
    "Z",
  ].join(" ");

  const horizontalCutD = [
    `M ${bx} ${by}`,
    `L ${hx} ${hy}`,
    `Q ${hCtrlX} ${hCtrlY} ${fx} ${fy}`,
    "Z",
  ].join(" ");

  const domeFaceD = [
    `M ${fx} ${fy}`,
    `Q ${vCtrlX} ${vCtrlY} ${vx} ${vy}`,
    `A ${R} ${R} 0 0 ${outerSweep} ${hx} ${hy}`,
    `Q ${hCtrlX} ${hCtrlY} ${fx} ${fy}`,
    "Z",
  ].join(" ");

  const ridgeV = `M ${fx} ${fy} Q ${vCtrlX} ${vCtrlY} ${vx} ${vy}`;
  const ridgeH = `M ${fx} ${fy} Q ${hCtrlX} ${hCtrlY} ${hx} ${hy}`;

  return { verticalCutD, horizontalCutD, domeFaceD, ridgeV, ridgeH };
}

export function layoutExplodedSphereMatrix(parameters, measureText, options = {}) {
  const { quadrants } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const domeLabelStyle = { ...TYPE_SCALE.bodyStrong, size: 13, lineSpacing: 16 };
  const cardTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure corner cards and dome labels uniformly.
  const pills = quadrants.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const maxPillW = Math.max(...pills.map((p) => p.width));

  const naturalCardW = Math.max(
    CARD.minWidth,
    ...quadrants.map((q) =>
      Math.ceil(Math.min(CARD.maxWidth, CARD.padX * 2 + maxPillW + CARD.pillGap + measureText(q.title, cardTitleStyle))),
    ),
  );
  const requiredTextWidth = Math.max(...quadrants.map(quadrant => Math.max(
    wordFitWidth(quadrant.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + maxPillW + CARD.pillGap,
    wordFitWidth(quadrant.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, naturalCardW), requiredTextWidth + CARD.padX * 2));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const measured = quadrants.map((q, index) => {
    const pill = pills[index];
    const domeLabel = wrapLines(q.label, { style: domeLabelStyle, maxWidth: 86, wordCap: Infinity, measureText });
    const titleBlock = wrapLines(q.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(q.description, { style: descStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, quadrant: q, pill, domeLabel, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measured.map((m) => m.cardHeight));
  const rowGap = CARD.rowGap + geom.spacing * 4;

  const labelInset = SPHERE.cutDepth + 14;
  const iconGap = 8;
  const sphereRadius = Math.ceil(Math.max(SPHERE.radius, ...measured.map(({ domeLabel }) => Math.max(
    SPHERE.radius * domeLabel.width / 86,
    (labelInset + domeLabel.height + iconGap + SPHERE.iconSize) / 0.72,
  ))));

  // 2. Canvas coordinates.
  const totalHalfSpan = sphereRadius + SPHERE.gap;
  const cardsBlockH = uniformCardH * 2 + rowGap;
  const sphereBlockH = totalHalfSpan * 2 + SPHERE.shadowOffsetY + 6;
  const contentH = Math.max(cardsBlockH, sphereBlockH);

  const cy = evenCeil(SPHERE.padY + contentH / 2);
  const height = evenCeil(cy + contentH / 2 + SPHERE.padY);

  const sideGap = CARD.sideGap + geom.spacing * 4;
  const leftCardX = CARD.padXOuter;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + totalHalfSpan);
  const rightCardX = evenCeil(cx + totalHalfSpan + sideGap);
  const width = evenCeil(rightCardX + cardWidth + CARD.padXOuter);

  const topCardY = roundCoordinate(cy - rowGap / 2 - uniformCardH);
  const bottomCardY = roundCoordinate(cy + rowGap / 2);

  // 3. Build each quarter-sphere wedge, mirrored dome icon+label layout, and rim-anchored horizontal leader.
  const items = measured.map((item, index) => {
    const slot = QUADRANT_SLOTS[index];
    const { sx, sy } = slot;
    const ox = roundCoordinate(cx + sx * SPHERE.gap);
    const oy = roundCoordinate(cy + sy * SPHERE.gap);
    const paths = buildQuarterSpherePaths(ox, oy, sx, sy, sphereRadius, SPHERE.cutDepth);

    // Center the icon + label lockup inside the spacious convex dome region.
    const contentCx = roundCoordinate(ox + sx * (SPHERE.cutDepth + (sphereRadius - SPHERE.cutDepth) * 0.42));
    const isTop = sy < 0;
    const labelY = isTop
      ? roundCoordinate(oy - labelInset - item.domeLabel.height)
      : roundCoordinate(oy + labelInset);
    const iconY = isTop
      ? roundCoordinate(labelY - iconGap - SPHERE.iconSize)
      : roundCoordinate(labelY + item.domeLabel.height + iconGap);

    const isLeft = slot.side === "left";
    const cardX = isLeft ? leftCardX : rightCardX;
    const cardY = isTop ? topCardY : bottomCardY;
    const leaderY = roundCoordinate(cardY + uniformCardH / 2);

    // Exact outer circular rim x at y = leaderY relative to wedge center (ox, oy).
    const dyLocal = Math.min(sphereRadius - 10, Math.abs(leaderY - oy));
    const rimDx = Math.sqrt(Math.max(1, sphereRadius * sphereRadius - dyLocal * dyLocal));
    const markerX = roundCoordinate(ox + sx * (rimDx + CARD.markerGap + markerR));
    const leaderX1 = roundCoordinate(isLeft ? cardX + cardWidth + 2 : markerX + markerR);
    const leaderX2 = roundCoordinate(isLeft ? markerX - markerR : cardX - 2);

    return {
      ...item,
      ...slot,
      ox,
      oy,
      ...paths,
      contentCx,
      iconX: roundCoordinate(contentCx - SPHERE.iconSize / 2),
      iconY,
      labelY,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      markerX,
      leaderY,
      leaderX1,
      leaderX2,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    totalHalfSpan,
    cardWidth,
    sphereRadius,
    items,
  };
}

export function ExplodedSphereMatrixBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const quadColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const { cx, cy, totalHalfSpan } = layout;

  return (
    <g className="matrix-exploded-sphere-quadrants">
      <defs>
        {layout.items.map((item, index) => {
          const color = quadColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.14 : 0.24);
          const limb = mixHex(color, colors.strong, isDark ? 0.24 : 0.14);
          const vCutNear = mixHex(color, colors.strong, isDark ? 0.34 : 0.22);
          const vCutFar = mixHex(color, colors.strong, isDark ? 0.48 : 0.34);
          const hCutNear = mixHex(color, colors.strong, isDark ? 0.44 : 0.32);
          const hCutFar = mixHex(color, colors.strong, isDark ? 0.56 : 0.44);

          const domeGradId = scopedId("sphere-dome", [index, color, item.ox, item.oy, isDark ? 1 : 0]);
          const vCutGradId = scopedId("sphere-vcut", [index, color, item.ox, item.oy, isDark ? 1 : 0]);
          const hCutGradId = scopedId("sphere-hcut", [index, color, item.ox, item.oy, isDark ? 1 : 0]);

          // Spherical specular pole shifted toward upper-left of each dome.
          const gradCx = roundCoordinate(item.ox + item.sx * layout.sphereRadius * 0.36);
          const gradCy = roundCoordinate(item.oy + item.sy * layout.sphereRadius * 0.36);
          const focalX = roundCoordinate(gradCx - layout.sphereRadius * 0.18);
          const focalY = roundCoordinate(gradCy - layout.sphereRadius * 0.22);

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <radialGradient
                id={domeGradId}
                cx={gradCx}
                cy={gradCy}
                r={layout.sphereRadius * 0.95}
                fx={focalX}
                fy={focalY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={lit} />
                <stop offset="56%" stopColor={color} />
                <stop offset="100%" stopColor={limb} />
              </radialGradient>
              <linearGradient
                id={vCutGradId}
                x1={item.ox}
                y1={item.oy}
                x2={roundCoordinate(item.ox + item.sx * SPHERE.cutDepth)}
                y2={roundCoordinate(item.oy + item.sy * layout.sphereRadius * 0.5)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={vCutFar} />
                <stop offset="100%" stopColor={vCutNear} />
              </linearGradient>
              <linearGradient
                id={hCutGradId}
                x1={item.ox}
                y1={item.oy}
                x2={roundCoordinate(item.ox + item.sx * layout.sphereRadius * 0.5)}
                y2={roundCoordinate(item.oy + item.sy * SPHERE.cutDepth)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={hCutFar} />
                <stop offset="100%" stopColor={hCutNear} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Subtle grounded floor shadow beneath the exploded sphere */}
      {!isDark ? (
        <ellipse
          cx={cx}
          cy={roundCoordinate(cy + totalHalfSpan + SPHERE.shadowOffsetY)}
          rx={roundCoordinate(layout.sphereRadius * 0.78)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 2: Four exploded 3D quarter-sphere domes with mitered inner cut planes */}
      {layout.items.map((item, index) => {
        const color = quadColors[index];
        const domeGradId = scopedId("sphere-dome", [index, color, item.ox, item.oy, isDark ? 1 : 0]);
        const vCutGradId = scopedId("sphere-vcut", [index, color, item.ox, item.oy, isDark ? 1 : 0]);
        const hCutGradId = scopedId("sphere-hcut", [index, color, item.ox, item.oy, isDark ? 1 : 0]);
        const ridgeStroke = mixHex(color, "#ffffff", 0.52);
        const ink = textOn(color);

        return (
          <g key={`quadrant-${item.index}`} className="sphere-quadrant-wedge">
            <path d={item.verticalCutD} fill={`url(#${vCutGradId})`} />
            <path d={item.horizontalCutD} fill={`url(#${hCutGradId})`} />
            <path d={item.domeFaceD} fill={`url(#${domeGradId})`} />
            {!isDark ? (
              <g>
                <path
                  d={item.ridgeV}
                  fill="none"
                  stroke={ridgeStroke}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.5}
                />
                <path
                  d={item.ridgeH}
                  fill="none"
                  stroke={ridgeStroke}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.5}
                />
              </g>
            ) : null}
            <StableIcon icon={item.quadrant.icon} x={item.iconX} y={item.iconY} size={SPHERE.iconSize} color={ink} />
            <TextLines
              textLines={item.domeLabel}
              x={item.contentCx}
              y={item.labelY}
              anchor="middle"
              textColor={ink}
            />
          </g>
        );
      })}

      {/* Layer 3: Rim-anchored horizontal leaders and clean corner Surface cards */}
      {layout.items.map((item, index) => {
        const color = quadColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(item.cardX + CARD.padX);
        const pillY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.pill.height) / 2);
        const titleX = roundCoordinate(pillX + item.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(item.cardY + CARD.padY + item.headerH + CARD.titleGap);

        return (
          <g key={`card-${item.index}`} className="sphere-quadrant-card">
            <Connector
              x1={item.leaderX1}
              y1={item.leaderY}
              x2={item.leaderX2}
              y2={item.leaderY}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={item.markerX} y={item.leaderY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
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
            <Pill pill={item.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={descX} y={descY} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
