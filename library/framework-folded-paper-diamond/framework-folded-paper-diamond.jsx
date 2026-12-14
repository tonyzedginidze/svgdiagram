import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  accentTint,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  itemColors,
  measureBadgeLabel,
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

// Rounded diamond geometry: four corner arcs of radius R with centers at distance D from (cx, cy).
const DIAMOND = Object.freeze({
  cornerRadius: 64,
  centerOffset: 92,
  windowHalfH: 52,
  medallionRadius: 22,
  medallionNumberSize: 20,
  medallionWingOffset: 44,
  medallionFlapYOffset: 4,
  windowPadX: 14,
  lipHeight: 2.5,
  foldShadowWidth: 18,
  topWinShadowHeight: 15,
  botWinShadowHeight: 7,
});

// Flanking callout columns, header row geometry, and outer margins.
const CALLOUT = Object.freeze({
  baseWidth: 220,
  minWidth: 196,
  diamondGap: 52,
  leaderGutter: 18,
  minRowGap: 36,
  headerGap: 8,
  iconSize: 16,
  iconGap: 6,
  badgeGap: 10,
  ruleGap: 7,
  padX: 20,
  padY: 18,
  shadowPadBottom: 14,
});

function buildDiamondPaths(cx, cy) {
  const R = DIAMOND.cornerRadius;
  const D = DIAMOND.centerOffset;
  const S = R * Math.SQRT1_2;
  const xL = roundCoordinate(cx - R);
  const xR = roundCoordinate(cx + R);
  const yWinTop = roundCoordinate(cy - DIAMOND.windowHalfH);
  const yWinBot = roundCoordinate(cy + DIAMOND.windowHalfH);

  // Tangent points on the 45-degree diagonals between the four corner arcs.
  const tr1x = roundCoordinate(cx + S);
  const tr1y = roundCoordinate(cy - D - S);
  const tr2x = roundCoordinate(cx + D + S);
  const tr2y = roundCoordinate(cy - S);
  const br1x = roundCoordinate(cx + D + S);
  const br1y = roundCoordinate(cy + S);
  const br2x = roundCoordinate(cx + S);
  const br2y = roundCoordinate(cy + D + S);

  const bl1x = roundCoordinate(cx - S);
  const bl1y = roundCoordinate(cy + D + S);
  const bl2x = roundCoordinate(cx - D - S);
  const bl2y = roundCoordinate(cy + S);
  const tl1x = roundCoordinate(cx - D - S);
  const tl1y = roundCoordinate(cy - S);
  const tl2x = roundCoordinate(cx - S);
  const tl2y = roundCoordinate(cy - D - S);

  const yTopArcBase = roundCoordinate(cy - D);
  const yBotArcBase = roundCoordinate(cy + D);

  // Right folded wing sits behind the top and bottom cylindrical flaps so its 45-degree
  // edges join the top/bottom semicircles with exact G1 tangent continuity.
  const rightWingPath = [
    `M ${tr1x} ${tr1y}`,
    `L ${tr2x} ${tr2y}`,
    `A ${R} ${R} 0 0 1 ${br1x} ${br1y}`,
    `L ${br2x} ${br2y}`,
    `L ${xR} ${yBotArcBase}`,
    `L ${xR} ${yTopArcBase}`,
    "Z",
  ].join(" ");

  const leftWingPath = [
    `M ${tl2x} ${tl2y}`,
    `L ${xL} ${yTopArcBase}`,
    `L ${xL} ${yBotArcBase}`,
    `L ${bl1x} ${bl1y}`,
    `L ${bl2x} ${bl2y}`,
    `A ${R} ${R} 0 0 1 ${tl1x} ${tl1y}`,
    "Z",
  ].join(" ");

  // Top and bottom cylindrical flaps wrap forward over the diamond across x in [cx - R, cx + R].
  const topFlapPath = [
    `M ${xL} ${yWinTop}`,
    `L ${xL} ${yTopArcBase}`,
    `A ${R} ${R} 0 0 1 ${xR} ${yTopArcBase}`,
    `L ${xR} ${yWinTop}`,
    "Z",
  ].join(" ");

  const bottomFlapPath = [
    `M ${xL} ${yWinBot}`,
    `L ${xR} ${yWinBot}`,
    `L ${xR} ${yBotArcBase}`,
    `A ${R} ${R} 0 0 1 ${xL} ${yBotArcBase}`,
    "Z",
  ].join(" ");

  // Inner specular highlight arcs inset by 3px inside the top and bottom crowns.
  const rimR = R - 3;
  const topRimPath = `M ${roundCoordinate(cx - rimR * 0.86)} ${roundCoordinate(cy - D - rimR * 0.51)} A ${rimR} ${rimR} 0 0 1 ${roundCoordinate(cx + rimR * 0.86)} ${roundCoordinate(cy - D - rimR * 0.51)}`;
  const bottomRimPath = `M ${roundCoordinate(cx - rimR * 0.86)} ${roundCoordinate(cy + D + rimR * 0.51)} A ${rimR} ${rimR} 0 0 0 ${roundCoordinate(cx + rimR * 0.86)} ${roundCoordinate(cy + D + rimR * 0.51)}`;

  return {
    rightWingPath,
    leftWingPath,
    topFlapPath,
    bottomFlapPath,
    topRimPath,
    bottomRimPath,
    xL,
    xR,
    yTopArcBase,
    yBotArcBase,
    yWinTop,
    yWinBot,
    windowWidth: roundCoordinate(2 * R),
    windowHeight: roundCoordinate(2 * DIAMOND.windowHalfH),
    diamondReach: R + D,
  };
}

// Compute the exact x-coordinate on the left or right diamond outer contour for a given y.
function wingBoundaryX(cx, cy, y, side) {
  const R = DIAMOND.cornerRadius;
  const D = DIAMOND.centerOffset;
  const S = R * Math.SQRT1_2;
  const dy = Math.abs(y - cy);
  let dx;
  if (dy <= S) {
    dx = D + Math.sqrt(Math.max(0, R * R - dy * dy));
  } else {
    dx = D + 2 * S - dy;
  }
  return roundCoordinate(side === "right" ? cx + dx : cx - dx);
}

export function layoutFoldedPaperDiamond(parameters, measureText, options = {}) {
  const { pillars, center } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const centerStyle = {
    ...TYPE_SCALE.bodyStrong,
    size: 13.5,
    lineSpacing: 18,
  };

  const { badgeSize } = badgeDimensions("sm");
  const titleOffset = badgeSize + CALLOUT.badgeGap + CALLOUT.iconSize + CALLOUT.iconGap;

  // Measure uniform column width from all four pillar headings and descriptions.
  let colWidth = CALLOUT.baseWidth;
  for (const pillar of pillars) {
    const titleNeeded = titleOffset + wordFitWidth(pillar.label, titleStyle, {
      maxWidth: CALLOUT.baseWidth - titleOffset,
      wordCap: Infinity,
      measureText,
    });
    const descNeeded = wordFitWidth(pillar.description, descStyle, {
      maxWidth: CALLOUT.baseWidth,
      wordCap: Infinity,
      measureText,
    });
    colWidth = Math.max(colWidth, titleNeeded, descNeeded);
  }
  colWidth = evenCeil(Math.max(CALLOUT.minWidth, colWidth));
  const titleMaxW = colWidth - titleOffset;

  // Measure every pillar's badge label, title block, and description block.
  const measuredPillars = pillars.map((pillar, index) => {
    const numberText = String(index + 1);
    const badgeLabel = measureBadgeLabel(numberText, { size: "sm", measureText });
    const titleBlock = wrapLines(pillar.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: titleMaxW, measureText });
    const descBlock = wrapLines(pillar.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerHeight = Math.max(badgeSize, titleBlock.height);
    const blockHeight = evenCeil(headerHeight + CALLOUT.ruleGap + 1 + CALLOUT.headerGap + descBlock.height);
    return {
      index,
      numberText,
      pillar,
      badgeLabel,
      titleBlock,
      descBlock,
      headerHeight,
      blockHeight,
    };
  });

  // Optional center window label.
  const centerMaxW = 2 * DIAMOND.cornerRadius - 2 * DIAMOND.windowPadX;
  const centerBlock = center
    ? wrapLines(center, { style: centerStyle, maxWidth: centerMaxW, wordCap: centerMaxW, measureText })
    : null;

  // Pair blocks into left column (4 top, 3 bottom) and right column (1 top, 2 bottom).
  const topLeft = measuredPillars[3];
  const botLeft = measuredPillars[2];
  const topRight = measuredPillars[0];
  const botRight = measuredPillars[1];

  const topRowH = Math.max(topLeft.blockHeight, topRight.blockHeight);
  const botRowH = Math.max(botLeft.blockHeight, botRight.blockHeight);
  const rowGap = evenCeil(CALLOUT.minRowGap + geom.spacing);
  const columnsTotalH = topRowH + rowGap + botRowH;

  const diamondReach = DIAMOND.cornerRadius + DIAMOND.centerOffset;
  const diamondDiameter = 2 * diamondReach;

  const contentH = Math.max(diamondDiameter + CALLOUT.shadowPadBottom, columnsTotalH);
  const height = evenCeil(CALLOUT.padY * 2 + contentH);
  const cy = roundCoordinate(CALLOUT.padY + (contentH - CALLOUT.shadowPadBottom) / 2);

  const diamondGap = evenCeil(CALLOUT.diamondGap + geom.spacing * 2);
  const leftColX = CALLOUT.padX;
  const leftColRightX = leftColX + colWidth;
  const cx = roundCoordinate(leftColRightX + diamondGap + diamondReach);
  const rightColX = roundCoordinate(cx + diamondReach + diamondGap);
  const width = evenCeil(rightColX + colWidth + CALLOUT.padX);

  // Vertically center the two rows around cy so top and bottom align cleanly with the diamond.
  const topRowY = roundCoordinate(cy - columnsTotalH / 2);
  const botRowY = roundCoordinate(topRowY + topRowH + rowGap);

  const topHeaderMidY = roundCoordinate(topRowY + Math.max(topLeft.headerHeight, topRight.headerHeight) / 2);
  const botHeaderMidY = roundCoordinate(botRowY + Math.max(botLeft.headerHeight, botRight.headerHeight) / 2);

  const diamond = buildDiamondPaths(cx, cy);

  // Medallion centers on the four faces (1: Top, 2: Right, 3: Bottom, 4: Left).
  const R = DIAMOND.cornerRadius;
  const D = DIAMOND.centerOffset;
  const medallions = [
    { index: 0, numberText: "1", x: cx, y: roundCoordinate(cy - D + DIAMOND.medallionFlapYOffset), isFlap: true },
    { index: 1, numberText: "2", x: roundCoordinate(cx + R + DIAMOND.medallionWingOffset), y: cy, isFlap: false },
    { index: 2, numberText: "3", x: cx, y: roundCoordinate(cy + D - DIAMOND.medallionFlapYOffset), isFlap: true },
    { index: 3, numberText: "4", x: roundCoordinate(cx - R - DIAMOND.medallionWingOffset), y: cy, isFlap: false },
  ];

  // Precision leaders from each face's outer contour to its paired callout header.
  const rightGutterX = roundCoordinate(cx + diamondReach + CALLOUT.leaderGutter);
  const leftGutterX = roundCoordinate(cx - diamondReach - CALLOUT.leaderGutter);
  const archAngle = (32 * Math.PI) / 180;

  // Pillar 1 (top flap) -> top-right callout.
  const p1AnchorX = roundCoordinate(cx + R * Math.sin(archAngle));
  const p1AnchorY = roundCoordinate(cy - D - R * Math.cos(archAngle));
  const p1EndX = roundCoordinate(rightColX - 10);

  // Pillar 2 (right wing) -> bottom-right callout.
  const p2AnchorY = Math.min(roundCoordinate(cy + D + R * 0.45), Math.max(roundCoordinate(cy + 14), botHeaderMidY));
  const p2AnchorX = wingBoundaryX(cx, cy, p2AnchorY, "right");

  // Pillar 3 (bottom flap) -> bottom-left callout.
  const p3AnchorX = roundCoordinate(cx - R * Math.sin(archAngle));
  const p3AnchorY = roundCoordinate(cy + D + R * Math.cos(archAngle));
  const p3EndX = roundCoordinate(leftColRightX + 10);

  // Pillar 4 (left wing) -> top-left callout.
  const p4AnchorY = Math.max(roundCoordinate(cy - D - R * 0.45), Math.min(roundCoordinate(cy - 14), topHeaderMidY));
  const p4AnchorX = wingBoundaryX(cx, cy, p4AnchorY, "left");

  const callouts = [
    {
      ...topRight,
      side: "right",
      x: rightColX,
      y: topRowY,
      headerMidY: topHeaderMidY,
      anchor: { x: p1AnchorX, y: p1AnchorY },
      route: "orthogonal",
      points: [
        [p1AnchorX, p1AnchorY],
        [rightGutterX, p1AnchorY],
        [rightGutterX, topHeaderMidY],
        [p1EndX, topHeaderMidY],
      ],
    },
    {
      ...botRight,
      side: "right",
      x: rightColX,
      y: botRowY,
      headerMidY: botHeaderMidY,
      anchor: { x: p2AnchorX, y: p2AnchorY },
      route: p2AnchorY === botHeaderMidY ? "straight" : "orthogonal",
      points: p2AnchorY === botHeaderMidY
        ? [[p2AnchorX, p2AnchorY], [p1EndX, botHeaderMidY]]
        : [
            [p2AnchorX, p2AnchorY],
            [rightGutterX, p2AnchorY],
            [rightGutterX, botHeaderMidY],
            [p1EndX, botHeaderMidY],
          ],
    },
    {
      ...botLeft,
      side: "left",
      x: leftColX,
      y: botRowY,
      headerMidY: botHeaderMidY,
      anchor: { x: p3AnchorX, y: p3AnchorY },
      route: "orthogonal",
      points: [
        [p3AnchorX, p3AnchorY],
        [leftGutterX, p3AnchorY],
        [leftGutterX, botHeaderMidY],
        [p3EndX, botHeaderMidY],
      ],
    },
    {
      ...topLeft,
      side: "left",
      x: leftColX,
      y: topRowY,
      headerMidY: topHeaderMidY,
      anchor: { x: p4AnchorX, y: p4AnchorY },
      route: p4AnchorY === topHeaderMidY ? "straight" : "orthogonal",
      points: p4AnchorY === topHeaderMidY
        ? [[p4AnchorX, p4AnchorY], [p3EndX, topHeaderMidY]]
        : [
            [p4AnchorX, p4AnchorY],
            [leftGutterX, p4AnchorY],
            [leftGutterX, topHeaderMidY],
            [p3EndX, topHeaderMidY],
          ],
    },
  ];

  return {
    width,
    height,
    cx,
    cy,
    colWidth,
    badgeSize,
    titleOffset,
    diamond,
    medallions,
    callouts,
    centerBlock,
  };
}

export function FoldedPaperDiamondBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors, appearance } = theme;
  const isDark = appearance === "dark";

  const isPalette = options.colors === "palette";
  const primaryAccent = options.accent ?? colors.accent;
  const paletteFills = itemColors(4, {
    ...options,
    accent: primaryAccent,
    palette: options.palette || colors.palette,
  });

  // In default single-accent mode, top & bottom flaps take the primary accent while the left & right
  // folded wings take a refined architectural neutral-slate paper finish; in palette mode each face
  // takes its own palette hue.
  const faceAccent = (index) => {
    if (isPalette) return paletteFills[index];
    if (index === 0 || index === 2) return primaryAccent;
    return isDark ? mixHex(colors.muted, colors.edge, 0.35) : mixHex(colors.strong, colors.muted, 0.35);
  };

  const wingPaperBase = (index) => {
    if (isPalette) return paletteFills[index];
    return isDark ? mixHex(colors.edge, colors.surface, 0.35) : mixHex(colors.muted, colors.edge, 0.42);
  };

  const { cx, cy, diamond } = layout;

  // Scoped SVG definition ids.
  const idScope = `${cx}-${cy}-${primaryAccent}-${isPalette ? "p" : "a"}-${appearance}`;
  const topFlapGradId = scopedId("fpd-top", [idScope, faceAccent(0)]);
  const botFlapGradId = scopedId("fpd-bot", [idScope, faceAccent(2)]);
  const leftWingGradId = scopedId("fpd-lw", [idScope, wingPaperBase(3)]);
  const rightWingGradId = scopedId("fpd-rw", [idScope, wingPaperBase(1)]);
  const leftShadowGradId = scopedId("fpd-ls", [idScope, colors.strong]);
  const rightShadowGradId = scopedId("fpd-rs", [idScope, colors.strong]);
  const topWinShadowGradId = scopedId("fpd-tws", [idScope, colors.strong]);
  const botWinShadowGradId = scopedId("fpd-bws", [idScope, colors.strong]);
  const leftWingClipId = scopedId("fpd-lwc", [cx, cy, diamond.diamondReach]);
  const rightWingClipId = scopedId("fpd-rwc", [cx, cy, diamond.diamondReach]);

  const cylinderStops = (base) => ({
    edge: mixHex(base, colors.strong, isDark ? 0.52 : 0.44),
    mid: mixHex(base, colors.strong, isDark ? 0.22 : 0.16),
    crown: mixHex(base, colors.surface, isDark ? 0.24 : 0.34),
  });

  const topStops = cylinderStops(faceAccent(0));
  const botStops = cylinderStops(faceAccent(2));

  const wingStops = (base) => ({
    light: mixHex(base, colors.surface, isDark ? 0.18 : 0.56),
    mid: mixHex(base, colors.surface, isDark ? 0.08 : 0.32),
    deep: mixHex(base, colors.strong, isDark ? 0.32 : 0.18),
  });

  const leftStops = wingStops(wingPaperBase(3));
  const rightStops = wingStops(wingPaperBase(1));

  const windowFill = isDark ? mixHex(colors.soft, colors.surface, 0.5) : mixHex(colors.surface, colors.soft, 0.35);
  const foldShadowColor = colors.strong;

  return (
    <g className="folded-paper-diamond">
      <defs>
        <linearGradient id={topFlapGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={topStops.edge} />
          <stop offset="18%" stopColor={topStops.mid} />
          <stop offset="50%" stopColor={topStops.crown} />
          <stop offset="82%" stopColor={topStops.mid} />
          <stop offset="100%" stopColor={topStops.edge} />
        </linearGradient>

        <linearGradient id={botFlapGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={botStops.edge} />
          <stop offset="18%" stopColor={botStops.mid} />
          <stop offset="50%" stopColor={botStops.crown} />
          <stop offset="82%" stopColor={botStops.mid} />
          <stop offset="100%" stopColor={botStops.edge} />
        </linearGradient>

        <linearGradient id={leftWingGradId} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={leftStops.light} />
          <stop offset="52%" stopColor={leftStops.mid} />
          <stop offset="100%" stopColor={leftStops.deep} />
        </linearGradient>

        <linearGradient id={rightWingGradId} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={rightStops.light} />
          <stop offset="52%" stopColor={rightStops.mid} />
          <stop offset="100%" stopColor={rightStops.deep} />
        </linearGradient>

        <linearGradient id={leftShadowGradId} x1="100%" y1="0%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.34 : 0.18} />
          <stop offset="38%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.16 : 0.08} />
          <stop offset="100%" stopColor={foldShadowColor} stopOpacity={0} />
        </linearGradient>

        <linearGradient id={rightShadowGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.34 : 0.18} />
          <stop offset="38%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.16 : 0.08} />
          <stop offset="100%" stopColor={foldShadowColor} stopOpacity={0} />
        </linearGradient>

        <linearGradient id={topWinShadowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.28 : 0.14} />
          <stop offset="45%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.12 : 0.05} />
          <stop offset="100%" stopColor={foldShadowColor} stopOpacity={0} />
        </linearGradient>

        <linearGradient id={botWinShadowGradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={foldShadowColor} stopOpacity={isDark ? 0.2 : 0.09} />
          <stop offset="100%" stopColor={foldShadowColor} stopOpacity={0} />
        </linearGradient>

        <clipPath id={leftWingClipId}>
          <path d={diamond.leftWingPath} />
        </clipPath>

        <clipPath id={rightWingClipId}>
          <path d={diamond.rightWingPath} />
        </clipPath>
      </defs>

      {/* Layer 0: Subtle contact ground shadow beneath the diamond's lower crown (light mode only) */}
      {!isDark ? (
        <g className="diamond-ground-shadow" aria-hidden="true">
          <ellipse
            cx={cx}
            cy={roundCoordinate(cy + diamond.diamondReach + 5)}
            rx={62}
            ry={6}
            fill={colors.strong}
            fillOpacity={0.05}
          />
          <ellipse
            cx={cx}
            cy={roundCoordinate(cy + diamond.diamondReach + 4)}
            rx={38}
            ry={3.5}
            fill={colors.strong}
            fillOpacity={0.07}
          />
        </g>
      ) : null}

      {/* Layer 1: Left and right folded diamond wings behind the central cylindrical flaps */}
      <g className="diamond-wings">
        <path d={diamond.leftWingPath} fill={`url(#${leftWingGradId})`} />
        <path d={diamond.rightWingPath} fill={`url(#${rightWingGradId})`} />

        {/* Smooth horizontal fold-crease fade shadows clipped to each wing silhouette */}
        <g clipPath={`url(#${leftWingClipId})`} aria-hidden="true">
          <rect
            x={roundCoordinate(diamond.xL - 18)}
            y={roundCoordinate(cy - diamond.diamondReach)}
            width={18}
            height={roundCoordinate(2 * diamond.diamondReach)}
            fill={`url(#${leftShadowGradId})`}
          />
        </g>

        <g clipPath={`url(#${rightWingClipId})`} aria-hidden="true">
          <rect
            x={diamond.xR}
            y={roundCoordinate(cy - diamond.diamondReach)}
            width={18}
            height={roundCoordinate(2 * diamond.diamondReach)}
            fill={`url(#${rightShadowGradId})`}
          />
        </g>

        {/* Quiet outer perimeter hairlines for definition */}
        <path
          d={diamond.leftWingPath}
          fill="none"
          stroke={colors.edge}
          strokeOpacity={isDark ? 0.45 : 0.55}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <path
          d={diamond.rightWingPath}
          fill="none"
          stroke={colors.edge}
          strokeOpacity={isDark ? 0.45 : 0.55}
          strokeWidth={LINE_WIDTHS.hairline}
        />
      </g>

      {/* Layer 2: Central recessed hollow window */}
      <g className="diamond-window">
        <rect
          x={diamond.xL}
          y={diamond.yWinTop}
          width={diamond.windowWidth}
          height={diamond.windowHeight}
          fill={windowFill}
        />

        {/* Smooth inner cast shadows from the overhanging top and bottom folded flaps */}
        <rect
          x={diamond.xL}
          y={diamond.yWinTop}
          width={diamond.windowWidth}
          height={15}
          fill={`url(#${topWinShadowGradId})`}
        />
        <rect
          x={diamond.xL}
          y={roundCoordinate(diamond.yWinBot - 7)}
          width={diamond.windowWidth}
          height={7}
          fill={`url(#${botWinShadowGradId})`}
        />

        {/* Subtle vertical crease edges framing the hollow window */}
        <line
          x1={diamond.xL}
          y1={diamond.yWinTop}
          x2={diamond.xL}
          y2={diamond.yWinBot}
          stroke={colors.edge}
          strokeOpacity={0.75}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <line
          x1={diamond.xR}
          y1={diamond.yWinTop}
          x2={diamond.xR}
          y2={diamond.yWinBot}
          stroke={colors.edge}
          strokeOpacity={0.75}
          strokeWidth={LINE_WIDTHS.hairline}
        />

        {/* Optional centered core concept label inside the recessed window */}
        {layout.centerBlock ? (
          <g className="diamond-center-label">
            <line
              x1={roundCoordinate(cx - 18)}
              y1={roundCoordinate(cy - layout.centerBlock.height / 2 - 8)}
              x2={roundCoordinate(cx + 18)}
              y2={roundCoordinate(cy - layout.centerBlock.height / 2 - 8)}
              stroke={primaryAccent}
              strokeOpacity={0.55}
              strokeWidth={LINE_WIDTHS.light}
              strokeLinecap="round"
            />
            <TextLines
              textLines={layout.centerBlock}
              x={cx}
              y={roundCoordinate(cy - layout.centerBlock.height / 2)}
              anchor="middle"
              textColor={colors.strong}
            />
            <line
              x1={roundCoordinate(cx - 18)}
              y1={roundCoordinate(cy + layout.centerBlock.height / 2 + 8)}
              x2={roundCoordinate(cx + 18)}
              y2={roundCoordinate(cy + layout.centerBlock.height / 2 + 8)}
              stroke={primaryAccent}
              strokeOpacity={0.55}
              strokeWidth={LINE_WIDTHS.light}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </g>

      {/* Layer 3: Top and bottom cylindrically shaded folded-paper flaps */}
      <g className="diamond-flaps">
        <path d={diamond.topFlapPath} fill={`url(#${topFlapGradId})`} />
        <path d={diamond.bottomFlapPath} fill={`url(#${botFlapGradId})`} />

        {/* Subtle paper-thickness bevel lips along the horizontal window edges */}
        <rect
          x={diamond.xL}
          y={roundCoordinate(diamond.yWinTop - DIAMOND.lipHeight)}
          width={diamond.windowWidth}
          height={DIAMOND.lipHeight}
          fill={colors.surface}
          fillOpacity={isDark ? 0.12 : 0.22}
        />
        <rect
          x={diamond.xL}
          y={diamond.yWinBot}
          width={diamond.windowWidth}
          height={DIAMOND.lipHeight}
          fill={colors.surface}
          fillOpacity={isDark ? 0.14 : 0.26}
        />

        {/* Subtle crown rim specular arcs */}
        {!isDark ? (
          <g aria-hidden="true">
            <path
              d={diamond.topRimPath}
              fill="none"
              stroke={colors.surface}
              strokeOpacity={0.28}
              strokeWidth={LINE_WIDTHS.light}
              strokeLinecap="round"
            />
            <path
              d={diamond.bottomRimPath}
              fill="none"
              stroke={colors.surface}
              strokeOpacity={0.2}
              strokeWidth={LINE_WIDTHS.light}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </g>

      {/* Layer 4: Four circular numbered medallions (1–4) seated on the diamond faces */}
      <g className="diamond-medallions">
        {layout.medallions.map((med) => {
          const baseColor = faceAccent(med.index);
          const discFill = med.isFlap
            ? (isDark ? mixHex(baseColor, colors.surface, 0.25) : accentTint(baseColor, theme))
            : baseColor;
          const numColor = med.isFlap
            ? (isDark ? textOn(discFill) : accentShade(baseColor, theme))
            : textOn(discFill);
          const ringColor = med.isFlap ? colors.surface : colors.surface;
          return (
            <g key={`medallion-${med.index}`} className="diamond-medallion">
              {!isDark ? (
                <circle
                  cx={med.x}
                  cy={roundCoordinate(med.y + 1.5)}
                  r={DIAMOND.medallionRadius}
                  fill={colors.strong}
                  fillOpacity={med.isFlap ? 0.14 : 0.1}
                />
              ) : null}
              <circle
                cx={med.x}
                cy={med.y}
                r={DIAMOND.medallionRadius}
                fill={discFill}
                stroke={ringColor}
                strokeOpacity={med.isFlap ? 0.55 : 0.45}
                strokeWidth={LINE_WIDTHS.light}
              />
              <text
                x={med.x}
                y={centeredBaseline(med.y - 12, { size: DIAMOND.medallionNumberSize, lineSpacing: 24 })}
                textAnchor="middle"
                fontSize={DIAMOND.medallionNumberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={numColor}
              >
                {med.numberText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 5: Precision leaders and anchor markers connecting each face to its callout */}
      <g className="diamond-leaders">
        {layout.callouts.map((item) => {
          const accent = faceAccent(item.index);
          const lineColor = mixHex(accent, colors.line, 0.45);
          return (
            <g key={`leader-${item.index}`}>
              {item.route === "straight" ? (
                <Connector
                  x1={item.points[0][0]}
                  y1={item.points[0][1]}
                  x2={item.points[1][0]}
                  y2={item.points[1][1]}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dashed"
                />
              ) : (
                <Connector
                  route="orthogonal"
                  points={item.points}
                  radius={10}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dashed"
                />
              )}
              <Marker
                x={item.anchor.x}
                y={item.anchor.y}
                size="sm"
                kind="ring"
                color={accent}
                backdrop={colors.surface}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 6: Flanking callout blocks */}
      <g className="diamond-callouts">
        {layout.callouts.map((item) => {
          const accent = faceAccent(item.index);
          const isAccentFace = isPalette || item.index === 0 || item.index === 2;
          const headingColor = isAccentFace ? accentShade(accent, theme) : colors.strong;
          const badgeY = roundCoordinate(item.y + (item.headerHeight - layout.badgeSize) / 2);
          const iconX = roundCoordinate(item.x + layout.badgeSize + CALLOUT.badgeGap);
          const iconY = roundCoordinate(item.y + (item.headerHeight - CALLOUT.iconSize) / 2);
          const titleX = roundCoordinate(item.x + layout.titleOffset);
          const titleY = roundCoordinate(item.y + (item.headerHeight - item.titleBlock.height) / 2);
          const ruleY = roundCoordinate(item.y + item.headerHeight + CALLOUT.ruleGap);
          const descY = roundCoordinate(ruleY + 1 + CALLOUT.headerGap);

          return (
            <g key={`callout-${item.index}`} className="pillar-callout">
              <Badge
                x={item.x}
                y={badgeY}
                size="sm"
                radius="full"
                variant="solid"
                shell={false}
                borderStyle="none"
                color={accent}
                label={item.badgeLabel}
              />
              <StableIcon
                icon={item.pillar.icon}
                x={iconX}
                y={iconY}
                size={CALLOUT.iconSize}
                color={headingColor}
              />
              <TextLines
                textLines={item.titleBlock}
                x={titleX}
                y={titleY}
                anchor="start"
                textColor={headingColor}
              />
              <line
                x1={item.x}
                y1={ruleY}
                x2={roundCoordinate(item.x + layout.colWidth)}
                y2={ruleY}
                stroke={mixHex(accent, colors.edge, 0.55)}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.x}
                y={descY}
                anchor="start"
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
