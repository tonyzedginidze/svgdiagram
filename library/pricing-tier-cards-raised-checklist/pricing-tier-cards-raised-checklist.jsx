import React from "react";
import {
  BULLET, BULLET_GEOMETRY, Bullet, Divider, Pill, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE,
  evenCeil, itemColors, measureLines, measurePill, stackOffsets, styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CARD = Object.freeze({ minInner: 168, maxInner: 212, wordCap: 340, overhang: 14 });
const INDENT = BULLET_GEOMETRY.check.width + BULLET.gap;
const PRICE_STYLE = styleText({ typography: "poster" }).title;

export function layoutTierCards({ tiers, highlight }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const measured = tiers.map((tier) => ({
    header: wrapTitleBlock({ title: tier.name, description: tier.description }, { maxWidth: CARD.maxInner, wordCap: CARD.wordCap * treatment.textScale, measureText, style }),
    price: tier.price ? measureLines([tier.price], { style: PRICE_STYLE, measureText }) : null,
    period: tier.period ? wrapLines(tier.period, { style: TYPE_SCALE.small, maxWidth: CARD.maxInner, wordCap: CARD.wordCap, measureText }) : null,
    features: tier.features.map((feature) => wrapLines(feature, { style: style.description, maxWidth: CARD.maxInner - INDENT, wordCap: CARD.wordCap - INDENT, measureText })),
    cta: tier.cta ? wrapLines(tier.cta, { style: TYPE_SCALE.bodyStrong, maxWidth: CARD.maxInner - padding * 2, wordCap: CARD.wordCap - padding * 2, measureText }) : null,
  }));
  const pill = highlight ? measurePill(highlight.label, { measureText }) : null;
  const innerWidth = evenCeil(Math.max(CARD.minInner, pill?.width ?? 0, ...measured.flatMap((tier) => [tier.header.width, tier.price?.width ?? 0, tier.period?.width ?? 0, ...tier.features.map((feature) => feature.width + INDENT), tier.cta ? tier.cta.width + padding * 2 : 0])));
  const headerHeight = Math.max(...measured.map((tier) => tier.header.height));
  const priceHeight = Math.max(...measured.map((tier) => (tier.price?.height ?? 0) + (tier.period ? style.gap + tier.period.height : 0)));
  const pointGap = 8 + treatment.spacing * 2;
  const pointHeight = Math.max(...measured.flatMap((tier) => tier.features.map((feature) => feature.height)));
  const featureHeight = Math.max(...tiers.map((tier) => tier.features.length)) * (pointHeight + pointGap) - pointGap;
  const ctaHeight = Math.max(0, ...measured.map((tier) => tier.cta ? tier.cta.height + padding : 0));
  const top = pill ? pill.height / 2 + CARD.overhang : 0;
  const headerTop = top + padding;
  const priceTop = headerTop + headerHeight + gap;
  const ruleY = priceTop + (priceHeight ? priceHeight + gap : 0);
  const featureTop = ruleY + gap;
  const ctaTop = featureTop + featureHeight + gap;
  const bottom = (ctaHeight ? ctaTop + ctaHeight : featureTop + featureHeight) + padding;
  const cardWidth = innerWidth + padding * 2;
  return { treatment, style, width: tiers.length * cardWidth + (tiers.length - 1) * gap,
    height: bottom + (highlight ? CARD.overhang : 0), top, bottom, cardWidth, innerWidth,
    cardX: stackOffsets(tiers.map(() => cardWidth), gap), headerTop, priceTop, ruleY, featureTop, ctaTop, ctaHeight, pointHeight, pointGap, pill, tiers: measured };
}

function CardContents({ laid, x, layout, color, highlighted }) {
  const { colors } = useTheme();
  const { centered } = layout.treatment;
  const anchor = centered ? "middle" : "start";
  const textX = centered ? x + layout.innerWidth / 2 : x;
  return <g>
    <TitleBlock titleBlock={laid.header} x={textX} y={layout.headerTop} anchor={anchor} />
    {laid.price && <TextLines textLines={laid.price} x={textX} y={layout.priceTop} anchor={anchor} textColor={colors.strong} />}
    {laid.period && <TextLines textLines={laid.period} x={textX} y={layout.priceTop + laid.price.height + layout.style.gap} anchor={anchor} textColor={colors.muted} />}
    <Divider x={x} y={layout.ruleY} length={layout.innerWidth} />
    {laid.features.map((feature, index) => {
      const y = layout.featureTop + index * (layout.pointHeight + layout.pointGap);
      return <g key={index}>
        <Bullet kind="check" x={x} y={y} lineSpacing={feature.style.lineSpacing} color={colors.body} />
        <TextLines textLines={feature} x={x + INDENT} y={y} />
      </g>;
    })}
    {laid.cta && <g>
      <Surface x={x} y={layout.ctaTop} width={layout.innerWidth} height={layout.ctaHeight} fill={highlighted ? color : colors.surface} border={highlighted ? colors.line : colors.edge} />
      <TextLines textLines={laid.cta} x={x + layout.innerWidth / 2} y={layout.ctaTop + (layout.ctaHeight - laid.cta.height) / 2} anchor="middle" textColor={textOn(highlighted ? color : colors.surface)} />
    </g>}
  </g>;
}

export function TierCardsBody({ highlight, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.tiers.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  return <g>{layout.tiers.map((laid, index) => {
    const highlighted = highlight?.tier === index;
    const x = layout.cardX[index];
    const top = layout.top - (highlighted ? CARD.overhang : 0);
    const treatment = highlighted && options.cardFill === "neutral" ? { ...layout.treatment, options: { ...options, cardFill: "tinted" } } : layout.treatment;
    return <g key={index}>
      <StyleCard x={x} y={top} width={layout.cardWidth} height={layout.bottom + (highlighted ? CARD.overhang : 0) - top} treatment={treatment} color={colors[index]}>
        <CardContents laid={laid} x={x + layout.treatment.padding} layout={layout} color={colors[index]} highlighted={highlighted} />
      </StyleCard>
      {highlighted && <Pill pill={layout.pill} x={x + (layout.cardWidth - layout.pill.width) / 2} y={top - layout.pill.height / 2} variant="solid" color={colors[index]} />}
    </g>;
  })}</g>;
}
