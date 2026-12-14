import React from "react";
import {
  StableIcon, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, evenCeil, itemColors, mixHex,
  rampColors, roundCoordinate, scopedId, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Stepped vertical pillar and 90-degree folded perspective pentagon banner geometry.
const PILLAR = Object.freeze({
  width: 56,
  minBannerHeight: 58,
  bannerPadY: 11,
  bannerGapY: 14,
  shearRatio: 0.78,
  bannerSpan: 248,
  noseWidth: 28,
  iconSize: 24,
  iconDrop: 14,
  baseTail: 92,
  creaseShadowH: 10,
});

// Staggered right-hand title chip sizing beside each arrow tip.
const TITLE_CHIP = Object.freeze({
  gapX: 14,
  padX: 14,
  padY: 9,
  maxWidth: 210,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 18,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

export function layoutFoldedPillarBanners(steps, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = styleText({ typography: options.typography || "balanced" }).title;
  const descStyle = TYPE_SCALE.small;
  const numStyle = TYPE_SCALE.smallStrong;
  const count = steps.length;
  const descMaxW = PILLAR.bannerSpan - 26;

  // 1. Measure descriptions inside banners, step numbers on pillars, and staggered right-hand titles.
  const measured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const descLines = wrapLines(step.description, {
      style: descStyle,
      maxWidth: descMaxW,
      wordCap: descMaxW,
      measureText,
    });
    const titleLines = wrapLines(`${code}. ${step.title}`, {
      style: titleStyle,
      maxWidth: TITLE_CHIP.maxWidth,
      wordCap: Infinity,
      measureText,
    });
    const numLines = wrapLines(code, { style: numStyle, maxWidth: 36, measureText });
    const chipW = evenCeil(titleLines.width + TITLE_CHIP.padX * 2);
    const chipH = evenCeil(titleLines.height + TITLE_CHIP.padY * 2);
    return {
      ...step,
      index,
      code,
      descLines,
      titleLines,
      numLines,
      chipW,
      chipH,
    };
  });

  const bannerH = evenCeil(Math.max(
    PILLAR.minBannerHeight,
    ...measured.map((m) => m.descLines.height + PILLAR.bannerPadY * 2),
  ));
  const shearX = roundCoordinate(bannerH * PILLAR.shearRatio);
  const stepY = bannerH + PILLAR.bannerGapY;
  const startX = FRAME.padX;
  const topY = FRAME.padY;
  const lastFoldY = topY + bannerH + (count - 1) * stepY;
  const baseY = evenCeil(lastFoldY + PILLAR.baseTail);

  // 2. Build exact pillar, folded pentagon banner, crease shadow, icon, index, and staggered title chip positions.
  let maxRight = 0;
  const items = measured.map((item, i) => {
    const xL = startX + i * PILLAR.width;
    const xR = xL + PILLAR.width;
    const foldY = topY + bannerH + i * stepY;
    const bannerTopY = foldY - bannerH;

    // 5-vertex perspective-sheared folded pentagon banner.
    const P0 = [xL, foldY];
    const P1 = [xL + shearX, bannerTopY];
    const P2 = [xL + shearX + PILLAR.bannerSpan, bannerTopY];
    const P3 = [xL + shearX + PILLAR.bannerSpan + PILLAR.noseWidth, foldY - bannerH / 2];
    const P4 = [xL + shearX + PILLAR.bannerSpan, foldY];
    const bannerPath = poly([P0, P1, P2, P3, P4]);

    // Standing vertical pillar from foldY down to shared baseY.
    const pillarPath = poly([[xL, foldY], [xR, foldY], [xR, baseY], [xL, baseY]]);
    const creaseLine = `M${pt([xL, foldY])}L${pt([xR, foldY])}`;

    // Under-crease fold shadow directly beneath the 90-degree bend on the vertical pillar.
    const creaseShadowPath = poly([
      [xL, foldY],
      [xR, foldY],
      [xR, foldY + PILLAR.creaseShadowH],
      [xL, foldY + PILLAR.creaseShadowH],
    ]);

    const pillarCx = roundCoordinate(xL + PILLAR.width / 2);
    const iconX = roundCoordinate(pillarCx - PILLAR.iconSize / 2);
    const iconY = roundCoordinate(foldY + PILLAR.iconDrop);
    const numY = roundCoordinate(baseY - 14 - item.numLines.height);

    const descX = roundCoordinate(xL + shearX + 16);
    const descY = roundCoordinate(bannerTopY + (bannerH - item.descLines.height) / 2);

    const chipX = roundCoordinate(P3[0] + TITLE_CHIP.gapX);
    const chipY = roundCoordinate(P3[1] - item.chipH / 2);
    if (chipX + item.chipW > maxRight) maxRight = chipX + item.chipW;

    return {
      ...item,
      xL,
      xR,
      foldY,
      bannerTopY,
      bannerPath,
      pillarPath,
      creaseLine,
      creaseShadowPath,
      pillarCx,
      iconX,
      iconY,
      numY,
      descX,
      descY,
      chipX,
      chipY,
      noseX: P3[0],
      noseY: P3[1],
    };
  });

  const width = evenCeil(maxRight + FRAME.padX);
  const height = evenCeil(baseY + FRAME.padY + 6);

  return {
    width,
    height,
    startX,
    baseY,
    totalPillarWidth: count * PILLAR.width,
    items,
  };
}

export function FoldedPillarBannersBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.items.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.54, deepest: 0.04, theme }).reverse();

  return (
    <g>
      <defs>
        {layout.items.map((item, index) => {
          const color = colors[index];
          const pillarGradId = scopedId("fpb-pillar", [index, color, shade]);
          const bannerGradId = scopedId("fpb-banner", [index, color, light, shade]);
          const creaseGradId = scopedId("fpb-crease", [index, theme.colors.strong, dark]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={pillarGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.14 : 0.12)} />
                <stop offset="0.72" stopColor={mixHex(color, shade, dark ? 0.24 : 0.22)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.34 : 0.32)} />
              </linearGradient>
              <linearGradient id={bannerGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.16 : 0.26)} />
                <stop offset="0.55" stopColor={mixHex(color, light, dark ? 0.06 : 0.12)} />
                <stop offset="1" stopColor={color} />
              </linearGradient>
              <linearGradient id={creaseGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={theme.colors.strong} stopOpacity={dark ? 0.36 : 0.24} />
                <stop offset="1" stopColor={theme.colors.strong} stopOpacity={0} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Subtle grounded floor contact shadow beneath the stepped pillar wall (light mode only) */}
      {!dark && (
        <rect
          x={layout.startX + 4}
          y={layout.baseY}
          width={layout.totalPillarWidth}
          height={6}
          rx={3}
          fill={theme.colors.strong}
          opacity={0.09}
        />
      )}

      {/* Stepped vertical pillars, 90-degree folded pentagon banners, and staggered title badges */}
      {layout.items.map((item) => {
        const color = colors[item.index];
        const pillarGradId = scopedId("fpb-pillar", [item.index, color, shade]);
        const bannerGradId = scopedId("fpb-banner", [item.index, color, light, shade]);
        const creaseGradId = scopedId("fpb-crease", [item.index, theme.colors.strong, dark]);
        const pillarBase = mixHex(color, shade, dark ? 0.22 : 0.22);
        const bannerBase = mixHex(color, light, dark ? 0.08 : 0.14);
        const pillarInk = textOn(pillarBase);
        const bannerInk = textOn(bannerBase);
        const creaseHighlight = mixHex(color, light, dark ? 0.32 : 0.56);
        const chipFill = accentTint(color, theme);
        const chipInk = accentShade(color, theme);

        return (
          <g key={`step-${item.index}`}>
            {/* Vertical ribbon column */}
            <path d={item.pillarPath} fill={`url(#${pillarGradId})`} />

            {/* Under-crease fold shadow */}
            <path d={item.creaseShadowPath} fill={`url(#${creaseGradId})`} />

            {/* Folded perspective pentagon banner */}
            <path d={item.bannerPath} fill={`url(#${bannerGradId})`} />

            {/* Crisp specular highlight along the 90-degree fold crease */}
            <path
              d={item.creaseLine}
              fill="none"
              stroke={creaseHighlight}
              strokeWidth={1.5}
              opacity={dark ? 0.45 : 0.72}
            />

            {/* Pillar icon and baseline step index */}
            <StableIcon
              icon={item.icon}
              x={item.iconX}
              y={item.iconY}
              size={PILLAR.iconSize}
              color={pillarInk}
            />
            <TextLines
              textLines={item.numLines}
              x={item.pillarCx}
              y={item.numY}
              anchor="middle"
              textColor={pillarInk}
            />

            {/* Banner description */}
            <TextLines
              textLines={item.descLines}
              x={item.descX}
              y={item.descY}
              textColor={bannerInk}
            />

            {/* Staggered right-hand title chip */}
            <Surface
              x={item.chipX}
              y={item.chipY}
              width={item.chipW}
              height={item.chipH}
              radius={TITLE_CHIP.radius}
              fill={chipFill}
            />
            <TextLines
              textLines={item.titleLines}
              x={roundCoordinate(item.chipX + TITLE_CHIP.padX)}
              y={roundCoordinate(item.chipY + TITLE_CHIP.padY)}
              textColor={chipInk}
            />
          </g>
        );
      })}
    </g>
  );
}
