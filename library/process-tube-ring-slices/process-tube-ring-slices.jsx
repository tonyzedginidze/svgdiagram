import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint,
  evenCeil, itemColors, markerExtent, mixHex, rampColors, roundCoordinate, scopedId, styleText,
  textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Projected hollow cylindrical ring slice dimensions and horizontal chain pitch.
const RING = Object.freeze({
  rx: 30,
  ry: 78,
  innerRx: 12,
  innerRy: 31,
  barrelWidth: 78,
  pitch: 118,
  iconSize: 30,
});

// Alternating above/below callout card dimensions and connector stem length.
const CARD = Object.freeze({
  width: 214,
  padX: 13,
  padY: 9,
  headerPadY: 7,
  stemGap: 26,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Outer cylindrical barrel path from the left cut face at faceX to the curved right lip at faceX + barrelWidth.
function barrelPath(faceX, cy, rx, ry, barrelWidth) {
  const rightX = faceX + barrelWidth;
  const topY = cy - ry;
  const botY = cy + ry;
  return [
    `M${pt(faceX, topY)}`,
    `H${roundCoordinate(rightX)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 1 ${pt(rightX, botY)}`,
    `H${roundCoordinate(faceX)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 0 ${pt(faceX, topY)}`,
    "Z",
  ].join("");
}

// Crisp specular highlight arc along the convex seam where the cut face meets the outer barrel.
function seamHighlightPath(faceX, cy, rx, ry) {
  return `M${pt(faceX, cy - ry)}A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 1 ${pt(faceX, cy + ry)}`;
}

// Even-odd hollow annular cut face path: outer ellipse minus inner cylindrical bore ellipse.
function annulusPath(faceX, cy, rx, ry, innerRx, innerRy) {
  return [
    `M${pt(faceX - rx, cy)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 1 0 ${pt(faceX + rx, cy)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 1 0 ${pt(faceX - rx, cy)}Z`,
    `M${pt(faceX - innerRx, cy)}`,
    `A${roundCoordinate(innerRx)} ${roundCoordinate(innerRy)} 0 1 1 ${pt(faceX + innerRx, cy)}`,
    `A${roundCoordinate(innerRx)} ${roundCoordinate(innerRy)} 0 1 1 ${pt(faceX - innerRx, cy)}Z`,
  ].join("");
}

// Subtle curved cast shadow projected by the previous ring's right lip onto this ring's left cut face.
function overlapShadowPath(prevRightX, cy, rx, ry) {
  const offset = 6;
  const rightX = prevRightX + offset;
  const topY = cy - ry;
  const botY = cy + ry;
  return [
    `M${pt(prevRightX - 2, topY)}`,
    `H${roundCoordinate(rightX)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 1 ${pt(rightX, botY)}`,
    `H${roundCoordinate(prevRightX - 2)}`,
    `A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 0 ${pt(prevRightX - 2, topY)}`,
    "Z",
  ].join("");
}

export function layoutTubeRingSlices(steps, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const numStyle = TYPE_SCALE.bodyStrong;
  const innerW = Math.max(CARD.width - CARD.padX * 2, ...steps.map(step => Math.max(
    wordFitWidth(step.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(step.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(innerW + CARD.padX * 2);

  const measured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index % 2 === 0 ? "bottom" : "top";
    const numberLines = wrapLines(code, { style: numStyle, maxWidth: 32, measureText });
    const headerTitle = wrapLines(`${code}. ${step.title}`, {
      style: titleStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const headerHeight = evenCeil(headerTitle.height + CARD.headerPadY * 2);
    const descLines = wrapLines(step.description, {
      style: descStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const cardHeight = evenCeil(headerHeight + CARD.padY + descLines.height + CARD.padY);
    return {
      ...step,
      index,
      code,
      side,
      numberLines,
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  const topCards = measured.filter((m) => m.side === "top");
  const bottomCards = measured.filter((m) => m.side === "bottom");
  const maxTopCardH = topCards.length ? Math.max(...topCards.map((c) => c.cardHeight)) : 0;
  const maxBottomCardH = bottomCards.length ? Math.max(...bottomCards.map((c) => c.cardHeight)) : 0;

  const pitch = Math.max(RING.pitch, evenCeil((cardWidth + 18) / 2));
  const barrelWidth = RING.barrelWidth + pitch - RING.pitch;
  // Center of the first ring's barrel/card alignment determines left margin so the first bottom card clears FRAME.padX.
  const visualCenterOffset = RING.rx + (barrelWidth - RING.rx) * 0.48;
  const firstFaceX = evenCeil(Math.max(FRAME.padX + RING.rx, FRAME.padX + cardWidth / 2 - visualCenterOffset));
  const cy = evenCeil(FRAME.padY + maxTopCardH + CARD.stemGap + RING.ry);

  const rings = measured.map((item, i) => {
    const faceX = firstFaceX + i * pitch;
    const rightX = faceX + barrelWidth;
    const anchorX = roundCoordinate(faceX + visualCenterOffset);
    const iconX = roundCoordinate(faceX + RING.rx + (barrelWidth - RING.rx) * 0.56 - RING.iconSize / 2);
    const iconY = roundCoordinate(cy - RING.iconSize / 2);

    // Step number sits in the upper or lower solid lobe of the dark left annular cut face.
    const lobeOffset = (RING.ry + RING.innerRy) / 2;
    const numX = roundCoordinate(faceX + (i > 0 ? 3 : 0));
    const numY = roundCoordinate(
      item.side === "top"
        ? cy - lobeOffset - item.numberLines.height / 2
        : cy + lobeOffset - item.numberLines.height / 2,
    );

    const cardX = roundCoordinate(anchorX - cardWidth / 2);
    const cardY = item.side === "top"
      ? roundCoordinate(cy - RING.ry - CARD.stemGap - item.cardHeight)
      : roundCoordinate(cy + RING.ry + CARD.stemGap);
    const anchorY = roundCoordinate(item.side === "top" ? cy - RING.ry : cy + RING.ry);

    return {
      ...item,
      faceX,
      rightX,
      anchorX,
      anchorY,
      iconX,
      iconY,
      numX,
      numY,
      cardX,
      cardY,
      barrelPath: barrelPath(faceX, cy, RING.rx, RING.ry, barrelWidth),
      annulusPath: annulusPath(faceX, cy, RING.rx, RING.ry, RING.innerRx, RING.innerRy),
      seamPath: seamHighlightPath(faceX, cy, RING.rx, RING.ry),
      shadowPath: i > 0 ? overlapShadowPath(firstFaceX + (i - 1) * pitch + barrelWidth, cy, RING.rx, RING.ry) : null,
    };
  });

  const lastRing = rings.at(-1);
  const maxCardRight = Math.max(...rings.map((r) => r.cardX + cardWidth));
  const maxRingRight = lastRing.rightX + RING.rx;
  const width = evenCeil(Math.max(maxCardRight, maxRingRight) + FRAME.padX);
  const height = evenCeil(cy + RING.ry + CARD.stemGap + maxBottomCardH + FRAME.padY);

  return { width, height, cardWidth, cy, rings };
}

export function TubeRingSlicesBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.rings.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.rings.length, { faintest: 0.56, deepest: 0.04, theme });

  const markerRadius = markerExtent("sm");
  // Paint right-to-left so each earlier slice's curved right lip overlaps cleanly in front of the next slice's cut face.
  const orderedRings = [...layout.rings].reverse();

  return (
    <g>
      <defs>
        {layout.rings.map((ring, index) => {
          const color = colors[index];
          const barrelGradId = scopedId("tube-barrel", [index, color, light, shade]);
          const faceGradId = scopedId("tube-face", [index, color, shade]);
          const boreGradId = scopedId("tube-bore", [index, color, theme.colors.soft, shade]);
          const faceClipId = scopedId("tube-face-clip", [index, ring.faceX, layout.cy]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={barrelGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.16 : 0.28)} />
                <stop offset="0.22" stopColor={mixHex(color, light, dark ? 0.08 : 0.14)} />
                <stop offset="0.55" stopColor={color} />
                <stop offset="0.86" stopColor={mixHex(color, shade, dark ? 0.14 : 0.12)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.24 : 0.22)} />
              </linearGradient>
              <linearGradient id={faceGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.34 : 0.38)} />
                <stop offset="0.55" stopColor={mixHex(color, shade, dark ? 0.46 : 0.48)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.58 : 0.56)} />
              </linearGradient>
              <linearGradient id={boreGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={mixHex(theme.colors.soft, shade, dark ? 0.38 : 0.22)} />
                <stop offset="0.6" stopColor={theme.colors.soft} />
                <stop offset="1" stopColor={mixHex(theme.colors.soft, light, dark ? 0.14 : 0.3)} />
              </linearGradient>
              <clipPath id={faceClipId}>
                <path d={ring.annulusPath} fillRule="evenodd" />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Alternating above/below callout cards and vertical stem connectors */}
      {layout.rings.map((ring) => {
        const color = colors[ring.index];
        const isTop = ring.side === "top";
        const cardEdgeY = isTop ? ring.cardY + ring.cardHeight : ring.cardY;
        const targetY = isTop ? ring.anchorY - markerRadius - 2 : ring.anchorY + markerRadius + 2;
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        return (
          <g key={`card-${ring.index}`}>
            <Connector
              x1={ring.anchorX}
              y1={cardEdgeY}
              x2={ring.anchorX}
              y2={targetY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
            <Surface
              x={ring.cardX}
              y={ring.cardY}
              width={layout.cardWidth}
              height={ring.cardHeight}
              radius={CARD.radius}
              header={{ height: ring.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={ring.headerTitle}
              x={ring.cardX + CARD.padX}
              y={roundCoordinate(ring.cardY + (ring.headerHeight - ring.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={ring.descLines}
              x={ring.cardX + CARD.padX}
              y={roundCoordinate(ring.cardY + ring.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Hollow cylindrical tube slices painted right-to-left for true front-to-back lip overlap */}
      {orderedRings.map((ring) => {
        const color = colors[ring.index];
        const barrelGradId = scopedId("tube-barrel", [ring.index, color, light, shade]);
        const faceGradId = scopedId("tube-face", [ring.index, color, shade]);
        const boreGradId = scopedId("tube-bore", [ring.index, color, theme.colors.soft, shade]);
        const faceClipId = scopedId("tube-face-clip", [ring.index, ring.faceX, layout.cy]);
        const faceBase = mixHex(color, shade, dark ? 0.46 : 0.48);
        const faceInk = textOn(faceBase);
        const barrelInk = textOn(color);
        const seamHighlight = mixHex(color, light, dark ? 0.24 : 0.42);
        return (
          <g key={`ring-${ring.index}`}>
            {/* Outer cylindrical barrel */}
            <path d={ring.barrelPath} fill={`url(#${barrelGradId})`} />

            {/* Recessed hollow inner bore */}
            <ellipse
              cx={ring.faceX}
              cy={layout.cy}
              rx={RING.innerRx}
              ry={RING.innerRy}
              fill={`url(#${boreGradId})`}
            />

            {/* Dark annular cut face */}
            <path d={ring.annulusPath} fillRule="evenodd" fill={`url(#${faceGradId})`} />

            {/* Clipped cast shadow from the preceding ring's right curved lip */}
            {ring.shadowPath && !dark && (
              <g clipPath={`url(#${faceClipId})`}>
                <path d={ring.shadowPath} fill={theme.colors.strong} opacity={0.22} />
              </g>
            )}

            {/* Crisp rim bevel where the cut face meets the outer barrel */}
            <path
              d={ring.seamPath}
              fill="none"
              stroke={seamHighlight}
              strokeWidth={1.25}
              opacity={dark ? 0.35 : 0.55}
            />

            {/* Alternating top/bottom step index on the cut face */}
            <TextLines
              textLines={ring.numberLines}
              x={ring.numX}
              y={ring.numY}
              anchor="middle"
              textColor={faceInk}
            />

            {/* Stage icon centered on the lit outer cylindrical barrel */}
            <StableIcon
              icon={ring.icon}
              x={ring.iconX}
              y={ring.iconY}
              size={RING.iconSize}
              color={barrelInk}
            />

            {/* Rim anchor marker for the vertical callout stem */}
            <Marker
              x={ring.anchorX}
              y={ring.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}
    </g>
  );
}
