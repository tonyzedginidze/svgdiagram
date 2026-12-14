import React from "react";
import {
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentPaint,
  evenCeil,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// 4x4 quarter-circle origami blossom geometry: cell radius S, icon size, crease shadow width.
const BLOSSOM = Object.freeze({
  cellSize: 80,
  iconSize: 30,
  creaseShadowW: 16,
  originPinR: 4.5,
});

// Flanking callout columns and horizontal leaders.
const CALLOUT = Object.freeze({
  baseWidth: 214,
  titleGap: 4,
  pillGap: 8,
  leaderLength: 32,
  leaderGap: 8,
  minRowGap: 20,
  padX: 18,
  padY: 16,
});

// Reading order: 0 = top-left, 1 = top-right, 2 = bottom-left, 3 = bottom-right.
const QUADRANT_SIGNS = Object.freeze([
  Object.freeze({ sx: -1, sy: -1 }),
  Object.freeze({ sx: 1, sy: -1 }),
  Object.freeze({ sx: -1, sy: 1 }),
  Object.freeze({ sx: 1, sy: 1 }),
]);

// Build a quarter-circle wedge from 90-degree corner (ox, oy) to two axis endpoints p1 and p2
// with exact SVG arc sweep so the arc always bows convexly outward away from (ox, oy).
function quarterCirclePath(ox, oy, p1, p2, r) {
  // Cross product (p1 - o) x (p2 - o) in SVG coords (+y down): positive means clockwise (sweep = 1).
  const cross = (p1[0] - ox) * (p2[1] - oy) - (p1[1] - oy) * (p2[0] - ox);
  const sweep = cross > 0 ? 1 : 0;
  return [
    `M ${roundCoordinate(ox)} ${roundCoordinate(oy)}`,
    `L ${roundCoordinate(p1[0])} ${roundCoordinate(p1[1])}`,
    `A ${r} ${r} 0 0 ${sweep} ${roundCoordinate(p2[0])} ${roundCoordinate(p2[1])}`,
    "Z",
  ].join(" ");
}

function quarterArcOnly(ox, oy, p1, p2, r) {
  const cross = (p1[0] - ox) * (p2[1] - oy) - (p1[1] - oy) * (p2[0] - ox);
  const sweep = cross > 0 ? 1 : 0;
  return `M ${roundCoordinate(p1[0])} ${roundCoordinate(p1[1])} A ${r} ${r} 0 0 ${sweep} ${roundCoordinate(p2[0])} ${roundCoordinate(p2[1])}`;
}

export function layoutQuadrantTrumpet(parameters, measureText, options = {}) {
  const { quadrants } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;

  // 1. Measure uniform callout column width.
  let colWidth = CALLOUT.baseWidth;
  for (const q of quadrants) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(q.label, titleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
      wordFitWidth(q.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  // 2. Measure every quadrant's pill, title, and description block.
  const measured = quadrants.map((q, index) => {
    const { sx, sy } = QUADRANT_SIGNS[index];
    const side = sx < 0 ? "left" : "right";
    const numberText = String(index + 1).padStart(2, "0");
    const numPill = measurePill(numberText, { size: "sm", measureText });
    const titleMaxW = Math.max(80, colWidth - numPill.width - CALLOUT.pillGap);
    const titleBlock = wrapLines(q.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: colWidth, measureText });
    const descBlock = wrapLines(q.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerH = Math.max(numPill.height, titleBlock.height);
    const blockH = evenCeil(headerH + CALLOUT.titleGap + descBlock.height);
    return { index, quadrant: q, sx, sy, side, numberText, numPill, titleBlock, descBlock, headerH, blockH };
  });

  // 3. Size vertical height from both the 4S blossom and the taller flanking callout column.
  const S = BLOSSOM.cellSize;
  const blossomSize = 4 * S;
  const rowGap = evenCeil(CALLOUT.minRowGap + geom.spacing * 2);

  const leftColH = measured[0].blockH + rowGap + measured[2].blockH;
  const rightColH = measured[1].blockH + rowGap + measured[3].blockH;
  const contentH = Math.max(blossomSize, leftColH, rightColH);

  const height = evenCeil(contentH + CALLOUT.padY * 2);
  const cy = roundCoordinate(height / 2);

  const cx = evenCeil(CALLOUT.padX + colWidth + CALLOUT.leaderGap + CALLOUT.leaderLength + 2 * S);
  const width = evenCeil(cx + 2 * S + CALLOUT.leaderLength + CALLOUT.leaderGap + colWidth + CALLOUT.padX);

  const leftColEdgeX = roundCoordinate(cx - 2 * S - CALLOUT.leaderLength - CALLOUT.leaderGap);
  const rightColEdgeX = roundCoordinate(cx + 2 * S + CALLOUT.leaderLength + CALLOUT.leaderGap);

  // 4. Build all 4 quadrants' core petal, vertical wing, horizontal wing, crease shadow, and aligned callouts.
  const items = measured.map((item) => {
    const { sx, sy } = item;
    const isRight = sx > 0;

    // Core quarter-circle: 90-deg corner at (cx + sx*S, cy), endpoints at (cx, cy) and (cx + sx*S, cy + sy*S).
    const coreCorner = [cx + sx * S, cy];
    const origin = [cx, cy];
    const hinge = [cx + sx * S, cy + sy * S];
    const coreD = quarterCirclePath(coreCorner[0], coreCorner[1], origin, hinge, S);

    // Subtle inner specular highlight along the core petal's curved arc (inset by 1.5px).
    const coreRimD = quarterArcOnly(
      coreCorner[0],
      coreCorner[1],
      [cx + sx * 1.5, cy + sy * 1.5],
      [cx + sx * (S - 1.5), cy + sy * (S - 1.5)],
      S - 1.5,
    );

    // Vertical outer trumpet wing: 90-deg corner at hinge (cx + sx*S, cy + sy*S).
    const vWingEnd = [cx + sx * S, cy + sy * 2 * S];
    const vWingIn = [cx, cy + sy * S];
    const vWingD = quarterCirclePath(hinge[0], hinge[1], vWingEnd, vWingIn, S);

    // Horizontal outer trumpet wing: 90-deg corner at hinge (cx + sx*S, cy + sy*S).
    const hWingEnd = [cx + sx * 2 * S, cy + sy * S];
    const hWingIn = [cx + sx * S, cy];
    const hWingD = quarterCirclePath(hinge[0], hinge[1], hWingEnd, hWingIn, S);

    // Optical icon center: exact centroid of the core quarter-circle.
    const iconCx = roundCoordinate(cx + sx * S * 0.56);
    const iconCy = roundCoordinate(cy + sy * S * 0.43);

    // Callout vertical anchor aligned with the outer horizontal trumpet wing's mid-band.
    const idealMidY = roundCoordinate(cy + sy * S * 0.62);
    const topY = sy < 0
      ? roundCoordinate(Math.min(idealMidY - item.headerH / 2, cy - rowGap / 2 - item.blockH))
      : roundCoordinate(Math.max(idealMidY - item.headerH / 2, cy + rowGap / 2));
    const headerMidY = roundCoordinate(topY + item.headerH / 2);

    // Exact outer arc intersection on the horizontal outer wing at y = clampedAttachY.
    const clampedAttachY = Math.max(
      Math.min(cy, cy + sy * S) + 14,
      Math.min(Math.max(cy, cy + sy * S) - 14, headerMidY),
    );
    const dyFromHinge = clampedAttachY - hinge[1];
    const arcReachX = Math.sqrt(Math.max(0, S * S - dyFromHinge * dyFromHinge));
    const attachX = roundCoordinate(hinge[0] + sx * (arcReachX + 6));
    const attachY = roundCoordinate(clampedAttachY);

    const colEdgeX = isRight ? rightColEdgeX : leftColEdgeX;
    const leaderEndX = roundCoordinate(colEdgeX + (isRight ? -CALLOUT.leaderGap : CALLOUT.leaderGap));
    const kneeX = roundCoordinate((attachX + leaderEndX) / 2);
    const leaderPoints = Math.abs(attachY - headerMidY) <= 3
      ? [[attachX, headerMidY], [leaderEndX, headerMidY]]
      : [[attachX, attachY], [kneeX, attachY], [kneeX, headerMidY], [leaderEndX, headerMidY]];

    const pillX = isRight ? rightColEdgeX : roundCoordinate(leftColEdgeX - item.numPill.width);
    const titleX = isRight
      ? roundCoordinate(rightColEdgeX + item.numPill.width + CALLOUT.pillGap)
      : roundCoordinate(leftColEdgeX - item.numPill.width - CALLOUT.pillGap);
    const descX = isRight ? rightColEdgeX : leftColEdgeX;
    const textAnchor = isRight ? "start" : "end";

    // Crease shadow rectangle along the shared vertical fold seam x = cx + sx*S (clipped to hWingD).
    const creaseX = sx > 0 ? roundCoordinate(hinge[0]) : roundCoordinate(hinge[0] - BLOSSOM.creaseShadowW);
    const creaseY = roundCoordinate(Math.min(cy, hinge[1]));

    return {
      ...item,
      coreD,
      coreRimD,
      vWingD,
      hWingD,
      hinge: [roundCoordinate(hinge[0]), roundCoordinate(hinge[1])],
      iconX: roundCoordinate(iconCx - BLOSSOM.iconSize / 2),
      iconY: roundCoordinate(iconCy - BLOSSOM.iconSize / 2),
      topY,
      headerMidY,
      attachX,
      attachY: Math.abs(attachY - headerMidY) <= 3 ? headerMidY : attachY,
      leaderPoints,
      pillX,
      titleX,
      descX,
      textAnchor,
      creaseX,
      creaseY,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    cellSize: S,
    items,
  };
}

export function QuadrantTrumpetBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const quadColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const S = layout.cellSize;

  return (
    <g className="matrix-quadrant-trumpet-petals">
      <defs>
        {layout.items.map((item, index) => {
          const color = quadColors[index];
          const coreLit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.22);
          const coreMid = color;
          const coreDeep = mixHex(color, colors.strong, isDark ? 0.28 : 0.16);

          const wingDeep = mixHex(color, colors.strong, isDark ? 0.48 : 0.44);
          const wingMid = mixHex(color, colors.strong, isDark ? 0.36 : 0.30);

          const coreGradId = scopedId("trumpet-core", [index, color, layout.cx, isDark ? 1 : 0]);
          const wingGradId = scopedId("trumpet-wing", [index, color, layout.cx, isDark ? 1 : 0]);
          const hWingClipId = scopedId("trumpet-hclip", [index, item.hinge[0], item.hinge[1]]);
          const creaseGradId = scopedId("trumpet-crease", [index, item.sx, color, isDark ? 1 : 0]);

          const gx1 = roundCoordinate(layout.cx + item.sx * S * 0.1);
          const gy1 = roundCoordinate(layout.cy + item.sy * S * 0.1);
          const gx2 = roundCoordinate(layout.cx + item.sx * S);
          const gy2 = roundCoordinate(layout.cy + item.sy * S);

          const wgx1 = item.hinge[0];
          const wgy1 = item.hinge[1];
          const wgx2 = roundCoordinate(item.hinge[0] + item.sx * S);
          const wgy2 = roundCoordinate(item.hinge[1] + item.sy * S);

          const cStartX = item.sx > 0 ? item.hinge[0] : item.hinge[0];
          const cEndX = roundCoordinate(item.hinge[0] + item.sx * BLOSSOM.creaseShadowW);

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={coreGradId}
                x1={gx1}
                y1={gy1}
                x2={gx2}
                y2={gy2}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={coreLit} />
                <stop offset="55%" stopColor={coreMid} />
                <stop offset="100%" stopColor={coreDeep} />
              </linearGradient>
              <linearGradient
                id={wingGradId}
                x1={wgx1}
                y1={wgy1}
                x2={wgx2}
                y2={wgy2}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={wingDeep} />
                <stop offset="100%" stopColor={wingMid} />
              </linearGradient>
              <clipPath id={hWingClipId}>
                <path d={item.hWingD} />
              </clipPath>
              <linearGradient
                id={creaseGradId}
                x1={cStartX}
                y1="0"
                x2={cEndX}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={colors.strong} stopOpacity={isDark ? 0.36 : 0.24} />
                <stop offset="100%" stopColor={colors.strong} stopOpacity="0" />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Darker folded-back outer trumpet wings (vertical + horizontal pairs) */}
      <g className="trumpet-outer-wings">
        {layout.items.map((item, index) => {
          const color = quadColors[index];
          const wingGradId = scopedId("trumpet-wing", [index, color, layout.cx, isDark ? 1 : 0]);
          const hWingClipId = scopedId("trumpet-hclip", [index, item.hinge[0], item.hinge[1]]);
          const creaseGradId = scopedId("trumpet-crease", [index, item.sx, color, isDark ? 1 : 0]);

          return (
            <g key={`wings-${item.index}`}>
              <path d={item.vWingD} fill={`url(#${wingGradId})`} />
              <path d={item.hWingD} fill={`url(#${wingGradId})`} />
              <g clipPath={`url(#${hWingClipId})`}>
                <rect
                  x={item.creaseX}
                  y={item.creaseY}
                  width={BLOSSOM.creaseShadowW}
                  height={S}
                  fill={`url(#${creaseGradId})`}
                />
              </g>
            </g>
          );
        })}
      </g>

      {/* Layer 2: Bright front-facing core quarter-circle petals, specular rims, and icons */}
      <g className="trumpet-core-petals">
        {layout.items.map((item, index) => {
          const color = quadColors[index];
          const coreGradId = scopedId("trumpet-core", [index, color, layout.cx, isDark ? 1 : 0]);
          const iconInk = textOn(color);

          return (
            <g key={`core-${item.index}`}>
              <path d={item.coreD} fill={`url(#${coreGradId})`} />
              {!isDark ? (
                <path
                  d={item.coreRimD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.32}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                />
              ) : null}
              <StableIcon
                icon={item.quadrant.icon}
                x={item.iconX}
                y={item.iconY}
                size={BLOSSOM.iconSize}
                color={iconInk}
              />
            </g>
          );
        })}
        {/* Quiet central fold seam and registration pin */}
        <line
          x1={roundCoordinate(layout.cx - S)}
          y1={layout.cy}
          x2={roundCoordinate(layout.cx + S)}
          y2={layout.cy}
          stroke={colors.surface}
          strokeOpacity={isDark ? 0.2 : 0.45}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={BLOSSOM.originPinR}
          fill={colors.surface}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
      </g>

      {/* Layer 3: Flanking numbered callouts with horizontal trumpet-wing leaders */}
      <g className="trumpet-callouts">
        {layout.items.map((item, index) => {
          const color = quadColors[index];
          const titleInk = accentPaint(color, "outline", theme).text;
          const titleY = roundCoordinate(item.topY + (item.headerH - item.titleBlock.height) / 2);
          const pillY = roundCoordinate(item.topY + (item.headerH - item.numPill.height) / 2);
          const descY = roundCoordinate(item.topY + item.headerH + CALLOUT.titleGap);
          const isStraight = item.leaderPoints.length === 2;

          return (
            <g key={`callout-${item.index}`} className="trumpet-callout">
              {isStraight ? (
                <Connector
                  x1={item.leaderPoints[0][0]}
                  y1={item.leaderPoints[0][1]}
                  x2={item.leaderPoints[1][0]}
                  y2={item.leaderPoints[1][1]}
                  color={mixHex(color, colors.line, 0.45)}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
              ) : (
                <Connector
                  points={item.leaderPoints}
                  route="orthogonal"
                  color={mixHex(color, colors.line, 0.45)}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
              )}
              <Marker
                x={item.attachX}
                y={item.attachY}
                size="sm"
                kind="ring"
                color={color}
                backdrop={colors.surface}
              />
              <Pill
                pill={item.numPill}
                x={item.pillX}
                y={pillY}
                color={color}
                variant="tint"
              />
              <TextLines
                textLines={item.titleBlock}
                x={item.titleX}
                y={titleY}
                anchor={item.textAnchor}
                textColor={titleInk}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.descX}
                y={descY}
                anchor={item.textAnchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
