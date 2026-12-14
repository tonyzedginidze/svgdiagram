import React from "react";
import {
  Divider, Icon, LegendItem, Pill, StyleCard, Surface, TYPE_SCALE, TextFitError, TextLines, cardShadowReach, evenCeil, measureLegendItem, measurePill,
  rampColors, styleGeometry, styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A capability tile: its name wraps to textWidth (widened to wordCap for one long word), inset padX and padY, at least
// minHeight tall, gap between neighboring tiles; a flagged tile's mark is flagSize square, flagGap from the name.
const TILE = Object.freeze({ textWidth: 112, wordCap: 150, padX: 10, padY: 8, minHeight: 40, gap: 6, radius: 6, flagSize: 12, flagGap: 4 });
// A domain header: the most lines its name may wrap to, the gap before its count pill, and the rule ruleGap below it.
const HEADER = Object.freeze({ maxLines: 2, gap: 8, ruleGap: 10, widenStep: 8 });
// The tile-row search: a body shaped like a slide, width over height near aspect, with width past maxWidth penalized.
const PACK = Object.freeze({ aspect: 1.7, aspectWeight: 0.5, maxWidth: 1000, overWidthPenalty: 4 });
// The grade ramp's palest step, mixed this far from the accent toward the card surface; the highest grade is the accent.
const RAMP = Object.freeze({ faintest: 0.82 });
// The key under the panels: the gap between its entries and below the panels, and the widest a grade name wraps to.
const KEY = Object.freeze({ gap: 18, top: 14, maxLabel: 160 });

const NAME_STYLE = TYPE_SCALE.smallStrong;
const FLAG_ICON = "tabler:star-filled";

function tryWrap(text, style, maxWidth, measureText) {
  try {
    return wrapLines(text, { style, maxWidth, measureText });
  } catch (error) {
    if (error instanceof TextFitError || error instanceof RangeError) return undefined;
    throw error;
  }
}

// The domain name wrapped beside its count pill in the narrowest header at least innerWidth wide.
function fitHeader(name, pill, innerWidth, titleStyle, measureText) {
  const oneLine = measureText(name, titleStyle) + HEADER.gap + pill.width;
  for (let width = innerWidth; width <= Math.max(innerWidth, oneLine); width += HEADER.widenStep) {
    const block = tryWrap(name, titleStyle, width - HEADER.gap - pill.width, measureText);
    if (block && block.lines.length <= HEADER.maxLines) return { block, width };
  }
  return { block: wrapLines(name, { style: titleStyle, maxWidth: Math.ceil(oneLine - HEADER.gap - pill.width), measureText }), width: evenCeil(oneLine) };
}

// Panels for tileRows rows of tiles: each domain takes the columns its capabilities need, its header widening it when
// its name needs more room than its tiles.
function panelsFor(domains, tileRows, metrics) {
  const { pitchX, tileWidth, padding, titleStyle, measureText } = metrics;
  return domains.map((domain) => {
    const columns = Math.ceil(domain.entries.length / tileRows);
    const gridWidth = columns * pitchX - TILE.gap;
    const header = fitHeader(domain.name, domain.pill, gridWidth, titleStyle, measureText);
    return { domain, columns, gridWidth, header, width: header.width + padding * 2 + metrics.shadow, tileWidth };
  });
}

function chooseTileRows(domains, metrics) {
  const largest = Math.max(...domains.map((domain) => domain.entries.length));
  const total = domains.reduce((sum, domain) => sum + domain.entries.length, 0);
  let best;
  for (let tileRows = 1; tileRows <= largest; tileRows++) {
    const panels = panelsFor(domains, tileRows, metrics);
    const width = panels.reduce((sum, panel) => sum + panel.width, 0) + metrics.panelGap * (panels.length - 1);
    const headerHeight = Math.max(...panels.map((panel) => panel.header.block.height));
    const height = headerHeight + HEADER.ruleGap * 2 + tileRows * metrics.pitchY + metrics.padding * 2;
    const empty = panels.reduce((sum, panel) => sum + panel.columns * tileRows - panel.domain.entries.length, 0);
    const score = empty / (empty + total) + PACK.aspectWeight * Math.abs(Math.log(width / height / PACK.aspect)) + (width > PACK.maxWidth ? PACK.overWidthPenalty : 0);
    if (!best || score < best.score) best = { score, tileRows, panels, headerHeight };
  }
  return best;
}

export function layoutCapabilityMap({ levelLabel, levelNames, domains, flagLabel }, measureText, options) {
  const geometry = styleGeometry(options);
  const { padding, gap } = geometry;
  const titleStyle = styleText(options).title;
  const flagRoom = domains.some((domain) => domain.entries.some((entry) => entry.flagged)) ? TILE.flagSize + TILE.flagGap : 0;
  const names = new Map(domains.flatMap((domain) => domain.entries.map((entry) => [entry, wrapLines(entry.name, { style: NAME_STYLE, maxWidth: TILE.textWidth, wordCap: TILE.wordCap, measureText })])));
  const textWidth = Math.max(...[...names.values()].map((block) => block.width));
  const tileWidth = evenCeil(TILE.padX * 2 + textWidth + flagRoom);
  const tileHeight = evenCeil(Math.max(TILE.minHeight, TILE.padY * 2 + Math.max(...[...names.values()].map((block) => block.height))));
  const shadow = cardShadowReach(options);
  const metrics = {
    pitchX: tileWidth + TILE.gap, pitchY: tileHeight + TILE.gap, tileWidth, padding, panelGap: gap, shadow, titleStyle, measureText,
  };
  const sized = domains.map((domain) => ({ ...domain, pill: measurePill(String(domain.entries.length), { size: "sm", measureText }) }));
  const { tileRows, panels, headerHeight } = chooseTileRows(sized, metrics);
  const tileTop = padding + headerHeight + HEADER.ruleGap * 2;
  const panelHeight = tileTop + tileRows * metrics.pitchY - TILE.gap + padding + shadow;

  let left = padding;
  const placed = panels.map((panel) => {
    const gridLeft = left + Math.round((panel.width - shadow - panel.gridWidth) / 2);
    const item = {
      ...panel,
      x: left,
      y: padding,
      height: panelHeight,
      ruleY: padding * 2 + headerHeight + HEADER.ruleGap,
      tiles: panel.domain.entries.map((entry, index) => ({
        entry,
        name: names.get(entry),
        x: gridLeft + Math.floor(index / tileRows) * metrics.pitchX,
        y: padding + tileTop + (index % tileRows) * metrics.pitchY,
      })),
    };
    left += panel.width + gap;
    return item;
  });
  const panelsRight = left - gap;

  const keyTop = padding + panelHeight + KEY.top;
  const caption = wrapEyebrow(levelLabel, { maxWidth: KEY.maxLabel, measureText });
  let keyX = padding + caption.width + KEY.gap;
  const keys = levelNames.map((name) => {
    const item = measureLegendItem({ label: name }, { size: "sm", maxWidth: KEY.maxLabel, measureText, style: { title: TYPE_SCALE.small, description: TYPE_SCALE.small } });
    const key = { name, item, x: keyX };
    keyX += item.width + KEY.gap;
    return key;
  });
  const flagKey = flagLabel && { label: wrapLines(flagLabel, { style: TYPE_SCALE.small, maxWidth: KEY.maxLabel, measureText }), x: keyX };
  if (flagKey) keyX += TILE.flagSize + TILE.flagGap + flagKey.label.width + KEY.gap;
  const keyHeight = Math.max(caption.height, ...keys.map((key) => key.item.height), flagKey?.label.height ?? 0);

  return {
    width: evenCeil(Math.max(panelsRight, keyX - KEY.gap) + padding), height: evenCeil(keyTop + keyHeight + padding), geometry, padding, placed, tileWidth, tileHeight, flagRoom,
    headerHeight, levelNames, caption, keys, flagKey, keyTop, keyHeight,
  };
}

function Tile({ tile, layout, fill }) {
  const ink = textOn(fill);
  const { tileWidth, tileHeight, flagRoom } = layout;
  return <g data-capability={tile.entry.name} data-level={tile.entry.level}>
    <Surface x={tile.x} y={tile.y} width={tileWidth} height={tileHeight} fill={fill} radius={TILE.radius} border={false} finish="flat" lift={false} />
    <TextLines textLines={tile.name} x={tile.x + TILE.padX} y={tile.y + (tileHeight - tile.name.height) / 2} textColor={ink} />
    {tile.entry.flagged && flagRoom > 0 && <Icon icon={FLAG_ICON} size={TILE.flagSize} x={tile.x + tileWidth - TILE.padX - TILE.flagSize} y={tile.y + TILE.padY} color={ink} />}
  </g>;
}

function Panel({ item, layout, fills, accent }) {
  const theme = useTheme();
  const { padding } = layout.geometry;
  const headerLeft = item.x + padding;
  const headerRight = item.x + item.width - cardShadowReach(layout.geometry.options) - padding;
  const middle = item.y + padding + layout.headerHeight / 2;
  return <StyleCard x={item.x} y={item.y} width={item.width} height={item.height} color={accent} treatment={layout.geometry}>
    <g data-domain={item.domain.name}>
      <TextLines textLines={item.header.block} x={headerLeft} y={middle - item.header.block.height / 2} textColor={theme.colors.strong} />
      <Pill pill={item.domain.pill} x={headerRight - item.domain.pill.width} y={middle - item.domain.pill.height / 2} variant="tint" color={accent} />
      <Divider x={headerLeft} y={item.ruleY} length={headerRight - headerLeft} />
      {item.tiles.map((tile) => <Tile key={tile.entry.name} tile={tile} layout={layout} fill={fills.get(tile.entry.level)} />)}
    </g>
  </StyleCard>;
}

export function CapabilityMapBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const ramp = rampColors(accent, layout.levelNames.length, { faintest: RAMP.faintest, theme });
  const fills = new Map(layout.levelNames.map((name, index) => [name, ramp[index]]));
  const keyMiddle = layout.keyTop + layout.keyHeight / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.placed.map((item) => <Panel key={item.domain.name} item={item} layout={layout} fills={fills} accent={accent} />)}
    <TextLines textLines={layout.caption} x={layout.padding} y={keyMiddle - layout.caption.height / 2} textColor={theme.colors.muted} />
    {layout.keys.map((key) => <LegendItem key={key.name} legendItem={key.item} x={key.x} y={keyMiddle - key.item.height / 2} color={fills.get(key.name)} swatchBorder />)}
    {layout.flagKey && <g>
      <Icon icon={FLAG_ICON} size={TILE.flagSize} x={layout.flagKey.x} y={keyMiddle - TILE.flagSize / 2} color={accent} />
      <TextLines textLines={layout.flagKey.label} x={layout.flagKey.x + TILE.flagSize + TILE.flagGap} y={keyMiddle - layout.flagKey.label.height / 2} textColor={theme.colors.body} />
    </g>}
  </g>;
}
