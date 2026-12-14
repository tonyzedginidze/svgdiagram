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

// Geometry of each eccentric crescent-lune stage and its tangent sinusoidal wave pitch.
const WAVE = Object.freeze({
  outerR: 92,
  innerR: 60,
  hornR: 65,
  hornShelfInset: 7,
  badgeSize: "md",
  padX: 12,
  padY: 12,
  shadowDy: 4,
});

// Geometry of the alternating top/bottom callout cards and their straight vertical cusp stems.
const CARD = Object.freeze({
  minWidth: 212,
  maxWidth: 244,
  padX: 15,
  padY: 11,
  codeGap: 7,
  descGap: 4,
  waveGap: 18,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const MEDALLION_NUM_STYLE = Object.freeze({
  size: 28,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 32,
});

// Exact closed crescent-lune path: outer semicircle + 270° inner cutout circle + tapered outer cusp horn + flat shelf.
// dir = +1 curves downward (lower crescent, top cusp); dir = -1 curves upward (upper crescent, bottom cusp).
function crescentLunePath(cx, midY, dir) {
  const R = WAVE.outerR;
  const rIn = WAVE.innerR;
  const rHorn = WAVE.hornR;
  const innerCx = roundCoordinate(cx + R - rIn);
  const leftX = roundCoordinate(cx - R);
  const rightX = roundCoordinate(cx + R);
  const cuspY = roundCoordinate(midY - dir * rIn);
  const shelfInnerX = roundCoordinate(innerCx - rIn - WAVE.hornShelfInset);

  const outerSweep = dir === 1 ? 0 : 1;
  const innerSweep = dir === 1 ? 1 : 0;
  const hornSweep = dir === 1 ? 0 : 1;

  return [
    `M${leftX} ${midY}`,
    `A${R} ${R} 0 0 ${outerSweep} ${rightX} ${midY}`,
    `A${rIn} ${rIn} 0 1 ${innerSweep} ${innerCx} ${cuspY}`,
    `A${rHorn} ${rHorn} 0 0 ${hornSweep} ${shelfInnerX} ${midY}`,
    `L${leftX} ${midY}`,
    "Z",
  ].join(" ");
}

// Subtle specular outer rim highlight along the lower or upper crest of the crescent.
function crescentSheenPath(cx, midY, dir) {
  const r = WAVE.outerR - 2;
  const startX = roundCoordinate(cx - r * Math.cos(Math.PI / 5));
  const endX = roundCoordinate(cx + r * Math.cos(Math.PI / 5));
  const y = roundCoordinate(midY + dir * r * Math.sin(Math.PI / 5));
  const sweep = dir === 1 ? 0 : 1;
  return `M${startX} ${y}A${r} ${r} 0 0 ${sweep} ${endX} ${y}`;
}

export function layoutAlternatingCrescentWave({ steps }, measureText) {
  const count = steps.length;
  const badgeDim = badgeDimensions(WAVE.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Measure callout typography to establish one uniform card width and height.
  const preMeasured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const dir = index % 2 === 0 ? 1 : -1;
    const cardSide = dir === 1 ? "top" : "bottom";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const numBlock = measureLines([code], { style: MEDALLION_NUM_STYLE, measureText });
    const labelW = measureText(step.label, TYPE_SCALE.title);
    const headerW = codeBlock.width + CARD.codeGap + labelW;
    const descW = measureText(step.description, TYPE_SCALE.small);
    const idealW = Math.ceil(CARD.padX * 2 + Math.max(headerW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    return { index, code, dir, cardSide, step, codeBlock, numBlock, idealW };
  });

  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((i) => i.idealW))));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(76, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.step.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.step.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, cardHeight };
  });

  const topCardH = Math.max(0, ...measured.filter((i) => i.cardSide === "top").map((i) => i.cardHeight));
  const botCardH = Math.max(0, ...measured.filter((i) => i.cardSide === "bottom").map((i) => i.cardHeight));

  // 2. Vertical axis: top cards | clearance | wave midline ± outerR | clearance | bottom cards.
  const topCardY = WAVE.padY;
  const midY = roundCoordinate(topCardY + topCardH + CARD.waveGap + WAVE.outerR);
  const botCardY = roundCoordinate(midY + WAVE.outerR + CARD.waveGap);
  const totalHeight = Math.ceil(botCardY + botCardH + WAVE.padY);

  // 3. Horizontal placement: tangent semicircles spaced by 2 * outerR, cards centered cleanly on each medallion cusp.
  const pitch = WAVE.outerR * 2;
  const firstCx = roundCoordinate(WAVE.padX + WAVE.outerR);

  const rawItems = measured.map((item, index) => {
    const cx = roundCoordinate(firstCx + index * pitch);
    const innerCx = roundCoordinate(cx + WAVE.outerR - WAVE.innerR);
    const cuspY = roundCoordinate(midY - item.dir * WAVE.innerR);

    // Icon badge centered cleanly inside the broad curved belly of the crescent.
    const badgeCx = roundCoordinate(cx - WAVE.outerR * 0.54);
    const badgeCy = roundCoordinate(midY + item.dir * WAVE.outerR * 0.42);

    const cardX = roundCoordinate(innerCx - cardWidth / 2);
    const cardY = item.cardSide === "top" ? roundCoordinate(midY - WAVE.outerR - CARD.waveGap - item.cardHeight) : botCardY;
    const cardEdgeY = item.cardSide === "top" ? roundCoordinate(cardY + item.cardHeight) : cardY;
    const stemEndY = roundCoordinate(item.cardSide === "top" ? cuspY - markerR : cuspY + markerR);

    return {
      ...item,
      cx,
      innerCx,
      midY,
      cuspY,
      badgeX: roundCoordinate(badgeCx - badgeDim / 2),
      badgeY: roundCoordinate(badgeCy - badgeDim / 2),
      cardX,
      cardY,
      cardWidth,
      cardEdgeY,
      stemEndY,
    };
  });

  // Ensure positive left margin if card 0 extends left of wave left edge (shift everything right if needed).
  const minX = Math.min(WAVE.padX, ...rawItems.map((i) => i.cardX));
  const shiftX = minX < 0 ? Math.ceil(-minX) : 0;
  const items = shiftX
    ? rawItems.map((i) => ({
        ...i,
        cx: roundCoordinate(i.cx + shiftX),
        innerCx: roundCoordinate(i.innerCx + shiftX),
        badgeX: roundCoordinate(i.badgeX + shiftX),
        cardX: roundCoordinate(i.cardX + shiftX),
      }))
    : rawItems;

  const waveRight = items.at(-1).cx + WAVE.outerR + WAVE.padX;
  const maxCardRight = Math.max(...items.map((i) => i.cardX + i.cardWidth));
  const totalWidth = Math.ceil(Math.max(waveRight, maxCardRight));

  return {
    items,
    width: totalWidth,
    height: totalHeight,
  };
}

function CrescentStage({ item, color, theme }) {
  const { cx, innerCx, midY, dir, badgeX, badgeY, numBlock, step, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  const litTone = mixHex(color, lightMix, dark ? 0.14 : 0.18);
  const deepTone = mixHex(color, shadeMix, dark ? 0.24 : 0.16);
  const gradId = scopedId("crescent-grad", [code, litTone, deepTone]);

  const luneD = crescentLunePath(cx, midY, dir);
  const sheenD = crescentSheenPath(cx, midY, dir);

  return (
    <g className={`crescent-wave-stage crescent-wave-stage-${code}`}>
      <defs>
        <linearGradient id={gradId} x1="0%" y1={dir === 1 ? "0%" : "100%"} x2="100%" y2={dir === 1 ? "100%" : "0%"}>
          <stop offset="0%" stopColor={litTone} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={deepTone} />
        </linearGradient>
      </defs>

      {/* Soft grounded shadow under the crescent lune */}
      {!dark ? (
        <path
          d={luneD}
          transform={`translate(0 ${WAVE.shadowDy})`}
          fill={theme.colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Eccentric circular white medallion holding the bold step index */}
      <circle
        cx={innerCx}
        cy={midY}
        r={WAVE.innerR - 0.5}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Sculpted crescent lune wrapping the eccentric medallion */}
      <path d={luneD} fill={`url(#${gradId})`} />

      {/* Subtle specular highlight along the outer crest */}
      {!dark ? (
        <path
          d={sheenD}
          fill="none"
          stroke={lightMix}
          strokeOpacity={0.40}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ) : null}

      {/* Bold step index centered inside the eccentric medallion */}
      <text
        className="crescent-wave-index"
        x={innerCx}
        y={centeredBaseline(midY - numBlock.style.lineSpacing / 2, numBlock.style)}
        textAnchor="middle"
        fontSize={numBlock.style.size}
        fontWeight={numBlock.style.weight}
        fill={accentShade(color, theme)}
      >
        {code}
      </text>

      {/* Circular icon badge centered in the broad curved belly of the crescent */}
      <Badge
        icon={step.icon}
        x={badgeX}
        y={badgeY}
        size={WAVE.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell
        borderStyle="none"
      />
    </g>
  );
}

function CrescentCalloutCard({ item, color, theme }) {
  const { innerCx, cuspY, cardX, cardY, cardWidth, cardHeight, cardEdgeY, stemEndY, codeBlock, labelBlock, descBlock, code } = item;
  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + labelBlock.height + CARD.descGap);

  return (
    <g className={`crescent-wave-callout crescent-wave-callout-${code}`}>
      <Connector
        x1={innerCx}
        y1={cardEdgeY}
        x2={innerCx}
        y2={stemEndY}
        lineWidth={LINE_WIDTHS.light}
      />

      <Marker
        x={innerCx}
        y={cuspY}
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
        textColor={accentShade(color, theme)}
      />

      <TextLines
        textLines={labelBlock}
        x={labelX}
        y={headerTopY}
        textColor={theme.colors.strong}
      />

      <TextLines
        textLines={descBlock}
        x={contentX}
        y={descY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}

export function AlternatingCrescentWaveBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stepColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.36, deepest: 0, theme });

  return (
    <g className="process-alternating-crescent-wave">
      <g className="crescent-wave-stages">
        {layout.items.map((item, index) => (
          <CrescentStage key={item.code} item={item} color={stepColors[index]} theme={theme} />
        ))}
      </g>
      <g className="crescent-wave-callouts">
        {layout.items.map((item, index) => (
          <CrescentCalloutCard key={item.code} item={item} color={stepColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
