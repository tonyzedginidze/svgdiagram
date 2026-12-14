import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, TitleBlock, accentShade,
  accentTint, evenCeil, itemColors, markerExtent, mixHex, pointOnCircle, rampColors,
  roundCoordinate, scopedId, styleText, textOn, useTheme, wordFitWidth, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Folded windmill wheel radii, blade geometry, and hub proportions.
const WHEEL = Object.freeze({
  hubRadius: 82,
  collarRadius: 96,
  tipRadius: 154,
  foldRadiusRatio: 0.24,
  foldAngleRatio: 0.26,
  iconSize: 20,
});

// Flanking left/right callout card sizing and orthogonal lane clearance.
const CARD = Object.freeze({
  width: 224,
  padX: 13,
  padY: 8,
  headerPadY: 6,
  rowGap: 12,
  gutter: 48,
  laneOffset: 16,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

// Point at parameter t (0..1) on the clockwise circular arc from A to T with radius R.
function arcMidpoint(A, T, R, t) {
  const mx = (A[0] + T[0]) / 2;
  const my = (A[1] + T[1]) / 2;
  const dx = T[0] - A[0];
  const dy = T[1] - A[1];
  const d = Math.hypot(dx, dy);
  const h = Math.sqrt(Math.max(0, R * R - (d / 2) * (d / 2)));
  // For a clockwise arc (sweep=1) in SVG screen coords, the circle center lies to the right of A->T.
  const cx = mx - (dy / d) * h;
  const cy = my + (dx / d) * h;
  const a0 = Math.atan2(A[1] - cy, A[0] - cx);
  let a1 = Math.atan2(T[1] - cy, T[0] - cx);
  if (a1 < a0) a1 += Math.PI * 2;
  const a = a0 + (a1 - a0) * t;
  return [roundCoordinate(cx + R * Math.cos(a)), roundCoordinate(cy + R * Math.sin(a))];
}

export function layoutFoldedWindmill({ hub, stages }, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const count = stages.length;
  const step = 360 / count;
  const innerW = Math.max(CARD.width - CARD.padX * 2, ...stages.map(stage => Math.max(
    wordFitWidth(stage.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(innerW + CARD.padX * 2);

  // 1. Measure central hub text block so it sits cleanly inside the circular hub face.
  const hubMaxW = roundCoordinate(WHEEL.hubRadius * 1.48);
  const hubBlock = wrapTitleBlock(
    { title: hub.title, ...(hub.description ? { description: hub.description } : {}) },
    {
      maxWidth: hubMaxW,
      wordCap: Infinity,
      measureText,
      style: { title: styleText({ typography: "poster" }).title, description: TYPE_SCALE.small, gap: 4 },
    },
  );

  const hubRadius = Math.max(WHEEL.hubRadius, Math.ceil(Math.hypot(hubBlock.width, hubBlock.height) / 2) + 10);
  const hubGrowth = hubRadius - WHEEL.hubRadius;
  const tipRadius = WHEEL.tipRadius + hubGrowth;
  const collarRadius = WHEEL.collarRadius + hubGrowth;

  // 2. Split stages into right column (clockwise 0..rightCount-1, top-to-bottom) and left column (count-1..rightCount, top-to-bottom).
  const rightCount = Math.ceil(count / 2);
  const measured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const isRight = index < rightCount;
    const slot = isRight ? index : count - 1 - index;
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
      side: isRight ? "right" : "left",
      slot,
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  const leftItems = measured.filter((m) => m.side === "left").sort((a, b) => a.slot - b.slot);
  const rightItems = measured.filter((m) => m.side === "right").sort((a, b) => a.slot - b.slot);
  const stackHeight = (items) => items.reduce((sum, item) => sum + item.cardHeight, 0) + Math.max(0, items.length - 1) * CARD.rowGap;
  const leftStackH = stackHeight(leftItems);
  const rightStackH = stackHeight(rightItems);
  const wheelDiameter = tipRadius * 2;
  const contentH = evenCeil(Math.max(wheelDiameter + 16, leftStackH, rightStackH));

  // 3. Position left column, centered wheel, and right column.
  const leftCardX = FRAME.padX;
  const cx = evenCeil(leftCardX + cardWidth + CARD.gutter + tipRadius);
  const cy = evenCeil(FRAME.padY + contentH / 2);
  const rightCardX = evenCeil(cx + tipRadius + CARD.gutter);
  const width = evenCeil(rightCardX + cardWidth + FRAME.padX);
  const height = evenCeil(FRAME.padY + contentH + FRAME.padY);

  const placeColumn = (items, x) => {
    const totalH = stackHeight(items);
    let y = roundCoordinate(FRAME.padY + (contentH - totalH) / 2);
    return items.map((item) => {
      const cardY = y;
      y = roundCoordinate(y + item.cardHeight + CARD.rowGap);
      return { ...item, cardX: x, cardY };
    });
  };
  const placedMap = new Map(
    [...placeColumn(leftItems, leftCardX), ...placeColumn(rightItems, rightCardX)].map((item) => [item.index, item]),
  );

  // 4. Build exact cyclic blade sails, tucked fold pockets, icons, and outer-rim connector anchors.
  // Start at 0 deg (12 o'clock) so rightCount blades sweep cleanly down the right half and the rest sweep up the left.
  const rFold = collarRadius + (tipRadius - collarRadius) * WHEEL.foldRadiusRatio;
  const blades = measured.map((item) => {
    const placed = placedMap.get(item.index);
    const a0 = item.index * step;
    const a1 = a0 + step;

    const A = pointOnCircle({ cx, cy, radius: collarRadius, angle: a0 });
    const B = pointOnCircle({ cx, cy, radius: collarRadius, angle: a1 });
    const T = pointOnCircle({ cx, cy, radius: tipRadius, angle: a1 });
    const F = pointOnCircle({ cx, cy, radius: rFold, angle: a1 + step * WHEEL.foldAngleRatio });

    const chord = Math.hypot(T[0] - A[0], T[1] - A[1]);
    const outerArcR = roundCoordinate(Math.max(chord * 0.82, tipRadius * 0.9));

    const sailPath = [
      `M${pt(A)}`,
      `A${outerArcR} ${outerArcR} 0 0 1 ${pt(T)}`,
      `L${pt(B)}`,
      `A${collarRadius} ${collarRadius} 0 0 0 ${pt(A)}`,
      "Z",
    ].join("");

    const pocketPath = poly([T, F, B]);
    const creasePath = `M${pt(T)}L${pt(B)}`;

    // Center the icon in the widest part of the curved blade sail.
    const iconAngle = a0 + step * 0.68;
    const iconR = collarRadius + (tipRadius - collarRadius) * 0.4;
    const [icx, icy] = pointOnCircle({ cx, cy, radius: iconR, angle: iconAngle });

    // Anchor marker on the outer convex rim of this blade for a clean non-crossing leader to its card.
    const [anchorX, anchorY] = arcMidpoint(A, T, outerArcR, 0.72);
    const isRight = item.side === "right";
    const sideCount = isRight ? rightCount : count - rightCount;
    // Slight lane stagger keeps outer top/bottom connectors well separated from inner middle ones.
    const distFromCenterSlot = Math.abs(item.slot - (sideCount - 1) / 2);
    const laneX = roundCoordinate(
      isRight
        ? cx + tipRadius + CARD.laneOffset + (sideCount > 2 ? (1.5 - distFromCenterSlot) * 6 : 0)
        : cx - tipRadius - CARD.laneOffset - (sideCount > 2 ? (1.5 - distFromCenterSlot) * 6 : 0),
    );

    return {
      ...placed,
      A,
      B,
      T,
      sailPath,
      pocketPath,
      creasePath,
      iconX: roundCoordinate(icx - WHEEL.iconSize / 2),
      iconY: roundCoordinate(icy - WHEEL.iconSize / 2),
      anchorX,
      anchorY,
      laneX,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    hubBlock,
    hubRadius,
    cardWidth,
    hubTextY: roundCoordinate(cy - hubBlock.height / 2),
    blades,
  };
}

export function FoldedWindmillBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.blades.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.blades.length, { faintest: 0.56, deepest: 0.04, theme });

  const markerRadius = markerExtent("sm");
  const collarGradId = scopedId("windmill-collar", [theme.colors.edge, theme.colors.soft, theme.colors.surface]);

  return (
    <g>
      <defs>
        <linearGradient id={collarGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mixHex(theme.colors.edge, light, dark ? 0.1 : 0.35)} />
          <stop offset="1" stopColor={mixHex(theme.colors.edge, shade, dark ? 0.25 : 0.08)} />
        </linearGradient>
        {layout.blades.map((blade, index) => {
          const color = colors[index];
          const sailGradId = scopedId("windmill-sail", [index, color, light, shade]);
          return (
            <linearGradient key={index} id={sailGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.22)} />
              <stop offset="0.55" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.16 : 0.12)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Callout cards and non-crossing orthogonal connectors */}
      {layout.blades.map((blade) => {
        const color = colors[blade.index];
        const isRight = blade.side === "right";
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        const cardEdgeX = isRight ? blade.cardX : blade.cardX + layout.cardWidth;
        const cardHeaderY = roundCoordinate(blade.cardY + blade.headerHeight / 2);
        const startX = isRight
          ? roundCoordinate(blade.anchorX + markerRadius + 2)
          : roundCoordinate(blade.anchorX - markerRadius - 2);
        const points = Math.abs(blade.anchorY - cardHeaderY) < 2
          ? [[startX, cardHeaderY], [cardEdgeX, cardHeaderY]]
          : [
              [startX, blade.anchorY],
              [blade.laneX, blade.anchorY],
              [blade.laneX, cardHeaderY],
              [cardEdgeX, cardHeaderY],
            ];

        return (
          <g key={`card-${blade.index}`}>
            <Connector
              route="orthogonal"
              points={points}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
            <Surface
              x={blade.cardX}
              y={blade.cardY}
              width={layout.cardWidth}
              height={blade.cardHeight}
              radius={CARD.radius}
              header={{ height: blade.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={blade.headerTitle}
              x={blade.cardX + CARD.padX}
              y={roundCoordinate(blade.cardY + (blade.headerHeight - blade.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={blade.descLines}
              x={blade.cardX + CARD.padX}
              y={roundCoordinate(blade.cardY + blade.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Pass 1: All darkened triangular fold pockets tucked behind neighboring blades */}
      {layout.blades.map((blade) => {
        const color = colors[blade.index];
        const pocketFill = mixHex(color, shade, dark ? 0.52 : 0.44);
        return (
          <path
            key={`pocket-${blade.index}`}
            d={blade.pocketPath}
            fill={pocketFill}
          />
        );
      })}

      {/* Pass 2: All lit curved front turbine sails, crease highlights, icons, and outer markers */}
      {layout.blades.map((blade) => {
        const color = colors[blade.index];
        const sailGradId = scopedId("windmill-sail", [blade.index, color, light, shade]);
        const creaseHighlight = mixHex(color, light, dark ? 0.28 : 0.48);
        const ink = textOn(color);
        return (
          <g key={`blade-${blade.index}`}>
            <path d={blade.sailPath} fill={`url(#${sailGradId})`} />
            <path
              d={blade.creasePath}
              fill="none"
              stroke={creaseHighlight}
              strokeWidth={1.2}
              opacity={dark ? 0.35 : 0.58}
            />
            <StableIcon
              icon={blade.icon}
              x={blade.iconX}
              y={blade.iconY}
              size={WHEEL.iconSize}
              color={ink}
            />
            <Marker
              x={blade.anchorX}
              y={blade.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}

      {/* Pass 3: Layered central hub collar and crisp white hub core */}
      {!dark && (
        <circle
          cx={layout.cx}
          cy={roundCoordinate(layout.cy + 2)}
          r={WHEEL.collarRadius + 2}
          fill={theme.colors.strong}
          opacity={0.08}
        />
      )}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={WHEEL.collarRadius}
        fill={`url(#${collarGradId})`}
      />
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={layout.hubRadius}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
        strokeWidth={1}
      />
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={layout.hubRadius - 6}
        fill="none"
        stroke={theme.colors.edge}
        strokeWidth={0.75}
        opacity={0.6}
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
