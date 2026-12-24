import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, legendColumns, measureLegendItem, measureLines, mixHex, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, sumAmounts, textOn, useTheme, valuePosition, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The cylindrical body every bottle shares: width across, height from zero to the maximum, the glass wall around it, and
// tilt, the depth of every ellipse as a share of its half-width, so the view looks slightly down onto each level.
const BODY = Object.freeze({ width: 92, height: 250, glass: 4, tilt: 0.17 });
// Above the body: the shoulder rising to the neck, the neck, the tamper ring and the ridged cap, each a half-width and height.
const NECK = Object.freeze({ half: 16, height: 18, shoulder: 54 });
const RING = Object.freeze({ half: 19, height: 6 });
const CAP = Object.freeze({ half: 21, height: 24, ridges: 13, ridgeArc: 1.3, ridgeInset: 3 });
// Glass highlights as shares of the body's half-width from its left wall, each a strip width wide at an opacity.
const HIGHLIGHTS = Object.freeze([
  { at: 0.2, width: 7, opacity: 0.5 },
  { at: 0.42, width: 2, opacity: 0.4 },
  { at: 1.62, width: 3, opacity: 0.28 },
]);
const SHADOW = Object.freeze({ spread: 6, depth: 3, drop: 2, opacity: 0.08 });
// Layer values sit inside a layer inset from its seams, or beside the bottle on a leader, nudge apart when stacked.
const LABEL = Object.freeze({ inset: 5, leader: 16, gap: 5, nudge: 3, wall: 3 });
const SCALE = Object.freeze({ ticks: 6, gap: 4, axisGap: 12 });
const TEXT = Object.freeze({ width: 150, wordCap: 330, below: 12, totalGap: 2, unitGap: 12, unitWidth: 260 });
const COLUMN = Object.freeze({ gap: 20, inset: 14 });
const LEGEND = Object.freeze({ gap: 26, width: 170, wordCap: 310, rowGap: 10 });
const LEGEND_STYLE = Object.freeze({ title: TYPE_SCALE.body, description: TYPE_SCALE.small, gap: 0 });

const RX = BODY.width / 2, RY = roundCoordinate(RX * BODY.tilt);
const GLASS_RX = RX + BODY.glass, GLASS_RY = roundCoordinate(GLASS_RX * BODY.tilt);
const CAP_RY = roundCoordinate(CAP.half * BODY.tilt), RING_RY = roundCoordinate(RING.half * BODY.tilt);

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// The front of a cylinder slice between two levels: the near half of the top ellipse, down the right wall, back along
// the near half of the bottom ellipse.
function frontBand(cx, rx, ry, top, bottom) {
  return `M${point(cx - rx, top)}A${rx} ${ry} 0 0 0 ${point(cx + rx, top)}L${point(cx + rx, bottom)}A${rx} ${ry} 0 0 1 ${point(cx - rx, bottom)}Z`;
}

const frontArc = (cx, rx, ry, y) => `M${point(cx - rx, y)}A${rx} ${ry} 0 0 0 ${point(cx + rx, y)}`;

// Cylinder sides of a cap or ring from its top level down height, with its top ellipse drawn separately.
function cylinderSide(cx, half, ry, top, height) {
  return `M${point(cx - half, top)}L${point(cx - half, top + height)}A${half} ${ry} 0 0 0 ${point(cx + half, top + height)}L${point(cx + half, top)}A${half} ${ry} 0 0 1 ${point(cx - half, top)}Z`;
}

// The glass silhouette: rounded base, straight body up to the maximum, a curved shoulder into the neck.
function glassOutline(cx, { bodyTop, glassBottom, neckTop }) {
  const left = cx - GLASS_RX, right = cx + GLASS_RX, shoulder = bodyTop - NECK.shoulder;
  return `M${point(left, glassBottom)}A${GLASS_RX} ${GLASS_RY} 0 0 0 ${point(right, glassBottom)}L${point(right, bodyTop)}`
    + `C${point(right, bodyTop - NECK.shoulder * 0.55)} ${point(cx + NECK.half, bodyTop - NECK.shoulder * 0.5)} ${point(cx + NECK.half, shoulder)}`
    + `L${point(cx + NECK.half, neckTop)}L${point(cx - NECK.half, neckTop)}L${point(cx - NECK.half, shoulder)}`
    + `C${point(cx - NECK.half, bodyTop - NECK.shoulder * 0.5)} ${point(left, bodyTop - NECK.shoulder * 0.55)} ${point(left, bodyTop)}Z`;
}

// Ridges spaced evenly around the cap's circumference, so they crowd toward its edges as on a real cylinder.
function capRidges(cx, capTop) {
  return Array.from({ length: CAP.ridges }, (_, index) => {
    const angle = -CAP.ridgeArc / 2 + (CAP.ridgeArc * index) / (CAP.ridges - 1);
    const x = cx + CAP.half * Math.sin(angle), dip = CAP_RY * Math.cos(angle);
    return { x: roundCoordinate(x), y1: roundCoordinate(capTop + dip + CAP.ridgeInset), y2: roundCoordinate(capTop + CAP.height + dip - CAP.ridgeInset) };
  });
}

// Scale lines at round values below the maximum, dropping one too close to the maximum's own line.
function scaleValues(maximum, spacing) {
  const round = valueScale([0, maximum], { ticks: SCALE.ticks }).ticks.filter((value) => value < maximum);
  return [...round.filter((value) => (1 - valuePosition(value, 0, maximum)) * BODY.height >= spacing), maximum];
}

// Values that cannot sit inside their layer go beside the bottle, pushed up from the bottom so none overlap.
function placeOutside(labels) {
  let ceiling = Infinity;
  return labels.map((label) => {
    const center = Math.min(label.level, ceiling);
    ceiling = center - label.text.height - LABEL.nudge;
    return { ...label, center: roundCoordinate(center) };
  });
}

export function layoutBottleFills({ unit, maximum, categories, series }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const totals = categories.map((_, index) => sumAmounts(series.map((entry) => entry.values[index])));
  const small = (text) => measureLines([text], { style: TYPE_SCALE.small, measureText });
  const unitText = wrapLines(unit, { style: TYPE_SCALE.smallStrong, maxWidth: TEXT.unitWidth, wordCap: TEXT.unitWidth, measureText });
  const lineHeight = small("0").height;
  const ticks = scaleValues(maximum, lineHeight + SCALE.gap);
  const format = amountFormatter([...ticks, ...totals, ...series.flatMap((entry) => entry.values)], undefined, localize.language);

  const capTop = padding + unitText.height + TEXT.unitGap + CAP_RY;
  const ringTop = capTop + CAP.height, neckTop = ringTop + RING.height;
  const bodyTop = neckTop + NECK.height + NECK.shoulder, baseY = bodyTop + BODY.height;
  const glassBottom = baseY + BODY.glass, shadowY = glassBottom + SHADOW.drop;
  const labelTop = shadowY + GLASS_RY + SHADOW.depth + TEXT.below;
  const levelOf = (value) => baseY - valuePosition(value, 0, maximum) * BODY.height;

  const tickTexts = ticks.map((value) => ({ value, text: small(format(value)), y: roundCoordinate(levelOf(value)) }));
  const axisRight = padding + Math.max(...tickTexts.map((tick) => tick.text.width));
  const gridStart = axisRight + SCALE.axisGap;

  const bottles = categories.map((category, index) => {
    const amounts = series.map((entry) => entry.values[index]);
    const layers = amounts.map((amount, seriesIndex) => {
      const start = seriesIndex === 0 ? 0 : sumAmounts(amounts.slice(0, seriesIndex)), end = sumAmounts(amounts.slice(0, seriesIndex + 1));
      const bottom = levelOf(start), top = levelOf(end), text = measureLines([format(amount)], { style: TYPE_SCALE.smallStrong, measureText });
      const inside = bottom - top >= text.height + LABEL.inset * 2 && text.width <= BODY.width - LABEL.inset * 2;
      return { seriesIndex, amount, top: roundCoordinate(top), bottom: roundCoordinate(bottom), seam: start > 0 && amount > 0, text, inside };
    });
    const filled = layers.filter((layer) => layer.amount > 0);
    const outside = placeOutside(layers.filter((layer) => !layer.inside).map((layer) => ({ ...layer, level: (layer.top + layer.bottom) / 2 })));
    const name = wrapLines(category, { style: style.title, maxWidth: TEXT.width, wordCap: TEXT.wordCap, measureText });
    return { index, layers, outside, surface: filled.at(-1) ?? null, name, total: small(localize("Total {0}", [format(totals[index])])) };
  });

  const outsideWidth = Math.max(0, ...bottles.flatMap((bottle) => bottle.outside.map((label) => LABEL.wall + LABEL.leader + LABEL.gap + label.text.width)));
  const column = Math.max(GLASS_RX * 2 + outsideWidth * 2, ...bottles.map((bottle) => Math.max(bottle.name.width, bottle.total.width)));
  bottles.forEach((bottle) => {
    bottle.cx = roundCoordinate(gridStart + COLUMN.inset + bottle.index * (column + COLUMN.gap) + column / 2);
    bottle.outline = glassOutline(bottle.cx, { bodyTop, glassBottom, neckTop });
    bottle.layers.forEach((layer) => {
      layer.band = layer.amount > 0 ? frontBand(bottle.cx, RX, RY, layer.top, layer.bottom) : null;
      layer.seamPath = layer.seam ? frontArc(bottle.cx, RX, RY, layer.bottom) : null;
    });
    bottle.ridges = capRidges(bottle.cx, capTop);
    bottle.cap = cylinderSide(bottle.cx, CAP.half, CAP_RY, capTop, CAP.height);
    bottle.ring = cylinderSide(bottle.cx, RING.half, RING_RY, ringTop, RING.height);
  });
  const gridEnd = gridStart + COLUMN.inset * 2 + categories.length * column + (categories.length - 1) * COLUMN.gap;

  const legendItems = series.map((entry) => measureLegendItem({ label: entry.name }, { size: "sm", maxWidth: LEGEND.width, wordCap: LEGEND.wordCap, measureText, style: LEGEND_STYLE })).reverse();
  const legendHeight = legendItems.reduce((sum, item) => sum + item.height, 0) + (legendItems.length - 1) * LEGEND.rowGap;
  const legendX = gridEnd + LEGEND.gap;
  let legendY = roundCoordinate(bodyTop + BODY.height / 2 - legendHeight / 2);
  const legend = legendItems.map((item, row) => {
    const entry = { item, seriesIndex: series.length - 1 - row, y: legendY };
    legendY += item.height + LEGEND.rowGap;
    return entry;
  });
  const textHeight = Math.max(...bottles.map((bottle) => bottle.name.height + TEXT.totalGap + bottle.total.height));
  const columns = legendColumns(legendItems);

  return {
    width: evenCeil(legendX + columns.width + padding),
    height: evenCeil(labelTop + textHeight + padding),
    padding, unitText, tickTexts, axisRight, gridStart, gridEnd, bottles, legend, legendX, columns, seriesCount: series.length,
    levels: { capTop, ringTop, neckTop, bodyTop, baseY, glassBottom, shadowY, labelTop },
  };
}

function HorizontalGradient({ id, stops }) {
  return <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

function Bottle({ bottle, layout, tones, liquids, metal, ink, dark }) {
  const { colors } = useTheme();
  const { levels } = layout, cx = bottle.cx;
  const glassEdge = mixHex(colors.edge, colors.muted, 0.35);
  const wall = cx + GLASS_RX;
  return <g>
    {!dark && <ellipse cx={cx} cy={levels.shadowY} rx={GLASS_RX + SHADOW.spread} ry={GLASS_RY + SHADOW.depth} fill={colors.strong} fillOpacity={SHADOW.opacity} />}
    <path d={bottle.outline} fill={colors.surface} fillOpacity={0.6} />
    {bottle.layers.map((layer) => layer.band && <path key={layer.seriesIndex} d={layer.band} fill={`url(#${liquids[layer.seriesIndex]})`} />)}
    {bottle.layers.map((layer) => layer.seamPath && <path key={layer.seriesIndex} d={layer.seamPath} fill="none" stroke={colors.surface} strokeOpacity={0.6} strokeWidth={1} />)}
    {bottle.surface && <ellipse cx={cx} cy={bottle.surface.top} rx={RX} ry={RY} fill={mixHex(tones[bottle.surface.seriesIndex], colors.surface, 0.38)} stroke={mixHex(tones[bottle.surface.seriesIndex], ink, 0.12)} strokeWidth={1} />}
    {HIGHLIGHTS.map((strip, index) => <rect key={index} x={roundCoordinate(cx - RX + RX * strip.at - strip.width / 2)} y={roundCoordinate(levels.bodyTop - NECK.shoulder * 0.3)} width={strip.width}
      height={roundCoordinate(levels.baseY - levels.bodyTop + NECK.shoulder * 0.3 - RY)} rx={strip.width / 2} fill={colors.surface} fillOpacity={dark ? strip.opacity / 2 : strip.opacity} />)}
    <path d={bottle.outline} fill="none" stroke={glassEdge} strokeWidth={1.5} strokeLinejoin="round" />
    <path d={bottle.ring} fill={`url(#${metal})`} stroke={glassEdge} strokeWidth={1} />
    <ellipse cx={cx} cy={levels.ringTop} rx={RING.half} ry={RING_RY} fill={mixHex(colors.muted, colors.surface, 0.5)} />
    <path d={bottle.cap} fill={`url(#${metal})`} stroke={glassEdge} strokeWidth={1} />
    {bottle.ridges.map((ridge, index) => <line key={index} x1={ridge.x} y1={ridge.y1} x2={ridge.x} y2={ridge.y2} stroke={mixHex(colors.muted, ink, 0.35)} strokeOpacity={0.55} strokeWidth={1} />)}
    <ellipse cx={cx} cy={levels.capTop} rx={CAP.half} ry={CAP_RY} fill={mixHex(colors.muted, colors.surface, 0.3)} stroke={glassEdge} strokeWidth={1} />
    {bottle.layers.filter((layer) => layer.inside).map((layer) => <TextLines key={layer.seriesIndex} textLines={layer.text} x={cx}
      y={roundCoordinate((layer.top + layer.bottom) / 2 + RY - layer.text.height / 2)} anchor="middle" textColor={textOn(tones[layer.seriesIndex])} />)}
    {bottle.outside.map((label) => <g key={label.seriesIndex}>
      <Connector x1={wall + LABEL.wall} y1={roundCoordinate(label.level)} x2={wall + LABEL.wall + LABEL.leader} y2={label.center} color={mixHex(tones[label.seriesIndex], colors.muted, 0.3)} lineWidth={1.5} />
      <TextLines textLines={label.text} x={wall + LABEL.wall + LABEL.leader + LABEL.gap} y={roundCoordinate(label.center - label.text.height / 2)} textColor={colors.strong} />
    </g>)}
    <TextLines textLines={bottle.name} x={cx} y={levels.labelTop} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={bottle.total} x={cx} y={levels.labelTop + bottle.name.height + TEXT.totalGap} anchor="middle" textColor={colors.muted} />
  </g>;
}

export function BottleFillsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const tones = seriesColors(layout.seriesCount, { palette: options.palette || colors.palette, theme });
  const liquidStops = tones.map((tone) => [[0, mixHex(tone, ink, 0.24)], [0.16, mixHex(tone, colors.surface, 0.22)], [0.34, tone], [0.78, mixHex(tone, ink, 0.1)], [1, mixHex(tone, ink, 0.3)]]);
  const liquids = liquidStops.map((stops) => scopedId("bottle-liquid", stops.flat()));
  const metalStops = [[0, mixHex(colors.muted, ink, 0.35)], [0.28, mixHex(colors.muted, colors.surface, 0.45)], [0.55, colors.muted], [1, mixHex(colors.muted, ink, 0.5)]];
  const metal = scopedId("bottle-metal", metalStops.flat());
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {liquidStops.map((stops, index) => <HorizontalGradient key={index} id={liquids[index]} stops={stops} />)}
      <HorizontalGradient id={metal} stops={metalStops} />
    </defs>
    <TextLines textLines={layout.unitText} x={layout.padding} y={layout.padding} textColor={colors.muted} />
    {layout.tickTexts.map((tick) => <g key={tick.value}>
      <Connector x1={layout.gridStart} y1={tick.y} x2={layout.gridEnd} y2={tick.y} color={colors.line} lineWidth={1} dash={tick.value === 0 ? undefined : "dashed"} />
      <TextLines textLines={tick.text} x={layout.axisRight} y={roundCoordinate(tick.y - tick.text.height / 2)} anchor="end" textColor={colors.muted} />
    </g>)}
    {layout.bottles.map((bottle) => <Bottle key={bottle.index} bottle={bottle} layout={layout} tones={tones} liquids={liquids} metal={metal} ink={ink} dark={dark} />)}
    {layout.legend.map((entry) => <LegendItem key={entry.seriesIndex} legendItem={entry.item} x={layout.legendX} y={entry.y} color={tones[entry.seriesIndex]} columns={layout.columns} />)}
  </g>;
}
