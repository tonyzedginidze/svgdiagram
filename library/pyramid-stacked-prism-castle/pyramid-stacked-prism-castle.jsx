import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint,
  evenCeil, itemColors, markerExtent, mixHex, rampColors, roundCoordinate, scopedId, styleText,
  textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Oblique 3D triangular prism basis vectors (U = base edge, V = left-to-apex edge, D = back-left extrusion).
const PRISM = Object.freeze({
  ux: 96,
  uy: -10,
  vx: 46,
  vy: -96,
  dx: -28,
  dy: -14,
  iconSize: 26,
});

// Flanking left/right callout card dimensions and spacing.
const CARD = Object.freeze({
  width: 222,
  padX: 13,
  padY: 9,
  headerPadY: 7,
  rowGap: 14,
  gutter: 42,
  radius: 10,
});

// Outer canvas margins and bottom routing clearance for base-center connector.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
  bottomRouteDrop: 18,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

// Grid coordinates (row from bottom 0..tiers-1, col from left 0..tiers-1-row) and card slot mapping.
function slotTable(count) {
  if (count === 3) {
    return [
      { row: 1, col: 0, tier: 0, side: "left", slot: 0, anchorKind: "left" },
      { row: 0, col: 0, tier: 1, side: "left", slot: 1, anchorKind: "left" },
      { row: 0, col: 1, tier: 1, side: "right", slot: 0, anchorKind: "right" },
    ];
  }
  // 6-block 3-tier castle: serpentine order keeps both columns strictly ascending with zero crossing connectors.
  return [
    { row: 2, col: 0, tier: 0, side: "left", slot: 0, anchorKind: "left" },   // 01 apex
    { row: 1, col: 0, tier: 1, side: "left", slot: 1, anchorKind: "left" },   // 02 mid-left
    { row: 1, col: 1, tier: 1, side: "right", slot: 0, anchorKind: "right" }, // 03 mid-right
    { row: 0, col: 2, tier: 2, side: "right", slot: 1, anchorKind: "right" }, // 04 base-right
    { row: 0, col: 1, tier: 2, side: "right", slot: 2, anchorKind: "bottom" }, // 05 base-center
    { row: 0, col: 0, tier: 2, side: "left", slot: 2, anchorKind: "left" },   // 06 base-left
  ];
}

export function layoutStackedPrismCastle(blocks, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const numStyle = TYPE_SCALE.bodyStrong;
  const count = blocks.length;
  const tiers = count === 6 ? 3 : 2;
  const slots = slotTable(count);
  const innerW = Math.max(CARD.width - CARD.padX * 2, ...blocks.map(block => Math.max(
    wordFitWidth(block.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(block.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(innerW + CARD.padX * 2);

  // 1. Measure all callout cards and bevel step indices.
  const measured = blocks.map((block, index) => {
    const code = String(index + 1).padStart(2, "0");
    const numberLines = wrapLines(code, { style: numStyle, maxWidth: 32, measureText });
    const headerTitle = wrapLines(`${code}. ${block.title}`, {
      style: titleStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const headerHeight = evenCeil(headerTitle.height + CARD.headerPadY * 2);
    const descLines = wrapLines(block.description, {
      style: descStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const cardHeight = evenCeil(headerHeight + CARD.padY + descLines.height + CARD.padY);
    return {
      ...block,
      ...slots[index],
      index,
      code,
      numberLines,
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  // 2. Compute raw prism bounding box relative to origin = (0, 0) at front-bottom-left of (row=0, col=0).
  const rawMinX = PRISM.dx; // back-bottom-left of (0,0)
  const rawMaxX = tiers * PRISM.ux; // front-bottom-right of (0, tiers-1)
  const rawMinY = tiers * PRISM.vy + PRISM.dy; // back-apex of top prism
  const rawMaxY = 0; // front-bottom-left of (0,0)
  const castleWidth = rawMaxX - rawMinX;
  const castleHeight = rawMaxY - rawMinY;

  // 3. Measure left and right card stacks to size overall canvas height cleanly.
  const leftItems = measured.filter((m) => m.side === "left").sort((a, b) => a.slot - b.slot);
  const rightItems = measured.filter((m) => m.side === "right").sort((a, b) => a.slot - b.slot);
  const stackHeight = (items) => items.reduce((sum, item) => sum + item.cardHeight, 0) + Math.max(0, items.length - 1) * CARD.rowGap;
  const leftStackH = stackHeight(leftItems);
  const rightStackH = stackHeight(rightItems);
  const contentH = evenCeil(Math.max(castleHeight + FRAME.bottomRouteDrop + 8, leftStackH, rightStackH));

  // 4. Position left column, centered castle, and right column.
  const leftCardX = FRAME.padX;
  const castleLeftX = evenCeil(leftCardX + cardWidth + CARD.gutter);
  const originX = roundCoordinate(castleLeftX - rawMinX);
  const castleTopY = roundCoordinate(FRAME.padY + (contentH - (castleHeight + FRAME.bottomRouteDrop)) / 2);
  const originY = roundCoordinate(castleTopY - rawMinY);
  const rightCardX = evenCeil(castleLeftX + castleWidth + CARD.gutter);
  const width = evenCeil(rightCardX + cardWidth + FRAME.padX);
  const height = evenCeil(FRAME.padY + contentH + FRAME.padY);

  // 5. Place cards evenly in left and right columns.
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

  // 6. Compute exact 3D prism polygons, icon centroids, bevel numeral centers, and connector anchor points.
  const prisms = measured.map((item) => {
    const placed = placedMap.get(item.index);
    const px = originX + item.col * PRISM.ux + item.row * PRISM.vx;
    const py = originY + item.col * PRISM.uy + item.row * PRISM.vy;
    const A = [px, py];
    const B = [px + PRISM.ux, py + PRISM.uy];
    const C = [px + PRISM.vx, py + PRISM.vy];
    const Ap = [A[0] + PRISM.dx, A[1] + PRISM.dy];
    const Cp = [C[0] + PRISM.dx, C[1] + PRISM.dy];

    // Optical center of the front triangle (slightly lower than pure centroid toward the wider base).
    const iconCx = roundCoordinate(A[0] * 0.36 + B[0] * 0.36 + C[0] * 0.28);
    const iconCy = roundCoordinate(A[1] * 0.36 + B[1] * 0.36 + C[1] * 0.28);

    // Step numeral sits near the upper-middle of the shaded left bevel face.
    const numCx = roundCoordinate((Ap[0] + A[0]) * 0.16 + (Cp[0] + C[0]) * 0.34);
    const numCy = roundCoordinate((Ap[1] + A[1]) * 0.16 + (Cp[1] + C[1]) * 0.34 - item.numberLines.height / 2);

    // Connector anchor point on the exposed outer edge of this prism.
    let anchorX;
    let anchorY;
    if (item.anchorKind === "left") {
      anchorX = roundCoordinate((Ap[0] + Cp[0]) * 0.5);
      anchorY = roundCoordinate((Ap[1] + Cp[1]) * 0.5);
    } else if (item.anchorKind === "right") {
      anchorX = roundCoordinate((B[0] + C[0]) * 0.5);
      anchorY = roundCoordinate((B[1] + C[1]) * 0.5);
    } else {
      anchorX = roundCoordinate((A[0] + B[0]) * 0.5);
      anchorY = roundCoordinate((A[1] + B[1]) * 0.5);
    }

    return {
      ...placed,
      A,
      B,
      C,
      Ap,
      Cp,
      frontPath: poly([A, B, C]),
      bevelPath: poly([Ap, A, C, Cp]),
      ridgePath: `M${pt(A)}L${pt(C)}`,
      iconX: roundCoordinate(iconCx - PRISM.iconSize / 2),
      iconY: roundCoordinate(iconCy - PRISM.iconSize / 2),
      numCx,
      numCy,
      anchorX,
      anchorY,
    };
  });

  // Ground shadow under the bottom base row.
  const baseShadow = poly([
    [originX + PRISM.dx + 4, originY + PRISM.dy + 10],
    [originX + 4, originY + 9],
    [originX + tiers * PRISM.ux + 6, originY + tiers * PRISM.uy + 9],
    [originX + tiers * PRISM.ux + PRISM.dx + 6, originY + tiers * PRISM.uy + PRISM.dy + 10],
  ]);

  const bottomRouteY = roundCoordinate(originY + FRAME.bottomRouteDrop);

  return { width, height, cardWidth, tiers, prisms, baseShadow, bottomRouteY };
}

export function StackedPrismCastleBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const tierRamp = rampColors(baseAccent, layout.tiers, { faintest: 0.48, deepest: 0.02, theme }).reverse();
  const colors = options.colors === "palette"
    ? itemColors(layout.prisms.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : layout.prisms.map((p) => tierRamp[p.tier]);

  const markerRadius = markerExtent("sm");
  // Paint right-to-left (descending col) and bottom-to-top (ascending row) so front-left prisms cleanly occlude back bevels.
  const orderedPrisms = [...layout.prisms].sort((a, b) => a.row - b.row || b.col - a.col);

  return (
    <g>
      <defs>
        {layout.prisms.map((prism, index) => {
          const color = colors[index];
          const frontGradId = scopedId("prism-front", [index, color, light, shade]);
          const bevelGradId = scopedId("prism-bevel", [index, color, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={frontGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.16 : 0.24)} />
                <stop offset="0.52" stopColor={color} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.14 : 0.12)} />
              </linearGradient>
              <linearGradient id={bevelGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.34 : 0.36)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.5 : 0.48)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Callout cards and non-crossing linked connectors */}
      {layout.prisms.map((prism) => {
        const color = colors[prism.index];
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        const isLeft = prism.side === "left";
        const cardEdgeX = isLeft ? prism.cardX + layout.cardWidth : prism.cardX;
        const cardAnchorY = roundCoordinate(prism.cardY + prism.headerHeight / 2);

        let connector;
        if (prism.anchorKind === "bottom") {
          const kneeX = roundCoordinate(prism.cardX - 18);
          connector = (
            <Connector
              route="orthogonal"
              points={[
                [prism.anchorX, roundCoordinate(prism.anchorY + markerRadius + 2)],
                [prism.anchorX, layout.bottomRouteY],
                [kneeX, layout.bottomRouteY],
                [kneeX, cardAnchorY],
                [cardEdgeX, cardAnchorY],
              ]}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        } else {
          const targetX = isLeft
            ? roundCoordinate(prism.anchorX - markerRadius - 2)
            : roundCoordinate(prism.anchorX + markerRadius + 2);
          connector = (
            <Connector
              route="elbow"
              orientation="horizontal"
              x1={cardEdgeX}
              y1={cardAnchorY}
              x2={targetX}
              y2={prism.anchorY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        }

        return (
          <g key={`card-${prism.index}`}>
            {connector}
            <Surface
              x={prism.cardX}
              y={prism.cardY}
              width={layout.cardWidth}
              height={prism.cardHeight}
              radius={CARD.radius}
              header={{ height: prism.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={prism.headerTitle}
              x={prism.cardX + CARD.padX}
              y={roundCoordinate(prism.cardY + (prism.headerHeight - prism.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={prism.descLines}
              x={prism.cardX + CARD.padX}
              y={roundCoordinate(prism.cardY + prism.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Grounded contact shadow beneath the base tier (light mode only) */}
      {!dark && (
        <path d={layout.baseShadow} fill={theme.colors.strong} opacity={0.08} />
      )}

      {/* 3D triangular prisms painted back-to-front for crisp open triangular voids */}
      {orderedPrisms.map((prism) => {
        const color = colors[prism.index];
        const frontGradId = scopedId("prism-front", [prism.index, color, light, shade]);
        const bevelGradId = scopedId("prism-bevel", [prism.index, color, shade]);
        const bevelBase = mixHex(color, shade, dark ? 0.42 : 0.42);
        const bevelInk = textOn(bevelBase);
        const frontInk = textOn(color);
        const ridgeHighlight = mixHex(color, light, dark ? 0.28 : 0.48);
        return (
          <g key={`prism-${prism.index}`}>
            <path d={prism.bevelPath} fill={`url(#${bevelGradId})`} />
            <path d={prism.frontPath} fill={`url(#${frontGradId})`} />
            <path
              d={prism.ridgePath}
              fill="none"
              stroke={ridgeHighlight}
              strokeWidth={1.25}
              opacity={dark ? 0.32 : 0.55}
            />
            <TextLines
              textLines={prism.numberLines}
              x={prism.numCx}
              y={prism.numCy}
              anchor="middle"
              textColor={bevelInk}
            />
            <StableIcon
              icon={prism.icon}
              x={prism.iconX}
              y={prism.iconY}
              size={PRISM.iconSize}
              color={frontInk}
            />
            <Marker
              x={prism.anchorX}
              y={prism.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}
    </g>
  );
}
