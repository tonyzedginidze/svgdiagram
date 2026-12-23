import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  Icon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  measureLines,
  mixHex,
  prismFaceFills,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// 3D faceted pyramid proportions, extrusion vector, and face-content geometry.
const PYRAMID = Object.freeze({
  apexHeight: 74,
  tierHeight: 54,
  tierGap: 10,
  minHalfBase: 196,
  depthX: 20,
  depthY: -12,
  apexIconSize: 22,
  apexIconGap: 4,
  tierIconSize: 20,
  tierIconGap: 8,
  facePadX: 18,
  topPad: 16,
  shadowGap: 10,
  noteGap: 14,
});

// Right-hand aligned detail cards and slope-anchored leader connectors.
const CARD = Object.freeze({
  minWidth: 300,
  maxWidth: 360,
  padX: 14,
  padY: 9,
  badgeRadius: 13,
  badgeToRuleGap: 10,
  ruleWidth: 3,
  ruleToTextGap: 12,
  titleGap: 2,
  radius: 10,
  minLeaderGap: 36,
  markerGap: 6,
});

const SCHEMATIC_NOTE = "Schematic shape";

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutFacetedPyramid(parameters, measureText, options = {}, label) {
  const { levels } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = levels.length;

  const faceLabelStyle = { ...TYPE_SCALE.bodyStrong, size: 13, lineSpacing: 17 };
  const apexLabelStyle = { ...TYPE_SCALE.smallStrong, size: 11.5, lineSpacing: 15 };
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure detail card text to set a uniform card width and ensure tier height fits every card.
  const cardLeftChrome = CARD.padX + CARD.badgeRadius * 2 + CARD.badgeToRuleGap + CARD.ruleWidth + CARD.ruleToTextGap;
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...levels.map((level) => {
      const titleW = measureText(level.title, cardTitleStyle);
      const descW = measureText(level.description, cardDescStyle);
      return Math.ceil(cardLeftChrome + Math.max(titleW, Math.min(descW, CARD.maxWidth - cardLeftChrome - CARD.padX)) + CARD.padX);
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - cardLeftChrome - CARD.padX;

  const measuredCards = levels.map((level, index) => {
    const titleBlock = wrapLines(level.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(level.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const height = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    const faceLabel = measureLines([level.label], { style: index === 0 ? apexLabelStyle : faceLabelStyle, measureText });
    return { index, number: String(index + 1), level, titleBlock, descBlock, cardHeight: height, faceLabel };
  });

  const maxCardH = Math.max(...measuredCards.map((item) => item.cardHeight));
  const tierGap = PYRAMID.tierGap + geom.spacing * 2;
  const tierHeight = evenCeil(Math.max(PYRAMID.tierHeight, maxCardH));
  const apexHeight = evenCeil(Math.max(PYRAMID.apexHeight, tierHeight + 16));

  // 2. Vertical pyramid coordinates (top-to-bottom).
  const apexY = PYRAMID.topPad + Math.abs(PYRAMID.depthY);
  const tierBands = measuredCards.map((item, index) => {
    const yT = index === 0 ? apexY : apexY + apexHeight + tierGap + (index - 1) * (tierHeight + tierGap);
    const h = index === 0 ? apexHeight : tierHeight;
    const yB = yT + h;
    const midY = index === 0 ? roundCoordinate(yT + h * 0.56) : roundCoordinate((yT + yB) / 2);
    return { ...item, yT, yB, height: h, midY };
  });
  const baseY = tierBands.at(-1).yB;
  const totalPyramidH = baseY - apexY;

  // 3. Derive halfBase so every tier's front face comfortably holds its icon + label inside its sloped sides.
  let requiredHalfBase = PYRAMID.minHalfBase;
  for (const band of tierBands) {
    if (band.index === 0) {
      const labelCenterY = band.yB - 14;
      const frac = (labelCenterY - apexY) / totalPyramidH;
      const neededW = band.faceLabel.width + 24;
      requiredHalfBase = Math.max(requiredHalfBase, neededW / (2 * Math.max(0.15, frac)));
    } else {
      const fracTop = (band.yT - apexY) / totalPyramidH;
      const lockupW = PYRAMID.tierIconSize + PYRAMID.tierIconGap + band.faceLabel.width + PYRAMID.facePadX * 2;
      requiredHalfBase = Math.max(requiredHalfBase, lockupW / (2 * Math.max(0.2, fracTop)));
    }
  }
  const halfBase = evenCeil(requiredHalfBase);
  const cx = halfBase + 4;
  const halfWAt = (y) => halfBase * ((y - apexY) / totalPyramidH);

  // 4. Right-hand detail cards column and slope-anchored horizontal leaders.
  const pyramidRightSilhouette = cx + halfBase + PYRAMID.depthX;
  const cardsX = evenCeil(pyramidRightSilhouette + CARD.minLeaderGap + geom.spacing * 6);
  const width = evenCeil(cardsX + cardWidth + 2);

  // 5. Build 3D faces (front, right receding flank, lit top ledge, cast ledge shadow) for each tier.
  const tiers = tierBands.map((band) => {
    const hwT = band.index === 0 ? 0 : halfWAt(band.yT);
    const hwB = halfWAt(band.yB);

    const flT = [cx - hwT, band.yT];
    const frT = [cx + hwT, band.yT];
    const frB = [cx + hwB, band.yB];
    const flB = [cx - hwB, band.yB];

    const blT = [flT[0] + PYRAMID.depthX, flT[1] + PYRAMID.depthY];
    const brT = [frT[0] + PYRAMID.depthX, frT[1] + PYRAMID.depthY];
    const brB = [frB[0] + PYRAMID.depthX, frB[1] + PYRAMID.depthY];

    const frontPoints = band.index === 0 ? [frT, frB, flB] : [flT, frT, frB, flB];
    const flankPoints = [frT, brT, brB, frB];
    const topPoints = band.index === 0 ? null : [flT, frT, brT, blT];

    // Subtle cast shadow projected onto this tier's lit top ledge by the tier hovering above it.
    const prevBand = band.index > 0 ? tierBands[band.index - 1] : null;
    const prevHwB = prevBand ? halfWAt(prevBand.yB) : 0;
    const shadowPoints = prevBand
      ? [
          [cx - prevHwB + 4, band.yT],
          [cx + prevHwB, band.yT],
          [cx + prevHwB + PYRAMID.depthX * 0.55, band.yT + PYRAMID.depthY * 0.55],
          [cx - prevHwB + 4 + PYRAMID.depthX * 0.55, band.yT + PYRAMID.depthY * 0.55],
        ]
      : null;

    // Leader starts cleanly right of the 3D flank at cardMidY and runs horizontally to the detail card.
    const cardY = roundCoordinate(band.midY - band.cardHeight / 2);
    const flankEdgeXAtMid = cx + halfWAt(Math.min(baseY, band.midY - PYRAMID.depthY * 0.5)) + PYRAMID.depthX;
    const markerX = roundCoordinate(flankEdgeXAtMid + CARD.markerGap + markerR);
    const leaderX1 = roundCoordinate(markerX + markerR);
    const leaderX2 = roundCoordinate(cardsX - 2);

    return {
      ...band,
      frontD: polyPath(frontPoints),
      flankD: polyPath(flankPoints),
      topD: topPoints ? polyPath(topPoints) : null,
      shadowD: shadowPoints ? polyPath(shadowPoints) : null,
      topEdgeHighlight: band.index === 0 ? null : { x1: roundCoordinate(flT[0] + 1), y1: roundCoordinate(band.yT + 0.5), x2: roundCoordinate(frT[0] - 1), y2: roundCoordinate(band.yT + 0.5) },
      cardX: cardsX,
      cardY,
      markerX,
      leaderX1,
      leaderX2,
    };
  });

  const noteBlock = measureLines([label(SCHEMATIC_NOTE)], { style: TYPE_SCALE.small, measureText });
  const lastCardBottom = tiers.at(-1).cardY + tiers.at(-1).cardHeight;
  const noteTop = evenCeil(Math.max(baseY + PYRAMID.shadowGap + PYRAMID.noteGap, lastCardBottom + 10));
  const height = evenCeil(noteTop + noteBlock.height);

  return {
    width,
    height,
    cx,
    halfBase,
    baseY,
    cardWidth,
    cardLeftChrome,
    tiers,
    noteBlock,
    noteTop,
  };
}

export function FacetedPyramidBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const tierColors = seriesColors(layout.tiers.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Paint pyramid tiers bottom-to-top (foundation first, apex last) so upper 3D tiers naturally occlude lower ledges.
  const paintOrder = [...layout.tiers].reverse();

  return (
    <g className="pyramid-faceted-3d-layers-callouts">
      <defs>
        {layout.tiers.map((tier, index) => {
          const color = tierColors[index];
          const gradId = scopedId("pyr-front-grad", [index, color, tier.yT, tier.yB, isDark ? 1 : 0]);
          const shade = mixHex(color, colors.strong, isDark ? 0.14 : 0.1);
          return (
            <linearGradient key={tier.index} id={gradId} x1="0" y1={tier.yT} x2="0" y2={tier.yB} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor={shade} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Soft grounded shadow beneath the foundation tier */}
      {!isDark ? (
        <ellipse
          cx={roundCoordinate(layout.cx + PYRAMID.depthX * 0.4)}
          cy={roundCoordinate(layout.baseY + 8)}
          rx={roundCoordinate(layout.halfBase + 6)}
          ry={7}
          fill={colors.strong}
          fillOpacity={0.08}
        />
      ) : null}

      {/* Layer 1: 3D Faceted Pyramid Tiers (painted bottom-to-top) */}
      {paintOrder.map((tier) => {
        const color = tierColors[tier.index];
        const faces = prismFaceFills(color, theme);
        const flankFill = mixHex(color, colors.strong, isDark ? 0.34 : 0.24);
        const faceInk = textOn(color);
        const gradId = scopedId("pyr-front-grad", [tier.index, color, tier.yT, tier.yB, isDark ? 1 : 0]);
        const highlightStroke = mixHex(color, "#ffffff", 0.42);

        const isApex = tier.index === 0;
        const apexContentH = PYRAMID.apexIconSize + PYRAMID.apexIconGap + tier.faceLabel.height;
        const apexStartY = roundCoordinate(tier.yB - apexContentH - 10);

        const tierLockupW = PYRAMID.tierIconSize + PYRAMID.tierIconGap + tier.faceLabel.width;
        const tierStartX = roundCoordinate(layout.cx - tierLockupW / 2);
        const tierIconY = roundCoordinate((tier.yT + tier.yB) / 2 - PYRAMID.tierIconSize / 2);
        const tierLabelY = roundCoordinate((tier.yT + tier.yB) / 2 - tier.faceLabel.height / 2);

        return (
          <g key={`tier-${tier.index}`} className="pyramid-3d-tier">
            {tier.topD ? <path d={tier.topD} fill={faces.top} /> : null}
            {tier.shadowD && !isDark ? <path d={tier.shadowD} fill={colors.strong} fillOpacity={0.11} /> : null}
            <path d={tier.flankD} fill={flankFill} />
            <path d={tier.frontD} fill={`url(#${gradId})`} />
            {tier.topEdgeHighlight ? (
              <line
                x1={tier.topEdgeHighlight.x1}
                y1={tier.topEdgeHighlight.y1}
                x2={tier.topEdgeHighlight.x2}
                y2={tier.topEdgeHighlight.y2}
                stroke={highlightStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.55}
              />
            ) : null}

            {/* Centered icon + short tier label on the front face */}
            {isApex ? (
              <g>
                <Icon
                  icon={tier.level.icon}
                  x={roundCoordinate(layout.cx - PYRAMID.apexIconSize / 2)}
                  y={apexStartY}
                  size={PYRAMID.apexIconSize}
                  color={faceInk}
                />
                <TextLines
                  textLines={tier.faceLabel}
                  x={layout.cx}
                  y={roundCoordinate(apexStartY + PYRAMID.apexIconSize + PYRAMID.apexIconGap)}
                  anchor="middle"
                  textColor={faceInk}
                />
              </g>
            ) : (
              <g>
                <Icon icon={tier.level.icon} x={tierStartX} y={tierIconY} size={PYRAMID.tierIconSize} color={faceInk} />
                <TextLines
                  textLines={tier.faceLabel}
                  x={roundCoordinate(tierStartX + PYRAMID.tierIconSize + PYRAMID.tierIconGap)}
                  y={tierLabelY}
                  textColor={faceInk}
                />
              </g>
            )}
          </g>
        );
      })}

      {/* Layer 2: Slope-anchored horizontal leaders and aligned numbered detail cards */}
      {layout.tiers.map((tier, index) => {
        const color = tierColors[index];
        const titleInk = accentShade(color, theme);
        const badgeInk = textOn(color);
        const badgeCx = roundCoordinate(tier.cardX + CARD.padX + CARD.badgeRadius);
        const badgeCy = roundCoordinate(tier.cardY + tier.cardHeight / 2);
        const ruleX = roundCoordinate(badgeCx + CARD.badgeRadius + CARD.badgeToRuleGap);
        const textX = roundCoordinate(ruleX + CARD.ruleWidth + CARD.ruleToTextGap);
        const titleY = roundCoordinate(tier.cardY + CARD.padY);
        const descY = roundCoordinate(titleY + tier.titleBlock.height + CARD.titleGap);

        return (
          <g key={`detail-${tier.index}`} className="pyramid-detail-row">
            <Connector
              x1={tier.leaderX1}
              y1={tier.midY}
              x2={tier.leaderX2}
              y2={tier.midY}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={tier.markerX} y={tier.midY} size="sm" kind="ring" color={color} backdrop={colors.surface} />

            <Surface
              x={tier.cardX}
              y={tier.cardY}
              width={layout.cardWidth}
              height={tier.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <circle cx={badgeCx} cy={badgeCy} r={CARD.badgeRadius} fill={color} />
            <text
              x={badgeCx}
              y={centeredBaseline(badgeCy - CARD.badgeRadius, { size: 12, lineSpacing: CARD.badgeRadius * 2 })}
              textAnchor="middle"
              fontSize={12}
              fontWeight={FONT_WEIGHTS.bold}
              fill={badgeInk}
            >
              {tier.number}
            </text>
            <rect
              x={ruleX}
              y={tier.cardY + 10}
              width={CARD.ruleWidth}
              height={tier.cardHeight - 20}
              rx={CARD.ruleWidth / 2}
              fill={color}
            />
            <TextLines textLines={tier.titleBlock} x={textX} y={titleY} textColor={titleInk} />
            <TextLines textLines={tier.descBlock} x={textX} y={descY} textColor={colors.body} />
          </g>
        );
      })}

      {/* Schematic shape note */}
      <TextLines textLines={layout.noteBlock} x={layout.cx} y={layout.noteTop} anchor="middle" textColor={colors.muted} />
    </g>
  );
}
