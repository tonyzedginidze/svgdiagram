import React from "react";
import {
  StableIcon, TYPE_SCALE, TextLines, evenCeil, itemColors, mixHex, rampColors, roundCoordinate,
  scopedId, styleText, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Continuous folded origami band proportions and central pyramid ridge lift.
const ORIGAMI = Object.freeze({
  minBandHeight: 54,
  padY: 10,
  leftWingMin: 242,
  rightWingMin: 284,
  baseHalfWidth: 132,
  ridgeLiftRatio: 0.22,
  iconSize: 22,
  leftIconPad: 18,
  titleGap: 14,
  creasePad: 20,
  rightPad: 18,
  sheetRadius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

export function layoutOrigamiRidgeBands(levels, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const count = levels.length;

  const titleChrome = ORIGAMI.leftIconPad + ORIGAMI.iconSize + ORIGAMI.titleGap + ORIGAMI.creasePad;
  const descriptionChrome = ORIGAMI.creasePad + ORIGAMI.rightPad;
  const titleMaxW = Math.max(ORIGAMI.leftWingMin - titleChrome, ...levels.map(level =>
    wordFitWidth(level.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText })));
  const descMinMaxW = Math.max(ORIGAMI.rightWingMin - descriptionChrome, ...levels.map(level =>
    wordFitWidth(level.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText })));

  // 1. Measure all level titles and descriptions to determine uniform band height.
  const measured = levels.map((level, index) => {
    const titleLines = wrapLines(level.title, {
      style: titleStyle,
      maxWidth: titleMaxW,
      wordCap: titleMaxW,
      measureText,
    });
    const descLines = wrapLines(level.description, {
      style: descStyle,
      maxWidth: descMinMaxW,
      wordCap: descMinMaxW,
      measureText,
    });
    return { ...level, index, titleLines, descLines };
  });

  const bandHeight = evenCeil(Math.max(
    ORIGAMI.minBandHeight,
    ...measured.map((m) => Math.max(m.titleLines.height, m.descLines.height, ORIGAMI.iconSize) + ORIGAMI.padY * 2),
  ));

  const leftX = FRAME.padX;
  const cx = evenCeil(leftX + titleMaxW + titleChrome + ORIGAMI.baseHalfWidth);
  const rightX = evenCeil(cx + ORIGAMI.baseHalfWidth + descMinMaxW + descriptionChrome);
  const topY = FRAME.padY;
  const totalBandHeight = count * bandHeight;
  const ridgeLift = roundCoordinate(totalBandHeight * ORIGAMI.ridgeLiftRatio);

  // Half-width of the pyramid slope and lifted central spine Y at boundary k (0..count).
  const hw = (k) => (k / count) * ORIGAMI.baseHalfWidth;
  const spineY = (k) => topY + k * bandHeight - (k / count) * ridgeLift;

  // 2. Build the four exact continuous facets for each folded band.
  const bands = measured.map((item, i) => {
    const yTop = topY + i * bandHeight;
    const yBot = yTop + bandHeight;
    const hwTop = hw(i);
    const hwBot = hw(i + 1);
    const sTop = spineY(i);
    const sBot = spineY(i + 1);

    const LT = [cx - hwTop, yTop];
    const LB = [cx - hwBot, yBot];
    const RT = [cx + hwTop, yTop];
    const RB = [cx + hwBot, yBot];
    const ST = [cx, sTop];
    const SB = [cx, sBot];

    const leftWingPath = poly([[leftX, yTop], LT, LB, [leftX, yBot]]);
    const leftRidgePath = i === 0 ? poly([ST, SB, LB]) : poly([LT, ST, SB, LB]);
    const rightRidgePath = i === 0 ? poly([ST, RB, SB]) : poly([ST, RT, RB, SB]);
    const rightWingPath = poly([RT, [rightX, yTop], [rightX, yBot], RB]);

    // Subtle crease shadow strip cast onto the flat right wing immediately beside the right ridge crease.
    const creaseShadowWidth = 10;
    const rightCreaseShadow = poly([
      RT,
      [RT[0] + creaseShadowWidth, yTop],
      [RB[0] + creaseShadowWidth, yBot],
      RB,
    ]);

    const iconX = roundCoordinate(leftX + ORIGAMI.leftIconPad);
    const iconY = roundCoordinate(yTop + (bandHeight - ORIGAMI.iconSize) / 2);
    const titleX = roundCoordinate(iconX + ORIGAMI.iconSize + ORIGAMI.titleGap);
    const titleY = roundCoordinate(yTop + (bandHeight - item.titleLines.height) / 2);

    // Description hugs the right slope crease cleanly with guaranteed clearance past RB[0].
    const descX = roundCoordinate(RB[0] + ORIGAMI.creasePad);
    const descY = roundCoordinate(yTop + (bandHeight - item.descLines.height) / 2);

    return {
      ...item,
      yTop,
      yBot,
      ST,
      SB,
      LT,
      LB,
      RT,
      RB,
      leftWingPath,
      leftRidgePath,
      rightRidgePath,
      rightWingPath,
      rightCreaseShadow,
      spineLine: `M${pt(ST)}L${pt(SB)}`,
      leftCreaseLine: `M${pt(LT)}L${pt(LB)}`,
      rightCreaseLine: `M${pt(RT)}L${pt(RB)}`,
      iconX,
      iconY,
      titleX,
      titleY,
      descX,
      descY,
    };
  });

  // Recessed shadow triangle tucked cleanly under the folded bottom inverted-V arch.
  const last = bands.at(-1);
  const underArchPath = poly([last.LB, last.SB, last.RB]);

  const width = evenCeil(rightX + FRAME.padX);
  const height = evenCeil(topY + totalBandHeight + FRAME.padY);

  return {
    width,
    height,
    leftX,
    rightX,
    topY,
    totalBandHeight,
    bandHeight,
    bands,
    underArchPath,
  };
}

export function OrigamiRidgeBandsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.bands.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.bands.length, { faintest: 0.58, deepest: 0.02, theme });

  const sheetClipId = scopedId("origami-sheet", [layout.leftX, layout.topY, layout.rightX, layout.totalBandHeight]);
  const underArchGradId = scopedId("origami-arch-shadow", [theme.colors.strong, theme.colors.surface]);

  return (
    <g>
      <defs>
        <clipPath id={sheetClipId}>
          <rect
            x={layout.leftX}
            y={layout.topY}
            width={layout.rightX - layout.leftX}
            height={layout.totalBandHeight}
            rx={ORIGAMI.sheetRadius}
            ry={ORIGAMI.sheetRadius}
          />
        </clipPath>
        <linearGradient id={underArchGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.colors.strong} stopOpacity={dark ? 0.22 : 0.14} />
          <stop offset="0.7" stopColor={theme.colors.strong} stopOpacity={dark ? 0.06 : 0.04} />
          <stop offset="1" stopColor={theme.colors.strong} stopOpacity={0} />
        </linearGradient>
        {layout.bands.map((band, index) => {
          const color = colors[index];
          const leftRidgeGradId = scopedId("origami-l-ridge", [index, color, light]);
          const rightRidgeGradId = scopedId("origami-r-ridge", [index, color, shade]);
          const creaseShadowGradId = scopedId("origami-crease-sh", [index, color, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={leftRidgeGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.18)} />
                <stop offset="1" stopColor={mixHex(color, light, dark ? 0.26 : 0.34)} />
              </linearGradient>
              <linearGradient id={rightRidgeGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.32 : 0.3)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.2 : 0.18)} />
              </linearGradient>
              <linearGradient id={creaseShadowGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={theme.colors.strong} stopOpacity={dark ? 0.22 : 0.12} />
                <stop offset="1" stopColor={theme.colors.strong} stopOpacity={0} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      <g clipPath={`url(#${sheetClipId})`}>
        {/* Soft recessed ground shadow tucked inside the inverted-V bottom arch */}
        <path d={layout.underArchPath} fill={`url(#${underArchGradId})`} />

        {layout.bands.map((band) => {
          const color = colors[band.index];
          const leftRidgeGradId = scopedId("origami-l-ridge", [band.index, color, light]);
          const rightRidgeGradId = scopedId("origami-r-ridge", [band.index, color, shade]);
          const creaseShadowGradId = scopedId("origami-crease-sh", [band.index, color, shade]);
          const ink = textOn(color);
          const descInk = mixHex(ink, color, 0.14);
          const spineHighlight = mixHex(color, light, dark ? 0.34 : 0.56);
          const creaseRule = mixHex(color, shade, 0.18);

          return (
            <g key={`band-${band.index}`}>
              {/* Four continuous folded paper facets */}
              <path d={band.leftWingPath} fill={color} />
              <path d={band.rightWingPath} fill={color} />
              <path d={band.rightCreaseShadow} fill={`url(#${creaseShadowGradId})`} />
              <path d={band.leftRidgePath} fill={`url(#${leftRidgeGradId})`} />
              <path d={band.rightRidgePath} fill={`url(#${rightRidgeGradId})`} />

              {/* Crisp origami fold crease accents */}
              <path d={band.leftCreaseLine} fill="none" stroke={creaseRule} strokeWidth={0.75} opacity={0.35} />
              <path d={band.rightCreaseLine} fill="none" stroke={creaseRule} strokeWidth={0.75} opacity={0.45} />
              <path d={band.spineLine} fill="none" stroke={spineHighlight} strokeWidth={1.25} opacity={dark ? 0.45 : 0.72} />

              {/* Left wing: level icon + title */}
              <StableIcon
                icon={band.icon}
                x={band.iconX}
                y={band.iconY}
                size={ORIGAMI.iconSize}
                color={ink}
              />
              <TextLines
                textLines={band.titleLines}
                x={band.titleX}
                y={band.titleY}
                textColor={ink}
              />

              {/* Right wing: slope-hugging level description */}
              <TextLines
                textLines={band.descLines}
                x={band.descX}
                y={band.descY}
                textColor={descInk}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
