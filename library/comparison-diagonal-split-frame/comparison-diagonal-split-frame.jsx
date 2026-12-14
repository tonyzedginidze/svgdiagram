import React from "react";
import {
  BULLET_GEOMETRY,
  Badge,
  Bullet,
  Connector,
  Divider,
  Icon,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  badgeDimensions,
  itemColors,
  markerExtent,
  measurePill,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  textOn,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometry of the diagonal-split dual L-brackets, recessed bevel collar, central hub, and side cards.
const FRAME = Object.freeze({
  halfSize: 124,
  hubHalf: 48,
  hubGap: 6,
  collarWidth: 16,
  channelHalf: 7,
  cornerRadius: 8,
  hubRadius: 12,
  hubIconSize: 24,
  hubIconGap: 5,
  hubTextPad: 8,
  shadowDx: 2,
  shadowDy: 4,
  shadowOpacity: 0.06,
  numeralSize: 22,
  numeralInset: 24,
});

const CARD = Object.freeze({
  width: 268,
  wordCap: 296,
  padX: 16,
  padY: 16,
  badgeSize: "sm",
  headerGap: 8,
  pillGap: 8,
  dividerGap: 10,
  bulletGap: 8,
  pointGap: 6,
  leaderRun: 38,
  markerSize: "sm",
});

const HUB_LABEL_STYLE = TYPE_SCALE.smallStrong;
const CARD_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.small,
  gap: 4,
});
const POINT_STYLE = TYPE_SCALE.small;

// Translates local points around (cx, cy) with optional 180-degree reflection for the lower-right bracket.
function mapBracketPoints(localPoints, cx, cy, reflect) {
  const sign = reflect ? -1 : 1;
  return localPoints.map(([dx, dy]) => [roundCoordinate(cx + sign * dx), roundCoordinate(cy + sign * dy)]);
}

function measureComparisonCard(side, index, measureText) {
  const code = String(index + 1).padStart(2, "0");
  const pill = measurePill(code, { size: "sm", measureText });
  const badgeDim = badgeDimensions(CARD.badgeSize).badgeSize;
  const bulletW = BULLET_GEOMETRY.dot.width;
  const innerWidth = CARD.width - CARD.padX * 2;
  const innerWordCap = CARD.wordCap - CARD.padX * 2;

  const titleBlock = wrapTitleBlock(
    { title: side.title, description: side.description },
    { maxWidth: innerWidth, wordCap: innerWordCap, measureText, style: CARD_TEXT_STYLE },
  );
  const points = side.points.map((point) => wrapLines(point, {
    style: POINT_STYLE,
    maxWidth: innerWidth - bulletW - CARD.bulletGap,
    wordCap: innerWordCap - bulletW - CARD.bulletGap,
    measureText,
  }));

  const headerRowH = Math.max(pill.height, badgeDim);
  const pointsHeight = points.reduce((sum, block) => sum + block.height, 0)
    + Math.max(0, points.length - 1) * CARD.pointGap;
  const contentWidth = Math.max(
    pill.width + CARD.pillGap + badgeDim,
    titleBlock.width,
    ...points.map((block) => bulletW + CARD.bulletGap + block.width),
  );
  const contentHeight = headerRowH + CARD.headerGap + titleBlock.height + CARD.dividerGap + 1 + CARD.dividerGap + pointsHeight;
  const width = Math.ceil(Math.max(CARD.width, contentWidth + CARD.padX * 2));
  const height = Math.ceil(contentHeight + CARD.padY * 2);

  return {
    side,
    code,
    pill,
    badgeDim,
    bulletW,
    titleBlock,
    points,
    headerRowH,
    width,
    height,
  };
}

export function layoutDiagonalSplit({ hub, sides }, measureText) {
  const markerReach = markerExtent(CARD.markerSize);

  // Measure central hub label and check it fits comfortably inside the recessed center square.
  const hubMaxW = FRAME.hubHalf * 2 - FRAME.hubTextPad * 2;
  const hubLabel = wrapLines(hub.label, {
    style: HUB_LABEL_STYLE,
    maxWidth: hubMaxW,
    wordCap: Infinity,
    measureText,
  });
  const hubContentH = FRAME.hubIconSize + FRAME.hubIconGap + hubLabel.height;
  const hubHalf = Math.max(FRAME.hubHalf, Math.ceil(Math.max(hubLabel.width, hubContentH) / 2 + FRAME.hubTextPad));
  const frameHalf = FRAME.halfSize + hubHalf - FRAME.hubHalf;

  const measuredCards = sides.map((side, index) => measureComparisonCard(side, index, measureText));
  const cardWidth = Math.max(...measuredCards.map((c) => c.width));
  const cardHeight = Math.max(...measuredCards.map((c) => c.height));

  const frameSize = frameHalf * 2;
  const totalHeight = Math.ceil(Math.max(frameSize + FRAME.shadowDy, cardHeight + 4));
  const cy = roundCoordinate(totalHeight / 2);

  const leftCardX = 0;
  const leftCardRight = leftCardX + cardWidth;
  const cx = roundCoordinate(leftCardRight + CARD.leaderRun + frameHalf);
  const rightCardX = roundCoordinate(cx + frameHalf + CARD.leaderRun);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  // Exact local geometry for upper-left bracket (01) and its 180-degree reflection (02).
  const S = frameHalf;
  const cIn = hubHalf + FRAME.hubGap;
  const cOut = cIn + FRAME.collarWidth;
  const diagShift = roundCoordinate(FRAME.channelHalf * Math.SQRT2);

  const outerLocal = [
    [-S, -S],
    [S - diagShift, -S],
    [cIn - diagShift, -cIn],
    [-cIn, -cIn],
    [-cIn, cIn - diagShift],
    [-S, S - diagShift],
  ];
  const collarLocal = [
    [-cOut, -cOut],
    [cOut - diagShift, -cOut],
    [cIn - diagShift, -cIn],
    [-cIn, -cIn],
    [-cIn, cIn - diagShift],
    [-cOut, cOut - diagShift],
  ];

  const cardY = roundCoordinate(cy - cardHeight / 2);
  const placedSides = measuredCards.map((card, index) => {
    const left = index === 0;
    const x = left ? leftCardX : rightCardX;
    const cardEdgeX = left ? roundCoordinate(x + cardWidth) : x;
    const bracketEdgeX = roundCoordinate(left ? cx - S : cx + S);
    const leaderY = cy;

    // Layout inner card parts cleanly top-to-bottom.
    const innerX = roundCoordinate(x + CARD.padX);
    const headerY = roundCoordinate(cardY + CARD.padY);
    const pillX = innerX;
    const pillY = roundCoordinate(headerY + (card.headerRowH - card.pill.height) / 2);
    const badgeX = roundCoordinate(x + cardWidth - CARD.padX - card.badgeDim);
    const badgeY = roundCoordinate(headerY + (card.headerRowH - card.badgeDim) / 2);
    const titleY = roundCoordinate(headerY + card.headerRowH + CARD.headerGap);
    const dividerY = roundCoordinate(titleY + card.titleBlock.height + CARD.dividerGap);
    let cursorY = roundCoordinate(dividerY + 1 + CARD.dividerGap);
    const placedPoints = card.points.map((block) => {
      const pointY = cursorY;
      cursorY = roundCoordinate(cursorY + block.height + CARD.pointGap);
      return {
        block,
        bulletX: innerX,
        textX: roundCoordinate(innerX + card.bulletW + CARD.bulletGap),
        textY: pointY,
      };
    });

    const bracketPoints = mapBracketPoints(outerLocal, cx, cy, !left);
    const collarPoints = mapBracketPoints(collarLocal, cx, cy, !left);
    const shadowPoints = bracketPoints.map(([px, py]) => [roundCoordinate(px + FRAME.shadowDx), roundCoordinate(py + FRAME.shadowDy)]);
    const numeralX = roundCoordinate(left ? cx - S + FRAME.numeralInset : cx + S - FRAME.numeralInset);
    const numeralY = roundCoordinate(left ? cy - S + FRAME.numeralInset + FRAME.numeralSize * 0.36 : cy + S - FRAME.numeralInset + FRAME.numeralSize * 0.36);

    return {
      ...card,
      left,
      x,
      y: cardY,
      width: cardWidth,
      height: cardHeight,
      pillX,
      pillY,
      badgeX,
      badgeY,
      titleX: innerX,
      titleY,
      dividerX: innerX,
      dividerY,
      dividerLen: cardWidth - CARD.padX * 2,
      placedPoints,
      bracketPoints,
      collarPoints,
      shadowPoints,
      numeralX,
      numeralY,
      bracketMarkerX: bracketEdgeX,
      cardMarkerX: cardEdgeX,
      connectorStartX: roundCoordinate(left ? cardEdgeX + markerReach : cardEdgeX - markerReach),
      connectorEndX: roundCoordinate(left ? bracketEdgeX - markerReach : bracketEdgeX + markerReach),
      leaderY,
    };
  });

  const hubTop = roundCoordinate(cy - hubContentH / 2);
  return {
    width: totalWidth,
    height: totalHeight,
    cx,
    cy,
    hub: {
      icon: hub.icon,
      label: hubLabel,
      x: roundCoordinate(cx - hubHalf),
      y: roundCoordinate(cy - hubHalf),
      size: hubHalf * 2,
      iconX: roundCoordinate(cx - FRAME.hubIconSize / 2),
      iconY: hubTop,
      labelY: roundCoordinate(hubTop + FRAME.hubIconSize + FRAME.hubIconGap),
    },
    sides: placedSides,
  };
}

export function DiagonalSplitBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  const sideColors = options.colors === "palette"
    ? itemColors(2, { accent: baseAccent, colors: "palette", palette })
    : [baseAccent, mixHex(baseAccent, shadeRole, theme.mode === "dark" ? 0.15 : 0.42)];

  const { hub, sides } = layout;

  return (
    <g className="comparison-diagonal-split-frame">
      {sides.map((item, index) => {
        const color = sideColors[index];
        const faceLit = mixHex(color, lightRole, theme.mode === "dark" ? 0.12 : 0.14);
        const faceShade = mixHex(color, shadeRole, theme.mode === "dark" ? 0.12 : 0.1);
        const collarFill = mixHex(color, shadeRole, theme.mode === "dark" ? 0.28 : 0.26);
        const numeralInk = textOn(color);
        const gradId = scopedId("diag-bracket", [item.code, faceLit, faceShade]);
        const clipId = scopedId("diag-clip", [item.code, layout.cx, layout.cy]);
        const bracketPath = roundedPolygonPath(item.bracketPoints, FRAME.cornerRadius);
        const collarPath = roundedPolygonPath(item.collarPoints, 3);
        const shadowPath = roundedPolygonPath(item.shadowPoints, FRAME.cornerRadius);

        return (
          <g key={item.code} className={`diagonal-split-side diagonal-split-side-${item.left ? "left" : "right"}`}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={faceLit} />
                <stop offset="100%" stopColor={faceShade} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={bracketPath} />
              </clipPath>
            </defs>

            {theme.mode !== "dark" ? (
              <path d={shadowPath} fill={theme.colors.strong} fillOpacity={FRAME.shadowOpacity} />
            ) : null}

            <g clipPath={`url(#${clipId})`}>
              <path d={bracketPath} fill={`url(#${gradId})`} />
              <path d={collarPath} fill={collarFill} />
              <path
                d={collarPath}
                fill="none"
                stroke={lightRole}
                strokeOpacity={theme.mode === "dark" ? 0.14 : 0.25}
                strokeWidth={LINE_WIDTHS.hairline}
              />
            </g>
            <path
              d={bracketPath}
              fill="none"
              stroke={shadeRole}
              strokeOpacity={theme.mode === "dark" ? 0.25 : 0.12}
              strokeWidth={LINE_WIDTHS.hairline}
            />

            <text
              className="diagonal-split-numeral"
              x={item.numeralX}
              y={item.numeralY}
              textAnchor="middle"
              fontSize={FRAME.numeralSize}
              fontWeight={700}
              fill={numeralInk}
              fillOpacity={0.92}
            >
              {item.code}
            </text>

            <Connector
              x1={item.connectorStartX}
              y1={item.leaderY}
              x2={item.connectorEndX}
              y2={item.leaderY}
              lineWidth={LINE_WIDTHS.light}
            />
            <Surface
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
              fill={theme.colors.surface}
              border={theme.colors.edge}
              lift={theme.mode === "dark" ? false : "sm"}
            />
            <Marker x={item.bracketMarkerX} y={item.leaderY} size={CARD.markerSize} kind="solid" color={color} />
            <Marker x={item.cardMarkerX} y={item.leaderY} size={CARD.markerSize} kind="ring" color={color} />

            <Pill pill={item.pill} x={item.pillX} y={item.pillY} color={color} />
            <Badge
              icon={item.side.icon}
              size={CARD.badgeSize}
              shape="square"
              x={item.badgeX}
              y={item.badgeY}
              color={color}
              shell={true}
              borderStyle="subtle"
            />
            <TitleBlock titleBlock={item.titleBlock} x={item.titleX} y={item.titleY} anchor="start" />
            <Divider
              x={item.dividerX}
              y={item.dividerY}
              length={item.dividerLen}
              color={theme.colors.edge}
              lineWidth={LINE_WIDTHS.hairline}
            />
            {item.placedPoints.map((point, pointIndex) => (
              <g key={pointIndex} className="diagonal-split-point">
                <Bullet x={point.bulletX} y={point.textY} lineSpacing={POINT_STYLE.lineSpacing} kind="dot" color={theme.colors.muted} />
                <TextLines textLines={point.block} x={point.textX} y={point.textY} textColor={theme.colors.body} />
              </g>
            ))}
          </g>
        );
      })}

      <g className="diagonal-split-hub">
        <Surface
          x={hub.x}
          y={hub.y}
          width={hub.size}
          height={hub.size}
          radius={FRAME.hubRadius}
          fill={theme.colors.surface}
          border={theme.colors.edge}
          lift={theme.mode === "dark" ? false : "md"}
        />
        {hub.icon.startsWith("thesvg-color:") ? (
          <Badge
            icon={hub.icon}
            size="sm"
            shape="square"
            x={roundCoordinate(layout.cx - 14)}
            y={roundCoordinate(hub.iconY - 2)}
            color={baseAccent}
            shell={false}
          />
        ) : (
          <Icon icon={hub.icon} x={hub.iconX} y={hub.iconY} size={FRAME.hubIconSize} color={baseAccent} />
        )}
        <TextLines textLines={hub.label} x={layout.cx} y={hub.labelY} anchor="middle" textColor={theme.colors.strong} />
      </g>
    </g>
  );
}
