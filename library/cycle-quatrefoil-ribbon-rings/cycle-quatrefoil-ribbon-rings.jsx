import React from "react";
import {
  Connector, StableIcon, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint,
  evenCeil, itemColors, markerExtent, mixHex, rampColors, roundCoordinate, scopedId, styleText,
  textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Quatrefoil 2x2 C1-tangent ribbon knot dimensions.
const KNOT = Object.freeze({
  radius: 74,       // equals half-spacing D between loop centers for exact C1 tangent kisses
  ribbonWidth: 26,
  haloExtra: 8,
  iconSize: 26,
  medallionRadius: 40,
});

// Flanking 2x2 corner callout cards.
const CARD = Object.freeze({
  width: 224,
  padX: 14,
  padY: 10,
  headerPadY: 7,
  gutter: 34,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const RAD = Math.PI / 180;
const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Rotate point [x, y] around (0, 0) by 90*k degrees clockwise in SVG screen coordinates.
function rot90([x, y], k) {
  const n = ((k % 4) + 4) % 4;
  if (n === 0) return [x, y];
  if (n === 1) return [-y, x];
  if (n === 2) return [-x, -y];
  return [y, -x];
}

// Point on circle of radius R centered at [cx, cy] at standard math angle deg (0 = right, 90 = down).
const circlePt = ([cx, cy], R, deg) => [cx + R * Math.cos(deg * RAD), cy + R * Math.sin(deg * RAD)];

// Build Ribbon k's C1-tangent centerline path (main 235-deg CCW loop + 58-deg CW S-inflection arm)
// plus the isolated over-passing S-arm path used in Pass 2 to close the 4-fold cyclic weave cleanly.
function ribbonPaths(centerX, centerY, k) {
  const R = KNOT.radius;
  const toWorld = (p) => {
    const [rx, ry] = rot90(p, k);
    return [roundCoordinate(centerX + rx), roundCoordinate(centerY + ry)];
  };

  // Base ribbon (k = 0, top-left loop centered at [-R, -R]):
  // Starts at -38 deg on C0 (tucked under Ribbon 1's S-arm), sweeps CCW (sweep=0, largeArc=1) around C0
  // through top (-90), left (180) to exact 6 o'clock kiss point [-R, 0] (+90 deg on C0).
  const C0 = [-R, -R];
  const C3 = [-R, R];
  const pStart = toWorld(circlePt(C0, R, -38));
  const pKiss = toWorld([-R, 0]);
  // At [-R, 0] (12 o'clock / -90 deg on C3), inflects C1-tangentially CW (sweep=1) along C3 for 56 deg.
  const pArmEnd = toWorld(circlePt(C3, R, -90 + 56));
  // Overlap start for the closing weave patch (starts 20 deg before kiss on C0 so the join is seamless).
  const pPatchStart = toWorld(circlePt(C0, R, 72));

  const fullPath = [
    `M${pt(pStart)}`,
    `A${R} ${R} 0 1 0 ${pt(pKiss)}`,
    `A${R} ${R} 0 0 1 ${pt(pArmEnd)}`,
  ].join("");

  const armPatchPath = [
    `M${pt(pPatchStart)}`,
    `A${R} ${R} 0 0 0 ${pt(pKiss)}`,
    `A${R} ${R} 0 0 1 ${pt(pArmEnd)}`,
  ].join("");

  return { fullPath, armPatchPath };
}

// Sculpted rounded-teardrop medallion centered inside loop k, rotated cleanly with 4-fold symmetry.
function teardropPath(centerX, centerY, k) {
  const R = KNOT.radius;
  const r = KNOT.medallionRadius;
  const toWorld = ([lx, ly]) => {
    const [rx, ry] = rot90([-R + lx, -R + ly], k);
    return [roundCoordinate(centerX + rx), roundCoordinate(centerY + ry)];
  };
  // Asymmetric rounded-triangle / teardrop in loop-local coords: soft rounded nose toward top-right (+1, -1),
  // full rounded belly toward bottom-left (-1, +1), mirroring the inner negative space of the S-ribbon.
  const pts = [
    [r * 0.62, -r * 0.72],  // top-right rounded nose
    [r * 0.88, -r * 0.12],  // right curve control
    [r * 0.56, r * 0.56],   // bottom-right corner
    [-r * 0.08, r * 0.88],  // bottom belly control
    [-r * 0.72, r * 0.52],  // bottom-left corner
    [-r * 0.92, -r * 0.08], // left curve control
    [-r * 0.34, -r * 0.68], // top-left shoulder
    [r * 0.22, -r * 0.92],  // top curve control
  ].map(toWorld);

  return [
    `M${pt(pts[0])}`,
    `Q${pt(pts[1])} ${pt(pts[2])}`,
    `Q${pt(pts[3])} ${pt(pts[4])}`,
    `Q${pt(pts[5])} ${pt(pts[6])}`,
    `Q${pt(pts[7])} ${pt(pts[0])}`,
    "Z",
  ].join("");
}

export function layoutQuatrefoilRibbon(stages, measureText, options = {}) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const innerW = Math.max(CARD.width - CARD.padX * 2, ...stages.map(stage => Math.max(
    wordFitWidth(stage.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(innerW + CARD.padX * 2);

  // Clockwise order: 0 = top-left, 1 = top-right, 2 = bottom-right, 3 = bottom-left.
  const sides = ["left", "right", "right", "left"];
  const rows = [0, 0, 1, 1];

  const measured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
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
      side: sides[index],
      row: rows[index],
      headerTitle,
      headerHeight,
      descLines,
      cardHeight,
    };
  });

  const knotHalfSpan = KNOT.radius * 2 + KNOT.ribbonWidth / 2;
  const knotDiameter = knotHalfSpan * 2;
  const maxCardH = Math.max(...measured.map((m) => m.cardHeight));
  const contentH = evenCeil(Math.max(knotDiameter + 12, maxCardH * 2 + 28));

  const leftCardX = FRAME.padX;
  const cx = evenCeil(leftCardX + cardWidth + CARD.gutter + knotHalfSpan);
  const cy = evenCeil(FRAME.padY + contentH / 2);
  const rightCardX = evenCeil(cx + knotHalfSpan + CARD.gutter);
  const width = evenCeil(rightCardX + cardWidth + FRAME.padX);
  const height = evenCeil(FRAME.padY + contentH + FRAME.padY);

  const loops = measured.map((item) => {
    const k = item.index;
    const [dx, dy] = rot90([-KNOT.radius, -KNOT.radius], k);
    const loopCx = roundCoordinate(cx + dx);
    const loopCy = roundCoordinate(cy + dy);
    const { fullPath, armPatchPath } = ribbonPaths(cx, cy, k);
    const medallion = teardropPath(cx, cy, k);

    const cardX = item.side === "left" ? leftCardX : rightCardX;
    const cardY = roundCoordinate(loopCy - item.cardHeight / 2);
    const anchorX = roundCoordinate(item.side === "left" ? cx - knotHalfSpan : cx + knotHalfSpan);
    const anchorY = loopCy;

    return {
      ...item,
      loopCx,
      loopCy,
      fullPath,
      armPatchPath,
      medallion,
      iconX: roundCoordinate(loopCx - KNOT.iconSize / 2),
      iconY: roundCoordinate(loopCy - KNOT.iconSize / 2),
      cardX,
      cardY,
      anchorX,
      anchorY,
    };
  });

  return { width, height, cardWidth, cx, cy, loops };
}

export function QuatrefoilRibbonBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.loops.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.loops.length, { faintest: 0.52, deepest: 0.04, theme });

  const markerRadius = markerExtent("sm");
  const haloWidth = KNOT.ribbonWidth + KNOT.haloExtra;
  const haloColor = theme.colors.surface;
  const firstLoop = layout.loops[0];
  const firstColor = colors[0];

  return (
    <g>
      <defs>
        {layout.loops.map((loop, index) => {
          const color = colors[index];
          const ribbonGradId = scopedId("quatrefoil-rib", [index, color, light, shade]);
          const medGradId = scopedId("quatrefoil-med", [index, color, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={ribbonGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.22)} />
                <stop offset="0.52" stopColor={color} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.16 : 0.12)} />
              </linearGradient>
              <linearGradient id={medGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.18 : 0.16)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.36 : 0.34)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Four outer corner callout cards and horizontal linked connectors */}
      {layout.loops.map((loop) => {
        const color = colors[loop.index];
        const isLeft = loop.side === "left";
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        const cardEdgeX = isLeft ? loop.cardX + layout.cardWidth : loop.cardX;
        const targetX = isLeft
          ? roundCoordinate(loop.anchorX - markerRadius - 2)
          : roundCoordinate(loop.anchorX + markerRadius + 2);
        return (
          <g key={`card-${loop.index}`}>
            <Connector
              x1={cardEdgeX}
              y1={loop.anchorY}
              x2={targetX}
              y2={loop.anchorY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
            <Surface
              x={loop.cardX}
              y={loop.cardY}
              width={layout.cardWidth}
              height={loop.cardHeight}
              radius={CARD.radius}
              header={{ height: loop.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={loop.headerTitle}
              x={loop.cardX + CARD.padX}
              y={roundCoordinate(loop.cardY + (loop.headerHeight - loop.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            <TextLines
              textLines={loop.descLines}
              x={loop.cardX + CARD.padX}
              y={roundCoordinate(loop.cardY + loop.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Pass 1: Four continuous C1-tangent ribbons painted 0 -> 1 -> 2 -> 3 with crisp separation halos */}
      {layout.loops.map((loop) => {
        const color = colors[loop.index];
        const ribbonGradId = scopedId("quatrefoil-rib", [loop.index, color, light, shade]);
        return (
          <g key={`ribbon-${loop.index}`}>
            <path
              d={loop.fullPath}
              fill="none"
              stroke={haloColor}
              strokeWidth={haloWidth}
              strokeLinecap="butt"
            />
            <path
              d={loop.fullPath}
              fill="none"
              stroke={`url(#${ribbonGradId})`}
              strokeWidth={KNOT.ribbonWidth}
              strokeLinecap="butt"
            />
          </g>
        );
      })}

      {/* Pass 2: Closing over-pass patch for Ribbon 0's S-arm so it weaves cleanly OVER Ribbon 3 */}
      <g>
        <path
          d={firstLoop.armPatchPath}
          fill="none"
          stroke={haloColor}
          strokeWidth={haloWidth}
          strokeLinecap="butt"
        />
        <path
          d={firstLoop.armPatchPath}
          fill="none"
          stroke={`url(#${scopedId("quatrefoil-rib", [0, firstColor, light, shade])})`}
          strokeWidth={KNOT.ribbonWidth}
          strokeLinecap="butt"
        />
      </g>

      {/* Inner sculpted teardrop icon medallions and outer rim markers */}
      {layout.loops.map((loop) => {
        const color = colors[loop.index];
        const medGradId = scopedId("quatrefoil-med", [loop.index, color, shade]);
        const medBase = mixHex(color, shade, dark ? 0.26 : 0.24);
        const iconInk = textOn(medBase);
        return (
          <g key={`medallion-${loop.index}`}>
            {!dark && (
              <path
                d={loop.medallion}
                transform="translate(0 3)"
                fill={theme.colors.strong}
                opacity={0.08}
              />
            )}
            <path d={loop.medallion} fill={`url(#${medGradId})`} />
            <StableIcon
              icon={loop.icon}
              x={loop.iconX}
              y={loop.iconY}
              size={KNOT.iconSize}
              color={iconInk}
            />
            <Marker
              x={loop.anchorX}
              y={loop.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}
    </g>
  );
}
