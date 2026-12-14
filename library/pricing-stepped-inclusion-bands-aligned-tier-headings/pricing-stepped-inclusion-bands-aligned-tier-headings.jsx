import React from "react";
import { TYPE_SCALE, styleText, TitleBlock, TextLines, StyleSolid, wrapLines, wrapTitleBlock, prismFaces, frontFacingFootprint, isometricProjection, styleGeometry, useTheme, mixHex, evenCeil } from "svgdiagram-ai/kit";

const BANDS = Object.freeze({ margin: 18, inset: 18, depth: 28, headerGap: 16 });
export function layoutInclusionBands(parameters, measureText, options = {}) {
 const tiers = parameters.tiers.map(tier => ({
  ...tier,
  heading: wrapTitleBlock({ eyebrow: tier.name, title: tier.price }, { maxWidth: 180, wordCap: Infinity, measureText, style: { eyebrow: styleText(options).title, title: TYPE_SCALE.display, eyebrowGap: 8 } }),
  block: wrapTitleBlock({ title: tier.title, description: tier.description }, { maxWidth: 134, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: 7 } }),
 }));
 const column = evenCeil(Math.max(160, ...tiers.flatMap(tier => [tier.heading.width + BANDS.inset * 2, tier.block.width + BANDS.inset * 2])));
 const headerH = Math.max(...tiers.map(tier => tier.heading.height));
 const rowH = evenCeil(Math.max(78, ...tiers.map(tier => tier.block.height + BANDS.inset * 2)));
 const top = BANDS.margin + headerH + BANDS.headerGap + BANDS.depth / Math.sqrt(3), bottom = top + rowH * 3;
 const note = wrapLines(parameters.label, { style: TYPE_SCALE.small, maxWidth: column * 3, wordCap: Infinity, measureText });
 const project = isometricProjection({ x: BANDS.margin, y: bottom, unitX: 1, unitZ: 1 });
 const placed = tiers.map((tier, i) => {
  const x = BANDS.margin + i * column, y = bottom - (i + 1) * rowH, span = column * (3 - i);
  return { ...tier, x, y, span, headingY: y - BANDS.depth / Math.sqrt(3) - BANDS.headerGap - tier.heading.height, included: Array.from({ length: 3 - i }, (_, j) => i + j), faces: prismFaces(project, frontFacingFootprint(i * column, column * 3, BANDS.depth), i * rowH, rowH) };
 });
 return { tiers: placed, column, headerH, rowH, top, bottom, note, width: evenCeil(Math.max(column * 3 + BANDS.depth, note.width) + BANDS.margin * 2), height: evenCeil(bottom + 22 + note.height + BANDS.margin) };
}
export function InclusionBandsBody({ layout: l }) {
 const theme = useTheme(), treatment = styleGeometry({ cardFill: 'solid', borderWeight: 'none', shadow: 'none' });
 return <g>
  {l.tiers.map((tier, i) => <StyleSolid key={i} faces={tier.faces} color={mixHex(theme.colors.accent, theme.colors.surface, .78 - i * .21)} treatment={treatment} labels={{ left: <TitleBlock titleBlock={tier.block} x={tier.x + tier.span / 2} y={tier.y + (l.rowH - tier.block.height) / 2} anchor="middle"/> }}/>) }
  {l.tiers.map((tier, i) => <TitleBlock key={i} titleBlock={tier.heading} x={tier.x + l.column / 2} y={tier.headingY} anchor="middle"/>)}
  <TextLines textLines={l.note} x={BANDS.margin + l.column * 1.5} y={l.bottom + 22} anchor="middle"/>
 </g>;
}
