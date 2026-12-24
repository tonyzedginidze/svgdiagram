import React from "react";
import {
  englishLabels,
  Connector,
  Marker,
  Pill,
  StyleCard,
  Surface,
  TextLines,
  TYPE_SCALE,
  amountFormatter,
  cardShadowReach,
  decimalIntegerGrid,
  markerExtent,
  measureLines,
  measurePill,
  rampColors,
  roundCoordinate,
  spreadLabels,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The outermost circle's radius before the typography scale; inner radii follow from the square root of their amounts.
const CIRCLE = Object.freeze({ radius: 150 });
// How far the outermost fill is mixed toward the card surface; inner circles deepen toward the full accent.
const RAMP = Object.freeze({ faintest: 0.84 });
// Room a level's label needs around it before it is drawn inside its circle.
const BAND_LABEL = Object.freeze({ padX: 10, padY: 4 });
// The leader's anchor marker, set this far inside its circle's right edge so it reads as on that ring, and the room
// between a centered label and the marker beside it.
const ANCHOR = Object.freeze({ size: "sm", inset: 14, labelGap: 6 });
// The callout cards: their least width, how far one long word may widen a description beyond it, the room between the
// circle panel and the cards, the gap between a card's lines and between its pill and share.
const CARD = Object.freeze({ width: 248, wordCap: 1.4, offset: 56, lineGap: 4, shareGap: 12 });
// The amount's size against the card heading's, so the poster typography reaches TYPE_SCALE.display and the balanced
// one stays compact.
const AMOUNT = Object.freeze({ scale: TYPE_SCALE.display.size / 20 });
// A leader leaves its ring level and bends this far right of the outermost circle, so it never crosses an inner ring,
// then takes a level run into its card so it enters square to the card's edge.
const LEADER = Object.freeze({ clear: 8, tail: 14 });
// Shares are rounded to tenths of a percent.
const SHARE_UNITS = 1000n;

// A level's share of the outermost amount in tenths of a percent, rounded exactly at any magnitude. A rounded share
// leads with "~"; a positive share that rounds to nothing reads "<0.1%" and an incomplete one that rounds to the whole
// reads ">99.9%", so rounding never shows a level as empty or complete when it is not.
function shareOfOuter(value, outer, localize) {
  const { values: [part, whole] } = decimalIntegerGrid([value, outer]);
  const tenths = (2n * SHARE_UNITS * part + whole) / (2n * whole);
  if (part > 0n && tenths === 0n) return localize.decimal("<0.1%");
  if (part < whole && tenths === SHARE_UNITS) return localize.decimal(">99.9%");
  const exact = (SHARE_UNITS * part) % whole === 0n;
  const percent = Number(tenths) / 10;
  return localize.decimal(`${exact ? "" : "~"}${exact ? percent : percent.toFixed(1)}%`);
}

// Consecutive levels with equal amounts draw one circle, one marker and one label, so coincident levels keep every name.
function groupLevels(layers) {
  const groups = [];
  layers.forEach((layer, index) => {
    const last = groups.at(-1);
    if (last && last.value === layer.value) last.members.push(index);
    else groups.push({ value: layer.value, members: [index] });
  });
  return groups;
}

const halfChord = (circle, y) => Math.sqrt(Math.max(0, circle.r ** 2 - (y - circle.cy) ** 2));

// Whether a label centered on cx at y stays inside its circle, above the next circle's top, and clear of the marker.
function labelFits(label, circle, { y, top, bottom, cx, markerLeft }) {
  const upper = y - label.height / 2 - BAND_LABEL.padY;
  const lower = y + label.height / 2 + BAND_LABEL.padY;
  const halfWidth = label.width / 2 + BAND_LABEL.padX;
  return upper >= top && lower <= bottom && halfChord(circle, upper) >= halfWidth && halfChord(circle, lower) >= halfWidth && cx + halfWidth <= markerLeft;
}

// Each group's marker and label. A ring's marker sits in the middle of its crescent above the next circle, near its right
// edge; the innermost drawn circle's sits at its center beside its label; a zero amount's sits on the shared bottom point.
function placeAnchors(groups, circles, labels, { cx, base }) {
  const extent = markerExtent(ANCHOR.size);
  return groups.map((group, index) => {
    const circle = circles[index];
    if (circle.r === 0) return { x: cx, y: base, label: null };
    const inner = circles[index + 1];
    const label = labels[index];
    const top = circle.cy - circle.r;
    if (inner && inner.r > 0) {
      const bottom = inner.cy - inner.r;
      const y = (top + bottom) / 2;
      const x = cx + Math.max(0, halfChord(circle, y) - ANCHOR.inset);
      return { x, y, label: labelFits(label, circle, { y, top, bottom, cx, markerLeft: x - extent }) ? label : null };
    }
    const besideLabel = cx + label.width / 2 + ANCHOR.labelGap + extent;
    const fits = labelFits({ ...label, width: label.width + 2 * (ANCHOR.labelGap + extent * 2) }, circle, { y: circle.cy, top, bottom: circle.cy + circle.r, cx, markerLeft: Infinity });
    return { x: fits ? besideLabel : cx, y: circle.cy, label: fits ? label : null };
  });
}

export function layoutMarketSizing({ layers, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const amountStyle = { ...TYPE_SCALE.display, size: style.title.size * AMOUNT.scale, lineSpacing: style.title.lineSpacing * AMOUNT.scale };
  const format = amountFormatter(layers.map((layer) => layer.value), { prefix, suffix }, localize.language);
  const outer = layers[0].value;
  const radius = CIRCLE.radius * textScale;
  const groups = groupLevels(layers);

  const heading = wrapEyebrow(valueLabel, { maxWidth: radius * 2, measureText });
  const panel = { x: 0, y: 0, width: Math.max(radius * 2, heading.width) + padding * 2 };
  const naturalHeight = padding * 2 + heading.height + gap + radius * 2;

  const shadow = cardShadowReach(options);
  const cards = layers.map((layer, index) => {
    const pill = measurePill(layer.label, { measureText });
    const share = measureLines([shareOfOuter(layer.value, outer, localize)], { style: TYPE_SCALE.small, measureText });
    const amount = measureLines([format(layer.value)], { style: amountStyle, measureText });
    return { pill, share, amount, description: layer.description };
  });
  const textWidth = Math.max(CARD.width * textScale - padding * 2 - shadow, ...cards.map((card) => Math.max(card.pill.width + CARD.shareGap + card.share.width, card.amount.width)));
  cards.forEach((card) => {
    card.description = card.description === undefined ? null : wrapLines(card.description, { maxWidth: textWidth, wordCap: textWidth * CARD.wordCap, measureText, style: style.description });
    card.leader = padding + card.pill.height / 2;
    card.height = padding * 2 + card.pill.height + CARD.lineGap + card.amount.height + (card.description ? CARD.lineGap + card.description.height : 0) + shadow;
  });
  const cardWidth = Math.max(textWidth, ...cards.map((card) => card.description?.width ?? 0)) + padding * 2 + shadow;

  const stack = cards.reduce((sum, card) => sum + card.height, 0) + gap * (cards.length - 1);
  const height = Math.max(naturalHeight, stack);
  panel.height = height;
  const cx = panel.width / 2;
  const headingTop = padding + (height - naturalHeight) / 2;
  const base = headingTop + heading.height + gap + radius * 2;
  const circles = groups.map((group) => {
    const r = radius * Math.sqrt(group.value / outer);
    return { r, cy: base - r };
  });
  const labels = groups.map((group) => measureLines([group.members.map((index) => layers[index].label).join(" · ")], { style: style.title, measureText }));
  const anchors = placeAnchors(groups, circles, labels, { cx, base });
  const groupOf = layers.map((_, index) => groups.findIndex((group) => group.members.includes(index)));

  // Each group's cards stack as one block whose first leader row aims at the group's marker, so coincident levels keep
  // their order.
  const blocks = groups.map((group, index) => {
    const height = group.members.reduce((sum, member) => sum + cards[member].height, 0) + gap * (group.members.length - 1);
    return { center: anchors[index].y - cards[group.members[0]].leader + height / 2, height };
  });
  const cardX = panel.width + CARD.offset;
  spreadLabels(blocks, { top: 0, bottom: height, gap }).forEach((top, index) => {
    groups[index].members.reduce((y, member) => {
      Object.assign(cards[member], { x: cardX, y });
      return y + cards[member].height + gap;
    }, top);
  });

  return {
    padding,
    shadow,
    cx,
    bendX: cx + radius + LEADER.clear,
    panel,
    heading,
    headingTop,
    circles,
    groups,
    anchors,
    groupOf,
    cards,
    cardWidth: roundCoordinate(cardWidth),
    width: roundCoordinate(cardX + cardWidth),
    height: roundCoordinate(height),
  };
}

export function MarketSizingBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const ramp = rampColors(accent, Math.max(2, l.groups.length), { faintest: RAMP.faintest, theme }).slice(-l.groups.length);
  const fills = l.groupOf.map((group) => ramp[group]);
  const extent = markerExtent(ANCHOR.size);
  return (
    <g>
      <Surface x={l.panel.x} y={l.panel.y} width={roundCoordinate(l.panel.width)} height={roundCoordinate(l.panel.height)} fill={theme.colors.soft} border={false} />
      <TextLines textLines={l.heading} x={l.padding} y={roundCoordinate(l.headingTop)} textColor={theme.colors.muted} />
      {l.circles.map((circle, index) => circle.r > 0 && (
        <circle key={index} cx={roundCoordinate(l.cx)} cy={roundCoordinate(circle.cy)} r={roundCoordinate(circle.r)} fill={ramp[index]} />
      ))}
      {l.anchors.map((anchor, index) => anchor.label && (
        <TextLines key={index} textLines={anchor.label} x={roundCoordinate(l.cx)} y={roundCoordinate(anchor.y - anchor.label.height / 2)} anchor="middle" textColor={textOn(ramp[index])} />
      ))}
      {l.cards.map((card, index) => (
        <Leader key={index} anchor={l.anchors[l.groupOf[index]]} start={extent} bendX={l.bendX} endX={card.x} endY={card.y + card.leader} />
      ))}
      {l.anchors.map((anchor, index) => (
        <Marker key={index} x={roundCoordinate(anchor.x)} y={roundCoordinate(anchor.y)} size={ANCHOR.size} kind="solid" color={accent} backdrop={l.circles[index].r > 0 ? ramp[index] : theme.colors.soft} />
      ))}
      {l.cards.map((card, index) => (
        <StyleCard key={index} x={roundCoordinate(card.x)} y={roundCoordinate(card.y)} width={l.cardWidth} height={roundCoordinate(card.height)} color={fills[index]}>
          <CalloutContent card={card} layout={l} fill={fills[index]} />
        </StyleCard>
      ))}
    </g>
  );
}

// A level run from the marker's edge to just past the outermost circle, a straight run to the card's leader row, and a
// level run into the card; collinear runs draw as one line.
function Leader({ anchor, start, bendX, endX, endY }) {
  const { colors } = useTheme();
  const y = roundCoordinate(anchor.y);
  const x1 = roundCoordinate(anchor.x + start);
  const tailX = roundCoordinate(endX - LEADER.tail);
  const cardY = roundCoordinate(endY);
  const line = { lineWidth: 1, cap: "round", color: colors.muted };
  if (y === cardY) return <Connector x1={x1} y1={y} x2={roundCoordinate(endX)} y2={y} {...line} />;
  const bend = roundCoordinate(bendX);
  return (
    <g>
      <Connector x1={x1} y1={y} x2={bend} y2={y} {...line} />
      <Connector x1={bend} y1={y} x2={tailX} y2={cardY} {...line} />
      <Connector x1={tailX} y1={cardY} x2={roundCoordinate(endX)} y2={cardY} {...line} />
    </g>
  );
}

function CalloutContent({ card, layout: l, fill }) {
  const { colors } = useTheme();
  const left = roundCoordinate(card.x + l.padding);
  const top = card.y + l.padding;
  const amountTop = top + card.pill.height + CARD.lineGap;
  return (
    <g>
      <Pill pill={card.pill} x={left} y={roundCoordinate(top)} variant="solid" color={fill} />
      <TextLines textLines={card.share} x={roundCoordinate(card.x + l.cardWidth - l.shadow - l.padding)} y={roundCoordinate(top + (card.pill.height - card.share.height) / 2)} anchor="end" textColor={colors.muted} />
      <TextLines textLines={card.amount} x={left} y={roundCoordinate(amountTop)} textColor={colors.strong} />
      {card.description && <TextLines textLines={card.description} x={left} y={roundCoordinate(amountTop + card.amount.height + CARD.lineGap)} textColor={colors.muted} />}
    </g>
  );
}
