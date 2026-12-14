import React from "react";
import {
  BADGE_SIZES, Badge, Surface, TYPE_SCALE, TextLines, evenCeil, mixHex, rampColors, roundCoordinate,
  scopedId, seriesColors, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted 3D faceted prism geometry along the shared horizontal baseline.
const PRISM = Object.freeze({
  baseWidthByCount: Object.freeze({ 3: 236, 4: 214, 5: 192 }), // target pitch per peak for 3, 4, or 5 stages
  frontRatio: 0.54,      // fraction of peak width occupied by the vertical front trapezoid before the shaded tail
  apexXRatio: 0.27,      // horizontal offset of the roof apex as a fraction of total peak width
  frontLeftHeight: 98,   // height of each peak's vertical left wall above the shared baseline
  peakHeight: 142,       // height of each peak's roof apex above the shared baseline
  contactHeight: 3,      // flat contact shadow band height along the shared baseline on light mode
  badgeSize: "md",       // icon badge size centered on the vertical front trapezoid
  badgeXRatio: 0.44,     // horizontal badge center as a fraction of the front trapezoid width
  badgeCenterY: 31,      // vertical badge center height above the shared baseline
  padX: 18,              // horizontal margin around the measured drawing
  padTop: 14,            // top margin above the peak apexes
  padBottom: 16,         // bottom margin below the lowest description line
});

// Aligned numbered heading and description column directly beneath each peak.
const TEXT = Object.freeze({
  colGap: 24,            // horizontal gutter between adjacent text columns
  wordCapSlack: 44,      // extra column width allowed before wrap throws on a single long word
  baselineGap: 18,       // vertical space between the shared prism baseline and the column accent rule
  ruleWidth: 26,         // short accent rule tying each column to its peak above
  ruleHeight: 3,         // thickness of the column accent rule
  ruleGap: 8,            // gap between the accent rule and the numbered heading
  titleGap: 6,           // gap between the numbered heading and the description block
});

const stageNumber = (index) => String(index + 1).padStart(2, "0");

const polygonPoints = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

// Compute the 4 exact coplanar-edge facets of one tapered 3D prism peak resting on `baseY` from `x0` to `x0 + width`.
// All vertices derive from the left vertical wall (FLB, FLT), the back-left apex (APEX), and the far-right baseline
// tip (TAIL_TIP), sliced at `t = PRISM.frontRatio` so FLT-FRT-TAIL_TIP and APEX-RIDGE_END-TAIL_TIP are strictly
// collinear and FLT-APEX is strictly parallel to FRT-RIDGE_END.
function buildPeakGeometry(x0, baseY, width) {
  const { frontRatio, apexXRatio, frontLeftHeight, peakHeight, badgeSize, badgeXRatio, badgeCenterY } = PRISM;
  const frontW = width * frontRatio;
  const apexOffsetX = width * apexXRatio;

  const flb = [x0, baseY];
  const flt = [x0, baseY - frontLeftHeight];
  const apex = [x0 + apexOffsetX, baseY - peakHeight];
  const tailTip = [x0 + width, baseY];

  const frb = [x0 + frontW, baseY];
  const frt = [x0 + frontW, baseY - frontLeftHeight * (1 - frontRatio)];
  const ridgeEnd = [
    x0 + apexOffsetX + (width - apexOffsetX) * frontRatio,
    baseY - peakHeight * (1 - frontRatio),
  ];

  const badgeDim = BADGE_SIZES[badgeSize].badgeSize;
  const badgeCx = x0 + frontW * badgeXRatio;
  const badgeCy = baseY - badgeCenterY;

  return {
    topRoof: [flt, apex, ridgeEnd, frt],
    frontFace: [flb, flt, frt, frb],
    tailUpper: [frt, ridgeEnd, tailTip],
    tailLower: [frb, frt, tailTip],
    rimLit: [apex, flt, frt],
    rimCross: [frt, ridgeEnd],
    badgeX: roundCoordinate(badgeCx - badgeDim / 2),
    badgeY: roundCoordinate(badgeCy - badgeDim / 2),
  };
}

export function layoutProjectedPrismPeaks({ stages }, measureText, options) {
  const textStyle = styleText(options);
  const count = stages.length;
  const wordScale = Math.max(1, textStyle.title.size / TYPE_SCALE.title.size);

  const basePitch = PRISM.baseWidthByCount[count] ?? 214;
  const baseColWidth = basePitch - TEXT.colGap;
  const wordCap = Math.round((baseColWidth + TEXT.wordCapSlack) * wordScale);

  const measured = stages.map((stage, index) => {
    const headingText = `${stageNumber(index)} — ${stage.title}`;
    const heading = wrapLines(headingText, {
      style: textStyle.title,
      maxWidth: baseColWidth,
      wordCap,
      measureText,
    });
    const description = wrapLines(stage.description, {
      style: TYPE_SCALE.body,
      maxWidth: baseColWidth,
      wordCap,
      measureText,
    });
    return {
      index,
      icon: stage.icon,
      heading,
      description,
      textWidth: Math.max(heading.width, description.width),
    };
  });

  const maxTextWidth = Math.max(baseColWidth, ...measured.map((item) => item.textWidth));
  const peakWidth = evenCeil(maxTextWidth + TEXT.colGap);
  const baseY = roundCoordinate(PRISM.padTop + PRISM.peakHeight);
  const ruleY = roundCoordinate(baseY + TEXT.baselineGap);

  const peaks = measured.map((item, index) => {
    const x = roundCoordinate(PRISM.padX + index * peakWidth);
    const headingY = roundCoordinate(ruleY + TEXT.ruleHeight + TEXT.ruleGap);
    const descY = roundCoordinate(headingY + item.heading.height + TEXT.titleGap);
    return {
      ...item,
      x,
      ruleY,
      headingY,
      descY,
      bottomY: descY + item.description.height,
      geom: buildPeakGeometry(x, baseY, peakWidth),
    };
  });

  const rowLeft = PRISM.padX;
  const rowWidth = peakWidth * count;
  const maxBottomY = Math.max(...peaks.map((peak) => peak.bottomY));

  return {
    peaks,
    baseY,
    rowLeft,
    rowWidth,
    width: evenCeil(rowWidth + PRISM.padX * 2),
    height: evenCeil(maxBottomY + PRISM.padBottom),
  };
}

function stageBaseColors(count, options, theme) {
  const accent = options?.accent ?? theme.colors.accent;
  if (options?.colors === "palette") {
    return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  }
  return rampColors(accent, count, { faintest: 0.42, theme });
}

// Four-tone architectural shading for one faceted prism peak: bright lit top roof, mid-lit vertical front,
// shaded upper tail slope, and deepest lower tail wall. Light and shade roles swap on Dark so the top stays brightest.
function peakPalette(base, theme) {
  const isDark = theme.mode === "dark";
  const light = isDark ? theme.colors.strong : theme.colors.surface;
  const shade = isDark ? theme.colors.surface : theme.colors.strong;
  return {
    topStart: mixHex(base, light, isDark ? 0.28 : 0.42),
    topEnd: mixHex(base, light, isDark ? 0.18 : 0.26),
    frontTop: mixHex(base, light, isDark ? 0.04 : 0.08),
    frontBottom: mixHex(base, shade, isDark ? 0.08 : 0.06),
    frontSolid: base,
    tailUpper: mixHex(base, shade, isDark ? 0.28 : 0.24),
    tailLower: mixHex(base, shade, isDark ? 0.42 : 0.36),
  };
}

export function ProjectedPrismPeaksBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const shaded = theme.mode !== "dark";
  const baseColors = stageBaseColors(layout.peaks.length, options, theme);

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />

      {/* Grounded contact shadow band and crisp baseline datum beneath the entire sawtooth ridge. */}
      {shaded && (
        <rect
          x={layout.rowLeft}
          y={layout.baseY}
          width={layout.rowWidth}
          height={PRISM.contactHeight}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      )}
      <line
        x1={layout.rowLeft}
        y1={layout.baseY}
        x2={roundCoordinate(layout.rowLeft + layout.rowWidth)}
        y2={layout.baseY}
        stroke={colors.line}
        strokeWidth={1}
      />

      {/* Sculpted 3D prism peaks rendered left-to-right on the shared baseline. */}
      {layout.peaks.map((peak) => {
        const base = baseColors[peak.index];
        const tones = peakPalette(base, theme);
        const roofGradId = scopedId("prism-roof", [peak.index, tones.topStart, tones.topEnd]);
        const frontGradId = scopedId("prism-front", [peak.index, tones.frontTop, tones.frontBottom]);

        return (
          <g key={`peak-${peak.index}`}>
            {shaded && (
              <defs>
                <linearGradient id={roofGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={tones.topStart} />
                  <stop offset="1" stopColor={tones.topEnd} />
                </linearGradient>
                <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={tones.frontTop} />
                  <stop offset="1" stopColor={tones.frontBottom} />
                </linearGradient>
              </defs>
            )}

            {/* Shaded right-hand two-facet tail tapering down to the baseline. */}
            <polygon points={polygonPoints(peak.geom.tailUpper)} fill={tones.tailUpper} />
            <polygon points={polygonPoints(peak.geom.tailLower)} fill={tones.tailLower} />

            {/* Mid-lit vertical front trapezoid carrying the stage icon badge. */}
            <polygon
              points={polygonPoints(peak.geom.frontFace)}
              fill={shaded ? `url(#${frontGradId})` : tones.frontSolid}
            />

            {/* Bright lit top roof trapezoid. */}
            <polygon
              points={polygonPoints(peak.geom.topRoof)}
              fill={shaded ? `url(#${roofGradId})` : tones.topStart}
            />

            {/* Quiet lit ridge highlights where the top roof meets the front wall and shaded tail. */}
            {shaded && (
              <g fill="none" stroke={colors.surface} strokeLinecap="round" strokeLinejoin="round">
                <polyline points={polygonPoints(peak.geom.rimLit)} strokeOpacity={0.55} strokeWidth={1} />
                <polyline points={polygonPoints(peak.geom.rimCross)} strokeOpacity={0.32} strokeWidth={1} />
              </g>
            )}

            {/* Stage icon badge centered in the vertical front trapezoid. */}
            <Badge
              icon={peak.icon}
              size={PRISM.badgeSize}
              x={peak.geom.badgeX}
              y={peak.geom.badgeY}
              color={base}
              borderStyle="none"
            />
          </g>
        );
      })}

      {/* Aligned numbered headings and concise descriptions directly beneath each peak. */}
      {layout.peaks.map((peak) => (
        <g key={`text-${peak.index}`}>
          <rect
            x={peak.x}
            y={peak.ruleY}
            width={TEXT.ruleWidth}
            height={TEXT.ruleHeight}
            rx={roundCoordinate(TEXT.ruleHeight / 2)}
            fill={baseColors[peak.index]}
          />
          <TextLines
            x={peak.x}
            y={peak.headingY}
            textLines={peak.heading}
            anchor="start"
            textColor={colors.strong}
          />
          <TextLines
            x={peak.x}
            y={peak.descY}
            textLines={peak.description}
            anchor="start"
            textColor={colors.muted}
          />
        </g>
      ))}
    </g>
  );
}
