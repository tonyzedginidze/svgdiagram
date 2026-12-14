import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, TitleBlock, accentShade,
  accentTint, evenCeil, itemColors, markerExtent, mixHex, pointOnCircle, rampColors,
  roundCoordinate, scopedId, styleText, textOn, useTheme, wordFitWidth, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Sculpted asymmetric boomerang star ring geometry and central hub proportions.
const STAR = Object.freeze({
  hubRadius: 54,
  innerRadius: 68,
  outerCrookRadius: 108,
  longTipRadius: 158,
  shortTipRadius: 130,
  tipSpreadRatio: 0.44,
  iconSize: 20,
});

// Outer callout card sizing and spacing around the star ring.
const CARD = Object.freeze({
  width: 224,
  bottomWidth: 256,
  padX: 13,
  padY: 9,
  headerPadY: 7,
  rowGap: 18,
  gutter: 32,
  bottomGap: 18,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Sculpted asymmetric curved V-boomerang path centered at elbow angle `angle` (degrees clockwise from 12 o'clock).
function boomerangPath(cx, cy, angle, step, hubGrowth) {
  const halfSpread = step * STAR.tipSpreadRatio;
  const aLong = angle - halfSpread;
  const aShort = angle + halfSpread;

  // Tips with slight angular bevel so each swept tip ends in a sleek rounded nose rather than a razor spike.
  const tipSpan = 2.4;
  const longOuter = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.longTipRadius, angle: aLong + tipSpan });
  const longTip = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.longTipRadius + 3, angle: aLong });
  const longInner = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.longTipRadius - 3, angle: aLong - tipSpan * 0.7 });

  const shortInner = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.shortTipRadius - 3, angle: aShort + tipSpan * 0.7 });
  const shortTip = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.shortTipRadius + 3, angle: aShort });
  const shortOuter = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.shortTipRadius, angle: aShort - tipSpan });

  // Inner convex elbow (facing hub) and outer concave crook (facing outward).
  const innerApex = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.innerRadius, angle });
  const innerCtrlL = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.innerRadius + 10, angle: angle - halfSpread * 0.42 });
  const innerCtrlR = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.innerRadius + 10, angle: angle + halfSpread * 0.42 });

  const outerCrook = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.outerCrookRadius, angle });
  const outerCtrlL = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.outerCrookRadius + 8, angle: angle - halfSpread * 0.36 });
  const outerCtrlR = pointOnCircle({ cx, cy, radius: hubGrowth + STAR.outerCrookRadius + 8, angle: angle + halfSpread * 0.36 });

  const d = [
    `M${pt(longOuter)}`,
    `Q${pt(longTip)} ${pt(longInner)}`,
    `Q${pt(innerCtrlL)} ${pt(innerApex)}`,
    `Q${pt(innerCtrlR)} ${pt(shortInner)}`,
    `Q${pt(shortTip)} ${pt(shortOuter)}`,
    `Q${pt(outerCtrlR)} ${pt(outerCrook)}`,
    `Q${pt(outerCtrlL)} ${pt(longOuter)}`,
    "Z",
  ].join("");

  // Subtle inner ridge highlight sweeping along the inner elbow curve.
  const highlight = `M${pt(innerCtrlL)}Q${pt(innerApex)} ${pt(innerCtrlR)}`;
  return { d, highlight, outerCrook };
}

export function layoutBoomerangStar({ hub, stages }, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const count = stages.length;
  const step = 360 / count;
  // Offset so 5-stage places stage 3 directly at 180 deg (bottom), 4/6 place symmetrical left/right pairs.
  const startAngle = count === 5 ? 36 : count === 4 ? 45 : 30;

  // 1. Measure central hub medallion text block.
  const defaultHubWidth = roundCoordinate(STAR.hubRadius * 1.62);
  const fittingWidth = (text, style, maxWidth) =>
    wordFitWidth(text, style, { maxWidth, wordCap: Infinity, measureText });
  const hubMaxW = Math.max(
    fittingWidth(hub.title, titleStyle, defaultHubWidth),
    hub.description ? fittingWidth(hub.description, descStyle, defaultHubWidth) : 0,
  );
  const hubBlock = wrapTitleBlock(
    { title: hub.title, ...(hub.description ? { description: hub.description } : {}) },
    {
      maxWidth: hubMaxW,
      wordCap: hubMaxW,
      measureText,
      style: { title: titleStyle, description: TYPE_SCALE.small, gap: 3 },
    },
  );

  const hubRadius = Math.max(STAR.hubRadius, Math.ceil(Math.hypot(hubBlock.width / 2, hubBlock.height / 2) + 10));
  const hubGrowth = hubRadius - STAR.hubRadius;
  const starRadius = STAR.longTipRadius + hubGrowth + 4;

  // 2. Assign each stage to its radial card slot (right, bottom, or left) and measure its card.
  const hasBottom = count === 5;
  const minimumCardWidth = (stage) => CARD.padX * 2 + Math.max(
    fittingWidth(stage.title, titleStyle, 0),
    fittingWidth(stage.description, descStyle, 0),
  );
  const sideWidth = evenCeil(Math.max(CARD.width, ...stages.filter((_, index) => !hasBottom || index !== 2).map(minimumCardWidth)));
  const measured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const angle = (startAngle + index * step) % 360;
    let side;
    let slot;
    if (hasBottom && index === 2) {
      side = "bottom";
      slot = 0;
    } else if (angle < 180) {
      side = "right";
      slot = index;
    } else {
      side = "left";
      slot = count - 1 - index;
    }
    const cardW = side === "bottom" ? evenCeil(Math.max(CARD.bottomWidth, minimumCardWidth(stage))) : sideWidth;
    const innerW = cardW - CARD.padX * 2;
    const headerTitle = wrapLines(`${code}. ${stage.title}`, {
      style: titleStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const headerHeight = evenCeil(headerTitle.height + CARD.headerPadY * 2);
    const descLines = wrapLines(stage.description, {
      style: descStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const cardHeight = evenCeil(headerHeight + CARD.padY + descLines.height + CARD.padY);
    return {
      ...stage,
      index,
      code,
      angle,
      side,
      slot,
      cardW,
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  const leftItems = measured.filter((m) => m.side === "left").sort((a, b) => a.slot - b.slot);
  const rightItems = measured.filter((m) => m.side === "right").sort((a, b) => a.slot - b.slot);
  const bottomItem = measured.find((m) => m.side === "bottom") || null;

  const stackHeight = (items) => items.reduce((sum, item) => sum + item.cardHeight, 0) + Math.max(0, items.length - 1) * CARD.rowGap;
  const sideStackH = Math.max(stackHeight(leftItems), stackHeight(rightItems));
  const starSpan = starRadius * 2;
  const upperH = evenCeil(Math.max(starSpan, sideStackH));

  // 3. Position horizontal layout: left cards + gutter + star ring + gutter + right cards.
  const leftCardX = FRAME.padX;
  const cx = evenCeil(leftCardX + sideWidth + CARD.gutter + starRadius);
  const cy = evenCeil(FRAME.padY + upperH / 2);
  const rightCardX = evenCeil(cx + starRadius + CARD.gutter);
  const width = evenCeil(rightCardX + sideWidth + FRAME.padX);

  const placeColumn = (items, x) => {
    const totalH = stackHeight(items);
    let y = roundCoordinate(cy - totalH / 2);
    return items.map((item) => {
      const cardY = y;
      y = roundCoordinate(y + item.cardHeight + CARD.rowGap);
      return { ...item, cardX: x, cardY };
    });
  };

  const placedCards = [
    ...placeColumn(leftItems, leftCardX),
    ...placeColumn(rightItems, rightCardX),
  ];
  let bottomEdge = Math.max(
    cy + starRadius,
    ...placedCards.map((c) => c.cardY + c.cardHeight),
  );
  if (bottomItem) {
    const cardX = roundCoordinate(cx - bottomItem.cardW / 2);
    const cardY = roundCoordinate(cy + starRadius + CARD.bottomGap);
    placedCards.push({ ...bottomItem, cardX, cardY });
    bottomEdge = Math.max(bottomEdge, cardY + bottomItem.cardHeight);
  }
  const placedMap = new Map(placedCards.map((c) => [c.index, c]));

  // 4. Build sculpted boomerang paths, elbow icons, and outer-crook connector anchors.
  const boomerangs = measured.map((item) => {
    const placed = placedMap.get(item.index);
    const shape = boomerangPath(cx, cy, item.angle, step, hubGrowth);
    const iconR = hubGrowth + (STAR.innerRadius + STAR.outerCrookRadius) / 2;
    const [icx, icy] = pointOnCircle({ cx, cy, radius: iconR, angle: item.angle });
    const [anchorX, anchorY] = shape.outerCrook;
    return {
      ...placed,
      path: shape.d,
      highlight: shape.highlight,
      iconX: roundCoordinate(icx - STAR.iconSize / 2),
      iconY: roundCoordinate(icy - STAR.iconSize / 2),
      anchorX,
      anchorY,
    };
  });

  const height = evenCeil(bottomEdge + FRAME.padY);

  return {
    width,
    height,
    cx,
    cy,
    hubBlock,
    hubRadius,
    hubTextY: roundCoordinate(cy - hubBlock.height / 2),
    boomerangs,
  };
}

export function BoomerangStarBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.boomerangs.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.boomerangs.length, { faintest: 0.54, deepest: 0.04, theme });

  const markerRadius = markerExtent("sm");

  return (
    <g>
      <defs>
        {layout.boomerangs.map((item, index) => {
          const color = colors[index];
          const gradId = scopedId("boomerang-grad", [index, color, light, shade]);
          return (
            <linearGradient key={index} id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.16 : 0.24)} />
              <stop offset="0.52" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.2 : 0.16)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Callout cards and linked connectors */}
      {layout.boomerangs.map((item) => {
        const color = colors[item.index];
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        let connector;
        if (item.side === "bottom") {
          connector = (
            <Connector
              x1={item.anchorX}
              y1={roundCoordinate(item.anchorY + markerRadius + 2)}
              x2={item.anchorX}
              y2={item.cardY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        } else {
          const isRight = item.side === "right";
          const cardEdgeX = isRight ? item.cardX : item.cardX + item.cardW;
          const cardHeaderY = roundCoordinate(item.cardY + item.headerHeight / 2);
          const startX = isRight
            ? roundCoordinate(item.anchorX + markerRadius + 2)
            : roundCoordinate(item.anchorX - markerRadius - 2);
          connector = (
            <Connector
              route="elbow"
              orientation="horizontal"
              x1={startX}
              y1={item.anchorY}
              x2={cardEdgeX}
              y2={cardHeaderY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        }

        return (
          <g key={`card-${item.index}`}>
            {connector}
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={item.cardW}
              height={item.cardHeight}
              radius={CARD.radius}
              header={{ height: item.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={item.headerTitle}
              x={item.cardX + CARD.padX}
              y={roundCoordinate(item.cardY + (item.headerHeight - item.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={item.descLines}
              x={item.cardX + CARD.padX}
              y={roundCoordinate(item.cardY + item.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Grounded subtle drop shadows beneath each boomerang (light mode only) */}
      {!dark && layout.boomerangs.map((item) => (
        <path
          key={`shadow-${item.index}`}
          d={item.path}
          transform="translate(0 4)"
          fill={theme.colors.strong}
          opacity={0.07}
        />
      ))}

      {/* Sculpted boomerang wedges, ridge highlights, elbow icons, and outer-crook markers */}
      {layout.boomerangs.map((item) => {
        const color = colors[item.index];
        const gradId = scopedId("boomerang-grad", [item.index, color, light, shade]);
        const highlightColor = mixHex(color, light, dark ? 0.3 : 0.52);
        const ink = textOn(color);
        return (
          <g key={`blade-${item.index}`}>
            <path d={item.path} fill={`url(#${gradId})`} />
            <path
              d={item.highlight}
              fill="none"
              stroke={highlightColor}
              strokeWidth={1.5}
              strokeLinecap="round"
              opacity={dark ? 0.35 : 0.62}
            />
            <StableIcon
              icon={item.icon}
              x={item.iconX}
              y={item.iconY}
              size={STAR.iconSize}
              color={ink}
            />
            <Marker
              x={item.anchorX}
              y={item.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}

      {/* Crisp theme-safe central hub medallion */}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={layout.hubRadius}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
        strokeWidth={1.25}
      />
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={layout.hubRadius - 5}
        fill="none"
        stroke={theme.colors.edge}
        strokeWidth={0.75}
        opacity={0.55}
      />
      <TitleBlock
        titleBlock={layout.hubBlock}
        x={layout.cx}
        y={layout.hubTextY}
        anchor="middle"
        textColor={theme.colors.strong}
        mutedColor={theme.colors.muted}
      />
    </g>
  );
}
