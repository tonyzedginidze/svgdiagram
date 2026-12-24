import React from "react";
import { englishLabels, StyleCard, StyleShape, TextLines, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, measureLines, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines } from "svgdiagram-ai/kit";

export const INDUSTRY_KINDS = Object.freeze(["entrants", "suppliers", "buyers", "substitutes", "rivalry"]);
const ROLES = Object.freeze({ entrants: "Threat of new entrants", suppliers: "Bargaining power of suppliers", buyers: "Bargaining power of buyers", substitutes: "Threat of substitutes", rivalry: "Rivalry among existing competitors" });
const INDUSTRY = Object.freeze({ sideWidth: 174, centerWidth: 280, minimumCenterHeight: 138, seam: 24, roleGap: 9, factorGap: 10, keyGap: 7, contextGap: 5, rivalryGap: 14, tongueHalf: 10, wordCap: 240, factorMin: 132 });

export function layoutIndustryForces({ subject, nodes }, measureText, radius, options, localize = englishLabels) {
  if (!Number.isFinite(radius) || radius < 0) throw new TypeError("Industry boundary layout needs the actual resolved nonnegative material radius");
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const dockHalf = radius + INDUSTRY.tongueHalf;
  const mouthHalf = dockHalf + INDUSTRY.tongueHalf;
  const contextHeading = wrapEyebrow(localize("Industry"), { maxWidth: INDUSTRY.centerWidth - padding * 2, measureText });
  const context = wrapLines(subject.title, { maxWidth: INDUSTRY.centerWidth - padding * 2, wordCap: INDUSTRY.wordCap * textScale, style: textStyle.title, measureText });
  const unknown = measureLines([localize("No factor supplied")], { style: TYPE_SCALE.small, measureText });
  const fields = INDUSTRY_KINDS.map(kind => {
    const inner = (kind === "suppliers" || kind === "buyers" ? INDUSTRY.sideWidth : INDUSTRY.centerWidth) - padding * 2;
    const heading = wrapLines(localize(ROLES[kind]), { maxWidth: inner, wordCap: INDUSTRY.wordCap, style: TYPE_SCALE.smallStrong, measureText });
    const factors = nodes.filter(node => node.kind === kind).map(node => {
      const key = measureLines([node.id], { style: TYPE_SCALE.smallStrong, measureText });
      const title = wrapLines(node.title, { maxWidth: Math.max(INDUSTRY.factorMin, inner - key.width - INDUSTRY.keyGap), wordCap: INDUSTRY.wordCap, style: TYPE_SCALE.body, measureText });
      return { ...node, key, title, width: key.width + INDUSTRY.keyGap + title.width, height: Math.max(key.height, title.height) };
    });
    const width = evenCeil(Math.max(inner, heading.width, unknown.width, ...factors.map(factor => factor.width)) + padding * 2);
    const contentHeight = factors.length ? factors.reduce((height, factor) => height + factor.height, 0) + (factors.length - 1) * INDUSTRY.factorGap : unknown.height;
    const height = evenCeil(Math.max(heading.height + INDUSTRY.roleGap + contentHeight + padding * 2, kind === "suppliers" || kind === "buyers" ? mouthHalf * 2 + padding * 2 : 0));
    return { kind, heading, factors, width, height, contentHeight };
  });
  const byKind = new Map(fields.map(field => [field.kind, field]));
  const sideWidth = Math.max(byKind.get("suppliers").width, byKind.get("buyers").width);
  const centerWidth = evenCeil(Math.max(INDUSTRY.centerWidth, dockHalf * 2 + radius * 2 + padding * 2, context.width + padding * 2, contextHeading.width + padding * 2, ...["entrants", "substitutes", "rivalry"].map(kind => byKind.get(kind).width)));
  const rivalry = byKind.get("rivalry"), entrants = byKind.get("entrants"), substitutes = byKind.get("substitutes");
  const contextHeight = contextHeading.height + INDUSTRY.contextGap + context.height + INDUSTRY.rivalryGap;
  const centerHeight = evenCeil(Math.max(INDUSTRY.minimumCenterHeight, dockHalf * 2 + radius * 2 + padding * 2, rivalry.height + contextHeight, byKind.get("suppliers").height, byKind.get("buyers").height));
  const center = { x: padding + sideWidth + INDUSTRY.seam, y: padding + entrants.height + INDUSTRY.seam, width: centerWidth, height: centerHeight };
  entrants.x = center.x; entrants.y = padding; entrants.width = centerWidth;
  substitutes.x = center.x; substitutes.y = center.y + center.height + INDUSTRY.seam; substitutes.width = centerWidth;
  rivalry.x = center.x; rivalry.y = center.y + contextHeight; rivalry.width = centerWidth;
  for (const kind of ["suppliers", "buyers"]) {
    const field = byKind.get(kind);
    field.width = sideWidth;
    field.x = kind === "suppliers" ? padding : center.x + center.width + INDUSTRY.seam;
    field.y = center.y + (center.height - field.height) / 2;
  }
  fields.forEach(field => {
    field.headingY = field.y + padding;
    let factorY = field.headingY + field.heading.height + INDUSTRY.roleGap;
    field.factors.forEach(factor => { factor.y = factorY; factorY += factor.height + INDUSTRY.factorGap; });
    field.unknownY = field.headingY + field.heading.height + INDUSTRY.roleGap;
    const { x, y, width, height, kind } = field;
    if (kind === "entrants") field.shape = [[x, y], [x + width, y], [x + width, y + height], [x + width / 2 + mouthHalf, y + height], [x + width / 2 + dockHalf, center.y], [x + width / 2 - dockHalf, center.y], [x + width / 2 - mouthHalf, y + height], [x, y + height]];
    if (kind === "substitutes") field.shape = [[x, y], [x + width / 2 - mouthHalf, y], [x + width / 2 - dockHalf, center.y + center.height], [x + width / 2 + dockHalf, center.y + center.height], [x + width / 2 + mouthHalf, y], [x + width, y], [x + width, y + height], [x, y + height]];
    if (kind === "suppliers") field.shape = [[x, y], [x + width, y], [x + width, y + height / 2 - mouthHalf], [center.x, center.y + center.height / 2 - dockHalf], [center.x, center.y + center.height / 2 + dockHalf], [x + width, y + height / 2 + mouthHalf], [x + width, y + height], [x, y + height]];
    if (kind === "buyers") field.shape = [[x, y], [x + width, y], [x + width, y + height], [x, y + height], [x, y + height / 2 + mouthHalf], [center.x + center.width, center.y + center.height / 2 + dockHalf], [center.x + center.width, center.y + center.height / 2 - dockHalf], [x, y + height / 2 - mouthHalf]];
  });
  return { width: center.x + center.width + INDUSTRY.seam + sideWidth + shadow + padding, height: substitutes.y + substitutes.height + shadow + padding, treatment, shadow, fields, center, contextHeading, context, contextHeight, unknown, dockLength: dockHalf * 2, minimumStraightContact: dockHalf * 2 - radius * 2 };
}

// The four external roles are categories of pressure, so a palette distribution colors each one after the accent that
// rivalry and the industry keep.
const EXTERNAL_KINDS = Object.freeze(["entrants", "suppliers", "buyers", "substitutes"]);

function MutedLines(props) {
  return <TextLines {...props} textColor={useTheme().colors.muted} />;
}

function RoleText({ field, layout: l }) {
  const { padding } = l.treatment;
  return <g data-competitive-role={field.kind}>
    <MutedLines textLines={field.heading} x={field.x + padding} y={field.headingY} />
    {!field.factors.length && <MutedLines textLines={l.unknown} x={field.x + padding} y={field.unknownY} />}
    {field.factors.map(factor => <g key={factor.id} data-factor-id={factor.id} data-factor-role={factor.kind}>
      <MutedLines textLines={factor.key} x={field.x + padding} y={factor.y} />
      <TextLines textLines={factor.title} x={field.x + padding + factor.key.width + INDUSTRY.keyGap} y={factor.y} />
    </g>)}
  </g>;
}

export function IndustryForcesBody({ layout: l, options = {} }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const colors = itemColors(EXTERNAL_KINDS.length, { ...options, accent, palette: options.palette || theme.colors.palette, offset: 1 });
  const { treatment, center, shadow } = l;
  const { padding } = treatment;
  const rivalry = l.fields.find(field => field.kind === "rivalry");
  return <g>
    {EXTERNAL_KINDS.map((kind, index) => {
      const field = l.fields.find(candidate => candidate.kind === kind);
      return <StyleShape key={kind} points={field.shape} color={colors[index]} treatment={treatment}><RoleText field={field} layout={l} /></StyleShape>;
    })}
    <StyleCard x={center.x} y={center.y} width={center.width + shadow} height={center.height + shadow} color={accent} treatment={treatment}>
      <MutedLines textLines={l.contextHeading} x={center.x + padding} y={center.y + padding} />
      <TextLines textLines={l.context} x={center.x + padding} y={center.y + padding + l.contextHeading.height + INDUSTRY.contextGap} />
      <RoleText field={rivalry} layout={l} />
    </StyleCard>
  </g>;
}
