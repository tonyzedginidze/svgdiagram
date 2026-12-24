import React from "react";
import {
  englishLabels,
  AmountLabel,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  amountFormatter,
  centeredBaseline,
  evenCeil,
  markerExtent,
  measureLines,
  measureAmountLabel,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 3D folded perspective monolith geometry along the central horizontal vanishing line.
const MONOLITH = Object.freeze({
  pitch: 72,
  halfWidth: 28,
  perspectivePull: 0.85,
  sideWallDepth: 24,
  maxHalfHeight: 126,
  minValueHalfHeight: 46,
  badgeRadius: 13,
  badgeOffsetY: 30,
  padY: 16,
  noteGap: 12,
});

// Flanking left/right and aligned lower Surface detail cards.
const CARD = Object.freeze({
  sideWidth: 210,
  bottomWidth: 226,
  bottomGap: 18,
  padX: 13,
  padY: 10,
  pillGap: 8,
  titleGap: 5,
  radius: 10,
  sideLeaderGap: 26,
  bottomStemGap: 26,
  markerGap: 8,
  padXOuter: 8,
});

const SCHEMATIC_NOTE = "Schematic heights";

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutFacetedMonolithRow(parameters, measureText, options = {}, localize = englishLabels) {
  const { pillars, unit } = parameters;
  const count = pillars.length;
  const mid = Math.floor(count / 2);
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const hasValues = pillars[0].value !== undefined;
  const maxVal = hasValues ? Math.max(...pillars.map((p) => p.value)) : 1;
  const fmt = hasValues ? amountFormatter(pillars.map((p) => p.value), undefined, localize.language) : null;

  const schematicHalfHeights = count === 5 ? [62, 96, 126, 96, 62] : [78, 122, 78];

  // 1. Measure cards (outermost 0 and count-1 use sideWidth; interior pillars use bottomWidth).
  const pills = pillars.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const maxPillW = Math.max(...pills.map((p) => p.width));

  const valuePills = pillars.map(pillar => hasValues
    ? measureAmountLabel(unit ? `${fmt(pillar.value)} ${unit}` : fmt(pillar.value), measureText)
    : null);
  const minimumWidths = pillars.map((pillar, index) => {
    const titleWidth = wordFitWidth(pillar.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(pillar.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    return CARD.padX * 2 + Math.max(titleWidth + maxPillW + CARD.pillGap, descriptionWidth, valuePills[index]?.width ?? 0);
  });
  const sideWidth = evenCeil(Math.max(CARD.sideWidth, minimumWidths[0], minimumWidths.at(-1)));
  const bottomWidth = evenCeil(Math.max(CARD.bottomWidth, ...minimumWidths.slice(1, -1)));

  const measured = pillars.map((p, index) => {
    const isOuter = index === 0 || index === count - 1;
    const cardW = isOuter ? sideWidth : bottomWidth;
    const titleMaxW = cardW - CARD.padX * 2 - maxPillW - CARD.pillGap;
    const descMaxW = cardW - CARD.padX * 2;
    const pill = pills[index];
    const valuePill = valuePills[index];
    const titleBlock = wrapLines(p.title, { style: titleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(p.description, { style: descStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardH = evenCeil(
      CARD.padY * 2 +
        headerH +
        CARD.titleGap +
        descBlock.height +
        (valuePill ? CARD.titleGap + valuePill.height : 0),
    );
    const halfH = hasValues
      ? roundCoordinate(MONOLITH.maxHalfHeight * (p.value / maxVal))
      : schematicHalfHeights[index];
    if (hasValues && halfH < MONOLITH.minValueHalfHeight) {
      throw new TextFitError(`pillars[${index}].value is too small relative to the largest value to draw legibly`);
    }
    return { index, number: String(index + 1), pillar: p, isOuter, cardW, cardH, pill, valuePill, titleBlock, descBlock, headerH, halfH };
  });

  const sideCardH = Math.max(measured[0].cardH, measured[count - 1].cardH);
  const bottomItems = measured.filter((m) => !m.isOuter);
  const bottomCardH = Math.max(...bottomItems.map((m) => m.cardH));
  const maxHalfH = Math.max(...measured.map((m) => m.halfH));

  // 2. Compute horizontal canvas span.
  const pitch = MONOLITH.pitch + geom.spacing * 2;
  const monolithSpanHalf = mid * pitch + MONOLITH.halfWidth;
  const sideGap = CARD.sideLeaderGap + geom.spacing * 4;
  const upperWidth = (CARD.padXOuter + sideWidth + sideGap + monolithSpanHalf) * 2;
  const bottomRowW = bottomItems.length * bottomWidth + (bottomItems.length - 1) * CARD.bottomGap + CARD.padXOuter * 2;
  const width = evenCeil(Math.max(upperWidth, bottomRowW));
  const cx = roundCoordinate(width / 2);

  const leftCardX = CARD.padXOuter;
  const rightCardX = roundCoordinate(width - CARD.padXOuter - sideWidth);

  // 3. Compute vertical layout.
  const cy = evenCeil(MONOLITH.padY + maxHalfH);
  const monolithBottom = roundCoordinate(cy + maxHalfH);
  const bottomCardY = evenCeil(monolithBottom + CARD.bottomStemGap);
  const noteBlock = hasValues ? null : measureLines([localize(SCHEMATIC_NOTE)], { style: TYPE_SCALE.small, measureText });
  const noteTop = noteBlock ? evenCeil(bottomCardY + bottomCardH + MONOLITH.noteGap) : null;
  const height = evenCeil((noteBlock ? noteTop + noteBlock.height : bottomCardY + bottomCardH) + 8);

  // Bottom cards row starting X (centered under cx).
  const bottomRowTotalW = bottomItems.length * bottomWidth + (bottomItems.length - 1) * CARD.bottomGap;
  const bottomStartX = roundCoordinate(cx - bottomRowTotalW / 2);

  // 4. Build exact 1-point perspective folded monolith polygons and non-crossing leaders.
  const items = measured.map((item, index) => {
    const mx = roundCoordinate(cx + (index - mid) * pitch);
    const flX = mx - MONOLITH.halfWidth;
    const frX = mx + MONOLITH.halfWidth;
    const h = item.halfH;

    // 1-point perspective pull toward central vanishing point cx for top and bottom receding edges.
    const tlX = cx + (flX - cx) * MONOLITH.perspectivePull;
    const trX = cx + (frX - cx) * MONOLITH.perspectivePull;
    const topY = cy - h;
    const botY = cy + h;

    const upperFacePts = [
      [tlX, topY],
      [trX, topY],
      [frX, cy],
      [flX, cy],
    ];
    const lowerFacePts = [
      [flX, cy],
      [frX, cy],
      [trX, botY],
      [tlX, botY],
    ];

    let sideWallPts = null;
    if (index < mid) {
      // Left-side monolith: deep shaded inner RIGHT side wall facing cx.
      sideWallPts = [
        [trX, topY],
        [frX + MONOLITH.sideWallDepth, cy],
        [trX, botY],
        [frX, cy],
      ];
    } else if (index > mid) {
      // Right-side monolith: deep shaded inner LEFT side wall facing cx.
      sideWallPts = [
        [tlX, topY],
        [flX, cy],
        [tlX, botY],
        [flX - MONOLITH.sideWallDepth, cy],
      ];
    }

    // Center of the upper sloped face for the circular step index badge.
    const badgeX = roundCoordinate((tlX + trX + flX + frX) / 4);
    const badgeY = roundCoordinate(cy - Math.min(MONOLITH.badgeOffsetY, h * 0.44));

    // Card placement & non-crossing leader geometry.
    let cardX;
    let cardY;
    let cardH;
    let markerX;
    let markerY;
    let leaderPoints;

    if (index === 0) {
      cardX = leftCardX;
      cardY = roundCoordinate(cy - sideCardH / 2);
      cardH = sideCardH;
      markerX = roundCoordinate(flX - CARD.markerGap - markerR);
      markerY = cy;
      leaderPoints = [
        [roundCoordinate(cardX + item.cardW + 2), cy],
        [roundCoordinate(markerX - markerR), cy],
      ];
    } else if (index === count - 1) {
      cardX = rightCardX;
      cardY = roundCoordinate(cy - sideCardH / 2);
      cardH = sideCardH;
      markerX = roundCoordinate(frX + CARD.markerGap + markerR);
      markerY = cy;
      leaderPoints = [
        [roundCoordinate(markerX + markerR), cy],
        [roundCoordinate(cardX - 2), cy],
      ];
    } else {
      const bIdx = index - 1;
      cardX = roundCoordinate(bottomStartX + bIdx * (bottomWidth + CARD.bottomGap));
      cardY = bottomCardY;
      cardH = bottomCardH;
      const cardMidX = roundCoordinate(cardX + item.cardW / 2);
      const monolithBotMidX = roundCoordinate((tlX + trX) / 2);
      markerX = monolithBotMidX;
      markerY = roundCoordinate(botY + CARD.markerGap + markerR);
      const bendY = roundCoordinate(bottomCardY - 12);
      leaderPoints =
        Math.abs(cardMidX - markerX) < 2
          ? [
              [markerX, roundCoordinate(markerY + markerR)],
              [markerX, roundCoordinate(bottomCardY - 2)],
            ]
          : [
              [markerX, roundCoordinate(markerY + markerR)],
              [markerX, bendY],
              [cardMidX, bendY],
              [cardMidX, roundCoordinate(bottomCardY - 2)],
            ];
    }

    return {
      ...item,
      mx,
      topY: roundCoordinate(topY),
      botY: roundCoordinate(botY),
      upperFaceD: polyPath(upperFacePts),
      lowerFaceD: polyPath(lowerFacePts),
      sideWallD: sideWallPts ? polyPath(sideWallPts) : null,
      crease: {
        x1: roundCoordinate(flX),
        y1: cy,
        x2: roundCoordinate(frX),
        y2: cy,
      },
      badgeX,
      badgeY,
      cardX,
      cardY,
      cardHeight: cardH,
      markerX,
      markerY,
      leaderPoints,
    };
  });

  // Paint order: outermost monoliths first, working inward to center monolith last.
  const paintOrder = [];
  for (let dist = mid; dist >= 0; dist -= 1) {
    if (dist === 0) {
      paintOrder.push(items[mid]);
    } else {
      paintOrder.push(items[mid - dist], items[mid + dist]);
    }
  }

  return {
    width,
    height,
    cx,
    cy,
    monolithBottom,
    monolithSpanHalf,
    noteBlock,
    noteTop,
    items,
    paintOrder,
  };
}

export function FacetedMonolithRowBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const pillarColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="framework-faceted-monolith-row">
      <defs>
        {layout.items.map((item, index) => {
          const color = pillarColors[index];
          const upperTop = mixHex(color, "#ffffff", isDark ? 0.14 : 0.22);
          const upperMid = color;
          const lowerTop = mixHex(color, colors.strong, isDark ? 0.22 : 0.14);
          const lowerBot = mixHex(color, colors.strong, isDark ? 0.34 : 0.24);
          const sideDark = mixHex(color, colors.strong, isDark ? 0.48 : 0.36);
          const sideDeep = mixHex(color, colors.strong, isDark ? 0.6 : 0.48);

          const upperId = scopedId("mono-upper", [index, color, item.topY, isDark ? 1 : 0]);
          const lowerId = scopedId("mono-lower", [index, color, item.botY, isDark ? 1 : 0]);
          const sideId = scopedId("mono-side", [index, color, item.mx, isDark ? 1 : 0]);

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient id={upperId} x1="0" y1={item.topY} x2="0" y2={layout.cy} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={upperTop} />
                <stop offset="100%" stopColor={upperMid} />
              </linearGradient>
              <linearGradient id={lowerId} x1="0" y1={layout.cy} x2="0" y2={item.botY} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={lowerTop} />
                <stop offset="100%" stopColor={lowerBot} />
              </linearGradient>
              <linearGradient id={sideId} x1="0" y1={item.topY} x2="0" y2={item.botY} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={sideDark} />
                <stop offset="50%" stopColor={sideDeep} />
                <stop offset="100%" stopColor={sideDark} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Subtle grounded shadow beneath the monolith row */}
      {!isDark ? (
        <ellipse
          cx={layout.cx}
          cy={roundCoordinate(layout.monolithBottom + 10)}
          rx={roundCoordinate(layout.monolithSpanHalf * 0.85)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 2: Orthogonal leaders and ring markers */}
      {layout.items.map((item, index) => {
        const color = pillarColors[index];
        return (
          <g key={`leader-${item.index}`} className="monolith-leader">
            <Connector
              route="orthogonal"
              points={item.leaderPoints}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={item.markerX}
              y={item.markerY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
          </g>
        );
      })}

      {/* Layer 3: 3D folded perspective monoliths painted outermost-to-center */}
      {layout.paintOrder.map((item) => {
        const color = pillarColors[item.index];
        const upperId = scopedId("mono-upper", [item.index, color, item.topY, isDark ? 1 : 0]);
        const lowerId = scopedId("mono-lower", [item.index, color, item.botY, isDark ? 1 : 0]);
        const sideId = scopedId("mono-side", [item.index, color, item.mx, isDark ? 1 : 0]);
        const creaseStroke = mixHex(color, "#ffffff", 0.55);
        const badgeInk = accentShade(color, theme);

        return (
          <g key={`monolith-${item.index}`} className="faceted-monolith">
            {item.sideWallD ? <path d={item.sideWallD} fill={`url(#${sideId})`} /> : null}
            <path d={item.lowerFaceD} fill={`url(#${lowerId})`} />
            <path d={item.upperFaceD} fill={`url(#${upperId})`} />
            {!isDark ? (
              <line
                x1={item.crease.x1}
                y1={item.crease.y1}
                x2={item.crease.x2}
                y2={item.crease.y2}
                stroke={creaseStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.65}
              />
            ) : null}
            <circle
              cx={item.badgeX}
              cy={item.badgeY}
              r={MONOLITH.badgeRadius}
              fill={colors.surface}
              fillOpacity={0.86}
            />
            <text
              x={item.badgeX}
              y={centeredBaseline(item.badgeY - MONOLITH.badgeRadius, {
                size: 13,
                lineSpacing: MONOLITH.badgeRadius * 2,
              })}
              textAnchor="middle"
              fontSize={13}
              fontWeight={FONT_WEIGHTS.bold}
              fill={badgeInk}
            >
              {item.number}
            </text>
          </g>
        );
      })}

      {/* Layer 4: Flanking left/right and aligned lower Surface detail cards */}
      {layout.items.map((item, index) => {
        const color = pillarColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(item.cardX + CARD.padX);
        const pillY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.pill.height) / 2);
        const titleX = roundCoordinate(pillX + item.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(item.cardY + CARD.padY + item.headerH + CARD.titleGap);
        const valuePillY = item.valuePill ? roundCoordinate(descY + item.descBlock.height + CARD.titleGap) : null;

        return (
          <g key={`card-${item.index}`} className="monolith-detail-card">
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={item.cardW}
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
            {item.valuePill ? (
              <AmountLabel label={item.valuePill} x={descX} y={valuePillY} color={color} variant="tint" />
            ) : null}
          </g>
        );
      })}

      {/* Schematic heights note when no numeric values are supplied */}
      {layout.noteBlock ? (
        <TextLines
          textLines={layout.noteBlock}
          x={layout.cx}
          y={layout.noteTop}
          anchor="middle"
          textColor={colors.muted}
        />
      ) : null}
    </g>
  );
}
