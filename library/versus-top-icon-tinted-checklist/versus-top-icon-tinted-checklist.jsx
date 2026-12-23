import React from "react";
import {
  BADGE_SIZES, styleGeometry, styleText, StyleCard, BULLET, BULLET_GEOMETRY, Badge, Bullet, Pill, TYPE_SCALE, TextLines, evenCeil, flowRows, measureBadgeLabel, measurePill,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const TRAITS = Object.freeze({ size: "sm", gap: 6, gapAbove: 8 });
const POINTS = Object.freeze({ style: TYPE_SCALE.body, gapAbove: 16, gap: 10, indent: BULLET_GEOMETRY.check.width + BULLET.gap });
const VS = Object.freeze({ label: "VS", size: "lg" });

const vsSize = BADGE_SIZES[VS.size].badgeSize;

function measureSide(side, { maxWidth, measureText, CARD }) {
  const name = wrapLines(side.name, { style: styleText(CARD.options).title, maxWidth, wordCap: CARD.wordCap, measureText });
  const pills = side.traits.map((trait) => measurePill(trait, { size: TRAITS.size, measureText }));
  const traits = pills.length ? flowRows(pills, { maxWidth, gap: TRAITS.gap, rowHeight: pills[0].height }) : null;
  const points = side.points.map((point) => wrapLines(point, { style: styleText(CARD.options).description, maxWidth: maxWidth - POINTS.indent, wordCap: CARD.wordCap - POINTS.indent, measureText }));
  const width = Math.max(name.width, traits?.width ?? 0, ...points.map((block) => block.width + POINTS.indent));
  return { name, traits, points, width };
}

// Places one side top to bottom; every y is relative to the card's top edge.
function placeSide({ name, traits, points }, CARD) {
  const iconSize = BADGE_SIZES[CARD.icon].badgeSize;
  let cursor = CARD.padding + iconSize + CARD.iconGap;
  const nameTop = cursor;
  cursor += name.height;
  let traitsTop = null;
  if (traits) {
    cursor += TRAITS.gapAbove;
    traitsTop = cursor;
    cursor += traits.height;
  }
  cursor += POINTS.gapAbove;
  const pointTops = points.map((block, index) => {
    if (index) cursor += CARD.pointGap;
    const top = cursor;
    cursor += block.height;
    return top;
  });
  return { nameTop, traitsTop, pointTops, height: cursor + CARD.padding };
}

// Two equal cards side by side, as tall as the taller side, joined by a VS badge centered over the gap.
function cardTreatment(options) {
  const geometry = styleGeometry(options);
  return { ...geometry, minTextWidth: 240, maxTextWidth: 320, wordCap: 360 * geometry.textScale, iconGap: geometry.gap, pointGap: 8 + geometry.spacing * 2, gap: geometry.gap + 16 };
}

export function layoutVersus(sides, measureText, options, label) {
  const CARD = cardTreatment(options);
  const measured = sides.map((side) => measureSide(side, { maxWidth: CARD.maxTextWidth, measureText, CARD }));
  const textWidth = evenCeil(Math.max(CARD.minTextWidth, ...measured.map((side) => side.width)));
  const placed = measured.map((side) => placeSide(side, CARD));
  const cardWidth = textWidth + CARD.padding * 2;
  const height = Math.ceil(Math.max(...placed.map((side) => side.height)));
  return {
    width: cardWidth * 2 + CARD.gap,
    height,
    cardWidth,
    treatment: CARD,
    vs: measureBadgeLabel(label(VS.label), { size: VS.size, measureText }),
    sides: measured.map((side, index) => ({ ...side, ...placed[index], x: index * (cardWidth + CARD.gap) })),
  };
}

function SideCard({ side, item, layout, accent }) {
  const { treatment: CARD } = layout;
  const iconSize = BADGE_SIZES[CARD.icon].badgeSize;
  const center = item.x + layout.cardWidth / 2;
  const left = item.x + CARD.padding;
  return (
    <g>
      <StyleCard x={item.x} y={0} width={layout.cardWidth} height={layout.height} color={accent} treatment={CARD}>
      <Badge icon={side.icon} size={CARD.icon} x={CARD.centered ? center - iconSize / 2 : left} y={CARD.padding} radius={CARD.iconRadius} shape={CARD.iconShape} shell={CARD.shell} color={accent} />
      <TextLines textLines={item.name} x={CARD.centered ? center : left} y={item.nameTop} anchor={CARD.centered ? "middle" : "start"} />
      {item.traits ? item.traits.lines.map((line, row) => line.items.map(({ item: pill, x }, index) => (
        <Pill key={`${row}-${index}`} pill={pill} x={(CARD.centered ? center - line.width / 2 : left) + x} y={item.traitsTop + line.y} color={accent} />
      ))) : null}
      {item.points.map((block, index) => (
        <g key={index}>
          <Bullet kind="check" x={left} y={item.pointTops[index]} lineSpacing={POINTS.style.lineSpacing} color={accent} />
          <TextLines textLines={block} x={left + POINTS.indent} y={item.pointTops[index]} />
        </g>
      ))}
      </StyleCard>
    </g>
  );
}

export function VersusBody({ sides, layout, options }) {
  const { muted } = useTheme().colors;
  const accents = options.colors === "palette" ? options.palette : options.accents;
  const middle = layout.cardWidth + layout.treatment.gap / 2;
  return (
    <g>
      {sides.map((side, index) => (
        <SideCard key={index} side={side} item={layout.sides[index]} layout={layout} accent={accents[index]} />
      ))}
      <Badge label={layout.vs} size={VS.size} x={middle - vsSize / 2} y={Math.round(layout.height / 2 - vsSize / 2)} radius="full" color={muted} />
    </g>
  );
}
