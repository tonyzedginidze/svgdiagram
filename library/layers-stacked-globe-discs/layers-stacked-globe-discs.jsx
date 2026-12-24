import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, SolidShadow, measureBadgeLabel, StyleSolid, Surface, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, evenCeil, isometricProjection, mixHex, roundCoordinate, seriesColors,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: one grid unit is unitX across and unitY deep on the page, so a disc's top reads as a flat ellipse.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.3, unitZ: 1 });
// Discs are thickness tall with at least gap between them, more when an entry is taller; their radii trace a sphere of the stack's height over fill, never
// narrower than minRadius, and never wider than maxRadius.
const DISC = Object.freeze({ thickness: 24, gap: 12, fill: 0.88, maxRadius: 190, minRadius: 70, pastel: 0.08, shadowSpread: 10 });
// The rail arcs railGap px outside the widest disc; entries sit textGap right of their numbered marker.
const RAIL = Object.freeze({ gap: 46, line: 2, badge: "sm", textGap: 12, text: 300, wordCap: 340, titleGap: 2 });
// Each layer's icon sits on the front of its disc's round side.
const ICON = Object.freeze({ size: "xs" });
const NOTE = Object.freeze({ gap: 10, text: "Disc widths are schematic" });

export function layoutGlobeDiscs({ layers }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const entries = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: RAIL.text, wordCap: RAIL.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: RAIL.text, wordCap: RAIL.wordCap, measureText });
    return { title, description, height: title.height + RAIL.titleGap + description.height };
  });
  const count = layers.length, pitch = Math.max(DISC.thickness + DISC.gap, ...entries.map((entry) => Math.ceil(entry.height + DISC.gap)));
  const stackHeight = (count - 1) * pitch + DISC.thickness;
  const sphere = Math.max(stackHeight / 2 / DISC.fill, DISC.minRadius);
  const scale = Math.min(1, DISC.maxRadius / sphere);
  const discs = layers.map((layer, index) => {
    const z = (count - 1 - index) * pitch, middle = z + DISC.thickness / 2 - stackHeight / 2;
    return { layer, index, z, radius: Math.max(DISC.minRadius, sphere * scale * Math.sqrt(Math.max(0, 1 - (middle / sphere) ** 2))) };
  });
  const widest = Math.max(...discs.map((disc) => disc.radius));
  const badgeSize = BADGE_SIZES[RAIL.badge].badgeSize, iconSize = BADGE_SIZES[ICON.size].badgeSize;

  const halfWidth = widest * Math.SQRT2 * VIEW.unitX, halfDepth = widest * Math.SQRT2 * VIEW.unitY;
  const cx = Math.round(padding + halfWidth);
  const top = Math.round(padding + halfDepth);
  const project = isometricProjection({ x: cx, y: top + stackHeight, unitX: VIEW.unitX, unitY: VIEW.unitY, unitZ: VIEW.unitZ });
  const solids = discs.map((disc) => {
    const [x, y] = project([disc.radius * Math.SQRT1_2, disc.radius * Math.SQRT1_2, disc.z + DISC.thickness / 2]);
    return { ...disc, faces: cylinderFaces(project, [0, 0, disc.z], disc.radius, DISC.thickness), iconX: roundCoordinate(x - iconSize / 2), iconY: roundCoordinate(y - iconSize / 2), centerY: y };
  });
  const bottomDisc = solids.at(-1);
  const footprint = Array.from({ length: 24 }, (_, step) => [bottomDisc.radius * Math.cos(step * Math.PI / 12), bottomDisc.radius * Math.sin(step * Math.PI / 12)]);
  const shadow = contactShadow(project, footprint, 0, DISC.shadowSpread);

  const centerY = (solids[0].centerY + bottomDisc.centerY) / 2;
  const rows = solids.map((solid) => solid.centerY);
  const railRadius = Math.max(halfWidth + RAIL.gap, (rows.at(-1) - rows[0]) / 2 + RAIL.gap);
  const railX = (y) => cx + Math.sqrt(Math.max(0, railRadius ** 2 - (y - centerY) ** 2));
  const reach = (rows.at(-1) - rows[0]) / 2 + pitch / 2;
  const arcTop = [railX(centerY - reach), centerY - reach], arcBottom = [railX(centerY + reach), centerY + reach];
  const placed = rows.map((y, index) => {
    const x = railX(y), entry = entries[index];
    const textY = y - entry.height / 2;
    const nearestRailY = Math.max(textY, Math.min(centerY, textY + entry.height));
    const textEdge = Math.max(x + badgeSize / 2, railX(nearestRailY) + RAIL.line / 2);
    return {
      ...entry, number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: RAIL.badge, measureText }), badgeX: roundCoordinate(x - badgeSize / 2), badgeY: roundCoordinate(y - badgeSize / 2),
      textX: roundCoordinate(textEdge + RAIL.textGap), textY: roundCoordinate(textY),
    };
  });
  const shadowBottom = Math.max(...shadow.map(([, y]) => y));
  const note = wrapLines(localize(NOTE.text), { measureText, style: TYPE_SCALE.small, maxWidth: halfWidth * 2 });
  const noteY = roundCoordinate(Math.max(shadowBottom, arcBottom[1] + RAIL.line / 2) + NOTE.gap);
  const right = Math.max(...placed.map((row) => row.textX + Math.max(row.title.width, row.description.width)));
  const bottom = Math.max(noteY + note.height, placed.at(-1).textY + placed.at(-1).height);
  const topEdge = Math.min(top - halfDepth, arcTop[1], placed[0].textY);
  const shift = Math.max(0, padding - topEdge);
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + shift + padding), shift,
    solids, shadow, rows: placed, iconSize, note, noteX: cx, noteY,
    rail: `M${roundCoordinate(arcTop[0])} ${roundCoordinate(arcTop[1])}A${roundCoordinate(railRadius)} ${roundCoordinate(railRadius)} 0 0 1 ${roundCoordinate(arcBottom[0])} ${roundCoordinate(arcBottom[1])}`,
  };
}

export function GlobeDiscsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.solids.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const painted = [...layout.solids].reverse();
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={layout.shift ? `translate(0 ${roundCoordinate(layout.shift)})` : undefined}>
      <path d={layout.rail} fill="none" stroke={colors.line} strokeWidth={RAIL.line} strokeLinecap="round" />
      <SolidShadow kind="contact" points={layout.shadow} />
      {painted.map((solid) => <StyleSolid key={solid.index} faces={solid.faces} color={mixHex(fills[solid.index], colors.surface, DISC.pastel)} treatment={paint} />)}
      {layout.solids.map((solid) => <Badge key={solid.index} icon={solid.layer.icon} size={ICON.size} x={solid.iconX} y={solid.iconY} radius="full" color={fills[solid.index]} variant="solid" shell={false} />)}
      {layout.rows.map((row, index) => <g key={index}>
        <Badge label={row.number} size={RAIL.badge} x={row.badgeX} y={row.badgeY} radius="full" color={fills[index]} variant="solid" />
        <TextLines textLines={row.title} x={row.textX} y={row.textY} textColor={colors.strong} />
        <TextLines textLines={row.description} x={row.textX} y={row.textY + row.title.height + RAIL.titleGap} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
