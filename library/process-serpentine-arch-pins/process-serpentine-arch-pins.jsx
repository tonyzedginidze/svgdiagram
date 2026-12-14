import React from "react";
import {
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  itemColors,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of the continuous sinusoidal serpentine arches (pitch = outerR + innerR ensures exact edge-to-edge continuity).
const ARCH = Object.freeze({
  outerR: 94,
  innerR: 42,
  capR: 34,
  stemHalfW: 4,
  neckDrop: 18,
  iconSize: 20,
  padX: 12,
  padY: 12,
  seamGap: 1.5,
});

// Geometry of the staggered description cards (near the arches) and pin title chips (at the outer pin tips).
const CARD = Object.freeze({
  descWidth: 184,
  descPadX: 12,
  descPadY: 9,
  descArchGap: 14,
  titlePadX: 12,
  titlePadY: 7,
  titleCodeGap: 6,
  tierGap: 14,
  pinTipGap: 8,
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

// Semicircular annular arch band around (cx, midY); dir = -1 curves UP, dir = +1 curves DOWN.
function semiArchPath(cx, midY, rOut, rIn, dir) {
  const yBase = roundCoordinate(midY + dir * ARCH.seamGap);
  const leftOut = roundCoordinate(cx - rOut);
  const rightOut = roundCoordinate(cx + rOut);
  const leftIn = roundCoordinate(cx - rIn);
  const rightIn = roundCoordinate(cx + rIn);
  const outerSweep = dir === -1 ? 1 : 0;
  const innerSweep = dir === -1 ? 0 : 1;

  return [
    `M${leftOut} ${yBase}`,
    `A${rOut} ${rOut} 0 0 ${outerSweep} ${rightOut} ${yBase}`,
    `L${rightIn} ${yBase}`,
    `A${rIn} ${rIn} 0 0 ${innerSweep} ${leftIn} ${yBase}`,
    "Z",
  ].join(" ");
}

// Sculpted semicircular icon cap transitioning smoothly via concave fillets into a vertical rounded pin stem.
// archDir = -1 (dome UP, pin shoots DOWN); archDir = +1 (dome DOWN, pin shoots UP).
function iconCapPinPath(cx, midY, archDir, pinEndY) {
  const r = ARCH.capR;
  const sw = ARCH.stemHalfW;
  const pinDir = -archDir;
  const yBase = roundCoordinate(midY + archDir * ARCH.seamGap);
  const neckY = roundCoordinate(yBase + pinDir * ARCH.neckDrop);
  const tipArcY = roundCoordinate(pinEndY - pinDir * sw);
  const leftCap = roundCoordinate(cx - r);
  const rightCap = roundCoordinate(cx + r);
  const domeSweep = archDir === -1 ? 1 : 0;
  const tipSweep = pinDir === 1 ? 1 : 0;

  return [
    `M${leftCap} ${yBase}`,
    `A${r} ${r} 0 0 ${domeSweep} ${rightCap} ${yBase}`,
    `Q${roundCoordinate(cx + sw + 3)} ${yBase} ${roundCoordinate(cx + sw)} ${neckY}`,
    `L${roundCoordinate(cx + sw)} ${tipArcY}`,
    `A${sw} ${sw} 0 0 ${tipSweep} ${roundCoordinate(cx - sw)} ${tipArcY}`,
    `L${roundCoordinate(cx - sw)} ${neckY}`,
    `Q${roundCoordinate(cx - sw - 3)} ${yBase} ${leftCap} ${yBase}`,
    "Z",
  ].join(" ");
}

// Subtle specular crest highlight along the outer rim of an active colored arch.
function archSheenPath(cx, midY, dir) {
  const r = ARCH.outerR - 2;
  const sx = roundCoordinate(cx - r * Math.cos(Math.PI / 5));
  const ex = roundCoordinate(cx + r * Math.cos(Math.PI / 5));
  const y = roundCoordinate(midY + dir * r * Math.sin(Math.PI / 5));
  const sweep = dir === -1 ? 1 : 0;
  return `M${sx} ${y}A${r} ${r} 0 0 ${sweep} ${ex} ${y}`;
}

export function layoutSerpentineArchPins({ steps }, measureText) {
  const count = steps.length;
  const pitch = ARCH.outerR + ARCH.innerR;

  // 1. Measure every stage's pin title chip and arch description card.
  const measured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    // Even indices: arch UP (-1), description ABOVE, pin shoots DOWN (+1) to title BELOW.
    // Odd indices:  arch DOWN (+1), description BELOW, pin shoots UP (-1) to title ABOVE.
    const archDir = index % 2 === 0 ? -1 : 1;
    const pinDir = -archDir;
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const labelBlock = measureLines([step.label], { style: TYPE_SCALE.title, measureText });
    const titleChipW = evenCeil(CARD.titlePadX * 2 + codeBlock.width + CARD.titleCodeGap + labelBlock.width);
    const titleChipH = evenCeil(CARD.titlePadY * 2 + Math.max(codeBlock.height, labelBlock.height));

    const descInnerW = CARD.descWidth - CARD.descPadX * 2;
    const descBlock = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: descInnerW, wordCap: descInnerW, measureText });
    const descCardH = evenCeil(CARD.descPadY * 2 + descBlock.height);

    return { index, code, archDir, pinDir, step, codeBlock, labelBlock, titleChipW, titleChipH, descBlock, descCardH };
  });

  const maxTopDescH = Math.max(0, ...measured.filter((i) => i.archDir === -1).map((i) => i.descCardH));
  const maxBotDescH = Math.max(0, ...measured.filter((i) => i.archDir === 1).map((i) => i.descCardH));
  const maxTopTitleH = Math.max(0, ...measured.filter((i) => i.pinDir === -1).map((i) => i.titleChipH));
  const maxBotTitleH = Math.max(0, ...measured.filter((i) => i.pinDir === 1).map((i) => i.titleChipH));

  // 2. Vertical two-tier layout on both sides of midY so pin titles sit cleanly outside description cards with zero overlap.
  const topTitleY = ARCH.padY;
  const topPinTipY = roundCoordinate(topTitleY + maxTopTitleH + CARD.pinTipGap);
  const topDescBottomY = roundCoordinate(topTitleY + maxTopTitleH + CARD.tierGap + maxTopDescH);
  const midY = roundCoordinate(topDescBottomY + CARD.descArchGap + ARCH.outerR);

  const botDescTopY = roundCoordinate(midY + ARCH.outerR + CARD.descArchGap);
  const botPinTipY = roundCoordinate(botDescTopY + maxBotDescH + CARD.tierGap - CARD.pinTipGap);
  const botTitleY = roundCoordinate(botPinTipY + CARD.pinTipGap);
  const totalHeight = Math.ceil(botTitleY + maxBotTitleH + ARCH.padY);

  // 3. Horizontal placement along the exact tangent serpentine spine.
  const firstCx = roundCoordinate(ARCH.padX + Math.max(ARCH.outerR, CARD.descWidth / 2));

  const rawItems = measured.map((item, index) => {
    const cx = roundCoordinate(firstCx + index * pitch);
    const pinEndY = item.pinDir === -1 ? topPinTipY : botPinTipY;
    const titleX = roundCoordinate(cx - item.titleChipW / 2);
    const titleY = item.pinDir === -1 ? roundCoordinate(topTitleY + (maxTopTitleH - item.titleChipH)) : botTitleY;

    const descX = roundCoordinate(cx - CARD.descWidth / 2);
    const descY = item.archDir === -1
      ? roundCoordinate(midY - ARCH.outerR - CARD.descArchGap - item.descCardH)
      : botDescTopY;

    const iconX = roundCoordinate(cx - ARCH.iconSize / 2);
    const iconY = roundCoordinate(midY + item.archDir * (ARCH.capR * 0.48) - ARCH.iconSize / 2);

    return {
      ...item,
      cx,
      midY,
      pinEndY,
      titleX,
      titleY,
      descX,
      descY,
      iconX,
      iconY,
    };
  });

  // Ensure positive left margin if any outer chip extends past left edge.
  const minX = Math.min(ARCH.padX, ...rawItems.map((i) => Math.min(i.titleX, i.descX, i.cx - ARCH.outerR)));
  const shiftX = minX < 0 ? Math.ceil(-minX) : 0;
  const items = shiftX
    ? rawItems.map((i) => ({
        ...i,
        cx: roundCoordinate(i.cx + shiftX),
        titleX: roundCoordinate(i.titleX + shiftX),
        descX: roundCoordinate(i.descX + shiftX),
        iconX: roundCoordinate(i.iconX + shiftX),
      }))
    : rawItems;

  const maxRight = Math.max(...items.map((i) => Math.max(i.cx + ARCH.outerR, i.titleX + i.titleChipW, i.descX + CARD.descWidth)));
  const totalWidth = Math.ceil(maxRight + ARCH.padX);

  return {
    items,
    midY,
    width: totalWidth,
    height: totalHeight,
  };
}

function SerpentineStage({ item, color, theme }) {
  const { cx, midY, archDir, pinEndY, iconX, iconY, step, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  const archLit = mixHex(color, lightMix, dark ? 0.14 : 0.16);
  const archDeep = mixHex(color, shadeMix, dark ? 0.22 : 0.14);
  const pinColor = mixHex(color, shadeMix, dark ? 0.20 : 0.24);
  const pinInk = textOn(pinColor);

  const archGradId = scopedId("serp-arch", [code, archLit, archDeep]);
  const activeArchD = semiArchPath(cx, midY, ARCH.outerR, ARCH.innerR, archDir);
  const pinCapD = iconCapPinPath(cx, midY, archDir, pinEndY);
  const sheenD = archSheenPath(cx, midY, archDir);

  return (
    <g className={`serpentine-arch-stage serpentine-arch-stage-${code}`}>
      <defs>
        <linearGradient id={archGradId} x1="0%" y1={archDir === -1 ? "0%" : "100%"} x2="100%" y2={archDir === -1 ? "100%" : "0%"}>
          <stop offset="0%" stopColor={archLit} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={archDeep} />
        </linearGradient>
      </defs>

      {/* Active colored semicircular arch */}
      <path d={activeArchD} fill={`url(#${archGradId})`} />

      {/* Subtle specular outer crest highlight */}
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

      {/* Sculpted semicircular icon cap + filleted vertical pin stem */}
      <path d={pinCapD} fill={pinColor} />

      {/* Contrast-checked icon inside the semicircular cap */}
      <StableIcon icon={step.icon} x={iconX} y={iconY} size={ARCH.iconSize} color={pinInk} />
    </g>
  );
}

function SerpentineCallouts({ item, color, theme }) {
  const { titleX, titleY, titleChipW, titleChipH, descX, descY, descCardH, codeBlock, labelBlock, descBlock, code } = item;
  const titleContentX = roundCoordinate(titleX + CARD.titlePadX);
  const titleTextY = roundCoordinate(titleY + (titleChipH - labelBlock.height) / 2);
  const codeY = roundCoordinate(titleY + (titleChipH - codeBlock.height) / 2);
  const labelX = roundCoordinate(titleContentX + codeBlock.width + CARD.titleCodeGap);

  return (
    <g className={`serpentine-arch-callouts serpentine-arch-callouts-${code}`}>
      {/* Pin title chip anchored at the outer pin tip */}
      <Surface x={titleX} y={titleY} width={titleChipW} height={titleChipH} />
      <TextLines textLines={codeBlock} x={titleContentX} y={codeY} textColor={accentShade(color, theme)} />
      <TextLines textLines={labelBlock} x={labelX} y={titleTextY} textColor={theme.colors.strong} />

      {/* Concise description card opposite the pin */}
      <Surface x={descX} y={descY} width={CARD.descWidth} height={descCardH} />
      <TextLines
        textLines={descBlock}
        x={roundCoordinate(descX + CARD.descPadX)}
        y={roundCoordinate(descY + CARD.descPadY)}
        textColor={theme.colors.muted}
      />
    </g>
  );
}

export function SerpentineArchPinsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stageColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.36, deepest: 0, theme });

  const counterFill = dark
    ? mixHex(theme.colors.surface, theme.colors.edge, 0.35)
    : mixHex(theme.colors.soft, theme.colors.edge, 0.38);

  return (
    <g className="process-serpentine-arch-pins">
      {/* Pass 1: Quiet neutral counter-arches painted behind the active serpentine and pin stems */}
      <g className="serpentine-counter-arches">
        {layout.items.map((item) => (
          <path
            key={item.code}
            d={semiArchPath(item.cx, item.midY, ARCH.outerR, ARCH.innerR, -item.archDir)}
            fill={counterFill}
            stroke={theme.colors.edge}
            strokeWidth={LINE_WIDTHS.hairline}
          />
        ))}
      </g>

      {/* Pass 2: Active colored semicircular arches and filleted vertical icon pins */}
      <g className="serpentine-active-stages">
        {layout.items.map((item, index) => (
          <SerpentineStage key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>

      {/* Pass 3: Staggered pin title chips and arch description cards */}
      <g className="serpentine-callouts">
        {layout.items.map((item, index) => (
          <SerpentineCallouts key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
