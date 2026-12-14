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
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Central origami aperture proportions (4-fold rotational symmetry).
const APERTURE = Object.freeze({
  innerHalf: 50,
  outerHalf: 132,
  foldTuck: 16,
  iconSize: 30,
  shadowOffsetY: 12,
  padY: 16,
});

// Corner detail cards and bevel-anchored horizontal leaders.
const CARD = Object.freeze({
  minWidth: 216,
  maxWidth: 244,
  padX: 14,
  padY: 11,
  pillGap: 8,
  titleGap: 6,
  radius: 10,
  rowGap: 24,
  bevelGap: 30,
  markerGap: 8,
  padXOuter: 8,
});

// Stage order: clockwise from top-left (0: Left band, 1: Top band, 2: Right band, 3: Bottom band).
// Quarter turns clockwise from the canonical Top band (0 = Top, 1 = Right, 2 = Bottom, 3 = Left).
const STAGE_SLOTS = Object.freeze([
  { quarterTurns: 3, side: "left", row: "top" },
  { quarterTurns: 0, side: "right", row: "top" },
  { quarterTurns: 1, side: "right", row: "bottom" },
  { quarterTurns: 2, side: "left", row: "bottom" },
]);

function rotateCW([x, y], quarterTurns) {
  const turns = ((quarterTurns % 4) + 4) % 4;
  if (turns === 1) return [-y, x];
  if (turns === 2) return [-x, -y];
  if (turns === 3) return [y, -x];
  return [x, y];
}

function toPolyPath(points, cx, cy) {
  return `M${points.map(([x, y]) => `${roundCoordinate(cx + x)} ${roundCoordinate(cy + y)}`).join("L")}Z`;
}

export function layoutFoldedApertureSquare(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure corner cards uniformly.
  const pills = stages.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const maxPillW = Math.max(...pills.map((p) => p.width));
  const maxPillH = Math.max(...pills.map((p) => p.height));

  const naturalCardW = Math.max(
    CARD.minWidth,
    ...stages.map((stage) => {
      const headingW = CARD.padX * 2 + maxPillW + CARD.pillGap + measureText(stage.label, titleStyle);
      return Math.ceil(Math.min(CARD.maxWidth, headingW));
    }),
  );
  const requiredTextWidth = Math.max(...stages.map(stage => Math.max(
    wordFitWidth(stage.label, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + maxPillW + CARD.pillGap,
    wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, naturalCardW)), requiredTextWidth + CARD.padX * 2));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const measuredCards = stages.map((stage, index) => {
    const pill = pills[index];
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, stage, pill, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredCards.map((c) => c.cardHeight));
  const rowGap = CARD.rowGap + geom.spacing * 4;

  // 2. Canvas center and vertical coordinates.
  const a = APERTURE.innerHalf;
  const B = APERTURE.outerHalf;
  const d = APERTURE.foldTuck;
  const cardsBlockH = uniformCardH * 2 + rowGap;
  const apertureBlockH = B * 2 + APERTURE.shadowOffsetY + 6;
  const contentH = Math.max(cardsBlockH, apertureBlockH);
  const cy = evenCeil(APERTURE.padY + contentH / 2);
  const height = evenCeil(cy + contentH / 2 + APERTURE.padY);

  const sideGap = CARD.bevelGap + geom.spacing * 4;
  const leftCardX = CARD.padXOuter;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + B);
  const rightCardX = evenCeil(cx + B + sideGap);
  const width = evenCeil(rightCardX + cardWidth + CARD.padXOuter);

  const topCardY = roundCoordinate(cy - rowGap / 2 - uniformCardH);
  const bottomCardY = roundCoordinate(cy + rowGap / 2);

  // 3. Build exact 4-fold rotational origami faces, tucked shadow wedges, crease highlights, and leaders.
  // Canonical Top band (0°): main face + tucked left shadow wedge + icon centroid + overlapping leading crease.
  const baseFace = [
    [-a, -B],
    [a, -B],
    [B, -a],
    [-a + d, -a],
  ];
  const baseWedge = [
    [-a, -B],
    [-a + d, -a],
    [-a, -a],
  ];
  // Visual center of the main trapezoid at y = -(a + B) / 2.
  const baseIconCenter = [(B - a + d) / 4, -(a + B) / 2];
  // Subtle specular crease line along the inner fold ridge (-a, -B) -> (-a + d, -a).
  const baseCrease = [
    [-a, -B],
    [-a + d, -a],
  ];
  // Directional gradient endpoints from outer beveled ridge toward inner crease.
  const baseGrad = [
    [0, -B],
    [0, -a],
  ];

  // Outer octagon shadow polygon beneath the entire folded aperture.
  const octagonPoints = [
    [-a, -B],
    [a, -B],
    [B, -a],
    [B, a],
    [a, B],
    [-a, B],
    [-B, a],
    [-B, -a],
  ];
  const shadowOctagonD = toPolyPath(octagonPoints, cx, cy + APERTURE.shadowOffsetY);

  const bands = measuredCards.map((card, index) => {
    const slot = STAGE_SLOTS[index];
    const facePts = baseFace.map((pt) => rotateCW(pt, slot.quarterTurns));
    const wedgePts = baseWedge.map((pt) => rotateCW(pt, slot.quarterTurns));
    const [ix, iy] = rotateCW(baseIconCenter, slot.quarterTurns);
    const [c1, c2] = baseCrease.map((pt) => rotateCW(pt, slot.quarterTurns));
    const [g1, g2] = baseGrad.map((pt) => rotateCW(pt, slot.quarterTurns));

    const isLeft = slot.side === "left";
    const isTop = slot.row === "top";
    const cardX = isLeft ? leftCardX : rightCardX;
    const cardY = isTop ? topCardY : bottomCardY;
    const leaderY = roundCoordinate(cardY + uniformCardH / 2);

    // Along the 45-degree bevel, |x - cx| + |y - cy| = a + B.
    const dyAbs = Math.abs(leaderY - cy);
    const bevelDx = Math.max(a + 8, Math.min(B, a + B - dyAbs));
    const markerOffset = bevelDx + CARD.markerGap + markerR;
    const markerX = roundCoordinate(isLeft ? cx - markerOffset : cx + markerOffset);
    const leaderX1 = roundCoordinate(isLeft ? cardX + cardWidth + 2 : markerX + markerR);
    const leaderX2 = roundCoordinate(isLeft ? markerX - markerR : cardX - 2);

    return {
      ...card,
      ...slot,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      faceD: toPolyPath(facePts, cx, cy),
      wedgeD: toPolyPath(wedgePts, cx, cy),
      iconX: roundCoordinate(cx + ix - APERTURE.iconSize / 2),
      iconY: roundCoordinate(cy + iy - APERTURE.iconSize / 2),
      crease: {
        x1: roundCoordinate(cx + c1[0]),
        y1: roundCoordinate(cy + c1[1]),
        x2: roundCoordinate(cx + c2[0]),
        y2: roundCoordinate(cy + c2[1]),
      },
      grad: {
        x1: roundCoordinate(cx + g1[0]),
        y1: roundCoordinate(cy + g1[1]),
        x2: roundCoordinate(cx + g2[0]),
        y2: roundCoordinate(cy + g2[1]),
      },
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
    a,
    B,
    cardWidth,
    maxPillW,
    maxPillH,
    shadowOctagonD,
    bands,
  };
}

export function FoldedApertureSquareBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const bandColors = seriesColors(layout.bands.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const { cx, cy, a } = layout;

  return (
    <g className="cycle-folded-aperture-square">
      <defs>
        {layout.bands.map((band, index) => {
          const color = bandColors[index];
          const lightStop = mixHex(color, "#ffffff", isDark ? 0.06 : 0.14);
          const deepStop = mixHex(color, colors.strong, isDark ? 0.16 : 0.09);
          const gradId = scopedId("aperture-face", [index, color, band.grad.x1, band.grad.y1, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={`grad-${band.index}`}
              id={gradId}
              x1={band.grad.x1}
              y1={band.grad.y1}
              x2={band.grad.x2}
              y2={band.grad.y2}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lightStop} />
              <stop offset="100%" stopColor={deepStop} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Subtle grounded octagonal shadow beneath the folded square (light mode only) */}
      {!isDark ? <path d={layout.shadowOctagonD} fill={colors.strong} fillOpacity={0.06} /> : null}

      {/* Layer 2: Central aperture subtle recessed framing */}
      <rect
        x={roundCoordinate(cx - a)}
        y={roundCoordinate(cy - a)}
        width={roundCoordinate(a * 2)}
        height={roundCoordinate(a * 2)}
        fill={colors.surface}
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Layer 3: Four origami-folded bands (tucked shadow wedge + main graded face + crease highlight + icon) */}
      {layout.bands.map((band, index) => {
        const color = bandColors[index];
        const gradId = scopedId("aperture-face", [index, color, band.grad.x1, band.grad.y1, isDark ? 1 : 0]);
        const wedgeFill = mixHex(color, colors.strong, isDark ? 0.44 : 0.34);
        const creaseStroke = mixHex(color, "#ffffff", 0.36);
        const iconInk = textOn(color);

        return (
          <g key={`band-${band.index}`} className="aperture-folded-band">
            <path d={band.wedgeD} fill={wedgeFill} />
            <path d={band.faceD} fill={`url(#${gradId})`} />
            {!isDark ? (
              <line
                x1={band.crease.x1}
                y1={band.crease.y1}
                x2={band.crease.x2}
                y2={band.crease.y2}
                stroke={creaseStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.45}
              />
            ) : null}
            <StableIcon icon={band.stage.icon} x={band.iconX} y={band.iconY} size={APERTURE.iconSize} color={iconInk} />
          </g>
        );
      })}

      {/* Layer 4: Bevel-anchored horizontal leaders and clean corner Surface cards */}
      {layout.bands.map((band, index) => {
        const color = bandColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(band.cardX + CARD.padX);
        const pillY = roundCoordinate(band.cardY + CARD.padY + (band.headerH - band.pill.height) / 2);
        const titleX = roundCoordinate(pillX + band.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(band.cardY + CARD.padY + (band.headerH - band.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(band.cardY + CARD.padY + band.headerH + CARD.titleGap);

        return (
          <g key={`card-${band.index}`} className="aperture-stage-card">
            <Connector
              x1={band.leaderX1}
              y1={band.leaderY}
              x2={band.leaderX2}
              y2={band.leaderY}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={band.markerX} y={band.leaderY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
            <Surface
              x={band.cardX}
              y={band.cardY}
              width={layout.cardWidth}
              height={band.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <Pill pill={band.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={band.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            <TextLines textLines={band.descBlock} x={descX} y={descY} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
