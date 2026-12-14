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
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of the continuous horizontal ribbon track and its circular tangent loop-de-loops.
const LOOP = Object.freeze({
  outerR: 64,
  bandT: 19,
  innerR: 45,
  topPad: 14,
  badgeSize: "lg",
  arrowTipLen: 12,
  shadowDepthX: 52,
  shadowRiseY: 36,
});

// Geometry of the aligned stage callout cards beneath the horizontal baseline.
const CARD = Object.freeze({
  minWidth: 184,
  maxWidth: 224,
  gap: 20,
  padX: 14,
  padY: 12,
  codeGap: 7,
  descGap: 5,
  stemGap: 20,
  markerSize: "sm",
  bottomPad: 10,
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

// Back-half rising circular annulus from 6 o'clock counter-clockwise past 12 o'clock (2° overlap prevents antialias seam).
function risingArcPath(cx, cy, rOut, rIn) {
  const topAngle = -Math.PI / 2 - 0.04;
  const txOut = roundCoordinate(cx + rOut * Math.cos(topAngle));
  const tyOut = roundCoordinate(cy + rOut * Math.sin(topAngle));
  const txIn = roundCoordinate(cx + rIn * Math.cos(topAngle));
  const tyIn = roundCoordinate(cy + rIn * Math.sin(topAngle));
  const botOutY = roundCoordinate(cy + rOut);
  const botInY = roundCoordinate(cy + rIn);
  return [
    `M${cx} ${botOutY}`,
    `A${rOut} ${rOut} 0 0 0 ${txOut} ${tyOut}`,
    `L${txIn} ${tyIn}`,
    `A${rIn} ${rIn} 0 0 1 ${cx} ${botInY}`,
    "Z",
  ].join(" ");
}

// Front-half descending circular loop (12 o'clock -> 6 o'clock) joined tangentially into the outgoing horizontal rail.
function frontLoopAndRailPath(cx, cy, rOut, rIn, railEndX, isLast) {
  const topOutY = roundCoordinate(cy - rOut);
  const topInY = roundCoordinate(cy - rIn);
  const botOutY = roundCoordinate(cy + rOut);
  const botInY = roundCoordinate(cy + rIn);
  const railMidY = roundCoordinate((botInY + botOutY) / 2);

  if (isLast) {
    const tipX = roundCoordinate(railEndX);
    const shoulderX = roundCoordinate(railEndX - LOOP.arrowTipLen);
    return [
      `M${cx} ${topOutY}`,
      `A${rOut} ${rOut} 0 0 0 ${cx} ${botOutY}`,
      `L${shoulderX} ${botOutY}`,
      `L${tipX} ${railMidY}`,
      `L${shoulderX} ${botInY}`,
      `L${cx} ${botInY}`,
      `A${rIn} ${rIn} 0 0 1 ${cx} ${topInY}`,
      "Z",
    ].join(" ");
  }

  return [
    `M${cx} ${topOutY}`,
    `A${rOut} ${rOut} 0 0 0 ${cx} ${botOutY}`,
    `L${roundCoordinate(railEndX)} ${botOutY}`,
    `L${roundCoordinate(railEndX)} ${botInY}`,
    `L${cx} ${botInY}`,
    `A${rIn} ${rIn} 0 0 1 ${cx} ${topInY}`,
    "Z",
  ].join(" ");
}

export function layoutRibbonLoopTrack({ steps }, measureText) {
  const count = steps.length;
  const badgeSizePx = badgeDimensions(LOOP.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Choose a uniform compact card width scaled gracefully to step count (3–5) and measured content.
  const targetMaxW = count >= 5 ? 186 : count === 4 ? 204 : 224;
  const preMeasured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const labelNaturalW = measureText(step.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW;
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, targetMaxW - CARD.padX * 2));
    return { index, code, step, codeBlock, idealCardW };
  });

  const requiredTextWidth = Math.max(...preMeasured.map(({ step, codeBlock }) => Math.max(
    wordFitWidth(step.label, TYPE_SCALE.title, { maxWidth: 0, wordCap: Infinity, measureText }) + codeBlock.width + CARD.codeGap,
    wordFitWidth(step.description, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((item) => item.idealCardW))), requiredTextWidth + CARD.padX * 2));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(70, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.step.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.step.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, cardHeight };
  });

  const uniformCardH = Math.max(...measured.map((item) => item.cardHeight));

  // 2. Horizontal coordinates: cards define the pitch; each circular loop centers directly above its card.
  const pitch = cardWidth + CARD.gap;
  const totalWidth = Math.ceil(count * cardWidth + (count - 1) * CARD.gap);
  const cy = roundCoordinate(LOOP.topPad + LOOP.outerR);
  const railBot = roundCoordinate(cy + LOOP.outerR);
  const railTop = roundCoordinate(railBot - LOOP.bandT);
  const cardY = roundCoordinate(railBot + CARD.stemGap);
  const stemStartY = roundCoordinate(railBot + markerR);

  const items = measured.map((item, index) => {
    const cardX = roundCoordinate(index * pitch);
    const cx = roundCoordinate(cardX + cardWidth / 2);
    const incomingStartX = index === 0 ? 0 : roundCoordinate(cx - pitch);
    const outgoingEndX = index === count - 1 ? totalWidth : roundCoordinate(cx + pitch);
    return {
      ...item,
      cx,
      cy,
      cardX,
      cardY,
      cardWidth,
      cardHeight: uniformCardH,
      badgeX: roundCoordinate(cx - badgeSizePx / 2),
      badgeY: roundCoordinate(cy - badgeSizePx / 2),
      incomingStartX,
      outgoingEndX,
      markerY: railBot,
      stemStartY,
    };
  });

  const totalHeight = Math.ceil(cardY + uniformCardH + CARD.bottomPad);

  return {
    items,
    railTop,
    railBot,
    width: totalWidth,
    height: totalHeight,
  };
}

function RibbonLoopStage({ item, nextColor, color, isFirst, isLast, railTop, railBot, theme }) {
  const { cx, cy, badgeX, badgeY, incomingStartX, outgoingEndX, step, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Smooth directional shading along the curved ring and seamless color bridge to the next stage.
  const loopLit = mixHex(color, lightMix, dark ? 0.14 : 0.14);
  const loopDeep = mixHex(color, shadeMix, dark ? 0.22 : 0.16);
  const nextRailColor = nextColor ?? color;

  const backArcD = risingArcPath(cx, cy, LOOP.outerR, LOOP.innerR);
  const frontD = frontLoopAndRailPath(cx, cy, LOOP.outerR, LOOP.innerR, outgoingEndX, isLast);

  const backGradId = scopedId("loop-back", [code, loopLit, loopDeep]);
  const frontGradId = scopedId("loop-front", [code, color, nextRailColor]);
  const railShadowGradId = scopedId("loop-rail-shadow", [code, cx]);
  const riseShadowGradId = scopedId("loop-rise-shadow", [code, cx]);
  const backClipId = scopedId("loop-back-clip", [code, cx, cy]);

  // Top specular highlight arc along the upper crest of the circular ribbon loop.
  const sheenR = LOOP.outerR - 1.5;
  const sheenStartX = roundCoordinate(cx - sheenR * Math.cos(Math.PI / 6));
  const sheenStartY = roundCoordinate(cy - sheenR * Math.sin(Math.PI / 6));
  const sheenEndX = roundCoordinate(cx + sheenR * Math.cos(Math.PI / 6));
  const sheenEndY = sheenStartY;
  const sheenArcD = `M${sheenStartX} ${sheenStartY}A${sheenR} ${sheenR} 0 0 1 ${sheenEndX} ${sheenEndY}`;

  // Incoming rail left of Stage 01 only (for Stage 02..N, the previous stage's outgoing rail already supplies the bridge).
  const entryRectW = isFirst ? cx : 0;

  return (
    <g className={`ribbon-loop-stage ribbon-loop-stage-${code}`}>
      <defs>
        <linearGradient id={backGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} />
          <stop offset="68%" stopColor={color} />
          <stop offset="100%" stopColor={loopDeep} />
        </linearGradient>
        <linearGradient id={frontGradId} gradientUnits="userSpaceOnUse" x1={roundCoordinate(cx)} y1={cy} x2={roundCoordinate(outgoingEndX - (isLast ? 0 : LOOP.outerR))} y2={cy}>
          <stop offset="0%" stopColor={color} />
          <stop offset="28%" stopColor={color} />
          <stop offset="100%" stopColor={nextRailColor} />
        </linearGradient>
        <linearGradient id={railShadowGradId} gradientUnits="userSpaceOnUse" x1={roundCoordinate(cx - LOOP.shadowDepthX)} y1={railTop} x2={cx} y2={railTop}>
          <stop offset="0%" stopColor={theme.colors.strong} stopOpacity="0" />
          <stop offset="100%" stopColor={theme.colors.strong} stopOpacity={dark ? 0.36 : 0.28} />
        </linearGradient>
        <linearGradient id={riseShadowGradId} gradientUnits="userSpaceOnUse" x1={cx} y1={railTop} x2={cx} y2={roundCoordinate(railTop - LOOP.shadowRiseY)}>
          <stop offset="0%" stopColor={theme.colors.strong} stopOpacity={dark ? 0.36 : 0.28} />
          <stop offset="100%" stopColor={theme.colors.strong} stopOpacity="0" />
        </linearGradient>
        <clipPath id={backClipId}>
          <path d={backArcD} />
        </clipPath>
      </defs>

      {/* Clean recessed white circular core behind the ring */}
      <circle
        cx={cx}
        cy={cy}
        r={LOOP.innerR}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Entry rail segment leading into Stage 01 from the left edge */}
      {isFirst ? (
        <rect
          x={0}
          y={railTop}
          width={entryRectW}
          height={LOOP.bandT}
          rx={3}
          ry={3}
          fill={color}
        />
      ) : null}

      {/* Back-half rising circular ribbon (6 o'clock -> 12 o'clock) */}
      <path d={backArcD} fill={`url(#${backGradId})`} />

      {/* Crossing shadow 1: front descending loop casts depth onto the incoming horizontal rail */}
      <rect
        x={roundCoordinate(Math.max(incomingStartX, cx - LOOP.shadowDepthX))}
        y={railTop}
        width={roundCoordinate(Math.min(cx, LOOP.shadowDepthX))}
        height={LOOP.bandT}
        fill={`url(#${railShadowGradId})`}
      />

      {/* Crossing shadow 2: front outgoing horizontal rail casts depth onto the rising back arc */}
      <g clipPath={`url(#${backClipId})`}>
        <rect
          x={cx}
          y={roundCoordinate(railTop - LOOP.shadowRiseY)}
          width={LOOP.outerR + 2}
          height={LOOP.shadowRiseY + LOOP.bandT}
          fill={`url(#${riseShadowGradId})`}
        />
      </g>

      {/* Front-half descending loop (12 o'clock -> 6 o'clock) curving tangentially into the outgoing horizontal rail */}
      <path d={frontD} fill={`url(#${frontGradId})`} />

      {/* Crisp subtle specular crest highlight along the top of the loop */}
      <path
        d={sheenArcD}
        fill="none"
        stroke={lightMix}
        strokeOpacity={dark ? 0.16 : 0.42}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeLinecap="round"
      />

      {/* Centered circular icon badge inside the clean white loop core */}
      <Badge
        icon={step.icon}
        x={badgeX}
        y={badgeY}
        size={LOOP.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell={false}
        borderStyle="none"
      />
    </g>
  );
}

function LoopStageCard({ item, color, theme }) {
  const { cx, cardX, cardY, cardWidth, cardHeight, markerY, stemStartY, codeBlock, labelBlock, descBlock, code } = item;
  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + labelBlock.height + CARD.descGap);

  return (
    <g className={`ribbon-loop-card ribbon-loop-card-${code}`}>
      <Connector
        x1={cx}
        y1={stemStartY}
        x2={cx}
        y2={cardY}
        lineWidth={LINE_WIDTHS.light}
      />

      <Marker
        x={cx}
        y={markerY}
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

export function RibbonLoopTrackBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stageColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.36, deepest: 0, theme });

  return (
    <g className="process-ribbon-loop-track">
      <g className="ribbon-loop-track-band">
        {layout.items.map((item, index) => (
          <RibbonLoopStage
            key={item.code}
            item={item}
            color={stageColors[index]}
            nextColor={index < layout.items.length - 1 ? stageColors[index + 1] : null}
            isFirst={index === 0}
            isLast={index === layout.items.length - 1}
            railTop={layout.railTop}
            railBot={layout.railBot}
            theme={theme}
          />
        ))}
      </g>
      <g className="ribbon-loop-stage-cards">
        {layout.items.map((item, index) => (
          <LoopStageCard
            key={item.code}
            item={item}
            color={stageColors[index]}
            theme={theme}
          />
        ))}
      </g>
    </g>
  );
}
