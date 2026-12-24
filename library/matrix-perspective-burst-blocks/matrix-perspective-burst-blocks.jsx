import React from "react";
import {
  englishLabels,
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  AmountLabel,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  markerExtent,
  measureLines,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 1-point perspective 3D frustum burst geometry centered on vanishing point (cx, cy).
const BURST = Object.freeze({
  hubGap: 6,
  hubArm: 68,
  hubCornerRadius: 11,
  backOffset: 27,
  backHalf: 13,
  maxFrontHalf: 52,
  maxFrontOffset: 108,
  equalScale: 0.84,
  topPad: 12,
  bottomPad: 10,
  noteGap: 14,
});

// Four outer corner detail cards with value pills and horizontal leaders.
const CARD = Object.freeze({
  minWidth: 234,
  maxWidth: 264,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 24,
  sideGap: 36,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Quadrant sign vectors ordered TL, TR, BL, BR.
const QUAD_SIGNS = Object.freeze([
  { sx: -1, sy: -1 },
  { sx: 1, sy: -1 },
  { sx: -1, sy: 1 },
  { sx: 1, sy: 1 },
]);

export function layoutPerspectiveBurstBlocks(parameters, measureText, options = {}, localize = englishLabels) {
  const { quadrants, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const hasValues = quadrants.every((q) => typeof q.value === "number");

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const maxValue = hasValues ? Math.max(...quadrants.map((q) => q.value)) : 1;
  const formatValue = hasValues
    ? amountFormatter(quadrants.map((q) => q.value), { prefix: prefix ?? "", suffix: suffix ?? "" }, localize.language)
    : null;

  // 1. Measure the 4 corner detail cards at a shared uniform width and height.
  const pills = quadrants.map((q) => (hasValues ? measureAmountLabel(formatValue(q.value), measureText) : null));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...quadrants.map((q, idx) => {
      const pillW = pills[idx] ? pills[idx].width + 8 : 0;
      const titleW = measureText(q.title, cardTitleStyle) + pillW;
      const descW = measureText(q.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const requiredTextWidth = Math.max(...quadrants.map((quadrant, index) => Math.max(
    wordFitWidth(quadrant.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + (pills[index] ? pills[index].width + 8 : 0),
    wordFitWidth(quadrant.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, naturalCardW), requiredTextWidth + CARD.padX * 2));
  const cardTextW = cardWidth - CARD.padX * 2;

  const measuredQuads = quadrants.map((q, index) => {
    const pill = pills[index];
    const { sx, sy } = QUAD_SIGNS[index];
    const titleMaxW = pill ? Math.max(84, cardTextW - pill.width - 8) : cardTextW;
    const titleBlock = wrapLines(q.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(q.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const headerH = Math.max(titleBlock.height, pill ? pill.height : 0);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    const scale = hasValues ? Math.sqrt(q.value / maxValue) : BURST.equalScale;
    const frontHalf = roundCoordinate(BURST.maxFrontHalf * scale);
    const frontOffset = roundCoordinate(BURST.maxFrontOffset * scale);
    const cornerR = roundCoordinate(Math.max(8, frontHalf * 0.24));
    const iconSize = Math.round(Math.max(24, Math.min(44, frontHalf * 0.84)));
    return { index, q, pill, sx, sy, isLeft: sx < 0, isTop: sy < 0, scale, frontHalf, frontOffset, cornerR, iconSize, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredQuads.map((m) => m.cardHeight));

  // 2. Compute exact horizontal & vertical extents of the 4 1-point perspective frustums around (cx, cy).
  const maxBurstReach = Math.max(
    BURST.hubGap + BURST.hubArm,
    ...measuredQuads.map((m) => m.frontOffset + m.frontHalf),
  );
  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + maxBurstReach);
  const rightCardX = evenCeil(cx + maxBurstReach + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = uniformCardH * 2 + rowGap;
  const bodyH = Math.max(maxBurstReach * 2, cardsStackH);
  const cy = evenCeil(BURST.topPad + bodyH / 2);

  const noteText = hasValues ? localize("Front face area proportional to value") : localize("Schematic shape");
  const noteBlock = measureLines([noteText], { style: TYPE_SCALE.small, measureText });
  const contentBottom = evenCeil(cy + bodyH / 2);
  const noteTop = evenCeil(contentBottom + BURST.noteGap);
  const height = evenCeil(noteTop + noteBlock.height + BURST.bottomPad);

  // 3. Build exact 1-point perspective frustums, central rounded-chevron hub plates, and aligned corner leaders.
  const topCardY = roundCoordinate(cy - rowGap / 2 - uniformCardH);
  const botCardY = roundCoordinate(cy + rowGap / 2);

  const blocks = measuredQuads.map((m) => {
    const { sx, sy } = m;

    // Central rounded-chevron base plate for this quadrant (right-triangle wing hugging the central cross-gap).
    const g = BURST.hubGap;
    const arm = BURST.hubArm;
    const hubPts = [
      [cx + sx * g, cy + sy * g],
      [cx + sx * (g + arm), cy + sy * g],
      [cx + sx * g, cy + sy * (g + arm)],
    ];
    const hubPlateD = roundedPolygonPath(hubPts, BURST.hubCornerRadius);

    // Back square seated on the hub plate & front square projected along the exact 1-point perspective ray from (cx, cy).
    const bcx = cx + sx * BURST.backOffset;
    const bcy = cy + sy * BURST.backOffset;
    const bh = BURST.backHalf;

    const fcx = roundCoordinate(cx + sx * m.frontOffset);
    const fcy = roundCoordinate(cy + sy * m.frontOffset);
    const fh = m.frontHalf;

    // Inner (toward vanishing point) and outer edges for both front and back squares.
    const fInnerX = roundCoordinate(fcx - sx * fh);
    const fOuterX = roundCoordinate(fcx + sx * fh);
    const fInnerY = roundCoordinate(fcy - sy * fh);
    const fOuterY = roundCoordinate(fcy + sy * fh);

    const bInnerX = roundCoordinate(bcx - sx * bh);
    const bOuterX = roundCoordinate(bcx + sx * bh);
    const bInnerY = roundCoordinate(bcy - sy * bh);
    const bOuterY = roundCoordinate(bcy + sy * bh);

    // Inset outer-edge attachment slightly by cornerR * 0.35 so the rounded front face overlaps cleanly with zero poke-out.
    const rInset = roundCoordinate(m.cornerR * 0.35);

    // Vertical inner side wall (facing horizontally toward center cx).
    const vertWallD = polyPath([
      [fInnerX, fOuterY - sy * rInset],
      [bInnerX, bOuterY],
      [bInnerX, bInnerY],
      [fInnerX, fInnerY],
    ]);

    // Horizontal inner side wall (facing vertically toward center cy).
    const horizWallD = polyPath([
      [fOuterX - sx * rInset, fInnerY],
      [fInnerX, fInnerY],
      [bInnerX, bInnerY],
      [bOuterX, bInnerY],
    ]);

    const frontX = roundCoordinate(fcx - fh);
    const frontY = roundCoordinate(fcy - fh);
    const frontSize = roundCoordinate(fh * 2);

    // Card and leader routing.
    const cardX = m.isLeft ? leftCardX : rightCardX;
    const cardY = m.isTop ? topCardY : botCardY;
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

    const cardEdgeX = m.isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
    const markerX = m.isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
    const leaderStartX = m.isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);
    const attachX = roundCoordinate(fOuterX + sx * 6);
    const elbowX = roundCoordinate(m.isLeft ? cx - maxBurstReach - 14 : cx + maxBurstReach + 14);

    const points = Math.abs(cardMidY - fcy) <= 2
      ? [
          [leaderStartX, cardMidY],
          [attachX, cardMidY],
        ]
      : [
          [leaderStartX, cardMidY],
          [elbowX, cardMidY],
          [elbowX, fcy],
          [attachX, fcy],
        ];

    return {
      ...m,
      hubPlateD,
      vertWallD,
      horizWallD,
      fcx,
      fcy,
      bcx: roundCoordinate(bcx),
      bcy: roundCoordinate(bcy),
      frontX,
      frontY,
      frontSize,
      cardX,
      cardY,
      cardMidY,
      cardHeight: uniformCardH,
      markerX,
      points,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    blocks,
    noteBlock,
    noteTop,
  };
}

export function PerspectiveBurstBlocksBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const quadColors = seriesColors(layout.blocks.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="matrix-perspective-burst-blocks">
      <defs>
        {layout.blocks.map((b) => {
          const color = quadColors[b.index];
          const frontId = scopedId("pbb-fr", [b.index, color, b.frontY, b.frontSize, isDark ? 1 : 0]);
          const vertId = scopedId("pbb-vw", [b.index, color, b.fcx, b.bcx, isDark ? 1 : 0]);
          const horizId = scopedId("pbb-hw", [b.index, color, b.fcy, b.bcy, isDark ? 1 : 0]);

          const frontTop = mixHex(color, "#ffffff", isDark ? 0.1 : 0.16);
          const frontBot = mixHex(color, colors.strong, isDark ? 0.18 : 0.1);

          // Vertical inner wall: lighter near front face, deeper toward the central vanishing point.
          const vNear = mixHex(color, colors.strong, b.isLeft ? (isDark ? 0.24 : 0.14) : (isDark ? 0.34 : 0.24));
          const vFar = mixHex(color, colors.strong, b.isLeft ? (isDark ? 0.48 : 0.36) : (isDark ? 0.56 : 0.44));

          // Horizontal inner wall: top quadrants expose a deeply shaded underside; bottom quadrants expose a softer topside.
          const hNear = mixHex(color, colors.strong, b.isTop ? (isDark ? 0.44 : 0.32) : (isDark ? 0.22 : 0.12));
          const hFar = mixHex(color, colors.strong, b.isTop ? (isDark ? 0.64 : 0.52) : (isDark ? 0.44 : 0.34));

          return (
            <React.Fragment key={`grads-${b.index}`}>
              <linearGradient
                id={frontId}
                x1="0"
                y1={b.frontY}
                x2="0"
                y2={roundCoordinate(b.frontY + b.frontSize)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={frontTop} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={frontBot} />
              </linearGradient>
              <linearGradient
                id={vertId}
                x1={b.fcx}
                y1={b.fcy}
                x2={b.bcx}
                y2={b.bcy}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={vNear} />
                <stop offset="100%" stopColor={vFar} />
              </linearGradient>
              <linearGradient
                id={horizId}
                x1={b.fcx}
                y1={b.fcy}
                x2={b.bcx}
                y2={b.bcy}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={hNear} />
                <stop offset="100%" stopColor={hFar} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Orthogonal elbow leaders linking corner cards to their perspective blocks */}
      {layout.blocks.map((b) => {
        const color = quadColors[b.index];
        return (
          <g key={`leader-${b.index}`} className="burst-leader">
            <Connector
              points={b.points}
              route="orthogonal"
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={b.markerX} y={b.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
          </g>
        );
      })}

      {/* Layer 2: Central four-quadrant rounded-chevron base plates */}
      {layout.blocks.map((b) => {
        const color = quadColors[b.index];
        const plateFill = mixHex(color, colors.strong, isDark ? 0.32 : 0.2);
        return <path key={`hub-${b.index}`} d={b.hubPlateD} fill={plateFill} className="burst-hub-plate" />;
      })}

      {/* Layer 3: 1-point perspective 3D frustum side walls and lit rounded front faces */}
      {layout.blocks.map((b) => {
        const color = quadColors[b.index];
        const frontId = scopedId("pbb-fr", [b.index, color, b.frontY, b.frontSize, isDark ? 1 : 0]);
        const vertId = scopedId("pbb-vw", [b.index, color, b.fcx, b.bcx, isDark ? 1 : 0]);
        const horizId = scopedId("pbb-hw", [b.index, color, b.fcy, b.bcy, isDark ? 1 : 0]);
        const hiStroke = mixHex(color, "#ffffff", 0.48);
        const iconInk = textOn(color);

        return (
          <g key={`block-${b.index}`} className="burst-frustum-block">
            <path d={b.vertWallD} fill={`url(#${vertId})`} stroke={`url(#${vertId})`} strokeWidth={0.75} />
            <path d={b.horizWallD} fill={`url(#${horizId})`} />
            <rect
              x={b.frontX}
              y={b.frontY}
              width={b.frontSize}
              height={b.frontSize}
              rx={b.cornerR}
              ry={b.cornerR}
              fill={`url(#${frontId})`}
            />
            <rect
              x={roundCoordinate(b.frontX + 0.75)}
              y={roundCoordinate(b.frontY + 0.75)}
              width={roundCoordinate(b.frontSize - 1.5)}
              height={roundCoordinate(b.frontSize - 1.5)}
              rx={roundCoordinate(Math.max(1, b.cornerR - 0.75))}
              ry={roundCoordinate(Math.max(1, b.cornerR - 0.75))}
              fill="none"
              stroke={hiStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.5}
            />
            <StableIcon
              icon={b.q.icon}
              x={roundCoordinate(b.fcx - b.iconSize / 2)}
              y={roundCoordinate(b.fcy - b.iconSize / 2)}
              size={b.iconSize}
              color={iconInk}
            />
          </g>
        );
      })}

      {/* Layer 4: Four aligned corner detail cards with optional value pills */}
      {layout.blocks.map((b) => {
        const color = quadColors[b.index];
        const titleInk = accentShade(color, theme);
        const headerY = roundCoordinate(b.cardY + CARD.padY);
        const titleY = roundCoordinate(headerY + (b.headerH - b.titleBlock.height) / 2);
        const pillY = b.pill ? roundCoordinate(headerY + (b.headerH - b.pill.height) / 2) : 0;
        const descY = roundCoordinate(headerY + b.headerH + CARD.titleGap);

        const titleX = b.isLeft
          ? roundCoordinate(b.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(b.cardX + CARD.padX);
        const pillX = b.pill
          ? b.isLeft
            ? roundCoordinate(b.cardX + CARD.padX)
            : roundCoordinate(b.cardX + layout.cardWidth - CARD.padX - b.pill.width)
          : 0;
        const textAnchor = b.isLeft ? "end" : "start";

        return (
          <g key={`card-${b.index}`} className="burst-detail-card">
            <Surface
              x={b.cardX}
              y={b.cardY}
              width={layout.cardWidth}
              height={b.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={b.titleBlock} x={titleX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            {b.pill ? <AmountLabel label={b.pill} x={pillX} y={pillY} color={color} variant="tint" /> : null}
            <TextLines textLines={b.descBlock} x={titleX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}

      {/* Encoding / schematic note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.cx}
        y={layout.noteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
