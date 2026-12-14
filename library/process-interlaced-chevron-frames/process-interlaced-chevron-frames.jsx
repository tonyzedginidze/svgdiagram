import React from "react";
import {
  Surface, TYPE_SCALE, TextLines, accentPaint, evenCeil, measureLines, rampColors, roundCoordinate,
  scopedId, seriesColors, styleText, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Chevron arch silhouette geometry.
const ARCH = Object.freeze({
  slopeDegrees: 51,       // leg inclination angle from horizontal
  legWidth: 48,           // perpendicular thickness of each slanted leg
  outerPeakRadius: 38,    // smooth circular rounding at the outer apex
  innerPeakRadius: 18,    // clean circular rounding at the inner V cutout
  outerFootRadius: 28,    // tangent transition from outer slant into vertical baseline foot
  innerFootRadius: 14,    // tangent transition from inner slant into vertical baseline foot
  footDrop: 5,            // vertical plant segment above the shared horizontal baseline
  minPitch: 180,          // minimum horizontal center-to-center spacing between adjacent peaks
  pitchToSpanRatio: 0.88, // pitch / halfSpan so arch i+1 crosses mid-leg and i+2 tucks over foot i
  highlightInset: 3,      // inset for the quiet top-lit peak rim arc on light themes
});

// Aligned heading and description columns centered above each arch peak.
const COLUMN = Object.freeze({
  defaultWidth: 160,      // default wrap width for each stage column
  gap: 20,                // horizontal clearance between adjacent text columns
  ruleWidth: 24,          // quiet centered accent bar above each stage heading
  ruleHeight: 2.5,        // thickness of the accent bar
  ruleGap: 8,             // gap between the accent bar and the stage heading
  titleGap: 6,            // gap between the stage heading and description
  archGap: 26,            // vertical breathing room between the lowest text line and the arch peaks
});

// Outer framing and baseline rule.
const CANVAS = Object.freeze({
  padX: 16,               // left and right outer padding around the cascade
  padTop: 16,             // top padding above the stage columns
  padBottom: 16,          // bottom padding below the shared baseline
});

// Directional cast-shadow creases where a front arch crosses over a rear arch.
const SHADOW = Object.freeze({
  outerDx: -10,           // horizontal cast offset for the wider soft shadow strip
  outerDy: 3,             // vertical cast offset for the wider soft shadow strip
  innerDx: -4,            // horizontal cast offset for the tight contact crease
  innerDy: 1.5,           // vertical cast offset for the tight contact crease
  lightOuterOpacity: 0.14,
  lightInnerOpacity: 0.22,
  darkOuterOpacity: 0.26,
  darkInnerOpacity: 0.42,
});

const SLOPE_RAD = (ARCH.slopeDegrees * Math.PI) / 180;
const SIN_A = Math.sin(SLOPE_RAD);
const COS_A = Math.cos(SLOPE_RAD);

const stageNumber = (index) => String(index + 1).padStart(2, "0");
const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Exact C1-continuous inverted-V chevron arch path resting flat on `baseY`, centered at `cx`.
function buildArchGeometry(cx, topY, halfSpan) {
  const {
    legWidth, outerPeakRadius: rOut, innerPeakRadius: rIn,
    outerFootRadius: rFootOut, innerFootRadius: rFootIn, footDrop,
  } = ARCH;

  const outerCenterY = topY + rOut;
  const footOutCy = outerCenterY + (SIN_A * (halfSpan - rFootOut) - rOut + rFootOut) / COS_A;
  const baseY = footOutCy + footDrop;

  const innerCenterY = outerCenterY + (legWidth - rOut + rIn) / COS_A;
  const footInCy = footOutCy;
  const innerHalfSpan = rFootIn + (rOut - legWidth - rFootIn + COS_A * (footInCy - outerCenterY)) / SIN_A;

  // Outer peak tangency points (left and right).
  const outPeakLX = cx - rOut * SIN_A;
  const outPeakRX = cx + rOut * SIN_A;
  const outPeakY = outerCenterY - rOut * COS_A;

  // Outer foot tangency points (slanted and vertical) on left and right.
  const outFootCenterLX = cx - halfSpan + rFootOut;
  const outFootCenterRX = cx + halfSpan - rFootOut;
  const outFootSlantLX = outFootCenterLX - rFootOut * SIN_A;
  const outFootSlantRX = outFootCenterRX + rFootOut * SIN_A;
  const outFootSlantY = footOutCy - rFootOut * COS_A;
  const outFootVertLX = cx - halfSpan;
  const outFootVertRX = cx + halfSpan;

  // Inner peak tangency points (left and right).
  const inPeakLX = cx - rIn * SIN_A;
  const inPeakRX = cx + rIn * SIN_A;
  const inPeakY = innerCenterY - rIn * COS_A;

  // Inner foot tangency points (slanted and vertical) on left and right.
  const inFootCenterLX = cx - innerHalfSpan + rFootIn;
  const inFootCenterRX = cx + innerHalfSpan - rFootIn;
  const inFootSlantLX = inFootCenterLX - rFootIn * SIN_A;
  const inFootSlantRX = inFootCenterRX + rFootIn * SIN_A;
  const inFootSlantY = footInCy - rFootIn * COS_A;
  const inFootVertLX = cx - innerHalfSpan;
  const inFootVertRX = cx + innerHalfSpan;

  const rOutR = roundCoordinate(rOut);
  const rInR = roundCoordinate(rIn);
  const rFootOutR = roundCoordinate(rFootOut);
  const rFootInR = roundCoordinate(rFootIn);

  // Trace clockwise starting from the left outer vertical foot on the baseline.
  const path = [
    `M${pt(outFootVertLX, baseY)}`,
    `L${pt(outFootVertLX, footOutCy)}`,
    `A${rFootOutR} ${rFootOutR} 0 0 1 ${pt(outFootSlantLX, outFootSlantY)}`,
    `L${pt(outPeakLX, outPeakY)}`,
    `A${rOutR} ${rOutR} 0 0 1 ${pt(outPeakRX, outPeakY)}`,
    `L${pt(outFootSlantRX, outFootSlantY)}`,
    `A${rFootOutR} ${rFootOutR} 0 0 1 ${pt(outFootVertRX, footOutCy)}`,
    `L${pt(outFootVertRX, baseY)}`,
    `L${pt(inFootVertRX, baseY)}`,
    `L${pt(inFootVertRX, footInCy)}`,
    `A${rFootInR} ${rFootInR} 0 0 0 ${pt(inFootSlantRX, inFootSlantY)}`,
    `L${pt(inPeakRX, inPeakY)}`,
    `A${rInR} ${rInR} 0 0 0 ${pt(inPeakLX, inPeakY)}`,
    `L${pt(inFootSlantLX, inFootSlantY)}`,
    `A${rFootInR} ${rFootInR} 0 0 0 ${pt(inFootVertLX, footInCy)}`,
    `L${pt(inFootVertLX, baseY)}`,
    "Z",
  ].join("");

  // Quiet top-lit specular rim arc along the outer peak.
  const rHi = rOut - ARCH.highlightInset;
  const hiR = roundCoordinate(rHi);
  const hiStartX = cx - rHi * SIN_A * 0.85;
  const hiStartY = outerCenterY - Math.sqrt(Math.max(0, rHi * rHi - (rHi * SIN_A * 0.85) ** 2));
  const hiEndX = cx + rHi * SIN_A * 0.85;
  const hiEndY = hiStartY;
  const highlightPath = `M${pt(hiStartX, hiStartY)}A${hiR} ${hiR} 0 0 1 ${pt(hiEndX, hiEndY)}`;

  const innerPeakTopY = innerCenterY - rIn;
  const numberCenterY = topY + (innerPeakTopY - topY) / 2;

  return {
    path,
    highlightPath,
    baseY: roundCoordinate(baseY),
    numberCenterY: roundCoordinate(numberCenterY),
  };
}

export function layoutInterlacedChevronFrames({ stages }, measureText, options) {
  const text = styleText(options);
  const titleStyle = text.title;
  const descStyle = TYPE_SCALE.body;
  const numberStyle = TYPE_SCALE.display;

  // Size the shared column width so every title and description word fits cleanly without clipping.
  let colWidth = COLUMN.defaultWidth;
  for (const stage of stages) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(stage.title, titleStyle, { maxWidth: COLUMN.defaultWidth, wordCap: Infinity, measureText }),
      wordFitWidth(stage.description, descStyle, { maxWidth: COLUMN.defaultWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  const pitch = Math.max(ARCH.minPitch, evenCeil(colWidth + COLUMN.gap));
  const halfSpan = roundCoordinate(pitch / ARCH.pitchToSpanRatio);

  const measuredStages = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: titleStyle, maxWidth: colWidth, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: descStyle, maxWidth: colWidth, wordCap: Infinity, measureText });
    const number = measureLines([stageNumber(index)], { style: numberStyle, measureText });
    const blockHeight = COLUMN.ruleHeight + COLUMN.ruleGap + title.height + COLUMN.titleGap + description.height;
    return { index, title, description, number, blockHeight };
  });

  const maxBlockHeight = Math.max(...measuredStages.map((s) => s.blockHeight));
  const colTopY = CANVAS.padTop;
  const archTopY = roundCoordinate(colTopY + maxBlockHeight + COLUMN.archGap);

  const count = stages.length;
  const firstCx = roundCoordinate(CANVAS.padX + halfSpan);
  const lastCx = roundCoordinate(firstCx + (count - 1) * pitch);

  const items = measuredStages.map((stage) => {
    const cx = roundCoordinate(firstCx + stage.index * pitch);
    const geom = buildArchGeometry(cx, archTopY, halfSpan);
    const ruleX = roundCoordinate(cx - COLUMN.ruleWidth / 2);
    const titleY = roundCoordinate(colTopY + COLUMN.ruleHeight + COLUMN.ruleGap);
    const descY = roundCoordinate(titleY + stage.title.height + COLUMN.titleGap);
    const numberY = roundCoordinate(geom.numberCenterY - stage.number.height / 2);

    return {
      ...stage,
      cx,
      ruleX,
      ruleY: colTopY,
      titleY,
      descY,
      numberY,
      path: geom.path,
      highlightPath: geom.highlightPath,
      baseY: geom.baseY,
    };
  });

  const baseY = items[0].baseY;
  const leftEdge = roundCoordinate(firstCx - halfSpan);
  const rightEdge = roundCoordinate(lastCx + halfSpan);

  return {
    items,
    baseY,
    baselineX1: leftEdge,
    baselineX2: rightEdge,
    width: evenCeil(rightEdge + CANVAS.padX),
    height: evenCeil(baseY + CANVAS.padBottom),
  };
}

function archFills(count, options, theme) {
  const accent = options?.accent ?? theme.colors.accent;
  if (options?.colors === "palette") {
    return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  }
  return rampColors(accent, count, { faintest: 0.48, theme });
}

export function InterlacedChevronFramesBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const { items, baseY, baselineX1, baselineX2, width, height } = layout;
  const fills = archFills(items.length, options, theme);
  const isDark = theme.mode === "dark";
  const shadowFill = isDark ? colors.surface : colors.strong;
  const outerShadowOpacity = isDark ? SHADOW.darkOuterOpacity : SHADOW.lightOuterOpacity;
  const innerShadowOpacity = isDark ? SHADOW.darkInnerOpacity : SHADOW.lightInnerOpacity;

  return (
    <g>
      <Surface x={0} y={0} width={width} height={height} border={false} />

      {/* Aligned stage columns centered above each arch peak. */}
      {items.map((item) => {
        const fill = fills[item.index];
        const headingColor = accentPaint(fill, "outline", theme).text;
        return (
          <g key={`col-${item.index}`}>
            <rect
              x={item.ruleX}
              y={item.ruleY}
              width={COLUMN.ruleWidth}
              height={COLUMN.ruleHeight}
              rx={roundCoordinate(COLUMN.ruleHeight / 2)}
              fill={fill}
            />
            <TextLines
              x={item.cx}
              y={item.titleY}
              textLines={item.title}
              anchor="middle"
              textColor={headingColor}
            />
            <TextLines
              x={item.cx}
              y={item.descY}
              textLines={item.description}
              anchor="middle"
              textColor={colors.muted}
            />
          </g>
        );
      })}

      {/* Interlaced chevron arches painted back-to-front (01..0N) with clipped directional cast shadows. */}
      {items.map((item, index) => {
        const fill = fills[index];
        const clipId = scopedId("chevron-arch", [index, item.path]);
        const overlappingFront = items.slice(index + 1, index + 3);

        return (
          <g key={`arch-${index}`}>
            <defs>
              <clipPath id={clipId}>
                <path d={item.path} />
              </clipPath>
            </defs>

            <path d={item.path} fill={fill} />

            {/* Quiet top-lit specular rim along the outer peak on light themes. */}
            {!isDark && (
              <path
                d={item.highlightPath}
                fill="none"
                stroke={colors.surface}
                strokeOpacity={0.26}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            )}

            {/* Directional cast-shadow creases cast by front overlapping arches onto this arch's legs. */}
            {overlappingFront.length > 0 && (
              <g clipPath={`url(#${clipId})`}>
                {overlappingFront.map((front) => (
                  <g key={`shadow-${index}-${front.index}`}>
                    <path
                      d={front.path}
                      transform={`translate(${SHADOW.outerDx} ${SHADOW.outerDy})`}
                      fill={shadowFill}
                      fillOpacity={outerShadowOpacity}
                    />
                    <path
                      d={front.path}
                      transform={`translate(${SHADOW.innerDx} ${SHADOW.innerDy})`}
                      fill={shadowFill}
                      fillOpacity={innerShadowOpacity}
                    />
                  </g>
                ))}
              </g>
            )}

            <TextLines
              x={item.cx}
              y={item.numberY}
              textLines={item.number}
              anchor="middle"
              textColor={textOn(fill)}
            />
          </g>
        );
      })}

      {/* Quiet architectural baseline datum grounding all flat arch feet. */}
      <line
        x1={baselineX1}
        y1={roundCoordinate(baseY + 0.5)}
        x2={baselineX2}
        y2={roundCoordinate(baseY + 0.5)}
        stroke={colors.edge}
        strokeWidth={1}
      />
    </g>
  );
}
