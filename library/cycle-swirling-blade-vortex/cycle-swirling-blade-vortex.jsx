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

// Parametric swirling comma-blade pinwheel vortex geometry.
const VORTEX = Object.freeze({
  lobeX: 138,
  lobeY: 12,
  tailX: 54,
  tailY: -26,
  neckX: 94,
  neckY: -4,
  capTiltDeg: 26,
  iconSize: 22,
  numeralSize: 13.5,
  centerRingRadius: 34,
  padY: 14,
});

// Balanced left/right Surface detail cards and staggered non-crossing leaders.
const CARD = Object.freeze({
  minWidth: 214,
  maxWidth: 248,
  padX: 13,
  padY: 10,
  pillGap: 8,
  titleGap: 5,
  verticalGap: 14,
  radius: 10,
  sideGap: 44,
  markerGap: 6,
});

function rotatePt(cx, cy, cosA, sinA, x, y) {
  return [roundCoordinate(cx + x * cosA - y * sinA), roundCoordinate(cy + x * sinA + y * cosA)];
}

function buildBladeGeometry(cx, cy, angleRad, capRadius) {
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const pt = (x, y) => rotatePt(cx, cy, cosA, sinA, x, y);

  const tiltRad = (VORTEX.capTiltDeg * Math.PI) / 180;
  const nx = -Math.sin(tiltRad);
  const ny = Math.cos(tiltRad);

  const pTopX = VORTEX.lobeX - capRadius * nx;
  const pTopY = VORTEX.lobeY - capRadius * ny;
  const pBotX = VORTEX.lobeX + capRadius * nx;
  const pBotY = VORTEX.lobeY + capRadius * ny;

  const t = pt(VORTEX.tailX, VORTEX.tailY);
  const pTop = pt(pTopX, pTopY);
  const pBot = pt(pBotX, pBotY);

  // Outer convex sweeping back from pointed tail to lobe top tangent.
  const c1 = pt(74, -44);
  const c2 = pt(110, -34);
  // Inner concave belly from lobe bottom tangent back to pointed tail.
  const c3 = pt(110, 32);
  const c4 = pt(74, 12);

  const rCap = roundCoordinate(capRadius);
  const d = [
    `M${t[0]} ${t[1]}`,
    `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${pTop[0]} ${pTop[1]}`,
    `A${rCap} ${rCap} 0 1 1 ${pBot[0]} ${pBot[1]}`,
    `C${c3[0]} ${c3[1]} ${c4[0]} ${c4[1]} ${t[0]} ${t[1]}Z`,
  ].join(" ");

  const lobeCenter = pt(VORTEX.lobeX, VORTEX.lobeY);
  const neckCenter = pt(VORTEX.neckX, VORTEX.neckY);

  return {
    d,
    tail: t,
    lobeCenter,
    neckCenter,
    capRadius: rCap,
  };
}

export function layoutSwirlingBladeVortex(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = stages.length;
  const capRadius = count <= 5 ? 32 : count === 6 ? 30 : count === 7 ? 28.5 : 27;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure numbered pills and detail cards for uniform width and height.
  const measured = stages.map((stage, index) => {
    const number = String(index + 1).padStart(2, "0");
    const pill = measurePill(number, { size: "sm", measureText });
    return { index, number, stage, pill };
  });

  const maxPillW = Math.max(...measured.map((m) => m.pill.width));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...measured.map((m) => {
      const titleW = maxPillW + CARD.pillGap + measureText(m.stage.title, cardTitleStyle);
      const descW = Math.min(measureText(m.stage.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const cards = measured.map((m) => {
    const titleBlock = wrapLines(m.stage.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(m.stage.description, { style: cardDescStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(m.pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { ...m, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...cards.map((c) => c.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;

  // Split right (01..ceil(N/2)) and left (N..ceil(N/2)+1 top-to-bottom).
  const rightCount = Math.ceil(count / 2);
  const rightItems = cards.slice(0, rightCount);
  const leftItems = [...cards.slice(rightCount)].reverse();
  const maxColCount = Math.max(rightItems.length, leftItems.length);
  const maxColH = maxColCount * uniformCardH + Math.max(0, maxColCount - 1) * cardGapY;

  // 2. Canvas coordinates centered on the swirling vortex.
  const vortexReach = Math.hypot(VORTEX.lobeX, VORTEX.lobeY) + capRadius + 6;
  const height = evenCeil(Math.max(vortexReach * 2, maxColH) + VORTEX.padY * 2);
  const cy = roundCoordinate(height / 2);

  const sideGap = CARD.sideGap + geom.spacing * 5;
  const cx = evenCeil(cardWidth + sideGap + vortexReach);
  const rightCardsX = evenCeil(cx + vortexReach + sideGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  const delta = (Math.PI * 2) / count;
  // Offset by half a step so even counts split cleanly into symmetrical left/right halves.
  const startAngle = -Math.PI / 2 + delta * 0.5;

  // 3. Position blades and non-crossing orthogonal leaders to left/right card stacks.
  const placeColumn = (items, side, cardX) => {
    const colH = items.length * uniformCardH + Math.max(0, items.length - 1) * cardGapY;
    const startY = roundCoordinate(cy - colH / 2);
    const sideSign = side === "right" ? 1 : -1;

    return items.map((item, row) => {
      const angleRad = startAngle + item.index * delta;
      const blade = buildBladeGeometry(cx, cy, angleRad, capRadius);

      const cardY = roundCoordinate(startY + row * (uniformCardH + cardGapY));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

      const markerX = roundCoordinate(blade.lobeCenter[0] + sideSign * (capRadius + CARD.markerGap + markerR));
      const markerY = blade.lobeCenter[1];
      const cardEdgeX = side === "right" ? roundCoordinate(cardX - 2) : roundCoordinate(cardX + cardWidth + 2);
      const leaderStartX = roundCoordinate(markerX + sideSign * markerR);

      const distFromMid = Math.abs(row - (items.length - 1) / 2);
      const elbowInset = 14 + Math.round(distFromMid * 6);
      const elbowX = roundCoordinate(cardEdgeX - sideSign * elbowInset);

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
        blade,
        cardX,
        cardY,
        cardHeight: uniformCardH,
        cardMidY,
        markerX,
        markerY,
        routePoints,
      };
    });
  };

  const blades = [...placeColumn(rightItems, "right", rightCardsX), ...placeColumn(leftItems, "left", 1)].sort(
    (a, b) => a.index - b.index,
  );

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    blades,
  };
}

export function SwirlingBladeVortexBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const bladeColors = seriesColors(layout.blades.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="cycle-swirling-blade-vortex">
      <defs>
        {layout.blades.map((item, index) => {
          const color = bladeColors[index];
          const gradId = scopedId("vortex-blade", [index, color, item.blade.lobeCenter[0], item.blade.lobeCenter[1], isDark ? 1 : 0]);
          const litLobe = mixHex(color, "#ffffff", 0.14);
          const deepTail = mixHex(color, colors.strong, 0.16);
          return (
            <linearGradient
              key={item.index}
              id={gradId}
              x1={item.blade.lobeCenter[0]}
              y1={item.blade.lobeCenter[1]}
              x2={item.blade.tail[0]}
              y2={item.blade.tail[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={litLobe} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={deepTail} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Subtle architectural center vortex ring */}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={VORTEX.centerRingRadius}
        fill="none"
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeDasharray="3 4"
      />

      {/* Layer 1: Subtle elevation shadow beneath each swirling blade (Light mode only) */}
      {!isDark ? (
        <g className="vortex-blade-shadows">
          {layout.blades.map((item) => (
            <path key={`shad-${item.index}`} d={item.blade.d} fill={colors.strong} fillOpacity={0.06} transform="translate(0 4)" />
          ))}
        </g>
      ) : null}

      {/* Layer 2: Swirling comma-shaped teardrop blades with lobe icons and neck step indices */}
      <g className="vortex-blades">
        {layout.blades.map((item, index) => {
          const color = bladeColors[index];
          const gradId = scopedId("vortex-blade", [index, color, item.blade.lobeCenter[0], item.blade.lobeCenter[1], isDark ? 1 : 0]);
          const ink = textOn(color);

          return (
            <g key={`blade-${item.index}`} className="vortex-blade">
              <path d={item.blade.d} fill={isDark ? color : `url(#${gradId})`} />
              {!isDark ? (
                <path
                  d={item.blade.d}
                  fill="none"
                  stroke={mixHex(color, "#ffffff", 0.36)}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.4}
                />
              ) : null}
              <StableIcon
                icon={item.stage.icon}
                x={roundCoordinate(item.blade.lobeCenter[0] - VORTEX.iconSize / 2)}
                y={roundCoordinate(item.blade.lobeCenter[1] - VORTEX.iconSize / 2)}
                size={VORTEX.iconSize}
                color={ink}
              />
              <text
                x={item.blade.neckCenter[0]}
                y={item.blade.neckCenter[1]}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={VORTEX.numeralSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
              >
                {item.number}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 3: Balanced left/right Surface detail cards with numbered Pills and non-crossing leaders */}
      <g className="vortex-detail-cards">
        {layout.blades.map((item, index) => {
          const color = bladeColors[index];
          const titleInk = accentShade(color, theme);
          const pillX = roundCoordinate(item.cardX + CARD.padX);
          const headerTopY = roundCoordinate(item.cardY + CARD.padY);
          const pillY = roundCoordinate(headerTopY + (item.headerH - item.pill.height) / 2);
          const titleX = roundCoordinate(pillX + item.pill.width + CARD.pillGap);
          const titleY = roundCoordinate(headerTopY + (item.headerH - item.titleBlock.height) / 2);
          const descY = roundCoordinate(headerTopY + item.headerH + CARD.titleGap);

          return (
            <g key={`card-${item.index}`} className="vortex-detail-card">
              <Connector
                points={item.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={item.markerX} y={item.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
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
              <Pill x={pillX} y={pillY} pill={item.pill} color={color} variant="tint" />
              <TextLines textLines={item.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
              <TextLines textLines={item.descBlock} x={pillX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
