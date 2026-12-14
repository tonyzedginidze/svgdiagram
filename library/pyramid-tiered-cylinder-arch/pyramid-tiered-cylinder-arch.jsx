import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint,
  evenCeil, itemColors, markerExtent, mixHex, rampColors, roundCoordinate, scopedId, styleText,
  textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 3D cylindrical disc dimensions and symmetric arch step offsets.
const DISC = Object.freeze({
  rx: 82,
  ry: 27,
  wallHeight: 48,
  stepX: 98,
  stepY: 52,
  iconSize: 22,
  medallionRadius: 17,
});

// Callout card sizing and spacing around the arch.
const CARD = Object.freeze({
  width: 212,
  apexWidth: 228,
  padX: 13,
  padY: 9,
  headerPadY: 7,
  stemGap: 24,
  sideGap: 26,
  baseClearance: 16,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Curved front cylinder wall between the top elliptical rim (topY) and bottom elliptical lip (topY + wallH).
function cylinderWallPath(cx, topY, rx, ry, wallH) {
  const botY = topY + wallH;
  const xL = cx - rx;
  const xR = cx + rx;
  return [
    `M${pt(xL, topY)}`,
    `L${pt(xL, botY)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 0 ${pt(xR, botY)}`,
    `L${pt(xR, topY)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 1 ${pt(xL, topY)}`,
    "Z",
  ].join("");
}

// Front rim specular bevel arc along the lower front lip of the top ellipse.
function frontRimArc(cx, topY, rx, ry) {
  return `M${pt(cx - rx, topY)}A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 0 ${pt(cx + rx, topY)}`;
}

export function layoutTieredCylinderArch(stages, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const numStyle = TYPE_SCALE.bodyStrong;
  const count = stages.length;
  const mid = Math.floor(count / 2);

  // 1. Measure each stage's callout card and front-wall step index.
  const measured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const isApex = index === mid;
    const isBase = index === 0 || index === count - 1;
    const cardWidth = evenCeil(Math.max(
      isApex ? CARD.apexWidth : CARD.width,
      CARD.padX * 2 + wordFitWidth(stage.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
      CARD.padX * 2 + wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    ));
    const innerW = cardWidth - CARD.padX * 2;
    const numberLines = wrapLines(code, { style: numStyle, maxWidth: 34, measureText });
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
    const level = mid - Math.abs(index - mid); // 0 at base, mid at apex
    return {
      ...stage,
      index,
      code,
      level,
      isApex,
      isBase,
      side: index < mid ? "left" : index > mid ? "right" : "center",
      cardWidth,
      numberLines,
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  // 2. Compute horizontal center and overall width so side cards (for 5 stages) and base cards clear FRAME.padX.
  const hasMidSideCards = count === 5;
  const sideSpan = hasMidSideCards
    ? DISC.stepX + DISC.rx + CARD.sideGap + Math.max(measured[1].cardWidth, measured[count - 2].cardWidth)
    : 0;
  const baseWidth = Math.max(measured[0].cardWidth, measured[count - 1].cardWidth);
  const baseSpan = mid * DISC.stepX + Math.max(DISC.rx, baseWidth / 2);
  const halfWidth = evenCeil(Math.max(sideSpan, baseSpan, measured[mid].cardWidth / 2));
  const cx = evenCeil(FRAME.padX + halfWidth);
  const width = evenCeil(cx + halfWidth + FRAME.padX);

  // 3. Vertical geometry: apex card at top, then arch descending by DISC.stepY per level, then base cards below.
  const apexCard = measured[mid];
  const apexTopY = evenCeil(FRAME.padY + apexCard.cardHeight + CARD.stemGap + DISC.ry);
  const baseTopY = apexTopY + mid * DISC.stepY;
  const maxBaseCardH = Math.max(measured[0].cardHeight, measured[count - 1].cardHeight);

  // 4. Position every disc, its icon medallion, front-wall index, cast-shadow sources, and callout card.
  const discs = measured.map((item) => {
    const offset = item.index - mid;
    const discCx = roundCoordinate(cx + offset * DISC.stepX);
    const topY = roundCoordinate(apexTopY + Math.abs(offset) * DISC.stepY);
    const botY = roundCoordinate(topY + DISC.wallHeight);

    // Icon sits on the exposed shoulder of lower discs and centered on the apex disc.
    const iconOffsetX = item.side === "left"
      ? -DISC.rx * 0.36
      : item.side === "right"
        ? DISC.rx * 0.36
        : 0;
    const iconCx = roundCoordinate(discCx + iconOffsetX);
    const iconCy = roundCoordinate(topY);

    // Step number sits centered on the curved front wall below the front rim edge.
    const wallTop = topY + DISC.ry;
    const wallBot = botY + DISC.ry;
    const numY = roundCoordinate(wallTop + (wallBot - wallTop - item.numberLines.height) / 2);

    // Callout card placement and rim anchor point.
    let cardX;
    let cardY;
    let anchorX;
    let anchorY;
    let connectorKind;
    if (item.isApex) {
      cardX = roundCoordinate(discCx - item.cardWidth / 2);
      cardY = FRAME.padY;
      anchorX = discCx;
      anchorY = roundCoordinate(topY - DISC.ry);
      connectorKind = "top";
    } else if (item.isBase) {
      cardX = roundCoordinate(discCx - item.cardWidth / 2);
      cardY = roundCoordinate(botY + DISC.ry + CARD.stemGap);
      anchorX = discCx;
      anchorY = roundCoordinate(botY + DISC.ry);
      connectorKind = "bottom";
    } else if (item.side === "left") {
      // Mid-left shoulder disc (index 1 in 5-stage arch): card sits cleanly above the base disc to the left.
      cardX = roundCoordinate(discCx - DISC.rx - CARD.sideGap - item.cardWidth);
      const maxBottom = baseTopY - DISC.ry - CARD.baseClearance;
      cardY = roundCoordinate(Math.min(topY - item.cardHeight / 2, maxBottom - item.cardHeight));
      anchorX = roundCoordinate(discCx - DISC.rx);
      anchorY = roundCoordinate(topY + 4);
      connectorKind = "left";
    } else {
      // Mid-right shoulder disc (index 3 in 5-stage arch): mirror of mid-left.
      cardX = roundCoordinate(discCx + DISC.rx + CARD.sideGap);
      const maxBottom = baseTopY - DISC.ry - CARD.baseClearance;
      cardY = roundCoordinate(Math.min(topY - item.cardHeight / 2, maxBottom - item.cardHeight));
      anchorX = roundCoordinate(discCx + DISC.rx);
      anchorY = roundCoordinate(topY + 4);
      connectorKind = "right";
    }

    return {
      ...item,
      cx: discCx,
      topY,
      botY,
      iconCx,
      iconCy,
      numY,
      cardX,
      cardY,
      anchorX,
      anchorY,
      connectorKind,
      wallPath: cylinderWallPath(discCx, topY, DISC.rx, DISC.ry, DISC.wallHeight),
      frontRim: frontRimArc(discCx, topY, DISC.rx, DISC.ry),
    };
  });

  // Identify which upper disc rests on each lower disc's shoulder for clipped contact shadows.
  const discsWithShadows = discs.map((disc) => {
    const casters = [];
    if (disc.index < mid) casters.push(discs[disc.index + 1]);
    if (disc.index > mid) casters.push(discs[disc.index - 1]);
    return { ...disc, casters };
  });

  const height = evenCeil(baseTopY + DISC.wallHeight + DISC.ry + CARD.stemGap + maxBaseCardH + FRAME.padY);

  return { width, height, cx, mid, discs: discsWithShadows };
}

export function TieredCylinderArchBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;

  // In single-accent mode, emphasize the central apex with the deepest tone and step symmetrically outward.
  const symmetricRamp = rampColors(baseAccent, layout.mid + 1, { faintest: 0.54, deepest: 0.02, theme });
  const colors = options.colors === "palette"
    ? itemColors(layout.discs.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : layout.discs.map((d) => symmetricRamp[d.level]);

  const markerRadius = markerExtent("sm");
  // Paint bottom-to-top by level so higher shoulder discs and the apex sit cleanly on top of lower decks.
  const orderedDiscs = [...layout.discs].sort((a, b) => a.level - b.level || a.index - b.index);

  return (
    <g>
      <defs>
        {layout.discs.map((disc, index) => {
          const color = colors[index];
          const wallGradId = scopedId("arch-wall", [index, color, light, shade]);
          const topGradId = scopedId("arch-top", [index, color, light, shade]);
          const deckClipId = scopedId("arch-deck-clip", [index, disc.cx, disc.topY]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={wallGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.24)} />
                <stop offset="0.28" stopColor={color} />
                <stop offset="0.72" stopColor={mixHex(color, shade, dark ? 0.14 : 0.14)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.28 : 0.28)} />
              </linearGradient>
              <linearGradient id={topGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.22 : 0.42)} />
                <stop offset="0.58" stopColor={mixHex(color, light, dark ? 0.1 : 0.22)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.08 : 0.05)} />
              </linearGradient>
              <clipPath id={deckClipId}>
                <ellipse cx={disc.cx} cy={disc.topY} rx={DISC.rx} ry={DISC.ry} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Callout cards and linked connectors */}
      {layout.discs.map((disc) => {
        const color = colors[disc.index];
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        let connector;
        if (disc.connectorKind === "top") {
          connector = (
            <Connector
              x1={disc.anchorX}
              y1={disc.cardY + disc.cardHeight}
              x2={disc.anchorX}
              y2={disc.anchorY - markerRadius - 2}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        } else if (disc.connectorKind === "bottom") {
          connector = (
            <Connector
              x1={disc.anchorX}
              y1={disc.cardY}
              x2={disc.anchorX}
              y2={disc.anchorY + markerRadius + 2}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        } else if (disc.connectorKind === "left") {
          connector = (
            <Connector
              route="elbow"
              orientation="horizontal"
              x1={disc.cardX + disc.cardWidth}
              y1={roundCoordinate(disc.cardY + disc.headerHeight / 2)}
              x2={disc.anchorX - markerRadius - 2}
              y2={disc.anchorY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        } else {
          connector = (
            <Connector
              route="elbow"
              orientation="horizontal"
              x1={disc.cardX}
              y1={roundCoordinate(disc.cardY + disc.headerHeight / 2)}
              x2={disc.anchorX + markerRadius + 2}
              y2={disc.anchorY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
          );
        }

        return (
          <g key={`card-${disc.index}`}>
            {connector}
            <Surface
              x={disc.cardX}
              y={disc.cardY}
              width={disc.cardWidth}
              height={disc.cardHeight}
              radius={CARD.radius}
              header={{ height: disc.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={disc.headerTitle}
              x={disc.cardX + CARD.padX}
              y={roundCoordinate(disc.cardY + (disc.headerHeight - disc.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={disc.descLines}
              x={disc.cardX + CARD.padX}
              y={roundCoordinate(disc.cardY + disc.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Grounded contact shadows beneath the two outer base cylinders (light mode only) */}
      {!dark && layout.discs.filter((d) => d.isBase).map((disc) => (
        <ellipse
          key={`floor-${disc.index}`}
          cx={disc.cx}
          cy={roundCoordinate(disc.botY + 5)}
          rx={roundCoordinate(DISC.rx * 1.03)}
          ry={roundCoordinate(DISC.ry * 1.02)}
          fill={theme.colors.strong}
          opacity={0.09}
        />
      ))}

      {/* Stacked 3D cylinders painted bottom-to-top by tier level */}
      {orderedDiscs.map((disc) => {
        const color = colors[disc.index];
        const wallGradId = scopedId("arch-wall", [disc.index, color, light, shade]);
        const topGradId = scopedId("arch-top", [disc.index, color, light, shade]);
        const deckClipId = scopedId("arch-deck-clip", [disc.index, disc.cx, disc.topY]);
        const rimHighlight = mixHex(color, light, dark ? 0.3 : 0.55);
        const topBase = mixHex(color, light, dark ? 0.14 : 0.28);
        const wallInk = textOn(color);
        const medallionFill = theme.colors.surface;
        const iconColor = accentShade(color, theme);
        return (
          <g key={`disc-${disc.index}`}>
            {/* Curved shaded cylinder wall */}
            <path d={disc.wallPath} fill={`url(#${wallGradId})`} />

            {/* Lit elliptical top deck */}
            <ellipse
              cx={disc.cx}
              cy={disc.topY}
              rx={DISC.rx}
              ry={DISC.ry}
              fill={`url(#${topGradId})`}
            />

            {/* Subtle machined inner rim ring on the top deck */}
            <ellipse
              cx={disc.cx}
              cy={disc.topY}
              rx={DISC.rx - 5}
              ry={roundCoordinate(DISC.ry - 2)}
              fill="none"
              stroke={rimHighlight}
              strokeWidth={1}
              opacity={dark ? 0.25 : 0.45}
            />

            {/* Clipped cast shadows from the upper shoulder disc resting on this deck */}
            {!dark && disc.casters.length > 0 && (
              <g clipPath={`url(#${deckClipId})`}>
                {disc.casters.map((caster) => (
                  <ellipse
                    key={`cast-${caster.index}`}
                    cx={caster.cx}
                    cy={roundCoordinate(caster.botY + 5)}
                    rx={roundCoordinate(DISC.rx * 1.04)}
                    ry={roundCoordinate(DISC.ry * 1.05)}
                    fill={theme.colors.strong}
                    opacity={0.18}
                  />
                ))}
              </g>
            )}

            {/* Crisp front rim highlight separating top deck from cylinder wall */}
            <path
              d={disc.frontRim}
              fill="none"
              stroke={rimHighlight}
              strokeWidth={1.5}
              opacity={dark ? 0.35 : 0.65}
            />

            {/* Clean circular icon medallion on the exposed top deck */}
            <ellipse
              cx={disc.iconCx}
              cy={disc.iconCy}
              rx={DISC.medallionRadius}
              ry={roundCoordinate(DISC.medallionRadius * 0.72)}
              fill={medallionFill}
              stroke={mixHex(topBase, shade, 0.16)}
              strokeWidth={1}
              opacity={0.94}
            />
            <StableIcon
              icon={disc.icon}
              x={roundCoordinate(disc.iconCx - DISC.iconSize / 2)}
              y={roundCoordinate(disc.iconCy - DISC.iconSize / 2)}
              size={DISC.iconSize}
              color={iconColor}
            />

            {/* Bold step numeral centered on the curved front wall */}
            <TextLines
              textLines={disc.numberLines}
              x={disc.cx}
              y={disc.numY}
              anchor="middle"
              textColor={wallInk}
            />

            {/* Rim marker anchoring this disc's callout connector */}
            <Marker
              x={disc.anchorX}
              y={disc.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}
    </g>
  );
}
