import React from "react";
import {
  Badge,
  FONT_WEIGHTS,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  mixHex,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Expanding Archimedean spiral ribbon geometry and uniform gutters.
const SPIRAL = Object.freeze({
  eyeR: 28,
  bandWidth: 44,
  spiralGutter: 8,
  radialGutter: 5.5,
  coreSweep: Math.PI * 1.15,
  totalSweep: Math.PI * 4.25,
  startPhase: -Math.PI * 0.25,
  samples: 26,
  iconSize: 17,
  numSize: 10.5,
});

// Symmetrically flanked left/right callout columns and canvas margins.
const CALLOUT = Object.freeze({
  baseWidth: 196,
  maxWidth: 224,
  badgeGap: 12,
  titleGap: 3,
  rowGap: 14,
  spiralGap: 30,
  padX: 16,
  padY: 16,
});

function spiralPoint(cx, cy, r, svgAngle) {
  return [roundCoordinate(cx + r * Math.cos(svgAngle)), roundCoordinate(cy + r * Math.sin(svgAngle))];
}

function interpolatePalette(palette, count) {
  if (!palette.length) return Array(count).fill("#2563eb");
  if (count <= 1) return [palette[0]];
  const stops = palette.length;
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const scaled = t * (stops - 1);
    const lo = Math.min(stops - 1, Math.floor(scaled));
    const hi = Math.min(stops - 1, lo + 1);
    const frac = scaled - lo;
    return frac === 0 ? palette[lo] : mixHex(palette[lo], palette[hi], frac);
  });
}

function buildCoreSegment({ cx, cy, aEnd, rBase, k }) {
  const halfGap = SPIRAL.radialGutter / 2;
  const rOutEnd = rBase + k * aEnd;
  const rInEnd = SPIRAL.eyeR;
  const dOutEnd = halfGap / Math.max(10, rOutEnd);
  const dInEnd = halfGap / Math.max(10, rInEnd);
  const endOutA = aEnd - dOutEnd;
  const endInA = aEnd - dInEnd;

  const outerPts = [];
  const innerPts = [];
  const steps = SPIRAL.samples;

  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const aOut = u * endOutA;
    const rArch = rBase + k * aOut;
    const rOut = SPIRAL.eyeR + (rArch - SPIRAL.eyeR) * Math.pow(u, 0.56);
    outerPts.push(spiralPoint(cx, cy, rOut, SPIRAL.startPhase + aOut));
  }

  for (let s = steps; s >= 0; s--) {
    const u = s / steps;
    const aIn = u * endInA;
    innerPts.push(spiralPoint(cx, cy, SPIRAL.eyeR, SPIRAL.startPhase + aIn));
  }

  const allPts = [...outerPts, ...innerPts];
  const pathD = allPts
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`)
    .join(" ") + " Z";

  // Specular outer rim highlight arc along the outer edge of the swirl
  const rimPts = outerPts.slice(Math.floor(steps * 0.2), steps);
  const rimD = rimPts
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`)
    .join(" ");

  // Place icon + numeral in the roomy heart of the core swirl (u ~ 0.68)
  const midU = 0.68;
  const midA = midU * endOutA;
  const midRArch = rBase + k * midA;
  const midROut = SPIRAL.eyeR + (midRArch - SPIRAL.eyeR) * Math.pow(midU, 0.56);
  const midR = (SPIRAL.eyeR + midROut) / 2;
  const midSvgA = SPIRAL.startPhase + midA;

  const gradStart = outerPts[Math.floor(steps * 0.15)];
  const gradEnd = outerPts[steps];

  return {
    pathD,
    rimD,
    center: spiralPoint(cx, cy, midR, midSvgA),
    gradStart,
    gradEnd,
    midR,
    midSvgA,
  };
}

function buildArcSegment({ cx, cy, aStart, aEnd, rBase, k, isLast }) {
  const halfGap = SPIRAL.radialGutter / 2;
  const rOutS = rBase + k * aStart;
  const rInS = rOutS - SPIRAL.bandWidth;
  const rOutE = rBase + k * aEnd;
  const rInE = rOutE - SPIRAL.bandWidth;

  const startOutA = aStart + halfGap / Math.max(10, rOutS);
  const endOutA = isLast ? aEnd : aEnd - halfGap / Math.max(10, rOutE);
  const startInA = aStart + halfGap / Math.max(10, rInS);
  const endInA = isLast ? aEnd : aEnd - halfGap / Math.max(10, rInE);

  const steps = SPIRAL.samples;
  const outerPts = [];
  const innerPts = [];

  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const a = startOutA + u * (endOutA - startOutA);
    const r = rBase + k * a;
    outerPts.push(spiralPoint(cx, cy, r, SPIRAL.startPhase + a));
  }

  for (let s = steps; s >= 0; s--) {
    const u = s / steps;
    const a = startInA + u * (endInA - startInA);
    const r = rBase + k * a - SPIRAL.bandWidth;
    innerPts.push(spiralPoint(cx, cy, r, SPIRAL.startPhase + a));
  }

  const allPts = [...outerPts, ...innerPts];
  const pathD = allPts
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`)
    .join(" ") + " Z";

  const rimPts = [];
  for (let s = 1; s < steps; s++) {
    const u = s / steps;
    const a = startOutA + u * (endOutA - startOutA);
    const r = rBase + k * a - 1.8;
    rimPts.push(spiralPoint(cx, cy, r, SPIRAL.startPhase + a));
  }
  const rimD = rimPts
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`)
    .join(" ");

  const midA = (aStart + aEnd) / 2;
  const midROut = rBase + k * midA;
  const midR = midROut - SPIRAL.bandWidth / 2;
  const midSvgA = SPIRAL.startPhase + midA;

  return {
    pathD,
    rimD,
    center: spiralPoint(cx, cy, midR, midSvgA),
    gradStart: outerPts[0],
    gradEnd: outerPts[steps],
    midR,
    midSvgA,
  };
}

export function layoutSegmentedSpiral(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const count = stages.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18.5, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const badgeSize = badgeDimensions("md").badgeSize;

  // 1. Measure uniform callout column width and row heights.
  let textColW = CALLOUT.baseWidth;
  for (const s of stages) {
    textColW = Math.max(
      textColW,
      wordFitWidth(s.label, titleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
      wordFitWidth(s.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
    );
  }
  textColW = evenCeil(Math.min(CALLOUT.maxWidth, textColW));

  const leftCount = Math.ceil(count / 2);
  const measuredStages = stages.map((stage, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const isLeft = index < leftCount;
    const rowIndex = isLeft ? index : index - leftCount;
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: textColW, wordCap: textColW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: textColW, wordCap: textColW, measureText });
    const textH = evenCeil(titleBlock.height + CALLOUT.titleGap + descBlock.height);
    const rowH = Math.max(badgeSize, textH);
    return { index, stage, numberText, isLeft, rowIndex, titleBlock, descBlock, textH, rowH };
  });

  // 2. Spiral bounding radius.
  const pitch = SPIRAL.bandWidth + SPIRAL.spiralGutter;
  const k = pitch / (2 * Math.PI);
  const rOutCoreEnd = SPIRAL.eyeR + SPIRAL.bandWidth;
  const rBase = rOutCoreEnd - k * SPIRAL.coreSweep;
  const maxOuterR = rBase + k * SPIRAL.totalSweep;
  const spiralR = evenCeil(maxOuterR + 4);
  const spiralDiameter = spiralR * 2;

  // 3. Column heights and canvas dimensions.
  const rowGap = CALLOUT.rowGap + geom.spacing;
  const leftItems = measuredStages.filter((s) => s.isLeft);
  const rightItems = measuredStages.filter((s) => !s.isLeft);
  const colHeight = (items) =>
    items.reduce((sum, item) => sum + item.rowH, 0) + Math.max(0, items.length - 1) * rowGap;

  const leftColH = colHeight(leftItems);
  const rightColH = colHeight(rightItems);
  const bodyH = Math.max(spiralDiameter, leftColH, rightColH);
  const height = evenCeil(bodyH + CALLOUT.padY * 2);
  const cy = roundCoordinate(height / 2);

  const sideColW = textColW + CALLOUT.badgeGap + badgeSize;
  const spiralGap = CALLOUT.spiralGap + geom.spacing * 2;
  const cx = evenCeil(CALLOUT.padX + sideColW + spiralGap + spiralR);
  const width = evenCeil(cx + spiralR + spiralGap + sideColW + CALLOUT.padX);

  // 4. Build exact Archimedean segment paths.
  const remainSweep = SPIRAL.totalSweep - SPIRAL.coreSweep;
  const stepSweep = remainSweep / Math.max(1, count - 1);

  const segments = measuredStages.map((item, index) => {
    const segGeom =
      index === 0
        ? buildCoreSegment({ cx, cy, aEnd: SPIRAL.coreSweep, rBase, k })
        : buildArcSegment({
            cx,
            cy,
            aStart: SPIRAL.coreSweep + (index - 1) * stepSweep,
            aEnd: SPIRAL.coreSweep + index * stepSweep,
            rBase,
            k,
            isLast: index === count - 1,
          });

    // Place icon centered in segment, with small crisp numeral tucked cleanly just beneath it
    const iconCenterY = roundCoordinate(segGeom.center[1] - 5);
    const numCenterY = roundCoordinate(segGeom.center[1] + 10);

    return {
      ...item,
      ...segGeom,
      iconX: roundCoordinate(segGeom.center[0] - SPIRAL.iconSize / 2),
      iconY: roundCoordinate(iconCenterY - SPIRAL.iconSize / 2),
      numX: segGeom.center[0],
      numY: numCenterY,
    };
  });

  // 5. Place left and right callout columns vertically centered on cy.
  const placeColumn = (items, isLeft) => {
    const totalH = colHeight(items);
    let curY = roundCoordinate(cy - totalH / 2);
    const badgeX = isLeft
      ? roundCoordinate(CALLOUT.padX + textColW + CALLOUT.badgeGap)
      : roundCoordinate(cx + spiralR + spiralGap);
    const textX = isLeft
      ? roundCoordinate(CALLOUT.padX + textColW)
      : roundCoordinate(badgeX + badgeSize + CALLOUT.badgeGap);

    return items.map((item) => {
      const rowTop = roundCoordinate(curY);
      const badgeY = roundCoordinate(rowTop + (item.rowH - badgeSize) / 2);
      const textTop = roundCoordinate(rowTop + (item.rowH - item.textH) / 2);
      const descTop = roundCoordinate(textTop + item.titleBlock.height + CALLOUT.titleGap);
      curY += item.rowH + rowGap;
      return {
        ...item,
        badgeX,
        badgeY,
        textX,
        textTop,
        descTop,
        anchor: isLeft ? "end" : "start",
      };
    });
  };

  const callouts = [...placeColumn(leftItems, true), ...placeColumn(rightItems, false)];

  return {
    width,
    height,
    cx,
    cy,
    eyeR: SPIRAL.eyeR,
    segments,
    callouts,
  };
}

export function SegmentedSpiralBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const basePalette = options.palette?.length ? options.palette : colors.palette;
  const stageColors = interpolatePalette(basePalette, layout.segments.length);

  return (
    <g className="cycle-segmented-expanding-spiral">
      <defs>
        {layout.segments.map((seg, index) => {
          const color = stageColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.16);
          const shaded = mixHex(color, colors.strong, isDark ? 0.3 : 0.18);
          const gradId = scopedId("spiral-seg-grad", [index, color, seg.gradStart[0], seg.gradEnd[0], isDark ? 1 : 0]);
          return (
            <linearGradient
              key={`grad-${seg.index}`}
              id={gradId}
              x1={seg.gradStart[0]}
              y1={seg.gradStart[1]}
              x2={seg.gradEnd[0]}
              y2={seg.gradEnd[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={shaded} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Subtle grounded shadow silhouette behind the expanding spiral */}
      {!isDark ? (
        <g className="spiral-shadow" transform="translate(0, 3)">
          {layout.segments.map((seg) => (
            <path
              key={`shadow-${seg.index}`}
              d={seg.pathD}
              fill={colors.strong}
              fillOpacity={0.09}
            />
          ))}
        </g>
      ) : null}

      {/* Layer 2: Segmented Archimedean spiral bands with directional bevel shading, icons & numerals */}
      <g className="spiral-segments">
        {layout.segments.map((seg, index) => {
          const color = stageColors[index];
          const ink = textOn(color);
          const gradId = scopedId("spiral-seg-grad", [index, color, seg.gradStart[0], seg.gradEnd[0], isDark ? 1 : 0]);

          return (
            <g key={`seg-${seg.index}`} className="spiral-segment">
              <path d={seg.pathD} fill={`url(#${gradId})`} />
              <path
                d={seg.rimD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={isDark ? 0.16 : 0.28}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
              <StableIcon
                icon={seg.stage.icon}
                x={seg.iconX}
                y={seg.iconY}
                size={SPIRAL.iconSize}
                color={ink}
              />
              <text
                x={seg.numX}
                y={centeredBaseline(seg.numY - SPIRAL.numSize / 2, { size: SPIRAL.numSize, lineSpacing: SPIRAL.numSize })}
                textAnchor="middle"
                fontSize={SPIRAL.numSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
                fillOpacity={0.9}
              >
                {seg.numberText}
              </text>
            </g>
          );
        })}

        {/* Quiet center eye accent dot */}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={4}
          fill={stageColors[0]}
          fillOpacity={0.28}
        />
      </g>

      {/* Layer 3: Symmetrically flanked left & right callout columns */}
      <g className="spiral-callouts">
        {layout.callouts.map((item) => {
          const color = stageColors[item.index];
          return (
            <g key={`callout-${item.index}`} className="spiral-callout">
              <Badge
                x={item.badgeX}
                y={item.badgeY}
                size="md"
                radius="full"
                variant="solid"
                color={color}
                icon={item.stage.icon}
                count={item.index + 1}
              />
              <TextLines
                textLines={item.titleBlock}
                x={item.textX}
                y={item.textTop}
                anchor={item.anchor}
                textColor={colors.strong}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.textX}
                y={item.descTop}
                anchor={item.anchor}
                textColor={colors.muted}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
