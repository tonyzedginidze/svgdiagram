import React from "react";
import {
  englishLabels,
  BULLET, BULLET_GEOMETRY, Bullet, Connector, Marker, Pill, StyleCard, Surface, TYPE_SCALE, TextLines,
  cardShadowReach, evenCeil, itemColors, markerExtent, measureLines, measurePill, placePointLabels, rampColors,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// An arch rising at rise's width and falling at fall's, peaking at 1 where u is at.
const arch = (u, at, rise, fall) => Math.exp(-(((u - at) / (u < at ? rise : fall)) ** 2));

// The three fixed horizons of growth over schematic time u and value v, both 0 to 1: the core business peaks early and
// declines, the emerging business rises later and holds, and the future option rises last. Each curve starts at from.
export const HORIZONS = Object.freeze([
  Object.freeze({ name: "Horizon 1", from: 0, value: (u) => 0.2 + 0.42 * arch(u, 0.18, 0.42, 0.42) }),
  Object.freeze({ name: "Horizon 2", from: 0.1, value: (u) => 0.72 * arch(u, 0.62, 0.24, 0.45) }),
  Object.freeze({ name: "Horizon 3", from: 0.4, value: (u) => 0.93 / (1 + Math.exp(-(u - 0.78) / 0.07)) }),
]);

// The plot: its height, curve samples, the curve stroke, how far the axis arrows overshoot, and the gap below the
// value caption.
const PLOT = Object.freeze({ height: 260, samples: 160, stroke: 3, overshoot: 8, captionGap: 8 });
// Horizon labels on the curves: the marker, the clearance a label keeps, and how far it may move out on a leader.
const LABEL = Object.freeze({ marker: "md", gap: 8, leader: 18 });
// Where a horizon's marker sits: as near its column's middle as possible, at most drift of the card's width away, in
// steps, keeping clearance marker reaches from every other curve so it never sits on a crossing.
const MARKER = Object.freeze({ drift: 0.3, step: 4, clearance: 3 });
// Horizon cards under the plot: content width range, the long-word cap, and spacing between their parts.
const CARD = Object.freeze({ minContent: 196, maxContent: 248, wordCap: 300, top: 18, swatch: 18, swatchGap: 8, line: 6 });
// Initiatives inside a card: their text indent past the bullet and the gap between them.
const POINT = Object.freeze({ indent: BULLET_GEOMETRY.dot.width + BULLET.gap, gap: 6 });

function curveSegments(points) {
  return points.slice(1).map((point, index) => ({ first: [points[index].x, points[index].y], last: [point.x, point.y] }));
}

export function layoutThreeHorizons({ horizons }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const shadow = cardShadowReach(options);
  const pad = treatment.padding;
  const wordCap = CARD.wordCap * treatment.textScale;
  const names = HORIZONS.map((horizon, index) => horizons[index].name ?? localize(horizon.name));

  const cards = horizons.map((horizon, index) => {
    const eyebrow = wrapEyebrow(names[index], { maxWidth: CARD.maxContent - CARD.swatch - CARD.swatchGap, measureText });
    const description = wrapLines(horizon.description, { style: style.title, maxWidth: CARD.maxContent, wordCap, measureText });
    const points = horizon.points.map((point) => wrapLines(point, { style: style.description, maxWidth: CARD.maxContent - POINT.indent, wordCap: wordCap - POINT.indent, measureText }));
    const width = Math.max(CARD.swatch + CARD.swatchGap + eyebrow.width, description.width, ...points.map((block) => POINT.indent + block.width));
    return { eyebrow, description, points, width };
  });
  const contentWidth = evenCeil(Math.max(CARD.minContent, ...cards.map((card) => card.width)));
  const cardWidth = contentWidth + pad * 2 + shadow;
  const plotLeft = pad;
  const plotWidth = cardWidth * 3 + treatment.gap * 2;
  const plotRight = plotLeft + plotWidth;
  const width = plotRight + pad;

  const valueLabel = wrapEyebrow(localize("Value"), { maxWidth: 200, measureText });
  const timeLabel = wrapEyebrow(localize("Time"), { maxWidth: 200, measureText });
  const plotTop = pad + valueLabel.height + PLOT.captionGap + PLOT.overshoot;
  const plotBottom = plotTop + PLOT.height;
  const xAt = (u) => roundCoordinate(plotLeft + u * plotWidth);
  const yAt = (v) => roundCoordinate(plotBottom - v * PLOT.height);

  const curves = HORIZONS.map((horizon) => {
    const steps = Math.round((1 - horizon.from) * PLOT.samples);
    return Array.from({ length: steps + 1 }, (_, step) => {
      const u = horizon.from + ((1 - horizon.from) * step) / steps;
      return { x: xAt(u), y: yAt(horizon.value(u)) };
    });
  });

  // Each horizon's marker sits on its curve above the middle of its card, tying the curve to the initiatives below.
  const columnX = (index) => plotLeft + index * (cardWidth + treatment.gap);
  const reach = markerExtent(LABEL.marker);
  const valueAt = (horizon, x) => {
    const u = (x - plotLeft) / plotWidth;
    return u < horizon.from ? null : yAt(horizon.value(u));
  };
  const markers = HORIZONS.map((horizon, index) => {
    const center = columnX(index) + cardWidth / 2;
    const clear = (x) => HORIZONS.every((other, otherIndex) => {
      const y = valueAt(other, x);
      return otherIndex === index || y === null || Math.abs(y - valueAt(horizon, x)) >= reach * MARKER.clearance;
    });
    const offsets = Array.from({ length: Math.floor((cardWidth * MARKER.drift) / MARKER.step) + 1 }, (_, step) => step * MARKER.step).flatMap((offset) => (offset ? [-offset, offset] : [0]));
    const offset = offsets.find((candidate) => clear(center + candidate));
    if (offset === undefined) throw new Error(`${localize(horizon.name)} has no marker position clear of the other curves within its column`);
    const x = roundCoordinate(center + offset);
    const pill = measurePill(names[index], { measureText });
    return { key: names[index], index, x, y: valueAt(horizon, x), pill, text: pill };
  });
  const timeBox = { x: plotRight - timeLabel.width, y: plotBottom + PLOT.captionGap, width: timeLabel.width, height: timeLabel.height };
  const placed = placePointLabels(markers, {
    bounds: { x: plotLeft + PLOT.stroke, y: plotTop, width: plotWidth - PLOT.stroke, height: PLOT.height - PLOT.stroke },
    reach,
    gap: LABEL.gap,
    obstacles: curves.flatMap(curveSegments),
    round: true,
    leader: LABEL.leader,
  });

  const cardTop = timeBox.y + timeBox.height + CARD.top;
  const descriptionTop = pad + Math.max(...cards.map((card) => card.eyebrow.height)) + CARD.line;
  const pointsTop = descriptionTop + Math.max(...cards.map((card) => card.description.height)) + treatment.gap;
  const placedCards = cards.map((card, index) => {
    let bottom = pointsTop;
    const points = card.points.map((block, pointIndex) => {
      if (pointIndex) bottom += POINT.gap + treatment.spacing * 2;
      const y = bottom;
      bottom += block.height;
      return { block, y };
    });
    return { ...card, x: columnX(index), points, bottom };
  });
  const cardHeight = evenCeil(Math.max(...placedCards.map((card) => card.bottom)) + pad + shadow);
  const note = measureLines([localize("Schematic curves")], { style: TYPE_SCALE.small, measureText });
  return {
    width, height: cardTop + cardHeight + pad, treatment, contentWidth, cardWidth, cardTop, cardHeight, descriptionTop,
    plotLeft, plotRight, plotTop, plotBottom, valueLabel, timeLabel, timeBox, note, curves, markers: placed, cards: placedCards, reach,
  };
}

function HorizonContent({ card, layout, color }) {
  const { treatment, cardTop } = layout;
  const left = card.x + treatment.padding;
  const eyebrowMiddle = cardTop + treatment.padding + card.eyebrow.height / 2;
  return <g>
    <Connector x1={left} y1={eyebrowMiddle} x2={left + CARD.swatch} y2={eyebrowMiddle} color={color} lineWidth={PLOT.stroke} head={false} />
    <TextLines textLines={card.eyebrow} x={left + CARD.swatch + CARD.swatchGap} y={cardTop + treatment.padding} textColor={useTheme().colors.muted} />
    <TextLines textLines={card.description} x={left} y={cardTop + layout.descriptionTop} />
    {card.points.map(({ block, y }, index) => <g key={index}>
      <Bullet kind="dot" x={left} y={cardTop + y} lineSpacing={block.style.lineSpacing} color={color} />
      <TextLines textLines={block} x={left + POINT.indent} y={cardTop + y} />
    </g>)}
  </g>;
}

function HorizonCard({ card, layout, color }) {
  return <StyleCard x={card.x} y={layout.cardTop} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={layout.treatment}>
    <HorizonContent card={card} layout={layout} color={color} />
  </StyleCard>;
}

export function ThreeHorizonsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(HORIZONS.length, { colors: "palette", accent, palette: options.palette || theme.colors.palette })
    : rampColors(accent, HORIZONS.length, { faintest: 0.55, theme }).reverse();
  const { plotLeft, plotRight, plotTop, plotBottom, treatment } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <Surface x={plotLeft} y={plotTop} width={plotRight - plotLeft} height={plotBottom - plotTop} radius={0} finish="flat" />
    {layout.curves.map((points, index) => {
      const line = points.map((point, step) => `${step ? "L" : "M"}${point.x} ${point.y}`).join("");
      return <g key={index} data-horizon={HORIZONS[index].name}>
        <path d={`${line}L${points.at(-1).x} ${plotBottom}L${points[0].x} ${plotBottom}Z`} fill={colors[index]} fillOpacity={0.12} />
        <path d={line} fill="none" stroke={colors[index]} strokeWidth={PLOT.stroke} strokeLinecap="round" strokeLinejoin="round" />
      </g>;
    })}
    <Connector x1={plotLeft} y1={plotBottom} x2={plotLeft} y2={plotTop - PLOT.overshoot} head />
    <Connector x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} head />
    <TextLines textLines={layout.valueLabel} x={plotLeft} y={treatment.padding} textColor={theme.colors.muted} />
    <TextLines textLines={layout.timeLabel} x={layout.timeBox.x} y={layout.timeBox.y} textColor={theme.colors.muted} />
    <TextLines textLines={layout.note} x={plotLeft} y={layout.timeBox.y} textColor={theme.colors.muted} />
    {layout.markers.map((marker) => <g key={marker.index}>
      {marker.leader && <Connector x1={roundCoordinate(marker.leader.first[0])} y1={roundCoordinate(marker.leader.first[1])} x2={roundCoordinate(marker.leader.last[0])} y2={roundCoordinate(marker.leader.last[1])} color={colors[marker.index]} head={false} />}
      <Marker x={marker.x} y={marker.y} size={LABEL.marker} color={colors[marker.index]} />
      <Pill variant="solid" pill={marker.pill} x={roundCoordinate(marker.label.x)} y={roundCoordinate(marker.label.y)} color={colors[marker.index]} />
    </g>)}
    {layout.cards.map((card, index) => <HorizonCard key={index} card={card} layout={layout} color={colors[index]} />)}
  </g>;
}
