import React from "react";
import {
  BADGE_SIZES, Badge, Pill, StyleCard, TextLines, TitleBlock, evenCeil, flowRows, itemColors, measurePill,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared columns grow for long words and retain room between the independent plan, feature, and price blocks.
const COLUMNS = Object.freeze({ planWidth: 200, planWordCap: 380, featureWidth: 300, priceWidth: 140, priceWordCap: 240, gap: 24 });
// Feature and recommendation pills retain a compact gap independent of text line height.
const PILLS = Object.freeze({ gap: 6 });

function measurePrice(plan, measureText, style) {
  if (plan.price === undefined) return null;
  const price = wrapLines(plan.price, { style: style.title, maxWidth: COLUMNS.priceWidth, wordCap: COLUMNS.priceWordCap, measureText });
  const period = plan.period === undefined ? null : wrapLines(plan.period, { style: style.description, maxWidth: COLUMNS.priceWidth, wordCap: COLUMNS.priceWordCap, measureText });
  return { price, period, width: Math.max(price.width, period?.width ?? 0), height: price.height + (period ? style.gap + period.height : 0), gap: style.gap };
}

export function layoutPlanRows({ plans, highlight }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = plans.map((plan, index) => {
    const name = wrapTitleBlock({ title: plan.name, description: plan.audience }, { maxWidth: COLUMNS.planWidth, wordCap: COLUMNS.planWordCap * treatment.textScale, measureText, style });
    const pills = plan.features.map((feature) => measurePill(feature, { measureText }));
    const features = flowRows(pills, { maxWidth: Math.max(COLUMNS.featureWidth, ...pills.map((pill) => pill.width)), gap: PILLS.gap, rowHeight: Math.max(...pills.map((pill) => pill.height)) });
    const label = highlight?.plan === index ? measurePill(highlight.label, { measureText }) : null;
    return { name, features, label, price: measurePrice(plan, measureText, style), nameHeight: name.height + (label ? PILLS.gap + label.height : 0) };
  });
  const nameWidth = evenCeil(Math.max(...measured.map((row) => Math.max(row.name.width, row.label?.width ?? 0))));
  const featureWidth = evenCeil(Math.max(...measured.map((row) => row.features.width)));
  const priceWidth = evenCeil(Math.max(0, ...measured.map((row) => row.price?.width ?? 0)));
  const columnGap = COLUMNS.gap + treatment.spacing * 4;
  const nameX = treatment.padding + iconSize + treatment.gap;
  const featureX = nameX + nameWidth + columnGap;
  const priceRight = featureX + featureWidth + (priceWidth ? columnGap + priceWidth : 0);
  const rowHeight = evenCeil(Math.max(iconSize, ...measured.map((row) => Math.max(row.nameHeight, row.features.height, row.price?.height ?? 0))) + treatment.padding * 2);
  return {
    width: priceRight + treatment.padding, height: rowHeight * plans.length + treatment.gap * (plans.length - 1), rowHeight,
    nameX, nameWidth, featureX, featureWidth, priceRight, treatment,
    rows: measured.map((row, index) => ({ ...row, top: index * (rowHeight + treatment.gap), center: index * (rowHeight + treatment.gap) + rowHeight / 2 })),
  };
}

function PriceBlock({ price, right, center }) {
  const top = roundCoordinate(center - price.height / 2);
  return <g>
    <TextLines textLines={price.price} x={right} y={top} anchor="end" />
    {price.period && <TextLines textLines={price.period} x={right} y={top + price.price.height + price.gap} anchor="end" />}
  </g>;
}

function PlanRow({ plan, row, layout, accent }) {
  const { treatment, nameX, nameWidth } = layout;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const nameTop = roundCoordinate(row.center - row.nameHeight / 2);
  const featureTop = roundCoordinate(row.center - row.features.height / 2);
  const nameCenter = nameX + nameWidth / 2;
  return <StyleCard x={0} y={row.top} width={layout.width} height={layout.rowHeight} color={accent} treatment={treatment}>
    <Badge icon={plan.icon} size={treatment.icon} x={treatment.padding} y={row.center - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TitleBlock titleBlock={row.name} x={treatment.centered ? nameCenter : nameX} y={nameTop} anchor={treatment.centered ? "middle" : "start"} />
    {row.label && <Pill pill={row.label} x={treatment.centered ? nameCenter - row.label.width / 2 : nameX} y={nameTop + row.name.height + PILLS.gap} color={accent} />}
    {row.features.lines.flatMap((line, lineIndex) => line.items.map(({ item: pill, x }, index) =>
      <Pill key={`${lineIndex}-${index}`} pill={pill} x={roundCoordinate(layout.featureX + (treatment.centered ? (layout.featureWidth - line.width) / 2 : 0) + x)} y={featureTop + line.y} color={accent} />
    ))}
    {row.price && <PriceBlock price={row.price} right={layout.priceRight} center={row.center} />}
  </StyleCard>;
}

export function PlanRowsBody({ plans, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(plans.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>{plans.map((plan, index) => <PlanRow key={index} plan={plan} row={layout.rows[index]} layout={layout} accent={accents[index]} />)}</g>;
}
