import React from "react";
import {
  Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measurePill, mixHex, roundCoordinate, seriesColors, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Hexagonal three-band ribbon weave: inner open hexagon apothem, per-strip width, uniform gap between parallel strips
// and at every over/under tuck junction, center of curvature (arcCenterX, bendY) for the smooth counter-clockwise bend
// around each hexagon vertex, and outer vertex corner fillet radius on the outermost strip.
const HEX = Object.freeze({
  innerApothem: 76,
  stripWidth: 20,
  gap: 7,
  arcCenterX: -95,
  bendY: -60,
  outerCornerRadius: 16,
  centerInset: 18,
});

// Subtle ground shadow beneath the woven hexagon on light themes (omitted on dark themes).
const SHADOW = Object.freeze({ x: 2, y: 4, opacity: 0.08 });

// Tonal mix weights for each side's three parallel strips (inner deep shade, middle base accent, outer light tint).
const TONE = Object.freeze({
  lightOuter: 0.42,
  lightInner: 0.34,
  darkOuter: 0.34,
  darkInner: 0.38,
});

// Flanking callout columns: wrap width for descriptions, gap between step pill and title, title-to-description gap,
// horizontal gutter between the hexagon's flat sides and each column, and minimum vertical gap between stacked blocks.
const CALLOUT = Object.freeze({
  textWidth: 218,
  pillGap: 8,
  titleGap: 5,
  gutter: 38,
  minGap: 20,
});

const SQRT3 = Math.sqrt(3);
const DEG_TO_RAD = Math.PI / 180;

function rotatePoint([x, y], degrees) {
  const rad = degrees * DEG_TO_RAD;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [roundCoordinate(x * c - y * s), roundCoordinate(x * s + y * c)];
}

function fmt(x, y) {
  return `${roundCoordinate(x)} ${roundCoordinate(y)}`;
}

// Build the three parallel closed ribbon strip paths for one hexagonal side rotated clockwise by angleDeg from the
// canonical right-vertical prototype (stage 02 at 3 o'clock). Every strip is bounded analytically on top by the
// adjacent outer hexagon edge (with a smooth tangent fillet at the outermost vertex) and trimmed cleanly on bottom by
// the next stage's inner edge offset outward by HEX.gap, guaranteeing uniform gaps and exact 60-degree symmetry.
function buildSideStrips(angleDeg, geometry) {
  const { innerApothem: aIn, stripWidth: w, gap: g, arcCenterX: cx, bendY, outerCornerRadius: rCorner } = geometry;
  const pitch = w + g;
  const aOut = aIn + 3 * w + 2 * g;
  const r0In = aIn - cx;
  const rCut = r0In - g;

  // Distance from the bend center (cx, bendY) to the top-right outer hexagon edge (0.5*x - (sqrt3/2)*y = aOut).
  const dOuter = aOut - (0.5 * cx - (SQRT3 / 2) * bendY);

  // Next stage's (+60 deg clockwise) inner edge offset outward by g: straight diagonal for x <= tx, circular arc
  // centered at (rcx, rcy) of radius rCut for x >= tx.
  const rcx = 0.5 * cx - (SQRT3 / 2) * bendY;
  const rcy = (SQRT3 / 2) * cx + 0.5 * bendY;
  const tx = 0.5 * (aIn - g) - (SQRT3 / 2) * bendY;
  const ty = (SQRT3 / 2) * (aIn - g) + 0.5 * bendY;

  const bottomYAt = (x) => {
    if (x <= tx) return ((aIn - g) - 0.5 * x) * (2 / SQRT3);
    const dx = x - rcx;
    return rcy + Math.sqrt(rCut * rCut - dx * dx);
  };

  const topEdgeIntersection = (x) => {
    const r = x - cx;
    const phi = Math.PI / 3 - Math.acos(dOuter / r);
    return [cx + r * Math.cos(phi), bendY - r * Math.sin(phi)];
  };

  // Tangent fillet endpoints for the outermost strip's 2 o'clock hexagon corner.
  const cornerVertY = -aOut / SQRT3 + rCorner / SQRT3;
  const cornerEndX = aOut - rCorner / 2;
  const cornerEndY = -aOut / SQRT3 - rCorner / (2 * SQRT3);

  const rot = (pt) => rotatePoint(pt, angleDeg);

  return [0, 1, 2].map((stripIndex) => {
    const xL = aIn + stripIndex * pitch;
    const xR = xL + w;
    const rL = xL - cx;
    const rR = xR - cx;

    const pBotL = rot([xL, bottomYAt(xL)]);
    const pBendL = rot([xL, bendY]);
    const pTopL = rot(topEdgeIntersection(xL));
    const pBotR = rot([xR, bottomYAt(xR)]);

    const commands = [`M${fmt(...pBotL)}`, `L${fmt(...pBendL)}`, `A${roundCoordinate(rL)} ${roundCoordinate(rL)} 0 0 0 ${fmt(...pTopL)}`];

    if (stripIndex === 2) {
      const pCornerEnd = rot([cornerEndX, cornerEndY]);
      const pCornerStart = rot([xR, cornerVertY]);
      commands.push(`L${fmt(...pCornerEnd)}`);
      commands.push(`A${roundCoordinate(rCorner)} ${roundCoordinate(rCorner)} 0 0 1 ${fmt(...pCornerStart)}`);
    } else {
      const pTopR = rot(topEdgeIntersection(xR));
      const pBendR = rot([xR, bendY]);
      commands.push(`L${fmt(...pTopR)}`);
      commands.push(`A${roundCoordinate(rR)} ${roundCoordinate(rR)} 0 0 1 ${fmt(...pBendR)}`);
    }

    commands.push(`L${fmt(...pBotR)}`);

    if (xL < tx && xR > tx) {
      const pTrans = rot([tx, ty]);
      commands.push(`A${roundCoordinate(rCut)} ${roundCoordinate(rCut)} 0 0 1 ${fmt(...pTrans)}`);
      commands.push(`L${fmt(...pBotL)}`);
    } else if (xL >= tx) {
      commands.push(`A${roundCoordinate(rCut)} ${roundCoordinate(rCut)} 0 0 1 ${fmt(...pBotL)}`);
    } else {
      commands.push(`L${fmt(...pBotL)}`);
    }

    commands.push("Z");
    return { stripIndex, path: commands.join("") };
  });
}

function measureCallout(stage, index, measureText, style) {
  const stepText = String(index + 1).padStart(2, "0");
  const pill = measurePill(stepText, { size: "sm", measureText });
  const title = wrapLines(stage.title, { style: style.title, maxWidth: CALLOUT.textWidth - pill.width - CALLOUT.pillGap, wordCap: Infinity, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.textWidth, wordCap: Infinity, measureText });
  const headerWidth = pill.width + CALLOUT.pillGap + title.width;
  const headerHeight = Math.max(pill.height, title.height);
  const textWidth = Math.max(headerWidth, description.width);
  const height = headerHeight + CALLOUT.titleGap + description.height;
  return { stage, index, pill, title, description, headerHeight, textWidth, height };
}

export function layoutWovenHexagon({ center, stages }, measureText, options) {
  const { padding, gap } = styleGeometry(options);
  const style = styleText(options);

  const centerMaxWidth = Math.floor(2 * (HEX.innerApothem - HEX.centerInset));
  const centerLines = wrapLines(center, { style: style.title, maxWidth: centerMaxWidth, wordCap: Infinity, measureText });
  const centerHalfWidth = centerLines.width / 2;
  const centerHalfHeight = centerLines.height / 2;
  const requiredApothem = Math.max(centerHalfWidth, (centerHalfWidth + SQRT3 * centerHalfHeight) / 2) + HEX.centerInset;
  const scale = Math.max(1, requiredApothem / HEX.innerApothem);
  const geometry = Object.fromEntries(Object.entries(HEX).map(([key, value]) => [key, value * scale]));
  const aIn = geometry.innerApothem;
  const aOut = aIn + 3 * geometry.stripWidth + 2 * geometry.gap;
  const hexReachX = aOut;
  // Pointy-top hexagon vertical reach accounts for the rounded 12 and 6 o'clock vertices.
  const hexReachY = Math.ceil((2 * aOut) / SQRT3 - geometry.outerCornerRadius * (2 / SQRT3 - 1));

  // Stage 0 = top-right (-60 deg), Stage 1 = right (0 deg), Stage 2 = bottom-right (+60 deg),
  // Stage 3 = bottom-left (+120 deg), Stage 4 = left (+180 deg), Stage 5 = top-left (+240 deg).
  const sides = stages.map((_, index) => ({
    index,
    strips: buildSideStrips((index - 1) * 60, geometry),
  }));

  const measured = stages.map((stage, index) => measureCallout(stage, index, measureText, style));
  const rightRows = [measured[0], measured[1], measured[2]];
  const leftRows = [measured[5], measured[4], measured[3]];

  const rowGap = Math.max(CALLOUT.minGap, Math.round(gap * 1.4));
  const rowPitch = Math.max(...measured.map((row) => row.height));
  const rightTextWidth = Math.max(...rightRows.map((row) => row.textWidth));
  const leftTextWidth = Math.max(...leftRows.map((row) => row.textWidth));
  const columnEdge = hexReachX + CALLOUT.gutter + Math.round(gap * 0.4);

  const placeColumn = (rows, side) => {
    const totalHeight = rows.length * rowPitch + (rows.length - 1) * rowGap;
    const startY = -totalHeight / 2;
    const colWidth = side === "right" ? rightTextWidth : leftTextWidth;
    return rows.map((row, slot) => {
      const top = roundCoordinate(startY + slot * (rowPitch + rowGap) + (rowPitch - row.height) / 2);
      const pillY = roundCoordinate(top + (row.headerHeight - row.pill.height) / 2);
      const titleY = roundCoordinate(top + (row.headerHeight - row.title.height) / 2);
      const descY = roundCoordinate(top + row.headerHeight + CALLOUT.titleGap);

      if (side === "right") {
        const pillX = roundCoordinate(columnEdge);
        const titleX = roundCoordinate(pillX + row.pill.width + CALLOUT.pillGap);
        return {
          ...row,
          side,
          top,
          bottom: top + row.height,
          left: pillX,
          right: pillX + colWidth,
          pillX,
          pillY,
          titleX,
          titleY,
          descX: pillX,
          descY,
          anchor: "start",
        };
      }

      const rightEdge = roundCoordinate(-columnEdge);
      const pillX = roundCoordinate(rightEdge - row.pill.width);
      const titleX = roundCoordinate(pillX - CALLOUT.pillGap);
      return {
        ...row,
        side,
        top,
        bottom: top + row.height,
        left: rightEdge - colWidth,
        right: rightEdge,
        pillX,
        pillY,
        titleX,
        titleY,
        descX: rightEdge,
        descY,
        anchor: "end",
      };
    });
  };

  const callouts = [...placeColumn(rightRows, "right"), ...placeColumn(leftRows, "left")];

  const minX = Math.min(-hexReachX, ...callouts.map((c) => c.left));
  const maxX = Math.max(hexReachX + SHADOW.x, ...callouts.map((c) => c.right));
  const minY = Math.min(-hexReachY, ...callouts.map((c) => c.top));
  const maxY = Math.max(hexReachY + SHADOW.y, ...callouts.map((c) => c.bottom));
  const origin = [Math.ceil(padding - minX), Math.ceil(padding - minY)];

  return {
    width: evenCeil(origin[0] + maxX + padding),
    height: evenCeil(origin[1] + maxY + padding),
    origin,
    sides,
    center: centerLines,
    centerY: roundCoordinate(-centerLines.height / 2),
    callouts,
  };
}

function stripFills(base, theme) {
  const lightMode = theme.mode !== "dark";
  const [light, shade] = lightMode ? [theme.colors.surface, theme.colors.strong] : [theme.colors.strong, theme.colors.surface];
  return [
    mixHex(base, shade, lightMode ? TONE.lightInner : TONE.darkInner),
    base,
    mixHex(base, light, lightMode ? TONE.lightOuter : TONE.darkOuter),
  ];
}

export function WovenHexagonBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const lightMode = theme.mode !== "dark";
  const panel = colors.soft;
  const stageColors = seriesColors(layout.sides.length, { palette: options.palette || colors.palette, theme });

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
      <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
        {lightMode && (
          <g fill={colors.strong} opacity={SHADOW.opacity} transform={`translate(${SHADOW.x} ${SHADOW.y})`}>
            {layout.sides.map((side) => side.strips.map((strip) => (
              <path key={`${side.index}-${strip.stripIndex}`} d={strip.path} />
            )))}
          </g>
        )}

        {layout.sides.map((side) => {
          const fills = stripFills(stageColors[side.index], theme);
          return (
            <g key={side.index}>
              {side.strips.map((strip) => (
                <path key={strip.stripIndex} d={strip.path} fill={fills[strip.stripIndex]} />
              ))}
            </g>
          );
        })}

        <TextLines textLines={layout.center} x={0} y={layout.centerY} anchor="middle" textColor={colors.strong} />

        {layout.callouts.map((callout) => (
          <g key={callout.index}>
            <Pill pill={callout.pill} x={callout.pillX} y={callout.pillY} color={stageColors[callout.index]} variant="tint" />
            <TextLines textLines={callout.title} x={callout.titleX} y={callout.titleY} anchor={callout.anchor} textColor={accentShade(stageColors[callout.index], theme)} />
            <TextLines textLines={callout.description} x={callout.descX} y={callout.descY} anchor={callout.anchor} textColor={colors.muted} />
          </g>
        ))}
      </g>
    </g>
  );
}
