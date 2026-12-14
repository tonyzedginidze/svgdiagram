import React from "react";
import {
  Connector, Surface, TextFitError, TextLines, TitleBlock, evenCeil, mixHex, roundCoordinate, seededRandom, styleGeometry, styleText, useTheme, wrapEyebrow,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A card under or beside the umbrella: how wide its text may run, how far one long word may widen it, its padding, its
// narrowest width, the room between two cards, and its corner radius.
const CARD = Object.freeze({ maxWidth: 98, wordCap: Infinity, paddingX: 10, paddingY: 10, minWidth: 100, gap: 12, radius: 10 });
// The canopy: how far it overhangs the outer cards, its height as a share of its half width and that height's limits,
// how deep each panel's hem curves up, the shade of every second panel, the rib tips' radius, the ferrule above the
// crown, and the padding of the plate that carries the umbrella's name.
const CANOPY = Object.freeze({ overhang: 16, rise: 0.44, minRise: 104, maxRise: 156, hem: 16, alternate: 0.14, tip: 3, ferrule: 16, plateX: 12, plateY: 6 });
// The space under the canopy: from the hem down to the cards, and from the cards down to the ground.
const UNDER = Object.freeze({ cards: 34, ground: 44 });
// The shaft and its hooked handle: the stroke widths and the hook's radius.
const SHAFT = Object.freeze({ width: 5, handleWidth: 8, hook: 13 });
// Uncovered cards: the room between the canopy's edge and their column, under their heading, and between two of them.
const OUTSIDE = Object.freeze({ gap: 30, headingGap: 8, stack: 10 });
// The rain: the cell each streak is dealt into, how far a streak wanders inside its cell, its slant and length, the room
// it falls beyond the outermost card, and its opacity.
const RAIN = Object.freeze({ cellX: 24, cellY: 30, slant: -4, length: 12, margin: 24, opacity: 0.55, seed: 5 });

export function layoutUmbrella({ name, branches, externals = [], missingLabel }, measureText, options) {
  const geometry = styleGeometry(options), text = styleText(options), pad = geometry.padding;
  const wrapCard = (item) => wrapTitleBlock({ title: item.label, description: item.description }, { maxWidth: CARD.maxWidth, wordCap: CARD.wordCap, measureText });
  const covered = branches.map(wrapCard), outside = externals.map(wrapCard);
  const cardWidth = evenCeil(Math.max(CARD.minWidth, ...[...covered, ...outside].map((block) => block.width + CARD.paddingX * 2)));
  const cardHeight = evenCeil(Math.max(...[...covered, ...outside].map((block) => block.height)) + CARD.paddingY * 2);
  const slot = cardWidth + CARD.gap, count = branches.length;
  const halfWidth = (count * slot) / 2 + CANOPY.overhang, rise = Math.min(CANOPY.maxRise, Math.max(CANOPY.minRise, halfWidth * CANOPY.rise));

  // Local frame: x from the shaft, y from the canopy's hem line, down positive. A rib leaves the crown and bends down to
  // its tip on the hem line; the outermost two ribs are the canopy's outline.
  const tips = Array.from({ length: count + 1 }, (_, index) => roundCoordinate(-halfWidth + (index * halfWidth * 2) / count));
  const rib = (x) => `Q${x} ${-rise} ${x} 0`;
  const panels = tips.slice(1).map((right, index) => {
    const left = tips[index], middle = roundCoordinate((left + right) / 2);
    return `M0 ${-rise}${rib(left)}Q${middle} ${-CANOPY.hem} ${right} 0Q${right} ${-rise} 0 ${-rise}Z`;
  });
  const surface = (x) => {
    const reach = Math.min(1, Math.abs(x) / halfWidth), t = 1 - Math.sqrt(1 - reach);
    return -rise * (1 - t * t);
  };
  const title = wrapLines(name, { style: text.title, maxWidth: halfWidth * 1.1, measureText });
  const titleY = roundCoordinate(-rise * 0.56 - title.height / 2);
  if (title.width / 2 + CANOPY.plateX > halfWidth * 0.62 || surface(title.width / 2 + CANOPY.plateX) > titleY - CANOPY.plateY - 6) throw new TextFitError("The umbrella's name does not fit on its canopy; use a shorter name");

  const cardTop = UNDER.cards, groundY = cardTop + cardHeight + UNDER.ground;
  const cards = branches.map((_, index) => ({ x: roundCoordinate(-halfWidth + CANOPY.overhang + index * slot + CARD.gap / 2), y: cardTop, block: covered[index] }));
  // Uncovered items stand in one column outside the canopy's right edge, the last level with the covered cards and the
  // others stacked above it, under their heading.
  const heading = externals.length ? wrapEyebrow(missingLabel, { maxWidth: cardWidth + 30, measureText }) : null;
  const strays = externals.map((_, index) => ({ x: roundCoordinate(halfWidth + OUTSIDE.gap), y: cardTop - (externals.length - 1 - index) * (cardHeight + OUTSIDE.stack), block: outside[index] }));
  const headings = heading ? [{ textLines: heading, x: strays[0].x, y: strays[0].y - OUTSIDE.headingGap - heading.height }] : [];

  const left = Math.min(-halfWidth, ...strays.map((stray) => stray.x)) - RAIN.margin, right = Math.max(halfWidth, ...strays.map((stray) => stray.x + cardWidth), ...headings.map((entry) => entry.x + entry.textLines.width)) + RAIN.margin;
  const top = Math.min(-rise - CANOPY.ferrule - 26, ...headings.map((entry) => entry.y - 14));
  const dry = (x, y) => Math.abs(x) < halfWidth + 3 && y > surface(x) - RAIN.length - 3;
  const sheltered = [...strays.map((stray) => ({ x: stray.x - 4, y: stray.y - 4, width: cardWidth + 8, height: cardHeight + 8 })), ...headings.map((entry) => ({ x: entry.x - 4, y: entry.y - 3, width: entry.textLines.width + 8, height: entry.textLines.height + 6 }))];
  const random = seededRandom(RAIN.seed), rain = [];
  for (let y = top; y < groundY; y += RAIN.cellY) {
    for (let x = left + 6; x < right - 6; x += RAIN.cellX) {
      const dropX = roundCoordinate(x + random() * (RAIN.cellX - 6)), dropY = roundCoordinate(y + random() * (RAIN.cellY - 8));
      if (dropY + RAIN.length > groundY - 5 || dry(dropX, dropY) || dry(dropX + RAIN.slant, dropY + RAIN.length)) continue;
      if (sheltered.some((box) => dropX > box.x && dropX < box.x + box.width && dropY + RAIN.length > box.y && dropY < box.y + box.height)) continue;
      rain.push([dropX, dropY]);
    }
  }

  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);
  const placeCard = (card) => ({
    x: roundCoordinate(card.x + dx), y: roundCoordinate(card.y + dy),
    text: { titleBlock: card.block, x: roundCoordinate(card.x + dx + cardWidth / 2), y: roundCoordinate(card.y + dy + (cardHeight - card.block.height) / 2) },
  });
  return {
    width: evenCeil(right - left + pad * 2),
    height: evenCeil(groundY - top + pad * 2),
    origin: [dx, dy], cardWidth, cardHeight, rise: roundCoordinate(rise),
    panels, tips,
    title: { textLines: title, y: titleY, plate: { x: roundCoordinate(-title.width / 2 - CANOPY.plateX), y: titleY - CANOPY.plateY, width: roundCoordinate(title.width + CANOPY.plateX * 2), height: title.height + CANOPY.plateY * 2 } },
    shaftEnd: cardTop + cardHeight + UNDER.ground - SHAFT.hook - 12,
    cards: cards.map(placeCard), strays: strays.map(placeCard),
    headings: headings.map((entry) => ({ textLines: entry.textLines, x: roundCoordinate(entry.x + dx), y: roundCoordinate(entry.y + dy) })),
    rain,
    ground: { x1: roundCoordinate(left + dx + 8), x2: roundCoordinate(right + dx - 8), y: roundCoordinate(groundY + dy) },
  };
}

export function UmbrellaBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const shades = [accent, mixHex(accent, theme.colors.surface, CANOPY.alternate)];
  const pole = mixHex(theme.colors.strong, theme.colors.surface, 0.35), drop = mixHex(accent, theme.colors.surface, 0.45);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <g className="umbrella-rain" stroke={drop} strokeWidth={1.5} strokeLinecap="round" strokeOpacity={RAIN.opacity}>
        {layout.rain.map(([x, y], index) => <line key={index} x1={x} y1={y} x2={x + RAIN.slant} y2={y + RAIN.length} />)}
      </g>
      <g className="umbrella-shaft" fill="none" strokeLinecap="round">
        <line x1={0} y1={-layout.rise - CANOPY.ferrule} x2={0} y2={-layout.rise} stroke={pole} strokeWidth={SHAFT.width} />
        <line x1={0} y1={-CANOPY.hem} x2={0} y2={layout.shaftEnd} stroke={pole} strokeWidth={SHAFT.width} />
        <path d={`M0 ${layout.shaftEnd}V${layout.shaftEnd + 4}A${SHAFT.hook} ${SHAFT.hook} 0 0 1 ${-SHAFT.hook * 2} ${layout.shaftEnd + 4}`} stroke={theme.colors.strong} strokeWidth={SHAFT.handleWidth} />
      </g>
      <g className="umbrella-canopy">
        {layout.panels.map((panel, index) => <path key={index} d={panel} fill={shades[index % 2]} stroke={mixHex(accent, theme.colors.strong, 0.18)} strokeWidth={1} strokeLinejoin="round" />)}
        {layout.tips.map((x) => <circle key={x} cx={x} cy={0} r={CANOPY.tip} fill={pole} />)}
      </g>
      <Surface x={layout.title.plate.x} y={layout.title.plate.y} width={layout.title.plate.width} height={layout.title.plate.height} radius={8} fill={theme.colors.surface} border={false} lift={false} />
      <TextLines textLines={layout.title.textLines} x={0} y={layout.title.y} anchor="middle" textColor={theme.colors.strong} />
    </g>
    <Connector x1={layout.ground.x1} y1={layout.ground.y} x2={layout.ground.x2} y2={layout.ground.y} lineWidth={2} color={theme.colors.line} cap="round" />
    {layout.cards.map((card, index) => <g key={index} className="umbrella-covered">
      <Surface x={card.x} y={card.y} width={layout.cardWidth} height={layout.cardHeight} radius={CARD.radius} fill={theme.colors.surface} border={theme.colors.edge} lift="sm" />
      <TitleBlock titleBlock={card.text.titleBlock} x={card.text.x} y={card.text.y} anchor="middle" />
    </g>)}
    {layout.strays.map((card, index) => <g key={index} className="umbrella-uncovered">
      <Surface x={card.x} y={card.y} width={layout.cardWidth} height={layout.cardHeight} radius={CARD.radius} fill={theme.colors.soft} border={theme.colors.muted} dash="dashed" lift={false} />
      <TitleBlock titleBlock={card.text.titleBlock} x={card.text.x} y={card.text.y} anchor="middle" textColor={theme.colors.body} />
    </g>)}
    {layout.headings.map((entry, index) => <TextLines key={index} textLines={entry.textLines} x={entry.x} y={entry.y} textColor={theme.colors.muted} />)}
  </g>;
}
