import React from "react";
import {
  englishLabels,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Nautilus shell radial wedge geometry.
const SHELL = Object.freeze({
  coreR: 74,
  coreGap: 4,
  minOuterR: 128,
  maxOuterR: 224,
  startAngle: 254,
  totalSweep: 224,
  gutter: 6,
  outerCornerR: 10,
  topPad: 12,
  bottomPad: 12,
  noteGap: 14,
});

// Flanking callout cards (left column for the two largest chambers, right column for the remaining chambers).
const CARD = Object.freeze({
  width: 228,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 14,
  leaderGap: 26,
  markerGap: 6,
});

const radToDeg = (rad) => (rad * 180) / Math.PI;

// Annular wedge with parallel constant-pixel radial gutters and smoothly rounded outer corners.
function roundedWedgePath(cx, cy, innerR, outerR, startDeg, endDeg, halfGutter, cornerR) {
  const dIn = radToDeg(Math.asin(Math.min(0.45, halfGutter / innerR)));
  const dOut = radToDeg(Math.asin(Math.min(0.45, halfGutter / outerR)));
  const aInStart = startDeg + dIn;
  const aInEnd = endDeg - dIn;
  const aOutStart = startDeg + dOut;
  const aOutEnd = endDeg - dOut;

  const rCorner = Math.min(cornerR, (outerR - innerR) * 0.35, 12);
  const dCornerDeg = radToDeg(rCorner / outerR);
  const aArcStart = aOutStart + dCornerDeg;
  const aArcEnd = aOutEnd - dCornerDeg;

  const [pInStartX, pInStartY] = pointOnCircle({ cx, cy, radius: innerR, angle: aInStart });
  const [pInEndX, pInEndY] = pointOnCircle({ cx, cy, radius: innerR, angle: aInEnd });
  const [pOutStartCornerX, pOutStartCornerY] = pointOnCircle({ cx, cy, radius: outerR, angle: aOutStart });
  const [pOutEndCornerX, pOutEndCornerY] = pointOnCircle({ cx, cy, radius: outerR, angle: aOutEnd });
  const [pRayStartX, pRayStartY] = pointOnCircle({ cx, cy, radius: outerR - rCorner, angle: aOutStart });
  const [pRayEndX, pRayEndY] = pointOnCircle({ cx, cy, radius: outerR - rCorner, angle: aOutEnd });
  const [pArcStartX, pArcStartY] = pointOnCircle({ cx, cy, radius: outerR, angle: aArcStart });
  const [pArcEndX, pArcEndY] = pointOnCircle({ cx, cy, radius: outerR, angle: aArcEnd });

  return {
    d: [
      `M${pInStartX} ${pInStartY}`,
      `L${pRayStartX} ${pRayStartY}`,
      `Q${pOutStartCornerX} ${pOutStartCornerY} ${pArcStartX} ${pArcStartY}`,
      `A${roundCoordinate(outerR)} ${roundCoordinate(outerR)} 0 0 1 ${pArcEndX} ${pArcEndY}`,
      `Q${pOutEndCornerX} ${pOutEndCornerY} ${pRayEndX} ${pRayEndY}`,
      `L${pInEndX} ${pInEndY}`,
      `A${roundCoordinate(innerR)} ${roundCoordinate(innerR)} 0 0 0 ${pInStartX} ${pInStartY}`,
      "Z",
    ].join(""),
    rimD: `M${pArcStartX} ${pArcStartY}A${roundCoordinate(outerR)} ${roundCoordinate(outerR)} 0 0 1 ${pArcEndX} ${pArcEndY}`,
    aOutStart,
    aOutEnd,
  };
}

// Curved darker inner collar band hugging the circular core inside each chamber.
function innerCollarPath(cx, cy, innerR, collarOuterR, startDeg, endDeg, halfGutter) {
  const dIn = radToDeg(Math.asin(Math.min(0.45, halfGutter / innerR)));
  const dCol = radToDeg(Math.asin(Math.min(0.45, halfGutter / collarOuterR)));
  const [ix1, iy1] = pointOnCircle({ cx, cy, radius: innerR, angle: startDeg + dIn });
  const [ox1, oy1] = pointOnCircle({ cx, cy, radius: collarOuterR, angle: startDeg + dCol });
  const [ox2, oy2] = pointOnCircle({ cx, cy, radius: collarOuterR, angle: endDeg - dCol });
  const [ix2, iy2] = pointOnCircle({ cx, cy, radius: innerR, angle: endDeg - dIn });
  return {
    d: [
      `M${ix1} ${iy1}`,
      `L${ox1} ${oy1}`,
      `A${roundCoordinate(collarOuterR)} ${roundCoordinate(collarOuterR)} 0 0 1 ${ox2} ${oy2}`,
      `L${ix2} ${iy2}`,
      `A${roundCoordinate(innerR)} ${roundCoordinate(innerR)} 0 0 0 ${ix1} ${iy1}`,
      "Z",
    ].join(""),
    ridgeD: `M${ox1} ${oy1}A${roundCoordinate(collarOuterR)} ${roundCoordinate(collarOuterR)} 0 0 1 ${ox2} ${oy2}`,
  };
}

export function layoutNautilusShellWedges(parameters, measureText, options = {}, localize = englishLabels) {
  const { hub, stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = stages.length;

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const hubTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.eyebrow;
  const markerR = markerExtent("sm", "ring");

  const cardTextW = CARD.width - CARD.padX * 2;
  const hubTextW = (SHELL.coreR - 14) * 2;
  const hubTitleBlock = wrapLines(hub.title, { style: hubTitleStyle, maxWidth: hubTextW, measureText });
  const hubDescBlock = wrapLines(hub.description, { style: descStyle, maxWidth: hubTextW, measureText });

  const measuredStages = stages.map((stage, index) => {
    const titleBlock = wrapLines(stage.title, { style: titleStyle, maxWidth: cardTextW - 26, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return {
      index,
      code: String(index + 1).padStart(2, "0"),
      stage,
      titleBlock,
      descBlock,
      cardHeight,
    };
  });

  // Partition callouts: first 2 largest chambers on the left column, remaining 2–4 chambers on the right column.
  const leftCount = 2;
  const rightCount = count - leftCount;
  const leftCards = measuredStages.slice(0, leftCount);
  const rightCards = measuredStages.slice(leftCount);

  const rowGap = CARD.rowGap + geom.spacing * 2;
  const leftStackH = leftCards.reduce((sum, c) => sum + c.cardHeight, 0) + rowGap * Math.max(0, leftCount - 1);
  const rightStackH = rightCards.reduce((sum, c) => sum + c.cardHeight, 0) + rowGap * Math.max(0, rightCount - 1);

  const innerR = SHELL.coreR + SHELL.coreGap;
  const sweepPerChamber = SHELL.totalSweep / count;

  // Monotonically decreasing outer radii from largest chamber (01) clockwise to smallest chamber (N).
  const radii = measuredStages.map((_, i) => {
    const t = count === 1 ? 0 : i / (count - 1);
    return roundCoordinate(SHELL.maxOuterR - t * (SHELL.maxOuterR - SHELL.minOuterR));
  });

  // Compute shell horizontal extents relative to center (0, 0) to position columns tightly.
  const leftReach = radii[0];
  const rightReach = Math.max(
    SHELL.coreR + 24,
    ...radii.map((r, i) => {
      const a0 = SHELL.startAngle + i * sweepPerChamber;
      const a1 = a0 + sweepPerChamber;
      const samples = [a0, (a0 + a1) / 2, a1];
      return Math.max(0, ...samples.map((deg) => pointOnCircle({ cx: 0, cy: 0, radius: r, angle: deg })[0]));
    }),
  );

  const leaderSpan = CARD.leaderGap + geom.spacing * 3;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + CARD.width + leaderSpan + leftReach);
  const rightCardX = evenCeil(cx + rightReach + leaderSpan);
  const width = evenCeil(rightCardX + CARD.width + 2);

  // Compute shell vertical extents relative to cy = 0.
  const shellTopReach = Math.max(
    SHELL.coreR,
    ...radii.map((r, i) => {
      const a0 = SHELL.startAngle + i * sweepPerChamber;
      const a1 = a0 + sweepPerChamber;
      const samples = [a0, (a0 + a1) / 2, a1, 360].filter((deg) => deg >= a0 && deg <= a1);
      return Math.max(0, ...samples.map((deg) => -pointOnCircle({ cx: 0, cy: 0, radius: r, angle: deg })[1]));
    }),
  );
  const shellBottomReach = Math.max(
    SHELL.coreR + 8,
    ...radii.map((r, i) => {
      const a0 = SHELL.startAngle + i * sweepPerChamber;
      const a1 = a0 + sweepPerChamber;
      return Math.max(0, ...[a0, a1].map((deg) => pointOnCircle({ cx: 0, cy: 0, radius: r, angle: deg })[1]));
    }),
  );

  const noteBlock = wrapLines(localize("SCHEMATIC SHAPE"), { style: noteStyle, maxWidth: 200, measureText });

  // Vertical center balances the upper shell arch and the right-hand callout stack.
  const upperNeeded = Math.max(shellTopReach + 6, rightStackH * 0.56, leftStackH * 0.62);
  const cy = roundCoordinate(SHELL.topPad + upperNeeded);

  // Stack left cards from top (chamber 1, upper-left) down to bottom (chamber 0, lower-left).
  const leftTopY = roundCoordinate(Math.max(SHELL.topPad, cy - leftStackH * 0.62));
  const cardPositions = new Map();
  // Chamber 1 is above Chamber 0 on the left side.
  const leftOrder = [measuredStages[1], measuredStages[0]];
  let cursorY = leftTopY;
  for (const item of leftOrder) {
    cardPositions.set(item.index, { x: leftCardX, y: roundCoordinate(cursorY), isLeft: true });
    cursorY += item.cardHeight + rowGap;
  }

  // Stack right cards from top (chamber 2) down to bottom (chamber N-1).
  const rightTopY = roundCoordinate(Math.max(SHELL.topPad, cy - shellTopReach + 4));
  cursorY = rightTopY;
  for (const item of rightCards) {
    cardPositions.set(item.index, { x: rightCardX, y: roundCoordinate(cursorY), isLeft: false });
    cursorY += item.cardHeight + rowGap;
  }

  const maxCardBottom = Math.max(
    ...measuredStages.map((m) => cardPositions.get(m.index).y + m.cardHeight),
  );
  const shellBottomY = roundCoordinate(cy + shellBottomReach);
  const noteY = roundCoordinate(Math.max(shellBottomY + SHELL.noteGap, maxCardBottom - noteBlock.height));
  const height = evenCeil(Math.max(maxCardBottom, noteY + noteBlock.height) + SHELL.bottomPad);

  const halfGutter = SHELL.gutter / 2;
  const chambers = measuredStages.map((m) => {
    const outerR = radii[m.index];
    const startDeg = SHELL.startAngle + m.index * sweepPerChamber;
    const endDeg = startDeg + sweepPerChamber;
    const midDeg = (startDeg + endDeg) / 2;
    const radialDepth = outerR - innerR;
    const collarW = roundCoordinate(Math.max(11, Math.min(24, radialDepth * 0.2)));
    const collarOuterR = roundCoordinate(innerR + collarW);
    const bodyMidR = roundCoordinate(collarOuterR + (outerR - collarOuterR) * 0.5);
    const iconSize = radialDepth >= 90 ? 28 : radialDepth >= 66 ? 24 : 20;

    const wedge = roundedWedgePath(cx, cy, innerR, outerR, startDeg, endDeg, halfGutter, SHELL.outerCornerR);
    const collar = innerCollarPath(cx, cy, innerR, collarOuterR, startDeg, endDeg, halfGutter);
    const [iconCx, iconCy] = pointOnCircle({ cx, cy, radius: bodyMidR, angle: midDeg });
    const [arcAnchorX, arcAnchorY] = pointOnCircle({ cx, cy, radius: outerR + 2, angle: midDeg });

    const pos = cardPositions.get(m.index);
    const cardAnchorY = roundCoordinate(
      Math.max(pos.y + 18, Math.min(pos.y + m.cardHeight - 18, arcAnchorY)),
    );
    const markerX = pos.isLeft
      ? roundCoordinate(pos.x + CARD.width + 2 + CARD.markerGap + markerR)
      : roundCoordinate(pos.x - 2 - CARD.markerGap - markerR);
    const leaderStartX = pos.isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);

    // Build clean strictly orthogonal leader from card marker to chamber outer arc midpoint.
    const targetX = roundCoordinate(arcAnchorX);
    const targetY = roundCoordinate(arcAnchorY);
    let leaderPoints;
    if (Math.abs(cardAnchorY - targetY) <= 3) {
      leaderPoints = [
        [leaderStartX, cardAnchorY],
        [targetX, cardAnchorY],
      ];
    } else {
      const elbowX = roundCoordinate(pos.isLeft ? Math.min(targetX - 10, (leaderStartX + targetX) / 2) : Math.max(targetX + 10, (leaderStartX + targetX) / 2));
      if (Math.abs(elbowX - leaderStartX) >= 4 && Math.abs(targetX - elbowX) >= 4) {
        leaderPoints = [
          [leaderStartX, cardAnchorY],
          [elbowX, cardAnchorY],
          [elbowX, targetY],
          [targetX, targetY],
        ];
      } else {
        leaderPoints = [
          [leaderStartX, cardAnchorY],
          [targetX, cardAnchorY],
          [targetX, targetY],
        ];
      }
    }

    return {
      ...m,
      outerR,
      innerR,
      collarOuterR,
      startDeg,
      endDeg,
      midDeg,
      iconSize,
      iconCx: roundCoordinate(iconCx),
      iconCy: roundCoordinate(iconCy),
      wedgePath: wedge.d,
      rimPath: wedge.rimD,
      collarPath: collar.d,
      collarRidgePath: collar.ridgeD,
      card: {
        x: pos.x,
        y: pos.y,
        width: CARD.width,
        height: m.cardHeight,
        isLeft: pos.isLeft,
        anchorY: cardAnchorY,
        markerX,
        leaderPoints,
      },
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    coreR: SHELL.coreR,
    hubTitleBlock,
    hubDescBlock,
    noteBlock,
    noteY,
    chambers,
  };
}

export function NautilusShellWedgesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.chambers.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubContentH = layout.hubTitleBlock.height + 4 + layout.hubDescBlock.height;
  const hubTitleY = roundCoordinate(layout.cy - hubContentH / 2);
  const hubDescY = roundCoordinate(hubTitleY + layout.hubTitleBlock.height + 4);

  return (
    <g className="hub-nautilus-shell-wedges">
      <defs>
        {layout.chambers.map((ch) => {
          const color = stageColors[ch.index];
          const gradId = scopedId("nsw-ch", [ch.index, color, ch.outerR, layout.cx, layout.cy, isDark ? 1 : 0]);
          const [gx1, gy1] = pointOnCircle({ cx: layout.cx, cy: layout.cy, radius: ch.outerR, angle: ch.midDeg });
          const [gx2, gy2] = pointOnCircle({ cx: layout.cx, cy: layout.cy, radius: ch.innerR, angle: ch.midDeg });
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.16);
          const deep = mixHex(color, colors.strong, isDark ? 0.2 : 0.08);
          return (
            <linearGradient
              key={`cg-${ch.index}`}
              id={gradId}
              x1={gx1}
              y1={gy1}
              x2={gx2}
              y2={gy2}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="65%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Stepped nautilus shell chambers with darker inner collar bands and icons */}
      {layout.chambers.map((ch) => {
        const color = stageColors[ch.index];
        const gradId = scopedId("nsw-ch", [ch.index, color, ch.outerR, layout.cx, layout.cy, isDark ? 1 : 0]);
        const collarFill = mixHex(color, colors.strong, isDark ? 0.42 : 0.28);
        const rimColor = mixHex(color, "#ffffff", isDark ? 0.22 : 0.52);
        const ink = textOn(color);

        return (
          <g key={`ch-${ch.index}`} className="nautilus-chamber">
            <path d={ch.wedgePath} fill={`url(#${gradId})`} />
            <path d={ch.collarPath} fill={collarFill} />
            <path
              d={ch.collarRidgePath}
              fill="none"
              stroke={rimColor}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.35}
            />
            <path
              d={ch.rimPath}
              fill="none"
              stroke={rimColor}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.48}
            />
            <StableIcon
              icon={ch.stage.icon}
              x={roundCoordinate(ch.iconCx - ch.iconSize / 2)}
              y={roundCoordinate(ch.iconCy - ch.iconSize / 2)}
              size={ch.iconSize}
              color={ink}
            />
          </g>
        );
      })}

      {/* Layer 2: Central circular hub summary disc */}
      <g className="nautilus-hub">
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.coreR}
          fill={colors.surface}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <TextLines
          textLines={layout.hubTitleBlock}
          x={layout.cx}
          y={hubTitleY}
          anchor="middle"
          textColor={colors.strong}
        />
        <TextLines
          textLines={layout.hubDescBlock}
          x={layout.cx}
          y={hubDescY}
          anchor="middle"
          textColor={colors.muted}
        />
      </g>

      {/* Layer 3: Flanking numbered callout cards with ring markers and precision leaders */}
      {layout.chambers.map((ch) => {
        const color = stageColors[ch.index];
        const { card } = ch;
        const anchor = card.isLeft ? "end" : "start";
        const edgeTextX = card.isLeft
          ? roundCoordinate(card.x + card.width - CARD.padX)
          : roundCoordinate(card.x + CARD.padX);
        const titleY = roundCoordinate(card.y + CARD.padY);
        const descY = roundCoordinate(titleY + ch.titleBlock.height + CARD.titleGap);
        const badgeX = card.isLeft
          ? roundCoordinate(card.x + CARD.padX + 10)
          : roundCoordinate(card.x + card.width - CARD.padX - 10);

        return (
          <g key={`callout-${ch.index}`} className="nautilus-callout">
            <Connector
              route="orthogonal"
              points={card.leaderPoints}
              color={mixHex(color, colors.line, 0.4)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={card.markerX}
              y={card.anchorY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
            <Surface
              x={card.x}
              y={card.y}
              width={card.width}
              height={card.height}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <text
              x={badgeX}
              y={centeredBaseline(titleY + 1, { size: 11, lineSpacing: 14 })}
              textAnchor="middle"
              fontSize={11}
              fontWeight={FONT_WEIGHTS.bold}
              fill={accentShade(color, theme)}
              fillOpacity={0.75}
            >
              {ch.code}
            </text>
            <TextLines
              textLines={ch.titleBlock}
              x={edgeTextX}
              y={titleY}
              anchor={anchor}
              textColor={accentShade(color, theme)}
            />
            <TextLines
              textLines={ch.descBlock}
              x={edgeTextX}
              y={descY}
              anchor={anchor}
              textColor={colors.body}
            />
          </g>
        );
      })}

      {/* Schematic scale disclosure */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
