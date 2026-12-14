import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of each double-looped clover ribbon unit on an exact orthogonal diagonal grid.
const CLOVER = Object.freeze({
  loopR: 31,
  bandW: 14,
  armSpanY: 56,
  armExt: 36,
  armGap: 7,
  outerExt: 44,
  badgeSize: "md",
  padY: 16,
  shadowDy: 4,
});

// Geometry of the flanking left/right callout cards and their non-crossing horizontal leaders.
const CARD = Object.freeze({
  minWidth: 224,
  maxWidth: 256,
  padX: 15,
  padY: 11,
  codeGap: 7,
  descGap: 5,
  rowGap: 16,
  connectorGap: 34,
  elbowBend: 14,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const LOOP_NUM_STYLE = Object.freeze({
  size: 16,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 20,
});

export function layoutSteppedCloverLoops({ stages }, measureText) {
  const count = stages.length;
  const badgeSizePx = badgeDimensions(CLOVER.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  const R = CLOVER.loopR;
  const halfW = CLOVER.bandW / 2;
  const halfS = CLOVER.armSpanY / 2;
  const stepX = CLOVER.armExt * 2 + CLOVER.armGap;
  const stepY = CLOVER.armSpanY;

  // 1. Measure callout typography to compute one uniform card width.
  const leftCount = Math.floor(count / 2);
  const preMeasured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index < leftCount ? "left" : "right";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const loopNumBlock = measureLines([code], { style: LOOP_NUM_STYLE, measureText });
    const labelNaturalW = measureText(stage.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW;
    const descNaturalW = measureText(stage.description, TYPE_SCALE.small);
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, Math.min(descNaturalW, CARD.maxWidth - CARD.padX * 2)));
    return { index, code, side, stage, codeBlock, loopNumBlock, idealCardW };
  });

  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((item) => item.idealCardW))));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(80, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.stage.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.stage.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, cardHeight };
  });

  // 2. Compute exact horizontal and vertical bounds of the N-unit diagonal clover chain.
  //    Unit 0 is bottom-left; Unit (count-1) is top-right.
  const leftReach = Math.max(2 * R + halfW, CLOVER.outerExt + halfW);
  const rightReach = Math.max(2 * R + halfW, CLOVER.outerExt + halfW);
  const topReach = halfS + 2 * R + halfW;
  const botReach = halfS + 2 * R + halfW;

  const chainWidth = (count - 1) * stepX + leftReach + rightReach;
  const chainHeight = (count - 1) * stepY + topReach + botReach;

  const leftCardX = 0;
  const chainLeft = roundCoordinate(cardWidth + CARD.connectorGap);
  const firstCx = roundCoordinate(chainLeft + leftReach);
  const lastCy = roundCoordinate(CLOVER.padY + topReach);
  const firstCy = roundCoordinate(lastCy + (count - 1) * stepY);
  const rightCardX = roundCoordinate(chainLeft + chainWidth + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  // 3. Place each clover unit and compute its loop centers, arm ends, and outer leader anchor.
  const items = measured.map((item, index) => {
    const isFirst = index === 0;
    const isLast = index === count - 1;
    const cx = roundCoordinate(firstCx + index * stepX);
    const cy = roundCoordinate(firstCy - index * stepY);

    const upperArmY = roundCoordinate(cy - halfS);
    const lowerArmY = roundCoordinate(cy + halfS);
    const topLoopCx = roundCoordinate(cx - R);
    const topLoopCy = roundCoordinate(upperArmY - R);
    const botLoopCx = roundCoordinate(cx + R);
    const botLoopCy = roundCoordinate(lowerArmY + R);

    const upperArmEndX = roundCoordinate(cx + (isLast ? CLOVER.outerExt : CLOVER.armExt));
    const lowerArmEndX = roundCoordinate(cx - (isFirst ? CLOVER.outerExt : CLOVER.armExt));

    // Anchor on the outer side of the unit facing its callout card:
    // First stage (01) anchors on its lower-left free arm tip; other left items on their upper-left loop rim;
    // Last stage (N) anchors on its upper-right free arm tip; other right items on their lower-right loop rim.
    let anchorX;
    let anchorY;
    if (isFirst) {
      anchorX = roundCoordinate(lowerArmEndX - halfW);
      anchorY = lowerArmY;
    } else if (item.side === "left") {
      anchorX = roundCoordinate(topLoopCx - R - halfW);
      anchorY = topLoopCy;
    } else if (isLast) {
      anchorX = roundCoordinate(upperArmEndX + halfW);
      anchorY = upperArmY;
    } else {
      anchorX = roundCoordinate(botLoopCx + R + halfW);
      anchorY = botLoopCy;
    }
    const connectorTargetX = roundCoordinate(item.side === "left" ? anchorX - markerR : anchorX + markerR);

    return {
      ...item,
      isFirst,
      isLast,
      cx,
      cy,
      upperArmY,
      lowerArmY,
      topLoopCx,
      topLoopCy,
      botLoopCx,
      botLoopCy,
      upperArmEndX,
      lowerArmEndX,
      badgeX: roundCoordinate(topLoopCx - badgeSizePx / 2),
      badgeY: roundCoordinate(topLoopCy - badgeSizePx / 2),
      anchorX,
      anchorY,
      connectorTargetX,
      cardX: item.side === "left" ? leftCardX : rightCardX,
      cardWidth,
    };
  });

  // 4. Place cards in each column from top (highest index on that side) down to bottom, preventing any overlap.
  for (const side of ["left", "right"]) {
    const colItems = items.filter((item) => item.side === side).sort((a, b) => a.anchorY - b.anchorY);
    let minNextY = CLOVER.padY;
    for (const item of colItems) {
      const idealY = roundCoordinate(item.anchorY - item.cardHeight / 2);
      item.cardY = roundCoordinate(Math.max(minNextY, idealY));
      item.cardMidY = roundCoordinate(item.cardY + item.cardHeight / 2);
      minNextY = roundCoordinate(item.cardY + item.cardHeight + CARD.rowGap);
    }
  }

  const chainBottom = CLOVER.padY + chainHeight + CLOVER.shadowDy;
  const maxCardBottom = Math.max(...items.map((item) => item.cardY + item.cardHeight));
  const totalHeight = Math.ceil(Math.max(chainBottom, maxCardBottom) + CLOVER.padY);

  return {
    items,
    width: totalWidth,
    height: totalHeight,
  };
}

function CloverRibbonUnit({ item, color, theme }) {
  const {
    cx, upperArmY, lowerArmY, topLoopCx, topLoopCy, botLoopCx, botLoopCy,
    upperArmEndX, lowerArmEndX, badgeX, badgeY, loopNumBlock, stage, code, isFirst, isLast,
  } = item;

  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  const R = CLOVER.loopR;
  const W = CLOVER.bandW;
  const halfW = W / 2;

  const litTone = mixHex(color, lightMix, dark ? 0.14 : 0.14);
  const deepTone = mixHex(color, shadeMix, dark ? 0.22 : 0.16);
  const gradId = scopedId("clover-grad", [code, litTone, deepTone]);

  // Sub-paths for two-pass over/under crossing depth:
  // Path A (lower crossing horizontal arm + lower-right 270° loop back to vertical spine):
  //   Starts at lowerArmEndX -> goes right across spine to (cx + R, lowerArmY) -> sweeps 270° clockwise around botLoop -> ends at (cx, botLoopCy)
  const lowerLoopPath = [
    `M${lowerArmEndX} ${lowerArmY}`,
    `L${botLoopCx} ${lowerArmY}`,
    `A${R} ${R} 0 1 1 ${cx} ${botLoopCy}`,
  ].join(" ");

  // Path B (vertical spine from topLoopCy down through both crossings to botLoopCy):
  const spinePath = `M${cx} ${topLoopCy}L${cx} ${botLoopCy}`;

  // Path C (upper-left 270° loop + upper horizontal arm sweeping OVER the vertical spine):
  //   Starts at (cx, topLoopCy) -> sweeps 270° counter-clockwise around topLoop -> (topLoopCx, upperArmY) -> straight right to upperArmEndX
  const upperLoopPath = [
    `M${cx} ${topLoopCy}`,
    `A${R} ${R} 0 1 0 ${topLoopCx} ${upperArmY}`,
    `L${upperArmEndX} ${upperArmY}`,
  ].join(" ");

  const innerCoreR = roundCoordinate(R - halfW);

  return (
    <g className={`stepped-clover-unit stepped-clover-unit-${code}`}>
      <defs>
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1={roundCoordinate(topLoopCx - R)}
          y1={roundCoordinate(topLoopCy - R)}
          x2={roundCoordinate(botLoopCx + R)}
          y2={roundCoordinate(botLoopCy + R)}
        >
          <stop offset="0%" stopColor={litTone} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={deepTone} />
        </linearGradient>
      </defs>

      {/* Soft grounded drop shadow under the full clover unit */}
      {!dark ? (
        <g
          transform={`translate(0 ${CLOVER.shadowDy})`}
          fill="none"
          stroke={theme.colors.strong}
          strokeOpacity={0.07}
          strokeWidth={W}
          strokeLinejoin="round"
        >
          <path d={lowerLoopPath} strokeLinecap={isFirst ? "round" : "butt"} />
          <path d={spinePath} strokeLinecap="butt" />
          <path d={upperLoopPath} strokeLinecap={isLast ? "round" : "butt"} />
        </g>
      ) : null}

      {/* Clean recessed circular cores inside both loops */}
      <circle cx={topLoopCx} cy={topLoopCy} r={innerCoreR} fill={theme.colors.surface} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
      <circle cx={botLoopCx} cy={botLoopCy} r={innerCoreR} fill={theme.colors.surface} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Pass 1: Lower-right loop & lower horizontal arm (passes UNDER the vertical spine) */}
      <path
        d={lowerLoopPath}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={W}
        strokeLinecap={isFirst ? "round" : "butt"}
        strokeLinejoin="round"
      />

      {/* Crossing shadow at lower intersection: vertical spine casts subtle depth onto lower horizontal arm */}
      {!dark ? (
        <rect
          x={roundCoordinate(cx - halfW - 5)}
          y={roundCoordinate(lowerArmY - halfW)}
          width={W + 10}
          height={W}
          fill={theme.colors.strong}
          fillOpacity={0.14}
        />
      ) : null}

      {/* Pass 2: Vertical spine (passes OVER lower horizontal arm, UNDER upper horizontal arm) */}
      <path
        d={spinePath}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={W}
        strokeLinecap="butt"
      />

      {/* Crossing shadow at upper intersection: upper horizontal arm casts subtle depth onto vertical spine */}
      {!dark ? (
        <rect
          x={roundCoordinate(cx - halfW)}
          y={roundCoordinate(upperArmY - halfW - 5)}
          width={W}
          height={W + 10}
          fill={theme.colors.strong}
          fillOpacity={0.14}
        />
      ) : null}

      {/* Pass 3: Upper-left loop & upper horizontal arm (sweeps OVER the vertical spine) */}
      <path
        d={upperLoopPath}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={W}
        strokeLinecap={isLast ? "round" : "butt"}
        strokeLinejoin="round"
      />

      {/* Subtle specular sheen along the upper crest of the top loop */}
      {!dark ? (
        <path
          d={`M${roundCoordinate(topLoopCx - R * 0.7)} ${roundCoordinate(topLoopCy - R * 0.7)}A${R} ${R} 0 0 1 ${roundCoordinate(topLoopCx + R * 0.7)} ${roundCoordinate(topLoopCy - R * 0.7)}`}
          fill="none"
          stroke={lightMix}
          strokeOpacity={0.35}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ) : null}

      {/* Upper-left loop: crisp circular stage icon badge */}
      <Badge
        icon={stage.icon}
        x={badgeX}
        y={badgeY}
        size={CLOVER.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell={false}
        borderStyle="none"
      />

      {/* Lower-right loop: bold step index numeral */}
      <text
        className="stepped-clover-loop-index"
        x={botLoopCx}
        y={centeredBaseline(botLoopCy - loopNumBlock.style.lineSpacing / 2, loopNumBlock.style)}
        textAnchor="middle"
        fontSize={loopNumBlock.style.size}
        fontWeight={loopNumBlock.style.weight}
        fill={accentShade(color, theme)}
      >
        {code}
      </text>
    </g>
  );
}

function CloverCalloutCard({ item, color, theme }) {
  const { side, cardX, cardY, cardWidth, cardHeight, cardMidY, anchorX, anchorY, connectorTargetX, codeBlock, labelBlock, descBlock, code } = item;
  const left = side === "left";
  const cardEdgeX = left ? roundCoordinate(cardX + cardWidth) : cardX;

  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + labelBlock.height + CARD.descGap);

  const straight = Math.abs(cardMidY - anchorY) < 1;
  const elbowX = left
    ? roundCoordinate(cardEdgeX + CARD.elbowBend)
    : roundCoordinate(cardEdgeX - CARD.elbowBend);

  return (
    <g className={`stepped-clover-callout stepped-clover-callout-${code}`}>
      {straight ? (
        <Connector
          x1={cardEdgeX}
          y1={anchorY}
          x2={connectorTargetX}
          y2={anchorY}
          lineWidth={LINE_WIDTHS.light}
        />
      ) : (
        <Connector
          points={[
            [cardEdgeX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, anchorY],
            [connectorTargetX, anchorY],
          ]}
          route="orthogonal"
          lineWidth={LINE_WIDTHS.light}
        />
      )}

      <Marker
        x={anchorX}
        y={anchorY}
        size={CARD.markerSize}
        kind="ring"
        color={color}
        backdrop={theme.colors.surface}
      />

      <Surface x={cardX} y={cardY} width={cardWidth} height={cardHeight} />

      <TextLines
        textLines={codeBlock}
        x={contentX}
        y={roundCoordinate(headerTopY + (labelBlock.style.lineSpacing - codeBlock.style.lineSpacing) / 2)}
        color={accentShade(color, theme)}
      />

      <TextLines
        textLines={labelBlock}
        x={labelX}
        y={headerTopY}
        color={theme.colors.strong}
      />

      <TextLines
        textLines={descBlock}
        x={contentX}
        y={descY}
        color={theme.colors.muted}
      />
    </g>
  );
}

export function SteppedCloverLoopsBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stageColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.36, deepest: 0, theme });

  return (
    <g className="process-stepped-clover-loops">
      <g className="stepped-clover-chain">
        {layout.items.map((item, index) => (
          <CloverRibbonUnit key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>
      <g className="stepped-clover-callouts">
        {layout.items.map((item, index) => (
          <CloverCalloutCard key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
