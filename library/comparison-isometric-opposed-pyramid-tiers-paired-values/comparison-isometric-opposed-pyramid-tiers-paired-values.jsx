import React from "react";
import {
  Connector, DESIGN_STYLE_OPTIONS, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines,
  castShadow, diagonalFloor, evenCeil, isometricProjection, measurePill, mixHex, prismFaces,
  roundCoordinate, seriesColors, shadowFootprint, styleGeometry, uprightFaceTransform, useTheme, wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// Constant-depth trapezoid-profile solids expose one broad, readable upright face per paired tier.
const TIER = Object.freeze({ minimumWidth: 132, textWidth: 144, widthStep: 26, depth: 36, minimumHeight: 58, inset: 12, centerGap: 30 });
const FLOOR = Object.freeze({ height: 18, margin: { back: 12, front: 16, side: 14 } });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).map(([key, specification]) => [key, specification.default])));

function rectangle([u, v], width, depth) {
  return [[u - width / 2, v - depth / 2], [u + width / 2, v - depth / 2], [u + width / 2, v + depth / 2], [u - width / 2, v + depth / 2]];
}

function opposedWedgeFaces(project, center, bottomWidth, topWidth, bottom, top) {
  const lower = rectangle(center, bottomWidth, TIER.depth).map(([u, v]) => project([u, v, bottom]));
  const upper = rectangle(center, topWidth, TIER.depth).map(([u, v]) => project([u, v, top]));
  return { top: upper, left: [lower[3], lower[2], upper[2], upper[3]], right: [lower[2], lower[1], upper[1], upper[2]] };
}

const allPoints = faces => faces.sides ? [...faces.top, ...faces.sides.flatMap(side => side.points)] : [faces.top, faces.left, faces.right].flat();

export function layoutOpposedTiers(parameters, measureText, options) {
  const textStyle = styleText(options);
  const wrap = (text, style, maxWidth) => wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
  const levels = parameters.levels.map(level => ({
    before: wrap(level.before, TYPE_SCALE.bodyStrong, TIER.textWidth),
    after: wrap(level.after, TYPE_SCALE.bodyStrong, TIER.textWidth),
    pill: measurePill(level.label, { measureText }),
  }));
  const headings = [parameters.beforeLabel, parameters.afterLabel].map(label => wrap(label, textStyle.title, 220));
  const minimumWidth = evenCeil(Math.max(TIER.minimumWidth, ...levels.flatMap(level => [level.before.width, level.after.width]).map(width => width + TIER.inset * 2)));
  const maximumWidth = minimumWidth + TIER.widthStep * levels.length;
  const centerWidth = Math.max(...levels.map(level => level.pill.width));
  const center = evenCeil(maximumWidth / 2 + TIER.depth / 2 + centerWidth / 2 + TIER.centerGap);
  const pitch = evenCeil(Math.max(TIER.minimumHeight, ...levels.flatMap(level => [level.before.height, level.after.height, level.pill.height]).map(height => height + TIER.inset * 2)));
  const centers = [[-center / 2, center / 2], [center / 2, -center / 2]];
  const radiusAt = (side, z) => side === 0 ? minimumWidth + TIER.widthStep * z / pitch : maximumWidth - TIER.widthStep * z / pitch;
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const bases = centers.map((at, side) => rectangle(at, radiusAt(side, 0), TIER.depth));
  const roofs = centers.map((at, side) => rectangle(at, radiusAt(side, pitch * levels.length), TIER.depth));
  const shadows = roofs.flatMap(roof => shadowFootprint(draft, roof, pitch * levels.length));
  const floorOutline = diagonalFloor(bases.flat(), shadows, FLOOR.margin);
  const place = offset => {
    const project = isometricProjection({ ...offset, ...UNIT });
    const tiers = levels.map((level, index) => {
      const bottom = (levels.length - index - 1) * pitch, top = bottom + pitch;
      return {
        index,
        sides: centers.map((at, side) => ({
          faces: opposedWedgeFaces(project, at, radiusAt(side, bottom), radiusAt(side, top), bottom, top),
          front: uprightFaceTransform(project, [at[0], at[1] + TIER.depth / 2, top], [1, 0]),
          text: side === 0 ? level.before : level.after,
          textY: (pitch - (side === 0 ? level.before.height : level.after.height)) / 2,
          minimumFaceWidth: Math.min(radiusAt(side, bottom), radiusAt(side, top)),
        })),
        pill: level.pill,
        pillX: offset.x - TIER.depth / 2 - level.pill.width / 2,
        pillY: offset.y + TIER.depth / (2 * Math.sqrt(3)) - (top + bottom) / 2 - level.pill.height / 2,
      };
    });
    return {
      tiers,
      floor: prismFaces(project, floorOutline, -FLOOR.height, FLOOR.height),
      shadows: roofs.map(roof => castShadow(project, roof, 0, pitch * levels.length)),
      headings: centers.map((at, index) => ({ text: headings[index], x: project([at[0], at[1] + TIER.depth / 2, 0])[0], y: 0 })),
    };
  };
  const initial = place({ x: 0, y: 0 });
  const points = [...allPoints(initial.floor), ...initial.shadows.flat(), ...initial.tiers.flatMap(tier => tier.sides.flatMap(side => allPoints(side.faces)))];
  const minX = Math.min(...points.map(point => point[0]), ...initial.headings.map(heading => heading.x - heading.text.width / 2));
  const maxX = Math.max(...points.map(point => point[0]), ...initial.headings.map(heading => heading.x + heading.text.width / 2));
  const minY = Math.min(...points.map(point => point[1]));
  const maxY = Math.max(...points.map(point => point[1]));
  const headingHeight = Math.max(...headings.map(heading => heading.height));
  const placed = place({ x: roundCoordinate(12 - minX), y: roundCoordinate(12 + headingHeight + 18 - minY) });
  placed.headings.forEach(heading => { heading.y = 12; });
  return { ...placed, width: evenCeil(maxX - minX + 24), height: evenCeil(maxY - minY + headingHeight + 42), pitch };
}

export function OpposedTiersBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.tiers.length, { palette: options.palette || theme.colors.palette, theme }).map(color => mixHex(color, theme.colors.surface, 0.4));
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={treatment} />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind="cast" points={shadow} />)}
    {[...layout.tiers].reverse().map(tier => <g key={tier.index}>
      {tier.sides.map((side, index) => <StyleSolid key={index} faces={side.faces} color={colors[tier.index]} treatment={treatment} labels={{ left: <g transform={side.front}><TextLines textLines={side.text} x={0} y={side.textY} anchor="middle" /></g> }} />)}
    </g>)}
    {layout.tiers.slice(0, -1).map((tier, index) => <Connector key={index} x1={tier.pillX + tier.pill.width / 2} y1={tier.pillY + tier.pill.height + 3} x2={layout.tiers[index + 1].pillX + layout.tiers[index + 1].pill.width / 2} y2={layout.tiers[index + 1].pillY - 3} />)}
    {layout.tiers.map(tier => <Pill key={tier.index} pill={tier.pill} x={tier.pillX} y={tier.pillY} color={colors[tier.index]} variant="outline" />)}
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading.text} x={heading.x} y={heading.y} anchor="middle" />)}
  </g>;
}
