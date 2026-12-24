import React from "react";
import {
  englishLabels,
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  AmountLabel,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  markerExtent,
  measureLines,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Spiral fan hub and area-proportional curved teardrop petal geometry.
const FAN = Object.freeze({
  hubOuterR: 32,
  hubInnerR: 25,
  hubIconSize: 22,
  stemRadius: 38,
  maxPetalLength: 146,
  topPad: 12,
  bottomPad: 10,
  noteGap: 14,
});

// Balanced left and right detail cards with value pills and orthogonal elbow leaders.
const CARD = Object.freeze({
  minWidth: 230,
  maxWidth: 258,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 16,
  sideGap: 36,
  markerGap: 6,
});

// Transform a local petal coordinate (lx along radial axis, ly perpendicular) into canvas (x, y).
function transformPetalPt(cx, cy, stemR, scale, angleDeg, lx, ly) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const vx = -uy;
  const vy = ux;
  const ox = cx + stemR * ux;
  const oy = cy + stemR * uy;
  return [
    roundCoordinate(ox + lx * scale * ux + ly * scale * vx),
    roundCoordinate(oy + lx * scale * uy + ly * scale * vy),
  ];
}

// Smooth normalized curved-teardrop petal scaled uniformly by `scale` so exact area scales as scale^2 = value / maxValue.
function buildPetalGeometry(cx, cy, stemR, scale, angleDeg) {
  const pt = (lx, ly) => transformPetalPt(cx, cy, stemR, scale, angleDeg, lx, ly);

  const p0 = pt(0, 0);
  const c1 = pt(0.2, -0.04);
  const c2 = pt(0.5, -0.39);
  const p1 = pt(0.8, -0.26);

  const c3 = pt(1.04, -0.17);
  const c4 = pt(1.05, 0.22);
  const p2 = pt(0.8, 0.29);

  const c5 = pt(0.54, 0.36);
  const c6 = pt(0.32, 0.08);

  const d = [
    `M${p0[0]} ${p0[1]}`,
    `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p1[0]} ${p1[1]}`,
    `C${c3[0]} ${c3[1]} ${c4[0]} ${c4[1]} ${p2[0]} ${p2[1]}`,
    `C${c5[0]} ${c5[1]} ${c6[0]} ${c6[1]} ${p0[0]} ${p0[1]}`,
    "Z",
  ].join("");

  // Subtle leading-edge specular highlight curve just inside the upper sweep.
  const h0 = pt(0.2, -0.05);
  const hc1 = pt(0.48, -0.24);
  const hc2 = pt(0.72, -0.25);
  const h1 = pt(0.86, -0.16);
  const highlightD = `M${h0[0]} ${h0[1]}C${hc1[0]} ${hc1[1]} ${hc2[0]} ${hc2[1]} ${h1[0]} ${h1[1]}`;

  // Center of the bulbous outer lobe for the centered icon, plus outer anchor point for the leader.
  const lobeCenter = pt(0.74, 0.02);
  const outerTip = pt(0.98, 0.02);

  // Sample extreme canvas bounds of this petal so the layout reserves exact clearance around the spiral.
  const samplePts = [p0, p1, p2, pt(1.0, 0.02), pt(0.76, -0.27), pt(0.76, 0.3), pt(0.5, -0.22), pt(0.5, 0.24)];
  const minX = Math.min(...samplePts.map((p) => p[0]));
  const maxX = Math.max(...samplePts.map((p) => p[0]));
  const minY = Math.min(...samplePts.map((p) => p[1]));
  const maxY = Math.max(...samplePts.map((p) => p[1]));

  return {
    d,
    highlightD,
    stemPt: p0,
    lobeCenter,
    outerTip,
    bounds: { minX, maxX, minY, maxY },
  };
}

// Allocate angular wedges clockwise from lower-left (218°) proportionally to each petal's outer angular half-width
// so neighboring petals never touch or overlap regardless of value distribution.
function spiralAngles(scales) {
  const weights = scales.map((s) => {
    const halfAngle = Math.asin(Math.min(0.85, (0.29 * s) / (FAN.stemRadius / FAN.maxPetalLength + 0.74 * s)));
    return halfAngle + 0.22;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const startDeg = 192;
  let cursor = startDeg;
  return weights.map((w) => {
    const sweep = (w / totalWeight) * 360;
    const mid = (cursor + sweep / 2) % 360;
    cursor += sweep;
    return roundCoordinate(mid);
  });
}

export function layoutSpiralFanPetals(parameters, measureText, options = {}, localize = englishLabels) {
  const { hub, segments, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const maxValue = Math.max(...segments.map((s) => s.value));
  const formatValue = amountFormatter(segments.map((s) => s.value), { prefix: prefix ?? "", suffix: suffix ?? "" }, localize.language);
  const scales = segments.map((s) => Math.sqrt(s.value / maxValue));
  const angles = spiralAngles(scales);

  // 1. Measure side detail cards (title + value pill + description) at a shared uniform width and height.
  const pills = segments.map((s) => measureAmountLabel(formatValue(s.value), measureText));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...segments.map((seg, idx) => {
      const titleW = measureText(seg.title, cardTitleStyle) + pills[idx].width + 8;
      const descW = measureText(seg.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const requiredTextWidth = Math.max(...segments.map((segment, index) => Math.max(
    wordFitWidth(segment.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + pills[index].width + 8,
    wordFitWidth(segment.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, naturalCardW), requiredTextWidth + CARD.padX * 2));
  const cardTextW = cardWidth - CARD.padX * 2;

  const measuredSegments = segments.map((seg, index) => {
    const pill = pills[index];
    const angle = angles[index];
    const side = angle > 0 && angle < 180 ? "right" : "left";
    const titleMaxW = Math.max(84, cardTextW - pill.width - 8);
    const titleBlock = wrapLines(seg.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(seg.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const headerH = Math.max(titleBlock.height, pill.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    const scale = scales[index];
    const petalLen = roundCoordinate(FAN.maxPetalLength * scale);
    const iconSize = Math.round(Math.max(14, Math.min(24, petalLen * 0.19)));
    return { index, seg, pill, angle, side, scale, petalLen, iconSize, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredSegments.map((m) => m.cardHeight));

  // Pre-compute raw petal bounds around (0, 0) so we center the asymmetric spiral fan cleanly between the two columns.
  const rawPetals = measuredSegments.map((m) => buildPetalGeometry(0, 0, FAN.stemRadius, m.petalLen, m.angle));
  const fanMinX = Math.min(-FAN.hubOuterR, ...rawPetals.map((p) => p.bounds.minX));
  const fanMaxX = Math.max(FAN.hubOuterR, ...rawPetals.map((p) => p.bounds.maxX));
  const fanMinY = Math.min(-FAN.hubOuterR, ...rawPetals.map((p) => p.bounds.minY));
  const fanMaxY = Math.max(FAN.hubOuterR, ...rawPetals.map((p) => p.bounds.maxY));
  const fanH = fanMaxY - fanMinY;

  // Sort each side strictly top-to-bottom by petal lobe y-coordinate so elbow leaders never cross.
  const leftItems = measuredSegments
    .filter((m) => m.side === "left")
    .sort((a, b) => rawPetals[a.index].lobeCenter[1] - rawPetals[b.index].lobeCenter[1]);
  const rightItems = measuredSegments
    .filter((m) => m.side === "right")
    .sort((a, b) => rawPetals[a.index].lobeCenter[1] - rawPetals[b.index].lobeCenter[1]);

  const maxRows = Math.max(leftItems.length, rightItems.length);
  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = maxRows * uniformCardH + (maxRows - 1) * rowGap;

  // 2. Horizontal and vertical placement using exact measured asymmetric fan bounds.
  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap - fanMinX);
  const rightCardX = evenCeil(cx + fanMaxX + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  const bodyH = Math.max(fanH, cardsStackH);
  const fanCenterOffsetY = (fanMinY + fanMaxY) / 2;
  const midY = evenCeil(FAN.topPad + bodyH / 2);
  const cy = roundCoordinate(midY - fanCenterOffsetY);

  const noteBlock = measureLines([localize("Petal area proportional to value")], { style: TYPE_SCALE.small, measureText });
  const contentBottom = evenCeil(midY + bodyH / 2);
  const noteTop = evenCeil(contentBottom + FAN.noteGap);
  const height = evenCeil(noteTop + noteBlock.height + FAN.bottomPad);

  // 3. Build final canvas-space petal paths and route non-crossing orthogonal elbow leaders to each side card.
  const finalPetals = measuredSegments.map((m) => buildPetalGeometry(cx, cy, FAN.stemRadius, m.petalLen, m.angle));

  const placeColumn = (colItems, isLeft) => {
    const colH = colItems.length * uniformCardH + (colItems.length - 1) * rowGap;
    const startY = roundCoordinate(midY - colH / 2);
    const cardX = isLeft ? leftCardX : rightCardX;
    const elbowX = roundCoordinate(isLeft ? cx + fanMinX - 16 : cx + fanMaxX + 16);

    return colItems.map((item, rowIdx) => {
      const cardY = roundCoordinate(startY + rowIdx * (uniformCardH + rowGap));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const petal = finalPetals[item.index];

      // Attach leader cleanly to the outer side of the petal's lobe.
      const attachX = roundCoordinate(isLeft ? petal.bounds.minX - 6 : petal.bounds.maxX + 6);
      const attachY = petal.lobeCenter[1];

      const cardEdgeX = isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
      const markerX = isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
      const leaderStartX = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);

      const points = Math.abs(cardMidY - attachY) <= 2
        ? [
            [leaderStartX, cardMidY],
            [attachX, cardMidY],
          ]
        : [
            [leaderStartX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, attachY],
            [attachX, attachY],
          ];

      return {
        ...item,
        isLeft,
        petal,
        cardX,
        cardY,
        cardMidY,
        cardHeight: uniformCardH,
        markerX,
        points,
      };
    });
  };

  const placedSegments = [...placeColumn(leftItems, true), ...placeColumn(rightItems, false)].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    fanCenterX: roundCoordinate(cx + (fanMinX + fanMaxX) / 2),
    cardWidth,
    hub,
    segments: placedSegments,
    noteBlock,
    noteTop,
  };
}

export function SpiralFanPetalsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const segColors = seriesColors(layout.segments.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubGradId = scopedId("sfp-hub", [layout.cx, layout.cy, isDark ? 1 : 0]);
  const hubTop = isDark ? mixHex(colors.surface, "#ffffff", 0.08) : mixHex(colors.strong, "#ffffff", 0.14);
  const hubBot = isDark ? colors.soft : colors.strong;
  const hubInk = textOn(hubBot);

  return (
    <g className="chart-spiral-fan-petals">
      <defs>
        <linearGradient
          id={hubGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - FAN.hubInnerR)}
          x2="0"
          y2={roundCoordinate(layout.cy + FAN.hubInnerR)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={hubTop} />
          <stop offset="100%" stopColor={hubBot} />
        </linearGradient>

        {layout.segments.map((item) => {
          const color = segColors[item.index];
          const gradId = scopedId("sfp-pet", [item.index, color, item.petal.stemPt[0], item.petal.outerTip[0], isDark ? 1 : 0]);
          const stemShade = mixHex(color, colors.strong, isDark ? 0.34 : 0.22);
          const lobeLight = mixHex(color, "#ffffff", isDark ? 0.12 : 0.18);
          return (
            <linearGradient
              key={`pg-${item.index}`}
              id={gradId}
              x1={item.petal.stemPt[0]}
              y1={item.petal.stemPt[1]}
              x2={item.petal.outerTip[0]}
              y2={item.petal.outerTip[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={stemShade} />
              <stop offset="48%" stopColor={color} />
              <stop offset="100%" stopColor={lobeLight} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Orthogonal elbow leaders linking side cards to their petals */}
      {layout.segments.map((item) => {
        const color = segColors[item.index];
        return (
          <g key={`leader-${item.index}`} className="spiral-fan-leader">
            <Connector
              points={item.points}
              route="orthogonal"
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={item.markerX} y={item.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
          </g>
        );
      })}

      {/* Layer 2: Area-proportional curved teardrop petals with specular edge highlights and centered icons */}
      {layout.segments.map((item) => {
        const color = segColors[item.index];
        const gradId = scopedId("sfp-pet", [item.index, color, item.petal.stemPt[0], item.petal.outerTip[0], isDark ? 1 : 0]);
        const iconInk = textOn(color);
        const hiStroke = mixHex(color, "#ffffff", 0.5);
        const [lx, ly] = item.petal.lobeCenter;

        return (
          <g key={`petal-${item.index}`} className="spiral-fan-petal">
            <path d={item.petal.d} fill={`url(#${gradId})`} />
            <path
              d={item.petal.highlightD}
              fill="none"
              stroke={hiStroke}
              strokeWidth={1.25}
              strokeLinecap="round"
              strokeOpacity={0.45}
            />
            <StableIcon
              icon={item.seg.icon}
              x={roundCoordinate(lx - item.iconSize / 2)}
              y={roundCoordinate(ly - item.iconSize / 2)}
              size={item.iconSize}
              color={iconInk}
            />
          </g>
        );
      })}

      {/* Layer 3: Layered central hub medallion */}
      <g className="spiral-fan-hub">
        <circle cx={layout.cx} cy={layout.cy} r={FAN.hubOuterR} fill={colors.soft} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <circle cx={layout.cx} cy={layout.cy} r={FAN.hubInnerR} fill={`url(#${hubGradId})`} />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={roundCoordinate(FAN.hubInnerR - 1)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={isDark ? 0.16 : 0.25}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - FAN.hubIconSize / 2)}
          y={roundCoordinate(layout.cy - FAN.hubIconSize / 2)}
          size={FAN.hubIconSize}
          color={hubInk}
        />
      </g>

      {/* Layer 4: Balanced left and right detail cards with value pills */}
      {layout.segments.map((item) => {
        const color = segColors[item.index];
        const titleInk = accentShade(color, theme);
        const headerY = roundCoordinate(item.cardY + CARD.padY);
        const titleY = roundCoordinate(headerY + (item.headerH - item.titleBlock.height) / 2);
        const pillY = roundCoordinate(headerY + (item.headerH - item.pill.height) / 2);
        const descY = roundCoordinate(headerY + item.headerH + CARD.titleGap);

        const titleX = item.isLeft
          ? roundCoordinate(item.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(item.cardX + CARD.padX);
        const pillX = item.isLeft
          ? roundCoordinate(item.cardX + CARD.padX)
          : roundCoordinate(item.cardX + layout.cardWidth - CARD.padX - item.pill.width);
        const textAnchor = item.isLeft ? "end" : "start";

        return (
          <g key={`card-${item.index}`} className="spiral-fan-card">
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={layout.cardWidth}
              height={item.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            <AmountLabel label={item.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={item.descBlock} x={titleX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}

      {/* Exact area encoding note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.fanCenterX}
        y={layout.noteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
