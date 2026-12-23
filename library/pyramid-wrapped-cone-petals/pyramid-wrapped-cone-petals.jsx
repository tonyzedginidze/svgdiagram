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

// Sculpted origami-wrapped cone geometry: height, base half-width, base curve dip, and icon size.
const CONE = Object.freeze({
  height: 292,
  halfWidth: 162,
  baseDip: 40,
  iconSize: 26,
  shadowOffset: 13,
});

// Flanking callout columns (3 left, 2 right), leaders, and schematic note.
const CALLOUT = Object.freeze({
  baseWidth: 214,
  rowGap: 18,
  titleGap: 4,
  pillGap: 8,
  coneGap: 36,
  leaderGap: 8,
  padX: 16,
  padY: 16,
  noteGap: 14,
});

const SCHEMATIC_NOTE = "Schematic shape";

// Side assignment matching the alternating wrap faces:
// 0 (apex) -> left top, 1 (upper-left) -> left mid, 2 (mid-right) -> right top,
// 3 (lower-left) -> left bottom, 4 (base-right) -> right bottom.
const LAYER_SIDES = Object.freeze(["left", "left", "right", "left", "right"]);

// Build the unified rounded-cone silhouette and the 5 overlapping origami wrap paths + cast shadows.
function buildWrappedConeGeometry(cx, yTop) {
  const H = CONE.height;
  const W = CONE.halfWidth;
  const dip = CONE.baseDip;
  const yBase = yTop + H;

  // Helper: point on the linear cone flank at fraction t in [0, 1], side -1 (left) or +1 (right).
  const flank = (t, dir, extraX = 0) => [
    roundCoordinate(cx + dir * (t * W + extraX)),
    roundCoordinate(yTop + t * H),
  ];

  // Unified outer cone silhouette with smoothly rounded apex and broad curved base.
  const apexL = flank(0.055, -1);
  const apexR = flank(0.055, 1);
  const baseL = flank(0.86, -1);
  const baseR = flank(0.86, 1);
  const footL = [roundCoordinate(cx - W * 0.72), roundCoordinate(yBase + dip * 0.56)];
  const footR = [roundCoordinate(cx + W * 0.72), roundCoordinate(yBase + dip * 0.56)];

  const coneClipD = [
    `M ${apexL[0]} ${apexL[1]}`,
    `Q ${roundCoordinate(cx)} ${roundCoordinate(yTop - 6)} ${apexR[0]} ${apexR[1]}`,
    `L ${baseR[0]} ${baseR[1]}`,
    `C ${roundCoordinate(cx + W * 1.04)} ${roundCoordinate(yBase + dip * 0.14)} ${roundCoordinate(cx + W * 0.96)} ${roundCoordinate(yBase + dip * 0.44)} ${footR[0]} ${footR[1]}`,
    `Q ${roundCoordinate(cx)} ${roundCoordinate(yBase + dip * 1.16)} ${footL[0]} ${footL[1]}`,
    `C ${roundCoordinate(cx - W * 0.96)} ${roundCoordinate(yBase + dip * 0.44)} ${roundCoordinate(cx - W * 1.04)} ${roundCoordinate(yBase + dip * 0.14)} ${baseL[0]} ${baseL[1]}`,
    "Z",
  ].join(" ");

  // Layer 0: Apex cap (t in [0, 0.52]), painted first inside the cone clip.
  const l0BottomY = roundCoordinate(yTop + H * 0.54);
  const layer0D = [
    `M ${apexL[0]} ${apexL[1]}`,
    `Q ${roundCoordinate(cx)} ${roundCoordinate(yTop - 6)} ${apexR[0]} ${apexR[1]}`,
    `L ${roundCoordinate(cx + W * 0.6)} ${l0BottomY}`,
    `L ${roundCoordinate(cx - W * 0.6)} ${l0BottomY}`,
    "Z",
  ].join(" ");

  // Sweeping upper-edge curves for Layers 1..4 (each sweeps cleanly across the cone front).
  // Layer 1 (upper-left wrap): starts on left flank at t = 0.28, curves down-right across the front.
  const l1Start = flank(0.28, -1, 4);
  const l1Ctrl1 = [roundCoordinate(cx - W * 0.16), roundCoordinate(yTop + H * 0.40)];
  const l1Ctrl2 = [roundCoordinate(cx + W * 0.10), roundCoordinate(yTop + H * 0.50)];
  const l1End = [roundCoordinate(cx + W * 0.42), roundCoordinate(yTop + H * 0.56)];
  const l1Edge = `M ${l1Start[0]} ${l1Start[1]} C ${l1Ctrl1[0]} ${l1Ctrl1[1]} ${l1Ctrl2[0]} ${l1Ctrl2[1]} ${l1End[0]} ${l1End[1]}`;
  const layer1D = [
    l1Edge,
    `L ${roundCoordinate(cx + W * 0.42)} ${roundCoordinate(yTop + H * 0.78)}`,
    `L ${roundCoordinate(cx - W * 0.85)} ${roundCoordinate(yTop + H * 0.78)}`,
    `L ${roundCoordinate(cx - W * 0.85)} ${l1Start[1]}`,
    "Z",
  ].join(" ");

  // Back-collar curl behind apex on upper-left flank for Layer 1.
  const collar1Start = flank(0.22, -1);
  const collar1Peak = [roundCoordinate(cx - W * 0.34), roundCoordinate(yTop + H * 0.25)];
  const collar1End = flank(0.32, -1);
  const collar1D = `M ${collar1Start[0]} ${collar1Start[1]} Q ${collar1Peak[0]} ${collar1Peak[1]} ${collar1End[0]} ${collar1End[1]} Z`;

  // Layer 2 (middle-right wrap): starts on right flank at t = 0.22, sweeps down-left across Layer 0 & 1.
  const l2Start = flank(0.23, 1, 4);
  const l2Ctrl1 = [roundCoordinate(cx + W * 0.22), roundCoordinate(yTop + H * 0.42)];
  const l2Ctrl2 = [roundCoordinate(cx - W * 0.14), roundCoordinate(yTop + H * 0.56)];
  const l2End = flank(0.64, -1, 4);
  const l2Edge = `M ${l2Start[0]} ${l2Start[1]} C ${l2Ctrl1[0]} ${l2Ctrl1[1]} ${l2Ctrl2[0]} ${l2Ctrl2[1]} ${l2End[0]} ${l2End[1]}`;
  const layer2D = [
    l2Edge,
    `L ${roundCoordinate(cx - W * 0.80)} ${roundCoordinate(yTop + H * 0.96)}`,
    `L ${roundCoordinate(cx + W * 1.08)} ${roundCoordinate(yTop + H * 0.96)}`,
    `L ${roundCoordinate(cx + W * 1.08)} ${l2Start[1]}`,
    "Z",
  ].join(" ");

  const collar2Start = flank(0.18, 1);
  const collar2Peak = [roundCoordinate(cx + W * 0.31), roundCoordinate(yTop + H * 0.21)];
  const collar2End = flank(0.28, 1);
  const collar2D = `M ${collar2Start[0]} ${collar2Start[1]} Q ${collar2Peak[0]} ${collar2Peak[1]} ${collar2End[0]} ${collar2End[1]} Z`;

  // Layer 3 (lower-left wrap): starts on left flank at t = 0.48, sweeps down-right across Layer 1 & 2.
  const l3Start = flank(0.49, -1, 4);
  const l3Ctrl1 = [roundCoordinate(cx - W * 0.34), roundCoordinate(yTop + H * 0.66)];
  const l3Ctrl2 = [roundCoordinate(cx - W * 0.08), roundCoordinate(yTop + H * 0.80)];
  const l3End = [roundCoordinate(cx + W * 0.28), roundCoordinate(yBase + dip * 0.48)];
  const l3Edge = `M ${l3Start[0]} ${l3Start[1]} C ${l3Ctrl1[0]} ${l3Ctrl1[1]} ${l3Ctrl2[0]} ${l3Ctrl2[1]} ${l3End[0]} ${l3End[1]}`;
  const layer3D = [
    l3Edge,
    `L ${roundCoordinate(cx + W * 0.28)} ${roundCoordinate(yBase + dip * 1.25)}`,
    `L ${roundCoordinate(cx - W * 1.12)} ${roundCoordinate(yBase + dip * 1.25)}`,
    `L ${roundCoordinate(cx - W * 1.12)} ${l3Start[1]}`,
    "Z",
  ].join(" ");

  const collar3Start = flank(0.43, -1);
  const collar3Peak = [roundCoordinate(cx - W * 0.56), roundCoordinate(yTop + H * 0.47)];
  const collar3End = flank(0.55, -1);
  const collar3D = `M ${collar3Start[0]} ${collar3Start[1]} Q ${collar3Peak[0]} ${collar3Peak[1]} ${collar3End[0]} ${collar3End[1]} Z`;

  // Layer 4 (bottom-right base wrap): starts on right flank at t = 0.50, sweeps down-left to bottom-left foot.
  const l4Start = flank(0.51, 1, 4);
  const l4Ctrl1 = [roundCoordinate(cx + W * 0.40), roundCoordinate(yTop + H * 0.72)];
  const l4Ctrl2 = [roundCoordinate(cx - W * 0.02), roundCoordinate(yTop + H * 0.90)];
  const l4End = [roundCoordinate(footL[0] - 8), roundCoordinate(footL[1] + 2)];
  const l4Edge = `M ${l4Start[0]} ${l4Start[1]} C ${l4Ctrl1[0]} ${l4Ctrl1[1]} ${l4Ctrl2[0]} ${l4Ctrl2[1]} ${l4End[0]} ${l4End[1]}`;
  const layer4D = [
    l4Edge,
    `L ${roundCoordinate(cx - W * 1.12)} ${roundCoordinate(yBase + dip * 1.30)}`,
    `L ${roundCoordinate(cx + W * 1.12)} ${roundCoordinate(yBase + dip * 1.30)}`,
    `L ${roundCoordinate(cx + W * 1.12)} ${l4Start[1]}`,
    "Z",
  ].join(" ");

  const collar4Start = flank(0.45, 1);
  const collar4Peak = [roundCoordinate(cx + W * 0.58), roundCoordinate(yTop + H * 0.48)];
  const collar4End = flank(0.57, 1);
  const collar4D = `M ${collar4Start[0]} ${collar4Start[1]} Q ${collar4Peak[0]} ${collar4Peak[1]} ${collar4End[0]} ${collar4End[1]} Z`;

  // Cast shadow ribbons along each sweeping seam (offset upward by CONE.shadowOffset to darken the layer underneath).
  const makeShadowRibbon = (p0, c1, c2, p3, offY) => [
    `M ${p0[0]} ${roundCoordinate(p0[1] - offY)}`,
    `C ${c1[0]} ${roundCoordinate(c1[1] - offY)} ${c2[0]} ${roundCoordinate(c2[1] - offY)} ${p3[0]} ${roundCoordinate(p3[1] - offY)}`,
    `L ${p3[0]} ${roundCoordinate(p3[1] + 4)}`,
    `C ${c2[0]} ${roundCoordinate(c2[1] + 4)} ${c1[0]} ${roundCoordinate(c1[1] + 4)} ${p0[0]} ${roundCoordinate(p0[1] + 4)}`,
    "Z",
  ].join(" ");

  const shadows = [
    null,
    makeShadowRibbon(l1Start, l1Ctrl1, l1Ctrl2, l1End, CONE.shadowOffset),
    makeShadowRibbon(l2Start, l2Ctrl1, l2Ctrl2, l2End, CONE.shadowOffset),
    makeShadowRibbon(l3Start, l3Ctrl1, l3Ctrl2, l3End, CONE.shadowOffset),
    makeShadowRibbon(l4Start, l4Ctrl1, l4Ctrl2, l4End, CONE.shadowOffset),
  ];

  // Optically centered icon positions on each exposed wrap face.
  const iconCenters = [
    [roundCoordinate(cx), roundCoordinate(yTop + H * 0.24)],
    [roundCoordinate(cx - W * 0.30), roundCoordinate(yTop + H * 0.47)],
    [roundCoordinate(cx + W * 0.28), roundCoordinate(yTop + H * 0.55)],
    [roundCoordinate(cx - W * 0.54), roundCoordinate(yTop + H * 0.78)],
    [roundCoordinate(cx + W * 0.46), roundCoordinate(yTop + H * 0.85)],
  ];

  // Flank anchor points for the dotted ring-marker leaders.
  const leaderAnchors = [
    flank(0.18, -1, 10),
    flank(0.41, -1, 10),
    flank(0.42, 1, 10),
    flank(0.74, -1, 10),
    flank(0.76, 1, 10),
  ];

  const layers = [
    { d: layer0D, edgeD: null, collarD: null },
    { d: layer1D, edgeD: l1Edge, collarD: collar1D },
    { d: layer2D, edgeD: l2Edge, collarD: collar2D },
    { d: layer3D, edgeD: l3Edge, collarD: collar3D },
    { d: layer4D, edgeD: l4Edge, collarD: collar4D },
  ].map((layer, index) => ({
    ...layer,
    shadowD: shadows[index],
    iconCenter: iconCenters[index],
    leaderAnchor: leaderAnchors[index],
  }));

  return {
    coneClipD,
    yBase,
    coneBottomY: roundCoordinate(yBase + dip * 1.05),
    layers,
  };
}

export function layoutWrappedConePyramid(parameters, measureText, options = {}, label) {
  const { levels } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;

  // 1. Measure uniform callout column width.
  let colWidth = CALLOUT.baseWidth;
  for (const level of levels) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(level.label, titleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
      wordFitWidth(level.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  // 2. Measure every level's pill, title, and description block.
  const measured = levels.map((level, index) => {
    const side = LAYER_SIDES[index];
    const numberText = String(index + 1).padStart(2, "0");
    const numPill = measurePill(numberText, { size: "sm", measureText });
    const titleMaxW = Math.max(80, colWidth - numPill.width - CALLOUT.pillGap);
    const titleBlock = wrapLines(level.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: colWidth, measureText });
    const descBlock = wrapLines(level.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerH = Math.max(numPill.height, titleBlock.height);
    const blockH = evenCeil(headerH + CALLOUT.titleGap + descBlock.height);
    return { index, level, side, numberText, numPill, titleBlock, descBlock, headerH, blockH };
  });

  const leftItems = measured.filter((m) => m.side === "left");
  const rightItems = measured.filter((m) => m.side === "right");

  const rowGap = evenCeil(CALLOUT.rowGap + geom.spacing * 2);
  const leftColH = leftItems.reduce((sum, item) => sum + item.blockH, 0) + Math.max(0, leftItems.length - 1) * rowGap;
  const rightColH = rightItems.reduce((sum, item) => sum + item.blockH, 0) + Math.max(0, rightItems.length - 1) * rowGap;

  const coneTotalH = CONE.height + Math.round(CONE.baseDip * 1.05);
  const bodyH = Math.max(coneTotalH, leftColH, rightColH);

  const noteBlock = wrapLines(label(SCHEMATIC_NOTE), { style: noteStyle, maxWidth: 200, wordCap: 200, measureText });
  const yTop = evenCeil(CALLOUT.padY + Math.max(0, (bodyH - coneTotalH) / 2));
  const coneBottomY = yTop + coneTotalH;
  const noteY = evenCeil(Math.max(coneBottomY, CALLOUT.padY + bodyH) + CALLOUT.noteGap);
  const height = evenCeil(noteY + noteBlock.height + CALLOUT.padY);

  const cx = evenCeil(CALLOUT.padX + colWidth + CALLOUT.coneGap + CONE.halfWidth);
  const width = evenCeil(cx + CONE.halfWidth + CALLOUT.coneGap + colWidth + CALLOUT.padX);

  const leftColEdgeX = roundCoordinate(cx - CONE.halfWidth - CALLOUT.coneGap);
  const rightColEdgeX = roundCoordinate(cx + CONE.halfWidth + CALLOUT.coneGap);

  const cone = buildWrappedConeGeometry(cx, yTop);

  // 3. Place left column (3 items: 01, 02, 04) and right column (2 items: 03, 05) cleanly beside the cone.
  const placeColumn = (colItems, topStart, gap) => {
    let cursor = topStart;
    return colItems.map((item) => {
      const topY = roundCoordinate(cursor);
      const headerMidY = roundCoordinate(topY + item.headerH / 2);
      cursor += item.blockH + gap;
      return { index: item.index, topY, headerMidY };
    });
  };

  const leftStartY = roundCoordinate(CALLOUT.padY + (bodyH - leftColH) / 2);
  const rightGap = Math.max(rowGap, roundCoordinate((coneTotalH * 0.42) - rightItems[0].blockH * 0.2));
  const rightTotalH = rightItems.reduce((sum, item) => sum + item.blockH, 0) + rightGap;
  const rightStartY = roundCoordinate(yTop + coneTotalH * 0.58 - rightTotalH / 2);

  const placements = new Map();
  for (const pos of placeColumn(leftItems, leftStartY, rowGap)) placements.set(pos.index, pos);
  for (const pos of placeColumn(rightItems, rightStartY, rightGap)) placements.set(pos.index, pos);

  const items = measured.map((item) => {
    const layer = cone.layers[item.index];
    const pos = placements.get(item.index);
    const isRight = item.side === "right";
    const [attachX, attachY] = layer.leaderAnchor;

    const colEdgeX = isRight ? rightColEdgeX : leftColEdgeX;
    const leaderEndX = roundCoordinate(colEdgeX + (isRight ? -CALLOUT.leaderGap : CALLOUT.leaderGap));
    const kneeX = roundCoordinate(isRight ? Math.max(attachX + 14, (attachX + leaderEndX) / 2) : Math.min(attachX - 14, (attachX + leaderEndX) / 2));
    const leaderPoints = Math.abs(attachY - pos.headerMidY) <= 4
      ? [[attachX, pos.headerMidY], [leaderEndX, pos.headerMidY]]
      : [[attachX, attachY], [kneeX, attachY], [kneeX, pos.headerMidY], [leaderEndX, pos.headerMidY]];

    const pillX = isRight ? rightColEdgeX : roundCoordinate(leftColEdgeX - item.numPill.width);
    const titleX = isRight
      ? roundCoordinate(rightColEdgeX + item.numPill.width + CALLOUT.pillGap)
      : roundCoordinate(leftColEdgeX - item.numPill.width - CALLOUT.pillGap);
    const descX = isRight ? rightColEdgeX : leftColEdgeX;
    const textAnchor = isRight ? "start" : "end";

    return {
      ...item,
      layer,
      topY: pos.topY,
      headerMidY: pos.headerMidY,
      attachX,
      attachY: Math.abs(attachY - pos.headerMidY) <= 4 ? pos.headerMidY : attachY,
      leaderPoints,
      pillX,
      titleX,
      descX,
      textAnchor,
      iconX: roundCoordinate(layer.iconCenter[0] - CONE.iconSize / 2),
      iconY: roundCoordinate(layer.iconCenter[1] - CONE.iconSize / 2),
    };
  });

  return {
    width,
    height,
    cx,
    yTop,
    coneClipD: cone.coneClipD,
    coneBottomY: cone.coneBottomY,
    noteBlock,
    noteY,
    items,
  };
}

export function WrappedConePyramidBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const layerColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const coneClipId = scopedId("cone-clip", [layout.cx, layout.yTop, CONE.height]);

  return (
    <g className="pyramid-wrapped-cone-petals">
      <defs>
        <clipPath id={coneClipId}>
          <path d={layout.coneClipD} />
        </clipPath>
        {layout.items.map((item, index) => {
          const color = layerColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.24);
          const deep = mixHex(color, colors.strong, isDark ? 0.34 : 0.24);
          const gradId = scopedId("cone-layer", [index, color, layout.cx, isDark ? 1 : 0]);
          const shadowGradId = scopedId("cone-seam-shadow", [index, layout.cx, isDark ? 1 : 0]);
          const isLeft = index % 2 === 1;

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={gradId}
                x1={roundCoordinate(layout.cx - CONE.halfWidth * (isLeft ? 0.9 : 0.35))}
                y1="0"
                x2={roundCoordinate(layout.cx + CONE.halfWidth * (isLeft ? 0.45 : 0.95))}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={isLeft ? deep : lit} />
                <stop offset="46%" stopColor={lit} />
                <stop offset="100%" stopColor={deep} />
              </linearGradient>
              {item.layer.shadowD ? (
                <linearGradient
                  id={shadowGradId}
                  x1="0"
                  y1={roundCoordinate(layout.yTop + index * 44)}
                  x2="0"
                  y2={roundCoordinate(layout.yTop + index * 44 + 80)}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={colors.strong} stopOpacity="0" />
                  <stop offset="100%" stopColor={colors.strong} stopOpacity={isDark ? 0.42 : 0.24} />
                </linearGradient>
              ) : null}
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Grounded contact shadow beneath the rounded cone base */}
      {!isDark ? (
        <ellipse
          cx={layout.cx}
          cy={roundCoordinate(layout.coneBottomY + 5)}
          rx={roundCoordinate(CONE.halfWidth * 0.72)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.08}
        />
      ) : null}

      {/* Layer 2: Sculpted back-collar curls peeking behind upper wrap turns */}
      <g className="cone-back-collars">
        {layout.items.map((item, index) => {
          if (!item.layer.collarD) return null;
          const color = layerColors[index];
          const collarFill = mixHex(color, colors.strong, isDark ? 0.48 : 0.36);
          return <path key={`collar-${item.index}`} d={item.layer.collarD} fill={collarFill} />;
        })}
      </g>

      {/* Layer 3: Clipped overlapping conical origami layers painted apex-to-base */}
      <g className="cone-wrapped-layers" clipPath={`url(#${coneClipId})`}>
        {layout.items.map((item, index) => {
          const color = layerColors[index];
          const gradId = scopedId("cone-layer", [index, color, layout.cx, isDark ? 1 : 0]);
          const shadowGradId = scopedId("cone-seam-shadow", [index, layout.cx, isDark ? 1 : 0]);

          return (
            <g key={`layer-${item.index}`} className="cone-layer">
              {item.layer.shadowD ? (
                <path d={item.layer.shadowD} fill={`url(#${shadowGradId})`} />
              ) : null}
              <path d={item.layer.d} fill={`url(#${gradId})`} />
              {!isDark && item.layer.edgeD ? (
                <path
                  d={item.layer.edgeD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.34}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                />
              ) : null}
            </g>
          );
        })}
      </g>

      {/* Layer 4: Contrast-safe centered icons on every exposed wrap face */}
      <g className="cone-face-icons">
        {layout.items.map((item, index) => {
          const color = layerColors[index];
          const iconInk = textOn(color);
          return (
            <StableIcon
              key={`icon-${item.index}`}
              icon={item.level.icon}
              x={item.iconX}
              y={item.iconY}
              size={CONE.iconSize}
              color={iconInk}
            />
          );
        })}
      </g>

      {/* Layer 5: Flanking numbered callouts and flank-anchored dotted leaders */}
      <g className="cone-callouts">
        {layout.items.map((item, index) => {
          const color = layerColors[index];
          const titleInk = accentPaint(color, "outline", theme).text;
          const titleY = roundCoordinate(item.topY + (item.headerH - item.titleBlock.height) / 2);
          const pillY = roundCoordinate(item.topY + (item.headerH - item.numPill.height) / 2);
          const descY = roundCoordinate(item.topY + item.headerH + CALLOUT.titleGap);
          const isStraight = item.leaderPoints.length === 2;

          return (
            <g key={`callout-${item.index}`} className="cone-callout">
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

      {/* Layer 6: Truthful schematic taper disclosure */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
