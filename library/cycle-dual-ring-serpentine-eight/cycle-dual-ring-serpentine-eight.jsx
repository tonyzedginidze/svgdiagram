import React from "react";
import {
  Badge,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  arcPath,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  itemColors,
  measureBadgeLabel,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  sectorPath,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Twin tangent donut ring geometry: center-to-center distance = outerRadius + innerRadius = 2 * meanRadius
// so the left upper 180-degree arc flows flush into the right lower 180-degree arc at the shared center.
const RING = Object.freeze({
  outerRadius: 128,
  innerRadius: 76,
  recessLipWidth: 10,
  dialRadius: 48,
  dialNumberRadius: 31,
  iconSize: 24,
  dialNumberSize: 12,
  rimInset: 3,
});

// Flanking 4-left / 4-right callout columns and margins.
const CALLOUT = Object.freeze({
  baseWidth: 204,
  minWidth: 184,
  ringGap: 32,
  badgeGap: 8,
  iconSize: 15,
  iconGap: 6,
  titleGap: 4,
  minRowGap: 16,
  padX: 18,
  padY: 18,
});

// Segment angular spans (degrees clockwise from 12 o'clock, start < end):
// Left ring upper arc (01–04): 270->315, 315->360, 0->45, 45->90 (flows left to right over the top).
// Right ring lower arc (05–08): 225->270, 180->225, 135->180, 90->135 (flows left to right under the bottom).
const SEGMENT_ANGLES = Object.freeze([
  { ring: "left", start: 270, end: 315, mid: 292.5 },
  { ring: "left", start: 315, end: 360, mid: 337.5 },
  { ring: "left", start: 0, end: 45, mid: 22.5 },
  { ring: "left", start: 45, end: 90, mid: 67.5 },
  { ring: "right", start: 225, end: 270, mid: 247.5 },
  { ring: "right", start: 180, end: 225, mid: 202.5 },
  { ring: "right", start: 135, end: 180, mid: 157.5 },
  { ring: "right", start: 90, end: 135, mid: 112.5 },
]);

export function layoutDualRingSerpentine(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const { badgeSize } = badgeDimensions("xs");
  const headerPrefixW = badgeSize + CALLOUT.badgeGap + CALLOUT.iconSize + CALLOUT.iconGap;

  // Measure uniform callout column width.
  let colWidth = CALLOUT.baseWidth;
  for (const stage of stages) {
    colWidth = Math.max(
      colWidth,
      headerPrefixW + wordFitWidth(stage.label, titleStyle, {
        maxWidth: CALLOUT.baseWidth - headerPrefixW,
        wordCap: Infinity,
        measureText,
      }),
      wordFitWidth(stage.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(Math.max(CALLOUT.minWidth, colWidth));
  const titleMaxW = colWidth - headerPrefixW;

  const measuredStages = stages.map((stage, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const badgeLabel = measureBadgeLabel(numberText, { size: "xs", measureText });
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: titleMaxW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerHeight = Math.max(badgeSize, titleBlock.height);
    const blockHeight = evenCeil(headerHeight + CALLOUT.titleGap + descBlock.height);
    return {
      index,
      numberText,
      stage,
      badgeLabel,
      titleBlock,
      descBlock,
      headerHeight,
      blockHeight,
    };
  });

  // Horizontal layout.
  const meanR = (RING.outerRadius + RING.innerRadius) / 2;
  const ringsTotalW = 2 * meanR + 2 * RING.outerRadius;
  const ringGap = evenCeil(CALLOUT.ringGap + geom.spacing * 2);

  const leftColX = CALLOUT.padX;
  const ringsLeftX = leftColX + colWidth + ringGap;
  const cxL = roundCoordinate(ringsLeftX + RING.outerRadius);
  const cxR = roundCoordinate(cxL + 2 * meanR);
  const rightColX = roundCoordinate(ringsLeftX + ringsTotalW + ringGap);
  const width = evenCeil(rightColX + colWidth + CALLOUT.padX);

  // Vertical layout.
  const rowGap = evenCeil(CALLOUT.minRowGap + geom.spacing);
  const leftItems = measuredStages.slice(0, 4);
  const rightItems = measuredStages.slice(4, 8);
  const leftColH = leftItems.reduce((sum, item) => sum + item.blockHeight, 0) + rowGap * 3;
  const rightColH = rightItems.reduce((sum, item) => sum + item.blockHeight, 0) + rowGap * 3;
  const maxColH = Math.max(leftColH, rightColH);
  const ringsH = 2 * RING.outerRadius;

  const contentH = Math.max(ringsH, maxColH);
  const height = evenCeil(contentH + CALLOUT.padY * 2);
  const cy = roundCoordinate(height / 2);

  // Build recessed neutral complementary half-rings and inner neutral half-dials.
  const neutralLeftOuter = sectorPath({ cx: cxL, cy, inner: RING.innerRadius, outer: RING.outerRadius, start: 90, end: 270 });
  const neutralLeftLip = sectorPath({ cx: cxL, cy, inner: RING.innerRadius, outer: RING.innerRadius + RING.recessLipWidth, start: 90, end: 270 });
  const neutralRightOuter = sectorPath({ cx: cxR, cy, inner: RING.innerRadius, outer: RING.outerRadius, start: 270, end: 450 });
  const neutralRightLip = sectorPath({ cx: cxR, cy, inner: RING.innerRadius, outer: RING.innerRadius + RING.recessLipWidth, start: 270, end: 450 });

  const leftDialNeutral = sectorPath({ cx: cxL, cy, inner: 0, outer: RING.dialRadius, start: 90, end: 270 });
  const rightDialNeutral = sectorPath({ cx: cxR, cy, inner: 0, outer: RING.dialRadius, start: 270, end: 450 });

  // Build all 8 active segments and their matching inner mini-pie wedges.
  const segments = measuredStages.map((item, idx) => {
    const spec = SEGMENT_ANGLES[idx];
    const centerX = spec.ring === "left" ? cxL : cxR;
    const path = sectorPath({ cx: centerX, cy, inner: RING.innerRadius, outer: RING.outerRadius, start: spec.start, end: spec.end });
    const rimPath = arcPath({ cx: centerX, cy, radius: RING.outerRadius - RING.rimInset, start: spec.start + 4, end: spec.end - 4 });
    const dialWedgePath = sectorPath({ cx: centerX, cy, inner: 0, outer: RING.dialRadius, start: spec.start, end: spec.end });
    const [iconCx, iconCy] = pointOnCircle({ cx: centerX, cy, radius: meanR, angle: spec.mid });
    const [numCx, numCy] = pointOnCircle({ cx: centerX, cy, radius: RING.dialNumberRadius, angle: spec.mid });
    return {
      ...item,
      ring: spec.ring,
      centerX,
      path,
      rimPath,
      dialWedgePath,
      iconX: roundCoordinate(iconCx - RING.iconSize / 2),
      iconY: roundCoordinate(iconCy - RING.iconSize / 2),
      numX: roundCoordinate(numCx),
      numY: roundCoordinate(numCy),
    };
  });

  // Place flanking callout columns vertically centered around cy.
  const placeColumn = (items, x, side) => {
    const totalH = items.reduce((sum, item) => sum + item.blockHeight, 0) + rowGap * 3;
    let cursorY = roundCoordinate(cy - totalH / 2);
    return items.map((item) => {
      const topY = cursorY;
      cursorY = roundCoordinate(cursorY + item.blockHeight + rowGap);
      return { ...item, x, topY, side };
    });
  };

  const callouts = [
    ...placeColumn(leftItems, leftColX, "left"),
    ...placeColumn(rightItems, rightColX, "right"),
  ];

  return {
    width,
    height,
    cxL,
    cxR,
    cy,
    colWidth,
    badgeSize,
    neutralLeftOuter,
    neutralLeftLip,
    neutralRightOuter,
    neutralRightLip,
    leftDialNeutral,
    rightDialNeutral,
    segments,
    callouts,
  };
}

export function DualRingSerpentineBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors, appearance } = theme;
  const isDark = appearance === "dark";
  const isPalette = options.colors === "palette";
  const primaryAccent = options.accent ?? colors.accent;

  const paletteColors = itemColors(8, {
    ...options,
    accent: primaryAccent,
    palette: options.palette || colors.palette,
  });

  // In single-accent mode, alternate deep and crisp mid-light tonal steps across the 8 segments
  // so every adjacent wedge on both the outer serpentine ring and the inner mini-dials stays distinct.
  const segmentColor = (index) => {
    if (isPalette) return paletteColors[index];
    const lightRamp = [
      mixHex(primaryAccent, colors.strong, 0.44),
      mixHex(primaryAccent, colors.strong, 0.16),
      mixHex(primaryAccent, colors.surface, 0.2),
      mixHex(primaryAccent, colors.surface, 0.44),
      mixHex(primaryAccent, colors.strong, 0.28),
      primaryAccent,
      mixHex(primaryAccent, colors.surface, 0.3),
      mixHex(primaryAccent, colors.strong, 0.38),
    ];
    const darkRamp = [
      mixHex(primaryAccent, colors.surface, 0.28),
      mixHex(primaryAccent, colors.strong, 0.18),
      primaryAccent,
      mixHex(primaryAccent, colors.strong, 0.34),
      mixHex(primaryAccent, colors.surface, 0.2),
      mixHex(primaryAccent, colors.strong, 0.12),
      mixHex(primaryAccent, colors.surface, 0.08),
      mixHex(primaryAccent, colors.strong, 0.26),
    ];
    return isDark ? darkRamp[index] : lightRamp[index];
  };

  const neutralTrackFill = isDark ? mixHex(colors.soft, colors.edge, 0.4) : mixHex(colors.edge, colors.soft, 0.38);
  const neutralLipFill = isDark ? mixHex(colors.edge, colors.muted, 0.25) : mixHex(colors.edge, colors.muted, 0.28);
  const neutralDialFill = isDark ? mixHex(colors.soft, colors.edge, 0.55) : mixHex(colors.edge, colors.soft, 0.5);

  const idScope = `${layout.cxL}-${layout.cxR}-${primaryAccent}-${isPalette ? "p" : "a"}-${appearance}`;

  return (
    <g className="dual-ring-serpentine-eight">
      <defs>
        {layout.segments.map((seg) => {
          const base = segmentColor(seg.index);
          const lit = mixHex(base, colors.surface, isDark ? 0.14 : 0.2);
          const deep = mixHex(base, colors.strong, isDark ? 0.24 : 0.14);
          const gradId = scopedId("drs-seg", [idScope, seg.index, base]);
          return (
            <linearGradient key={gradId} id={gradId} x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Quiet recessed neutral complementary half-rings */}
      <g className="serpentine-neutral-tracks" aria-hidden="true">
        <path d={layout.neutralLeftOuter} fill={neutralTrackFill} />
        <path d={layout.neutralLeftLip} fill={neutralLipFill} />
        <path d={layout.neutralRightOuter} fill={neutralTrackFill} />
        <path d={layout.neutralRightLip} fill={neutralLipFill} />
      </g>

      {/* Layer 2: Eight active S-serpentine segments (01–04 upper left, 05–08 lower right) */}
      <g className="serpentine-active-segments">
        {layout.segments.map((seg) => {
          const base = segmentColor(seg.index);
          const gradId = scopedId("drs-seg", [idScope, seg.index, base]);
          const ink = textOn(base);
          return (
            <g key={`seg-${seg.index}`} className="serpentine-segment">
              <path
                d={seg.path}
                fill={`url(#${gradId})`}
                stroke={colors.surface}
                strokeOpacity={isDark ? 0.18 : 0.35}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              {!isDark ? (
                <path
                  d={seg.rimPath}
                  fill="none"
                  stroke={colors.surface}
                  strokeOpacity={0.28}
                  strokeWidth={LINE_WIDTHS.light}
                  strokeLinecap="round"
                />
              ) : null}
              <StableIcon
                icon={seg.stage.icon}
                x={seg.iconX}
                y={seg.iconY}
                size={RING.iconSize}
                color={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Inner numbered mini-pie dials (01–04 left, 05–08 right) */}
      <g className="serpentine-inner-dials">
        {/* Dial ground shadows (light mode only) */}
        {!isDark ? (
          <g aria-hidden="true">
            <circle cx={layout.cxL} cy={roundCoordinate(layout.cy + 2.5)} r={RING.dialRadius + 1} fill={colors.strong} fillOpacity={0.09} />
            <circle cx={layout.cxR} cy={roundCoordinate(layout.cy + 2.5)} r={RING.dialRadius + 1} fill={colors.strong} fillOpacity={0.09} />
          </g>
        ) : null}

        {/* Neutral complementary halves of both inner dials */}
        <path d={layout.leftDialNeutral} fill={neutralDialFill} />
        <path d={layout.rightDialNeutral} fill={neutralDialFill} />

        {/* Colored numbered wedges */}
        {layout.segments.map((seg) => {
          const base = segmentColor(seg.index);
          const ink = textOn(base);
          return (
            <g key={`dial-${seg.index}`} className="serpentine-dial-wedge">
              <path
                d={seg.dialWedgePath}
                fill={base}
                stroke={colors.surface}
                strokeOpacity={0.3}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <text
                x={seg.numX}
                y={centeredBaseline(seg.numY - 7, { size: RING.dialNumberSize, lineSpacing: 14 })}
                textAnchor="middle"
                fontSize={RING.dialNumberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
              >
                {seg.numberText}
              </text>
            </g>
          );
        })}

        {/* Crisp outer collar rings around both inner dials */}
        <circle
          cx={layout.cxL}
          cy={layout.cy}
          r={RING.dialRadius}
          fill="none"
          stroke={colors.surface}
          strokeWidth={2}
        />
        <circle
          cx={layout.cxR}
          cy={layout.cy}
          r={RING.dialRadius}
          fill="none"
          stroke={colors.surface}
          strokeWidth={2}
        />
      </g>

      {/* Layer 4: Eight flanking callout blocks (01–04 left, 05–08 right) */}
      <g className="serpentine-callouts">
        {layout.callouts.map((item) => {
          const base = segmentColor(item.index);
          const headingColor = accentShade(base, theme);
          const isLeft = item.side === "left";
          const anchor = isLeft ? "end" : "start";

          const badgeX = isLeft
            ? roundCoordinate(item.x + layout.colWidth - layout.badgeSize)
            : item.x;
          const badgeY = roundCoordinate(item.topY + (item.headerHeight - layout.badgeSize) / 2);
          const iconX = isLeft
            ? roundCoordinate(badgeX - CALLOUT.badgeGap - CALLOUT.iconSize)
            : roundCoordinate(item.x + layout.badgeSize + CALLOUT.badgeGap);
          const iconY = roundCoordinate(item.topY + (item.headerHeight - CALLOUT.iconSize) / 2);
          const titleX = isLeft
            ? roundCoordinate(iconX - CALLOUT.iconGap)
            : roundCoordinate(iconX + CALLOUT.iconSize + CALLOUT.iconGap);
          const titleY = roundCoordinate(item.topY + (item.headerHeight - item.titleBlock.height) / 2);
          const descX = isLeft ? roundCoordinate(item.x + layout.colWidth) : item.x;
          const descY = roundCoordinate(item.topY + item.headerHeight + CALLOUT.titleGap);

          return (
            <g key={`callout-${item.index}`} className="serpentine-callout">
              <Badge
                x={badgeX}
                y={badgeY}
                size="xs"
                radius="full"
                variant="solid"
                shell={false}
                borderStyle="none"
                color={base}
                label={item.badgeLabel}
              />
              <StableIcon
                icon={item.stage.icon}
                x={iconX}
                y={iconY}
                size={CALLOUT.iconSize}
                color={headingColor}
              />
              <TextLines
                textLines={item.titleBlock}
                x={titleX}
                y={titleY}
                anchor={anchor}
                textColor={headingColor}
              />
              <TextLines
                textLines={item.descBlock}
                x={descX}
                y={descY}
                anchor={anchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
