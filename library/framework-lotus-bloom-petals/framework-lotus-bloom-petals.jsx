import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  evenCeil,
  markerExtent,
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

// Lotus bloom geometry (relative to stem origin 0, 0).
const LOTUS = Object.freeze({
  bloomHalfWidth: 196,
  bloomTopReach: 214,
  bloomBotReach: 56,
  gutterStroke: 6.5,
  iconSize: 24,
  basePillGap: 18,
});

// Flanking left and right icon-badged callouts.
const CALLOUT = Object.freeze({
  width: 220,
  badgeGap: 8,
  titleGap: 5,
  rowGap: 20,
  leaderGap: 36,
  markerGap: 10,
  padX: 18,
  padY: 16,
});

// Define right-side lotus petals relative to stem origin (0, 0).
// Left-side petals mirror horizontally (x -> -x).
function rightPetalSpecs(halfCount) {
  if (halfCount === 3) {
    return [
      // Tier 0 (top upright lush petal — overlaps its mirror across the center seam)
      {
        tier: 0,
        base: [-8, 10],
        tip: [56, -206],
        outerC1: [68, -22],
        outerC2: [106, -124],
        innerC1: [-20, -148],
        innerC2: [-34, -56],
        icon: [32, -128],
        anchor: [68, -144],
        midribC: [26, -86],
      },
      // Tier 1 (middle diagonal lush petal — overlaps generously over Tier 0's lower belly)
      {
        tier: 1,
        base: [2, 16],
        tip: [158, -118],
        outerC1: [96, 18],
        outerC2: [164, -30],
        innerC1: [86, -138],
        innerC2: [18, -74],
        icon: [96, -68],
        anchor: [136, -96],
        midribC: [78, -46],
      },
      // Tier 2 (bottom wide horizontal petal — overlaps generously over Tier 1's lower belly)
      {
        tier: 2,
        base: [2, 22],
        tip: [190, 2],
        outerC1: [64, 78],
        outerC2: [150, 60],
        innerC1: [148, -56],
        innerC2: [52, -40],
        icon: [116, 12],
        anchor: [180, 4],
        midribC: [98, 16],
      },
    ];
  }
  // halfCount === 2 (4-petal lotus)
  return [
    {
      tier: 0,
      base: [6, 0],
      tip: [76, -196],
      outerC1: [68, -38],
      outerC2: [98, -124],
      innerC1: [14, -132],
      innerC2: [2, -54],
      icon: [48, -122],
      anchor: [84, -148],
      midribC: [44, -88],
    },
    {
      tier: 1,
      base: [6, 14],
      tip: [180, -18],
      outerC1: [68, 56],
      outerC2: [142, 36],
      innerC1: [138, -56],
      innerC2: [54, -38],
      icon: [112, -4],
      anchor: [176, -16],
      midribC: [92, 4],
    },
  ];
}

function buildPetalGeometry(spec, isLeft) {
  const sx = isLeft ? -1 : 1;
  const pt = ([x, y]) => [roundCoordinate(x * sx), roundCoordinate(y)];

  const base = pt(spec.base);
  const tip = pt(spec.tip);
  const o1 = pt(spec.outerC1);
  const o2 = pt(spec.outerC2);
  const i1 = pt(spec.innerC1);
  const i2 = pt(spec.innerC2);
  const icon = pt(spec.icon);
  const anchor = pt(spec.anchor);
  const midribC = pt(spec.midribC);

  const d = [
    `M ${base[0]} ${base[1]}`,
    `C ${o1[0]} ${o1[1]}, ${o2[0]} ${o2[1]}, ${tip[0]} ${tip[1]}`,
    `C ${i1[0]} ${i1[1]}, ${i2[0]} ${i2[1]}, ${base[0]} ${base[1]}`,
    "Z",
  ].join(" ");

  const midribD = `M ${base[0]} ${base[1]} Q ${midribC[0]} ${midribC[1]} ${roundCoordinate(
    base[0] + (tip[0] - base[0]) * 0.72,
  )} ${roundCoordinate(base[1] + (tip[1] - base[1]) * 0.72)}`;

  return { d, midribD, base, tip, icon, anchor, tier: spec.tier, isLeft };
}

export function layoutLotusBloomPetals(parameters, measureText, options = {}) {
  const { pillars, center } = parameters;
  const count = pillars.length;
  const half = count / 2;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(19.5, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const badgeSize = badgeDimensions("sm").badgeSize;
  const markerR = markerExtent("sm", "ring");

  const centerPill = center ? measurePill(center, { size: "md", measureText }) : null;

  // 1. Measure flanking callout column width.
  const titleMaxW = CALLOUT.width - badgeSize - CALLOUT.badgeGap;
  let colWidth = CALLOUT.width;
  for (const pillar of pillars) {
    const tFit = wordFitWidth(pillar.title, titleStyle, { maxWidth: titleMaxW, wordCap: Infinity, measureText });
    const dFit = wordFitWidth(pillar.description, descStyle, {
      maxWidth: CALLOUT.width,
      wordCap: Infinity,
      measureText,
    });
    colWidth = Math.max(colWidth, tFit + badgeSize + CALLOUT.badgeGap, dFit);
  }
  colWidth = evenCeil(colWidth);
  const effectiveTitleW = colWidth - badgeSize - CALLOUT.badgeGap;

  // 2. Build petal geometry for all left (0..half-1) and right (half..count-1) pillars.
  const specs = rightPetalSpecs(half);
  const items = pillars.map((pillar, index) => {
    const isLeft = index < half;
    const tier = isLeft ? index : index - half;
    const petal = buildPetalGeometry(specs[tier], isLeft);
    const titleBlock = wrapLines(pillar.title, {
      style: titleStyle,
      maxWidth: effectiveTitleW,
      wordCap: effectiveTitleW,
      measureText,
    });
    const descBlock = wrapLines(pillar.description, {
      style: descStyle,
      maxWidth: colWidth,
      wordCap: colWidth,
      measureText,
    });
    const headerH = Math.max(badgeSize, titleBlock.height);
    const calloutHeight = evenCeil(headerH + CALLOUT.titleGap + descBlock.height);
    return {
      index,
      isLeft,
      tier,
      pillar,
      petal,
      titleBlock,
      descBlock,
      headerH,
      calloutHeight,
    };
  });

  // 3. Position flanking callout columns (3 left, 3 right — or 2 left, 2 right) with zero vertical overlap.
  const placeColumn = (sideItems) => {
    const totalH =
      sideItems.reduce((sum, it) => sum + it.calloutHeight, 0) + CALLOUT.rowGap * (sideItems.length - 1);
    const bloomMidY = (-LOTUS.bloomTopReach + LOTUS.bloomBotReach) / 2;
    let cursorY = roundCoordinate(bloomMidY - totalH / 2);
    return sideItems.map((it) => {
      const topY = cursorY;
      const leaderY = roundCoordinate(topY + it.headerH / 2);
      cursorY = roundCoordinate(cursorY + it.calloutHeight + CALLOUT.rowGap);
      return { ...it, topY, leaderY };
    });
  };

  const leftItems = placeColumn(items.filter((it) => it.isLeft));
  const rightItems = placeColumn(items.filter((it) => !it.isLeft));
  const allItems = [...leftItems, ...rightItems];

  // 4. Compute exact canvas bounds around bloom + base pill + both callout columns.
  const padX = evenCeil(CALLOUT.padX + geom.spacing);
  const padY = evenCeil(CALLOUT.padY + geom.spacing);

  const leftColRight = -LOTUS.bloomHalfWidth - CALLOUT.leaderGap;
  const leftColLeft = leftColRight - colWidth;
  const rightColLeft = LOTUS.bloomHalfWidth + CALLOUT.leaderGap;
  const rightColRight = rightColLeft + colWidth;

  const minY = Math.min(-LOTUS.bloomTopReach, ...allItems.map((it) => it.topY));
  const basePillY = centerPill ? roundCoordinate(LOTUS.bloomBotReach + LOTUS.basePillGap) : null;
  const bloomBottom = centerPill ? basePillY + centerPill.height : LOTUS.bloomBotReach;
  const maxY = Math.max(bloomBottom, ...allItems.map((it) => it.topY + it.calloutHeight));

  const originX = roundCoordinate(-leftColLeft + padX);
  const originY = roundCoordinate(-minY + padY);
  const width = evenCeil(rightColRight - leftColLeft + padX * 2);
  const height = evenCeil(maxY - minY + padY * 2);

  // Paint order for petals (back to front):
  // Top-right (R0) -> Top-left (L0) -> Mid-left (L1) -> Mid-right (R1) -> Bot-left (L2) -> Bot-right (R2)
  const paintOrder = [];
  for (let t = 0; t < half; t++) {
    const rightIt = rightItems[t];
    const leftIt = leftItems[t];
    if (t === 0) {
      paintOrder.push(rightIt, leftIt);
    } else {
      paintOrder.push(leftIt, rightIt);
    }
  }

  return {
    width,
    height,
    originX,
    originY,
    colWidth,
    leftColRight,
    rightColLeft,
    badgeSize,
    markerR,
    centerPill,
    basePillY,
    items: allItems,
    paintOrder,
  };
}

export function LotusBloomPetalsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const petalColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Lookup each item's predecessor petal on the same side (for clipped under-petal cast shadows).
  const bySideTier = new Map(layout.items.map((it) => [`${it.isLeft ? "L" : "R"}-${it.tier}`, it]));

  return (
    <g className="framework-lotus-bloom-petals">
      <defs>
        {layout.items.map((item) => {
          const base = petalColors[item.index];
          const rootTone = mixHex(base, colors.strong, isDark ? 0.28 : 0.18);
          const tipTone = mixHex(base, "#ffffff", isDark ? 0.12 : 0.16);
          const gradId = scopedId("lotus-grad", [item.index, base, isDark ? 1 : 0]);
          const clipId = scopedId("lotus-clip", [item.index, item.petal.tip[0], item.petal.tip[1]]);
          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={gradId}
                x1={item.petal.base[0]}
                y1={item.petal.base[1]}
                x2={item.petal.tip[0]}
                y2={item.petal.tip[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={rootTone} />
                <stop offset="56%" stopColor={base} />
                <stop offset="100%" stopColor={tipTone} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={item.petal.d} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      <g transform={`translate(${layout.originX} ${layout.originY})`}>
        {/* Layer 1: Quiet orthogonal dotted leaders behind the bloom */}
        <g className="lotus-leaders">
          {layout.items.map((item) => {
            const base = petalColors[item.index];
            const leaderColor = mixHex(base, colors.line, 0.45);
            const [ax, ay] = item.petal.anchor;
            const endX = item.isLeft
              ? roundCoordinate(layout.leftColRight + CALLOUT.markerGap + layout.markerR)
              : roundCoordinate(layout.rightColLeft - CALLOUT.markerGap - layout.markerR);
            const midX = item.isLeft
              ? roundCoordinate(Math.min(ax - 12, endX + 16))
              : roundCoordinate(Math.max(ax + 12, endX - 16));
            const routePts =
              Math.abs(ay - item.leaderY) <= 4
                ? [
                    [endX, item.leaderY],
                    [ax, item.leaderY],
                  ]
                : [
                    [endX, item.leaderY],
                    [midX, item.leaderY],
                    [midX, ay],
                    [ax, ay],
                  ];
            return (
              <g key={`leader-${item.index}`}>
                <Connector
                  route="orthogonal"
                  points={routePts}
                  color={leaderColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
                <Marker
                  x={
                    item.isLeft
                      ? roundCoordinate(layout.leftColRight + CALLOUT.markerGap)
                      : roundCoordinate(layout.rightColLeft - CALLOUT.markerGap)
                  }
                  y={item.leaderY}
                  size="sm"
                  kind="ring"
                  color={base}
                  backdrop={colors.surface}
                />
              </g>
            );
          })}
        </g>

        {/* Layer 2: Layered 3D lotus petals painted back-to-front with crisp gutters and under-petal shadows */}
        <g className="lotus-petals">
          {layout.paintOrder.map((item) => {
            const base = petalColors[item.index];
            const gradId = scopedId("lotus-grad", [item.index, base, isDark ? 1 : 0]);
            const clipId = scopedId("lotus-clip", [item.index, item.petal.tip[0], item.petal.tip[1]]);
            const ink = textOn(base);

            // Petal directly in front of this one on the same side (casts a subtle shadow onto this petal)
            const frontNeighbor = bySideTier.get(`${item.isLeft ? "L" : "R"}-${item.tier + 1}`);
            // For top-right (R0), top-left (L0) also overlaps its lower-left edge
            const crossNeighbor = !item.isLeft && item.tier === 0 ? bySideTier.get("L-0") : null;

            return (
              <g key={`petal-${item.index}`} className="lotus-petal">
                {/* Crisp canvas-colored separation gutter halo */}
                <path
                  d={item.petal.d}
                  fill="none"
                  stroke={colors.surface}
                  strokeWidth={LOTUS.gutterStroke}
                  strokeLinejoin="round"
                />
                {/* Main botanical gradient petal fill */}
                <path d={item.petal.d} fill={`url(#${gradId})`} />
                {/* Subtle curved midrib specular accent */}
                <path
                  d={item.petal.midribD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isDark ? 0.14 : 0.22}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                {/* Subtle cast shadows from overlapping foreground petals clipped to this petal */}
                {!isDark && (frontNeighbor || crossNeighbor) ? (
                  <g clipPath={`url(#${clipId})`}>
                    {frontNeighbor ? (
                      <path
                        d={frontNeighbor.petal.d}
                        transform={`translate(${item.isLeft ? 3 : -3} -6)`}
                        fill={colors.strong}
                        fillOpacity={0.14}
                      />
                    ) : null}
                    {crossNeighbor ? (
                      <path
                        d={crossNeighbor.petal.d}
                        transform="translate(5 2)"
                        fill={colors.strong}
                        fillOpacity={0.12}
                      />
                    ) : null}
                  </g>
                ) : null}
                {/* Crisp icon seated optically inside the exposed petal belly */}
                <StableIcon
                  icon={item.petal.icon ? item.pillar.icon : item.pillar.icon}
                  x={roundCoordinate(item.petal.icon[0] - LOTUS.iconSize / 2)}
                  y={roundCoordinate(item.petal.icon[1] - LOTUS.iconSize / 2)}
                  size={LOTUS.iconSize}
                  color={ink}
                />
              </g>
            );
          })}
        </g>

        {/* Layer 3: Subtle stem calyx dot & optional unifying core label pill beneath the bloom */}
        <g className="lotus-base">
          <circle cx={0} cy={22} r={5} fill={colors.line} fillOpacity={0.65} />
          {layout.centerPill ? (
            <Pill
              pill={layout.centerPill}
              x={roundCoordinate(-layout.centerPill.width / 2)}
              y={layout.basePillY}
              variant="tint"
              color={petalColors[0]}
            />
          ) : null}
        </g>

        {/* Layer 4: Flanking icon-badged callout blocks */}
        <g className="lotus-callouts">
          {layout.items.map((item) => {
            const base = petalColors[item.index];
            const titleInk = accentShade(base, theme);
            const badgeY = roundCoordinate(item.topY + (item.headerH - layout.badgeSize) / 2);
            const titleY = roundCoordinate(item.topY + (item.headerH - item.titleBlock.height) / 2);
            const descY = roundCoordinate(item.topY + item.headerH + CALLOUT.titleGap);

            if (item.isLeft) {
              const badgeX = roundCoordinate(layout.leftColRight - layout.badgeSize);
              const titleX = roundCoordinate(badgeX - CALLOUT.badgeGap);
              return (
                <g key={`callout-${item.index}`}>
                  <Badge
                    icon={item.pillar.icon}
                    x={badgeX}
                    y={badgeY}
                    size="sm"
                    radius="full"
                    variant="tint"
                    color={base}
                  />
                  <TextLines
                    textLines={item.titleBlock}
                    x={titleX}
                    y={titleY}
                    anchor="end"
                    textColor={titleInk}
                  />
                  <TextLines
                    textLines={item.descBlock}
                    x={layout.leftColRight}
                    y={descY}
                    anchor="end"
                    textColor={colors.body}
                  />
                </g>
              );
            }

            const badgeX = roundCoordinate(layout.rightColLeft);
            const titleX = roundCoordinate(badgeX + layout.badgeSize + CALLOUT.badgeGap);
            return (
              <g key={`callout-${item.index}`}>
                <Badge
                  icon={item.pillar.icon}
                  x={badgeX}
                  y={badgeY}
                  size="sm"
                  radius="full"
                  variant="tint"
                  color={base}
                />
                <TextLines
                  textLines={item.titleBlock}
                  x={titleX}
                  y={titleY}
                  anchor="start"
                  textColor={titleInk}
                />
                <TextLines
                  textLines={item.descBlock}
                  x={layout.rightColLeft}
                  y={descY}
                  anchor="start"
                  textColor={colors.body}
                />
              </g>
            );
          })}
        </g>
      </g>
    </g>
  );
}
