import React from "react";
import {
  Icon, Pill, TYPE_SCALE, TitleBlock, accentPaint, evenCeil, itemColors, measurePill, mixHex,
  offsetBand, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Radii, band half-widths, and spacing for the three braided circular loops.
const LOOP = Object.freeze({
  sideRadius: 72,
  centerRadius: 100,
  gap: 38,
  sideHalf: 9,
  centerHalf: 10.5,
  overpassGap: 5,
  bevelDrop: 4,
  bevelShift: 1.5,
  sideIcon: 36,
  centerIcon: 46,
  medallionInset: 14,
});
// Arrowhead proportions at the ends of the left and right outer loops.
const ARROW = Object.freeze({ length: 24, wingWidth: 19, barbBack: 5 });
// Alternating top-bottom-top stage captions and step number pills.
const CAPTION = Object.freeze({ maxWidth: 210, wordCap: 248, titleGap: 4, pillGap: 8, loopGap: 18, centerClearance: 16 });

const DEG = Math.PI / 180;
const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polyPath = (points) => `M${points.map(([x, y]) => pt(x, y)).join("L")}Z`;

function cubicPoint(p0, c1, c2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
  ];
}

// Builds the left braided loop centerline (from the upper-left tangent on C2, down-left via a C1-continuous S-curve to
// C1's lower-right, then clockwise around C1 to the arrowhead base at ~2 o'clock) plus its tangent-aligned arrowhead.
function buildLeftLoop(cx1, cx2, cy) {
  const r1 = LOOP.sideRadius;
  const r2 = LOOP.centerRadius;
  const aJoin = 198 * DEG; // upper-left of C2 (18 deg above 9 o'clock)
  const aLeave = 62 * DEG; // lower-right of C1
  const aTip = 342 * DEG; // ~2 o'clock on C1, pointing down-right toward C2
  const aBase = aTip - (ARROW.length * 0.85) / r1;

  const pJoin = [cx2 + r2 * Math.cos(aJoin), cy + r2 * Math.sin(aJoin)];
  const pLeave = [cx1 + r1 * Math.cos(aLeave), cy + r1 * Math.sin(aLeave)];
  // Tangents going backward along travel direction (from pJoin to pLeave):
  // At C2 (clockwise is (-sin, cos), so backward is (+sin, -cos) -> down-left).
  const tJoin = [Math.sin(aJoin), -Math.cos(aJoin)];
  // At C1 (clockwise is (-sin, cos), so arriving into C1 clockwise has direction (-sin, cos)).
  const tLeave = [-Math.sin(aLeave), Math.cos(aLeave)];
  const span = Math.hypot(pLeave[0] - pJoin[0], pLeave[1] - pJoin[1]);
  const handle = span * 0.42;
  const c1 = [pJoin[0] + tJoin[0] * handle, pJoin[1] + tJoin[1] * handle];
  const c2 = [pLeave[0] - tLeave[0] * handle, pLeave[1] - tLeave[1] * handle];

  const centerline = [];
  const sSteps = 22;
  for (let i = 0; i <= sSteps; i += 1) {
    centerline.push(cubicPoint(pJoin, c1, c2, pLeave, i / sSteps));
  }
  const arcSteps = 44;
  for (let i = 1; i <= arcSteps; i += 1) {
    const a = aLeave + (aBase - aLeave) * (i / arcSteps);
    centerline.push([cx1 + r1 * Math.cos(a), cy + r1 * Math.sin(a)]);
  }

  const band = offsetBand(centerline, LOOP.sideHalf);
  const tip = [cx1 + r1 * Math.cos(aTip), cy + r1 * Math.sin(aTip)];
  const base = centerline.at(-1);
  const ux = -Math.sin(aBase);
  const uy = Math.cos(aBase);
  const nx = uy;
  const ny = -ux;
  const barbCenter = [base[0] - ux * ARROW.barbBack, base[1] - uy * ARROW.barbBack];
  const leftWing = [barbCenter[0] + nx * ARROW.wingWidth, barbCenter[1] + ny * ARROW.wingWidth];
  const rightWing = [barbCenter[0] - nx * ARROW.wingWidth, barbCenter[1] - ny * ARROW.wingWidth];
  const arrowPoints = [
    band.left.at(-1),
    leftWing,
    tip,
    rightWing,
    band.right.at(-1),
  ];

  // Combine band and arrowhead into one seamless closed polygon.
  const combinedPoints = [
    ...band.left,
    leftWing,
    tip,
    rightWing,
    ...[...band.right].reverse(),
  ];

  return { centerline, combinedPoints, arrowPoints };
}

function rotate180(points, cx, cy) {
  return points.map(([x, y]) => [roundCoordinate(2 * cx - x), roundCoordinate(2 * cy - y)]);
}

// Closed circular ring as an even-odd compound path (outer circle clockwise, inner circle counter-clockwise).
function ringPath(cx, cy, rOuter, rInner) {
  const outer = `M${pt(cx - rOuter, cy)}A${rOuter} ${rOuter} 0 1 1 ${pt(cx + rOuter, cy)}A${rOuter} ${rOuter} 0 1 1 ${pt(cx - rOuter, cy)}Z`;
  const inner = `M${pt(cx - rInner, cy)}A${rInner} ${rInner} 0 1 0 ${pt(cx + rInner, cy)}A${rInner} ${rInner} 0 1 0 ${pt(cx - rInner, cy)}Z`;
  return `${outer}${inner}`;
}

// Raised bevel copy shifted slightly down-right for crisp 3D ribbon thickness.
function shiftedPoints(points, dx, dy) {
  return points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
}

export function layoutTripleLoop(stages, measureText, options = {}) {
  const treatment = styleGeometry({
    cardFill: "solid",
    borderWeight: "none",
    shadow: "none",
    spacing: "balanced",
    typography: options.typography || "balanced",
  });
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: CAPTION.titleGap };

  const measured = stages.map((stage, index) => {
    const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
    const textBlock = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      { maxWidth: CAPTION.maxWidth, wordCap: Math.ceil(CAPTION.wordCap * treatment.textScale), measureText, style: blockStyle },
    );
    const blockWidth = Math.max(pill.width, textBlock.width);
    const blockHeight = pill.height + CAPTION.pillGap + textBlock.height;
    return { ...stage, pill, textBlock, blockWidth, blockHeight };
  });

  const stepX = LOOP.sideRadius + LOOP.centerRadius + LOOP.gap;
  const sideOuter = LOOP.sideRadius + LOOP.sideHalf + LOOP.bevelShift;
  const centerOuter = LOOP.centerRadius + LOOP.centerHalf;

  const leftReach = Math.max(sideOuter, measured[0].blockWidth / 2);
  const rightReach = Math.max(sideOuter, measured[2].blockWidth / 2);
  const cx1 = evenCeil(leftReach + 4);
  const cx2 = evenCeil(cx1 + stepX);
  const cx3 = evenCeil(cx2 + stepX);

  const topBlockHeight = Math.max(measured[0].blockHeight, measured[2].blockHeight);
  // Ensure top captions sit clear above the side loops AND clear of the larger center ring.
  const minCyFromTopText = topBlockHeight + CAPTION.loopGap + LOOP.sideRadius + LOOP.sideHalf;
  const minCyFromCenter = centerOuter + 8;
  // Also check horizontal clearance between outer caption inner edges and the center circle's upper flank.
  const leftCaptionRight = cx1 + measured[0].blockWidth / 2;
  const rightCaptionLeft = cx3 - measured[2].blockWidth / 2;
  const minHorizGap = Math.min(cx2 - leftCaptionRight, rightCaptionLeft - cx2);
  const centerClearRadius = centerOuter + CAPTION.centerClearance;
  const extraLift = minHorizGap < centerClearRadius
    ? Math.ceil(Math.sqrt(centerClearRadius * centerClearRadius - Math.max(0, minHorizGap) * Math.max(0, minHorizGap))) + topBlockHeight + 4
    : 0;

  const cy = evenCeil(Math.max(minCyFromTopText, minCyFromCenter, extraLift));

  const leftLoop = buildLeftLoop(cx1, cx2, cy);
  const rightLoopPoints = rotate180(leftLoop.combinedPoints, cx2, cy);
  const leftPath = polyPath(leftLoop.combinedPoints);
  const rightPath = polyPath(rightLoopPoints);
  const leftBevelPath = polyPath(shiftedPoints(leftLoop.combinedPoints, LOOP.bevelShift, LOOP.bevelDrop));
  const rightBevelPath = polyPath(shiftedPoints(rightLoopPoints, LOOP.bevelShift, LOOP.bevelDrop));

  const centers = [cx1, cx2, cx3];
  const captionBlocks = measured.map((item, index) => {
    const cx = centers[index];
    const isBottom = index === 1;
    const blockTop = isBottom
      ? evenCeil(cy + centerOuter + LOOP.bevelDrop + CAPTION.loopGap)
      : evenCeil(cy - LOOP.sideRadius - LOOP.sideHalf - CAPTION.loopGap - item.blockHeight);
    return {
      ...item,
      cx,
      isBottom,
      pillX: roundCoordinate(cx - item.pill.width / 2),
      pillY: blockTop,
      textX: cx,
      textY: roundCoordinate(blockTop + item.pill.height + CAPTION.pillGap),
    };
  });

  const bottomEdge = Math.max(
    cy + centerOuter + LOOP.bevelDrop,
    captionBlocks[1].pillY + captionBlocks[1].blockHeight,
  );
  const width = evenCeil(Math.max(cx3 + rightReach + 4, cx2 + measured[1].blockWidth / 2 + 4));
  const height = evenCeil(bottomEdge + 6);

  return {
    width,
    height,
    cx1,
    cx2,
    cx3,
    cy,
    leftPath,
    rightPath,
    leftBevelPath,
    rightBevelPath,
    centerRingPath: ringPath(cx2, cy, LOOP.centerRadius + LOOP.centerHalf, LOOP.centerRadius - LOOP.centerHalf),
    centerBevelPath: ringPath(
      cx2 + LOOP.bevelShift,
      cy + LOOP.bevelDrop,
      LOOP.centerRadius + LOOP.centerHalf,
      LOOP.centerRadius - LOOP.centerHalf,
    ),
    captionBlocks,
  };
}

function InnerMedallion({ cx, cy, radius, icon, iconSize, color, theme }) {
  const { fill, icon: iconColor } = accentPaint(color, "tint", theme);
  const rim = mixHex(color, theme.colors.surface, theme.mode === "dark" ? 0.65 : 0.78);
  return (
    <g>
      <circle cx={cx} cy={cy} r={radius} fill={fill} stroke={rim} strokeWidth={1.5} />
      <Icon
        icon={icon}
        x={roundCoordinate(cx - iconSize / 2)}
        y={roundCoordinate(cy - iconSize / 2)}
        size={iconSize}
        color={iconColor}
      />
    </g>
  );
}

export function TripleLoopBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const stageColors = options.colors === "palette"
    ? itemColors(3, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : (() => {
      // Calm one-hue progression with the central core loop anchoring the deepest shade.
      const ramp = rampColors(baseAccent, 3, { faintest: 0.42, deepest: 0.04, theme });
      return [ramp[0], ramp[2], ramp[1]];
    })();

  const [cLeft, cCenter, cRight] = stageColors;
  const bevel = (color) => mixHex(color, shade, dark ? 0.42 : 0.30);
  const sheenTop = (color) => mixHex(color, light, dark ? 0.14 : 0.24);

  const maskId = scopedId("triple-loop-overpass", [layout.cx2, layout.cy, LOOP.centerRadius, LOOP.centerHalf, LOOP.overpassGap]);
  const tailsClipId = scopedId("triple-loop-tails-clip", [layout.cx1, layout.cx2, layout.cx3, layout.cy]);
  const gradLeftId = scopedId("triple-loop-grad-l", [cLeft, light]);
  const gradCenterId = scopedId("triple-loop-grad-c", [cCenter, light]);
  const gradRightId = scopedId("triple-loop-grad-r", [cRight, light]);

  const maskStrokeWidth = LOOP.centerHalf * 2 + LOOP.overpassGap * 2;
  const shadowStrokeWidth = LOOP.centerHalf * 2 + LOOP.overpassGap * 2 + 8;

  return (
    <g>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={layout.width} height={layout.height}>
          <rect x={0} y={0} width={layout.width} height={layout.height} fill="#ffffff" />
          <circle cx={layout.cx2} cy={layout.cy} r={LOOP.centerRadius} fill="none" stroke="#000000" strokeWidth={maskStrokeWidth} />
          {!dark && (
            <circle cx={layout.cx2 + LOOP.bevelShift} cy={layout.cy + LOOP.bevelDrop} r={LOOP.centerRadius} fill="none" stroke="#000000" strokeWidth={maskStrokeWidth} />
          )}
        </mask>
        <clipPath id={tailsClipId}>
          <path d={layout.leftPath} />
          <path d={layout.rightPath} />
        </clipPath>
        <linearGradient id={gradLeftId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sheenTop(cLeft)} />
          <stop offset="0.45" stopColor={cLeft} />
          <stop offset="1" stopColor={mixHex(cLeft, shade, 0.10)} />
        </linearGradient>
        <linearGradient id={gradCenterId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sheenTop(cCenter)} />
          <stop offset="0.45" stopColor={cCenter} />
          <stop offset="1" stopColor={mixHex(cCenter, shade, 0.12)} />
        </linearGradient>
        <linearGradient id={gradRightId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sheenTop(cRight)} />
          <stop offset="0.45" stopColor={cRight} />
          <stop offset="1" stopColor={mixHex(cRight, shade, 0.10)} />
        </linearGradient>
      </defs>

      {/* Inner icon medallions */}
      <InnerMedallion
        cx={layout.cx1}
        cy={layout.cy}
        radius={LOOP.sideRadius - LOOP.sideHalf - LOOP.medallionInset}
        icon={layout.captionBlocks[0].icon}
        iconSize={LOOP.sideIcon}
        color={cLeft}
        theme={theme}
      />
      <InnerMedallion
        cx={layout.cx2}
        cy={layout.cy}
        radius={LOOP.centerRadius - LOOP.centerHalf - LOOP.medallionInset}
        icon={layout.captionBlocks[1].icon}
        iconSize={LOOP.centerIcon}
        color={cCenter}
        theme={theme}
      />
      <InnerMedallion
        cx={layout.cx3}
        cy={layout.cy}
        radius={LOOP.sideRadius - LOOP.sideHalf - LOOP.medallionInset}
        icon={layout.captionBlocks[2].icon}
        iconSize={LOOP.sideIcon}
        color={cRight}
        theme={theme}
      />

      {/* Underpassing left & right S-curve loops with crisp braided mask cutout */}
      <g mask={`url(#${maskId})`}>
        {!dark && <path d={layout.leftBevelPath} fill={bevel(cLeft)} />}
        <path d={layout.leftPath} fill={`url(#${gradLeftId})`} />
        {!dark && <path d={layout.rightBevelPath} fill={bevel(cRight)} />}
        <path d={layout.rightPath} fill={`url(#${gradRightId})`} />
        {/* Subtle cast shadow clipped strictly to the underpassing S-tails */}
        {!dark && (
          <g clipPath={`url(#${tailsClipId})`}>
            <circle
              cx={layout.cx2}
              cy={layout.cy}
              r={LOOP.centerRadius}
              fill="none"
              stroke={theme.colors.strong}
              strokeWidth={shadowStrokeWidth}
              opacity={0.14}
            />
          </g>
        )}
      </g>

      {/* Overpassing central core loop */}
      {!dark && <path d={layout.centerBevelPath} fill={bevel(cCenter)} fillRule="evenodd" />}
      <path d={layout.centerRingPath} fill={`url(#${gradCenterId})`} fillRule="evenodd" />

      {/* Alternating top / bottom / top stage captions with step pills */}
      {layout.captionBlocks.map((block, index) => (
        <g key={index}>
          <Pill variant="tint" pill={block.pill} x={block.pillX} y={block.pillY} color={stageColors[index]} />
          <TitleBlock titleBlock={block.textBlock} x={block.textX} y={block.textY} anchor="middle" />
        </g>
      ))}
    </g>
  );
}
