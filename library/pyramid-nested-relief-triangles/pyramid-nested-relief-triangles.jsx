import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  evenCeil,
  itemColors,
  measureBadgeLabel,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Concentric nested relief triangle geometry.
const PYRAMID = Object.freeze({
  apexStep: 15,
  bandHeight: 48,
  apexTriangleHeight: 80,
  slopeRatio: 0.56,
  baseCornerRadius: 34,
  apexCornerRadius: 14,
  iconSize: 22,
  noteGap: 14,
});

// Flanking callout columns, medallions, leaders, and outer margins.
const CALLOUT = Object.freeze({
  baseWidth: 214,
  minWidth: 192,
  medallionGap: 12,
  pyramidGap: 36,
  minRowGap: 18,
  titleGap: 4,
  padX: 20,
  padY: 18,
});

// Resolve non-overlapping vertical positions for one side's stacked callouts (ordered top to bottom),
// keeping each callout's medallion aligned as closely as possible to its tier's target Y.
function stackSideCallouts(items, minGap) {
  const placed = items.map((item) => ({
    ...item,
    topY: roundCoordinate(item.targetY - item.headerCenterOffset),
  }));

  // Push downward to resolve any overlap.
  for (let i = 1; i < placed.length; i += 1) {
    const prevBottom = placed[i - 1].topY + placed[i - 1].blockHeight + minGap;
    if (placed[i].topY < prevBottom) {
      placed[i].topY = roundCoordinate(prevBottom);
    }
  }

  return placed.map((item) => ({
    ...item,
    medallionCenterY: roundCoordinate(item.topY + item.headerCenterOffset),
  }));
}

export function layoutNestedReliefPyramid(parameters, measureText, options = {}, label) {
  const { levels } = parameters;
  const count = levels.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;
  const { badgeSize } = badgeDimensions("sm");

  // Measure uniform callout text width.
  let colWidth = CALLOUT.baseWidth;
  for (const level of levels) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(level.label, titleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
      wordFitWidth(level.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(Math.max(CALLOUT.minWidth, colWidth));

  // Measure every tier's text blocks and medallion label.
  const measuredLevels = levels.map((level, index) => {
    const numberText = String(index + 1);
    const badgeLabel = measureBadgeLabel(numberText, { size: "sm", measureText });
    const titleBlock = wrapLines(level.label, { style: titleStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const descBlock = wrapLines(level.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerHeight = Math.max(badgeSize, titleBlock.height);
    const blockHeight = evenCeil(headerHeight + CALLOUT.titleGap + descBlock.height);
    return {
      index,
      numberText,
      level,
      side: index % 2 === 0 ? "left" : "right",
      badgeLabel,
      titleBlock,
      descBlock,
      headerHeight,
      headerCenterOffset: roundCoordinate(headerHeight / 2),
      blockHeight,
    };
  });

  const noteBlock = wrapLines(label("Schematic shape"), { style: noteStyle, maxWidth: 200, wordCap: 200, measureText });

  // Pyramid dimensions (index 0 = largest back foundation, index count - 1 = smallest front apex).
  const totalPyramidHeight = (count - 1) * PYRAMID.apexStep + PYRAMID.apexTriangleHeight + (count - 1) * PYRAMID.bandHeight;
  const maxHalfW = roundCoordinate(totalPyramidHeight * PYRAMID.slopeRatio);

  const pyramidGap = evenCeil(CALLOUT.pyramidGap + geom.spacing * 2);
  const leftTextRightX = CALLOUT.padX + colWidth;
  const leftMedallionX = roundCoordinate(leftTextRightX + CALLOUT.medallionGap);
  const cx = roundCoordinate(leftMedallionX + badgeSize + pyramidGap + maxHalfW);
  const rightMedallionX = roundCoordinate(cx + maxHalfW + pyramidGap);
  const rightTextX = roundCoordinate(rightMedallionX + badgeSize + CALLOUT.medallionGap);
  const width = evenCeil(rightTextX + colWidth + CALLOUT.padX);

  // Provisional top Y before checking whether stacked callouts extend above or below the pyramid.
  const baseTopY = CALLOUT.padY;
  const rawTiers = measuredLevels.map((item) => {
    const i = item.index;
    const t = count > 1 ? i / (count - 1) : 1;
    const topY = roundCoordinate(baseTopY + i * PYRAMID.apexStep);
    const bottomY = roundCoordinate(baseTopY + (count - 1) * PYRAMID.apexStep + PYRAMID.apexTriangleHeight + (count - 1 - i) * PYRAMID.bandHeight);
    const triHeight = bottomY - topY;
    const halfW = roundCoordinate(triHeight * PYRAMID.slopeRatio);
    const cornerRadius = roundCoordinate(PYRAMID.baseCornerRadius + (PYRAMID.apexCornerRadius - PYRAMID.baseCornerRadius) * t);

    const iconY = i === count - 1
      ? roundCoordinate(topY + triHeight * 0.63)
      : roundCoordinate(bottomY - PYRAMID.bandHeight / 2);

    const halfWAtAnchor = (iconY - topY) * PYRAMID.slopeRatio;
    const anchorX = roundCoordinate(item.side === "left" ? cx - halfWAtAnchor : cx + halfWAtAnchor);

    return {
      ...item,
      topY,
      bottomY,
      triHeight,
      halfW,
      cornerRadius,
      iconY,
      targetY: iconY,
      anchorX,
      anchorY: iconY,
    };
  });

  // Stack left and right callouts top-to-bottom (highest index = topmost on each side).
  const minRowGap = evenCeil(CALLOUT.minRowGap + geom.spacing);
  const leftInput = rawTiers.filter((tier) => tier.side === "left").reverse();
  const rightInput = rawTiers.filter((tier) => tier.side === "right").reverse();

  const leftPlaced = stackSideCallouts(leftInput, minRowGap);
  const rightPlaced = stackSideCallouts(rightInput, minRowGap);
  const allPlaced = [...leftPlaced, ...rightPlaced];

  const minTopY = Math.min(baseTopY, ...allPlaced.map((item) => item.topY));
  const shiftY = roundCoordinate(CALLOUT.padY - minTopY);

  // Apply vertical shift so everything clears padY cleanly.
  const tiers = rawTiers.map((tier) => {
    const topY = roundCoordinate(tier.topY + shiftY);
    const bottomY = roundCoordinate(tier.bottomY + shiftY);
    const iconY = roundCoordinate(tier.iconY + shiftY);
    const anchorY = iconY;
    const points = [
      [cx, topY],
      [roundCoordinate(cx + tier.halfW), bottomY],
      [roundCoordinate(cx - tier.halfW), bottomY],
    ];
    const path = roundedPolygonPath(points, tier.cornerRadius);
    const shadowPath = (dx, dy) => roundedPolygonPath(
      points.map(([px, py]) => [roundCoordinate(px + dx), roundCoordinate(py + dy)]),
      tier.cornerRadius,
    );
    return {
      ...tier,
      topY,
      bottomY,
      iconY,
      anchorY,
      path,
      shadowNear: shadowPath(1.5, 2.5),
      shadowMid: shadowPath(2.5, 4.5),
      shadowFar: shadowPath(3.5, 6.5),
    };
  });

  const callouts = allPlaced.map((item) => {
    const tier = tiers[item.index];
    const topY = roundCoordinate(item.topY + shiftY);
    const medallionCenterY = roundCoordinate(item.medallionCenterY + shiftY);
    const isLeft = item.side === "left";
    const medallionX = isLeft ? leftMedallionX : rightMedallionX;
    const medallionEdgeX = isLeft ? roundCoordinate(medallionX + badgeSize) : medallionX;
    const textX = isLeft ? leftTextRightX : rightTextX;

    const aligned = Math.abs(medallionCenterY - tier.anchorY) <= 1;
    const turnX = isLeft
      ? roundCoordinate(medallionEdgeX + Math.min(18, Math.max(10, (tier.anchorX - medallionEdgeX) * 0.3)))
      : roundCoordinate(medallionEdgeX - Math.min(18, Math.max(10, (medallionEdgeX - tier.anchorX) * 0.3)));

    const route = aligned ? "straight" : "orthogonal";
    const points = aligned
      ? [[medallionEdgeX, tier.anchorY], [tier.anchorX, tier.anchorY]]
      : [
          [medallionEdgeX, medallionCenterY],
          [turnX, medallionCenterY],
          [turnX, tier.anchorY],
          [tier.anchorX, tier.anchorY],
        ];

    return {
      ...item,
      topY,
      medallionX,
      medallionCenterY,
      textX,
      anchorX: tier.anchorX,
      anchorY: tier.anchorY,
      route,
      points,
    };
  });

  const pyramidBottomY = tiers[0].bottomY;
  const noteY = roundCoordinate(pyramidBottomY + PYRAMID.noteGap);
  const maxBottomY = Math.max(
    noteY + noteBlock.height,
    ...callouts.map((item) => item.topY + item.blockHeight),
  );
  const height = evenCeil(maxBottomY + CALLOUT.padY);

  return {
    width,
    height,
    cx,
    colWidth,
    badgeSize,
    tiers,
    callouts,
    noteBlock,
    noteY,
  };
}

export function NestedReliefPyramidBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors, appearance } = theme;
  const isDark = appearance === "dark";
  const isPalette = options.colors === "palette";
  const primaryAccent = options.accent ?? colors.accent;
  const count = layout.tiers.length;

  const paletteColors = itemColors(count, {
    ...options,
    accent: primaryAccent,
    palette: options.palette || colors.palette,
  });

  // Compute progressive relief fills: deepest shade at foundation (index 0) to brightest at apex (count - 1).
  const tierFill = (index) => {
    if (isPalette) return paletteColors[index];
    const t = count > 1 ? index / (count - 1) : 1;
    if (isDark) {
      const darkBase = mixHex(primaryAccent, colors.surface, 0.34);
      const brightApex = mixHex(primaryAccent, colors.strong, 0.25);
      return mixHex(darkBase, brightApex, t);
    }
    if (t <= 0.45) {
      const k = t / 0.45;
      const deepBase = mixHex(primaryAccent, colors.strong, 0.44);
      return mixHex(deepBase, primaryAccent, k);
    }
    const k = (t - 0.45) / 0.55;
    const brightApex = mixHex(primaryAccent, colors.surface, 0.78);
    return mixHex(primaryAccent, brightApex, k);
  };

  // Medallion & heading accent stays high-contrast even for the brightest front tiers.
  const tierKeyColor = (index) => {
    const fill = tierFill(index);
    if (isPalette) return fill;
    const t = count > 1 ? index / (count - 1) : 1;
    if (!isDark && t > 0.65) {
      return mixHex(primaryAccent, fill, 0.35);
    }
    return fill;
  };

  const idScope = `${layout.cx}-${count}-${primaryAccent}-${isPalette ? "p" : "a"}-${appearance}`;

  return (
    <g className="nested-relief-pyramid">
      <defs>
        {layout.tiers.map((tier) => {
          const base = tierFill(tier.index);
          const lit = mixHex(base, colors.surface, isDark ? 0.14 : 0.22);
          const deep = mixHex(base, colors.strong, isDark ? 0.24 : 0.12);
          const gradId = scopedId("nrp-grad", [idScope, tier.index, base]);
          const clipId = scopedId("nrp-clip", [layout.cx, tier.index, tier.topY, tier.bottomY]);
          return (
            <React.Fragment key={`defs-${tier.index}`}>
              <linearGradient id={gradId} x1="18%" y1="0%" x2="82%" y2="100%">
                <stop offset="0%" stopColor={lit} />
                <stop offset="55%" stopColor={base} />
                <stop offset="100%" stopColor={deep} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={tier.path} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Concentric stepped relief triangles painted back-to-front with clipped elevation shadows */}
      <g className="pyramid-tiers">
        {layout.tiers.map((tier) => {
          const base = tierFill(tier.index);
          const gradId = scopedId("nrp-grad", [idScope, tier.index, base]);
          const prevTier = tier.index > 0 ? layout.tiers[tier.index - 1] : null;
          const prevClipId = prevTier
            ? scopedId("nrp-clip", [layout.cx, prevTier.index, prevTier.topY, prevTier.bottomY])
            : null;
          const iconInk = textOn(base);

          return (
            <g key={`tier-${tier.index}`} className="pyramid-tier">
              {/* Layered relief shadow cast onto the triangle immediately behind */}
              {!isDark && prevClipId ? (
                <g clipPath={`url(#${prevClipId})`} aria-hidden="true">
                  <path d={tier.shadowFar} fill={colors.strong} fillOpacity={0.05} />
                  <path d={tier.shadowMid} fill={colors.strong} fillOpacity={0.08} />
                  <path d={tier.shadowNear} fill={colors.strong} fillOpacity={0.12} />
                </g>
              ) : null}

              {/* Main rounded triangle face */}
              <path d={tier.path} fill={`url(#${gradId})`} />

              {/* Subtle crisp rim outline to keep every nested step distinct */}
              <path
                d={tier.path}
                fill="none"
                stroke={isDark ? colors.surface : colors.surface}
                strokeOpacity={isDark ? 0.22 : 0.36}
                strokeWidth={LINE_WIDTHS.hairline}
              />

              {/* Centered tier icon */}
              <StableIcon
                icon={tier.level.icon}
                x={roundCoordinate(layout.cx - PYRAMID.iconSize / 2)}
                y={roundCoordinate(tier.iconY - PYRAMID.iconSize / 2)}
                size={PYRAMID.iconSize}
                color={iconInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 2: Horizontal / elbow leaders and sloped-edge anchor markers */}
      <g className="pyramid-leaders">
        {layout.callouts.map((item) => {
          const keyColor = tierKeyColor(item.index);
          const lineColor = mixHex(keyColor, colors.line, 0.35);
          return (
            <g key={`leader-${item.index}`}>
              {item.route === "straight" ? (
                <Connector
                  x1={item.points[0][0]}
                  y1={item.points[0][1]}
                  x2={item.points[1][0]}
                  y2={item.points[1][1]}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.light}
                />
              ) : (
                <Connector
                  route="orthogonal"
                  points={item.points}
                  radius={8}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.light}
                />
              )}
              <Marker
                x={item.anchorX}
                y={item.anchorY}
                size="sm"
                kind="ring"
                color={keyColor}
                backdrop={colors.surface}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Alternating flanking callout blocks with white-shelled numbered medallions */}
      <g className="pyramid-callouts">
        {layout.callouts.map((item) => {
          const keyColor = tierKeyColor(item.index);
          const headingColor = accentShade(keyColor, theme);
          const isLeft = item.side === "left";
          const anchor = isLeft ? "end" : "start";
          const badgeY = roundCoordinate(item.medallionCenterY - layout.badgeSize / 2);
          const titleY = roundCoordinate(item.topY + (item.headerHeight - item.titleBlock.height) / 2);
          const descY = roundCoordinate(item.topY + item.headerHeight + CALLOUT.titleGap);

          return (
            <g key={`callout-${item.index}`} className="pyramid-callout">
              <Badge
                x={item.medallionX}
                y={badgeY}
                size="sm"
                radius="full"
                variant="solid"
                shell={true}
                borderStyle="neutral"
                color={keyColor}
                label={item.badgeLabel}
              />
              <TextLines
                textLines={item.titleBlock}
                x={item.textX}
                y={titleY}
                anchor={anchor}
                textColor={headingColor}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.textX}
                y={descY}
                anchor={anchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>

      {/* Quiet schematic note per design-family-rules.md */}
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
