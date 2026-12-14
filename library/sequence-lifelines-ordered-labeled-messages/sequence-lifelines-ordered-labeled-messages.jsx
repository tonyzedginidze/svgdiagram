import React from "react";
import { CONNECTOR_HEAD, Connector, LABEL_GAP, StyleLink, StyleNodeCard, Surface, cardShadowReach, itemColors, labelledLink, measureNodeCards, measurePill, roundCoordinate, styleGeometry, useTheme } from "svgdiagram-ai/kit";

export const MESSAGE_KINDS = Object.freeze(["call", "reply"]);
const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
// minRun: the shaft kept either side of a label; every message needs room for its label, its two runs, and the head.
const MESSAGE = Object.freeze({ minRun: 16, replyDash: "dashed" });

// Centers of the lifelines, left to right: each at least a card apart, and far enough apart that every message fits its
// label between the two lifelines it joins, widening the narrowest gaps its span covers.
function lifelineCenters(participants, messages, pills, { bodyWidth, minGap }) {
  const column = new Map(participants.map(({ id }, index) => [id, index]));
  const gaps = Array(participants.length - 1).fill(bodyWidth + minGap);
  messages
    .map(({ from, to }, index) => ({ first: Math.min(column.get(from), column.get(to)), last: Math.max(column.get(from), column.get(to)), need: pills[index].width + 2 * (LABEL_GAP + MESSAGE.minRun) + CONNECTOR_HEAD.length }))
    .sort((a, b) => a.last - a.first - (b.last - b.first))
    .forEach(({ first, last, need }) => {
      const have = gaps.slice(first, last).reduce((sum, gap) => sum + gap, 0);
      if (have < need) for (let at = first; at < last; at += 1) gaps[at] += (need - have) / (last - first);
    });
  return gaps.reduce((centers, gap) => [...centers, centers.at(-1) + gap], [bodyWidth / 2]).map(roundCoordinate);
}

export function layoutSequence({ participants, messages }, measureText, options) {
  const treatment = styleGeometry(options), shadow = cardShadowReach(options);
  const { blocks, width: cardWidth, height: cardHeight } = measureNodeCards(participants, { measureText, options, text: NODE_TEXT });
  const bodyWidth = cardWidth - shadow;
  const pills = messages.map((message) => measurePill(message.label, { measureText }));
  const centers = lifelineCenters(participants, messages, pills, { bodyWidth, minGap: treatment.gap }).map(x => x + treatment.padding);
  const centerOf = new Map(participants.map(({ id }, index) => [id, centers[index]]));
  const rowHeight = pills[0].height + treatment.gap;
  const firstRow = treatment.padding + cardHeight - shadow + treatment.gap + rowHeight / 2;
  const links = messages.map((message, index) => {
    const y = roundCoordinate(firstRow + index * rowHeight);
    const from = centerOf.get(message.from), to = centerOf.get(message.to);
    return { kind: message.kind, ...labelledLink([[from, y], [to, y]], { x: (from + to) / 2, y }, pills[index]) };
  });
  const bottom = roundCoordinate(firstRow + (messages.length - 1) * rowHeight + rowHeight / 2 + treatment.gap);
  return { width: roundCoordinate(centers.at(-1) + bodyWidth / 2 + shadow + treatment.padding), height: bottom + treatment.padding, lifelineBottom: bottom, centers, links, blocks, cardWidth, cardHeight, bodyWidth, shadow, lifelineTop: treatment.padding + cardHeight - shadow, treatment };
}

export function SequenceBody({ participants, layout, options }) {
  const theme = useTheme(), { centers, links, blocks, cardWidth, cardHeight, bodyWidth, lifelineTop, lifelineBottom, treatment } = layout;
  const colors = itemColors(participants.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {centers.map((x, at) => <Connector key={`lifeline${at}`} x1={x} y1={lifelineTop} x2={x} y2={lifelineBottom} lineWidth={treatment.lineWidth} dash="dashed" head={false} />)}
    {links.map((link, at) => <StyleLink key={`message${at}`} routes={link.routes} label={link.label} treatment={{ ...treatment, dash: link.kind === "reply" ? MESSAGE.replyDash : undefined }} />)}
    {participants.map((participant, at) => <StyleNodeCard key={participant.id} icon={participant.icon} titleBlock={blocks.get(participant.id)} x={centers[at] - bodyWidth / 2} y={treatment.padding} width={cardWidth} height={cardHeight} color={colors[at]} treatment={treatment} />)}
  </g>;
}
