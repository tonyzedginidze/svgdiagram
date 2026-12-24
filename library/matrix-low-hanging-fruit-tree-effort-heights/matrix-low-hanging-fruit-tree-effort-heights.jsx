import React from "react";
import {
  englishLabels,
  Connector, DASHES, PlotAnnotation, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, evenCeil, measureLines, mixHex,
  placePointLabels, plotAnnotationCorners, roundCoordinate, seededRandom, styleGeometry, useTheme, valueScale, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The effort scale: its length on the page, how high above the ground its zero hangs, its tick count and tick length,
// and the room between the tree and the axis.
const SCALE = Object.freeze({ length: 300, base: 30, ticks: 5, tick: 5, gutter: 16, labelGap: 6 });
// The stem slots across the canopy: one slot's width, and the strides tried for dealing the fruits across them.
const SLOT = Object.freeze({ width: 88, strides: Object.freeze([3, 5, 7, 2]) });
// A fruit: the largest fruit's radius, its stem and outline widths, and its leaf.
const FRUIT = Object.freeze({ maxRadius: 25, stemWidth: 1.5, lineWidth: 2, leaf: "M0 0C3 -7 10 -9 15 -7C12 -1 6 2 0 0Z" });
// The crown: the room between the highest fruit and its underside, how far it spreads past the fruits, its largest lobe's
// radius and the pitch between lobes, and the tints of its shaded and lit layers.
const CANOPY = Object.freeze({ gap: 16, spread: 52, minHalfWidth: 150, lobe: 62, pitch: 84, seed: 11, tint: 0.7, light: 0.82 });
// The trunk's half widths at the ground and under the canopy, and its mix toward the surface.
const TRUNK = Object.freeze({ foot: 14, neck: 7, paint: 0.45 });
// A fruit's label: how wide it may run, how far one long word may widen it, the room between fruit and label, how much
// further a label may sit on a leader, and how far labels may run past the canopy on each side.
const LABEL = Object.freeze({ maxWidth: 118, wordCap: Infinity, gap: 5, leader: 90, margin: 160, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 }) });
// The reach zone's tint opacity; the key under the tree: the room above it, under its heading, and between its parts.
const REACH = Object.freeze({ opacity: 0.1 });
const KEY = Object.freeze({ gap: 16, headingGap: 8, textGap: 8, itemGap: 26, sample: 7 });

export function layoutFruitTree({ yAxis, valueLabel, unit, entries, capacity, capacityLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const efforts = entries.map((entry) => entry.y), payoffs = entries.map((entry) => entry.value);
  const scale = valueScale([0, ...efforts, ...(capacity === undefined ? [] : [capacity])], { ticks: SCALE.ticks });
  const heightOf = (effort) => -(SCALE.base + SCALE.length * scale.position(effort));
  const largest = Math.max(...payoffs), radiusOf = (value) => roundCoordinate(FRUIT.maxRadius * Math.sqrt(value / largest));
  const formatPayoff = amountFormatter(payoffs, { suffix: unit }, localize.language), formatAmount = amountFormatter([...efforts, ...(capacity === undefined ? [] : [capacity])], undefined, localize.language);
  // A unit is never inflected to match a count (1 weeks): the effort is written as the unit's name and its number.
  const effortName = yAxis.unit ?? yAxis.label;
  const labels = entries.map((entry) => wrapTitleBlock({ title: entry.label, description: `${formatPayoff(entry.value)}, ${effortName}: ${formatAmount(entry.y)}` }, { style: LABEL.style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const slotWidth = Math.max(SLOT.width, ...labels.map((label) => label.width + LABEL.gap * 2));

  // Height is the data; a fruit's place across the canopy is not. Each fruit takes its own stem slot, the options in
  // order of effort dealt across the slots by a stride that shares no factor with their number, so neighbors in effort
  // never hang side by side.
  const stride = SLOT.strides.find((step) => entries.length % step !== 0) ?? 1;
  const order = entries.map((entry, index) => ({ index, effort: entry.y })).sort((first, second) => first.effort - second.effort || first.index - second.index);
  const slotOf = new Map(order.map(({ index }, rank) => [index, (rank * stride + Math.floor(entries.length / 2)) % entries.length]));
  const fruits = entries.map((entry, index) => ({
    key: entry.label, x: roundCoordinate((slotOf.get(index) - (entries.length - 1) / 2) * slotWidth), y: roundCoordinate(heightOf(entry.y)), radius: radiusOf(entry.value),
    within: capacity === undefined || entry.y <= capacity,
  }));
  const halfWidth = Math.max(CANOPY.minHalfWidth, (entries.length * slotWidth) / 2 + CANOPY.spread / 2);
  const underside = Math.min(...fruits.map((fruit) => fruit.y - fruit.radius)) - CANOPY.gap;
  // The crown is a row of overlapping lobes resting on the underside line, larger toward the middle, with a second,
  // smaller row above the gaps between them.
  const random = seededRandom(CANOPY.seed), count = Math.max(4, Math.round((halfWidth * 2) / CANOPY.pitch));
  const lower = Array.from({ length: count }, (_, index) => {
    const along = index / (count - 1), edge = Math.abs(along - 0.5) * 2, radius = roundCoordinate(CANOPY.lobe * (1 - 0.26 * edge) + random() * 6);
    return { x: roundCoordinate(-halfWidth + CANOPY.lobe * 0.7 + along * (halfWidth * 2 - CANOPY.lobe * 1.4)), y: roundCoordinate(underside - radius + (index % 2 ? 0 : -7)), radius };
  });
  const upper = lower.slice(1).map((lobe, index) => {
    const before = lower[index], radius = roundCoordinate((before.radius + lobe.radius) * 0.4);
    return { x: roundCoordinate((before.x + lobe.x) / 2), y: roundCoordinate(Math.min(before.y, lobe.y) - radius * 0.72), radius };
  });
  const lobes = [...upper, ...lower];
  const canopyY = underside - CANOPY.lobe, crownTop = Math.min(...lobes.map((lobe) => lobe.y - lobe.radius));

  const left = -halfWidth - LABEL.margin, right = halfWidth + LABEL.margin, top = crownTop - 6;
  const reach = capacity === undefined ? null : (() => {
    const text = wrapTitleBlock({ title: capacityLabel, description: localize("{0} up to {1}", [yAxis.label, formatAmount(capacity)]) }, { style: LABEL.style, maxWidth: 170, measureText });
    const y = roundCoordinate(heightOf(capacity));
    return { y, text, x: roundCoordinate(right - text.width - 4), textY: roundCoordinate(y - text.height - 5) };
  })();
  const reachBox = reach && { x: reach.x - 3, y: reach.textY - 2, width: reach.text.width + 6, height: reach.text.height + 4 };
  const obstacles = reachBox ? [
    { first: [reachBox.x, reachBox.y], last: [reachBox.x + reachBox.width, reachBox.y] }, { first: [reachBox.x, reachBox.y + reachBox.height], last: [reachBox.x + reachBox.width, reachBox.y + reachBox.height] },
    { first: [reachBox.x, reachBox.y], last: [reachBox.x, reachBox.y + reachBox.height] }, { first: [reachBox.x + reachBox.width, reachBox.y], last: [reachBox.x + reachBox.width, reachBox.y + reachBox.height] },
  ] : [];
  const stems = fruits.map((fruit) => ({ first: [fruit.x, roundCoordinate(fruit.y - fruit.radius)], last: [fruit.x, roundCoordinate(underside + 2)] })).filter((stem) => stem.first[1] > stem.last[1]);
  const labelled = placePointLabels(fruits.map((fruit, index) => ({
    key: fruit.key, x: fruit.x, y: fruit.y, reach: fruit.radius + FRUIT.lineWidth,
    text: labels[index],
  })), { bounds: { x: left, y: underside, width: right - left, height: -underside - 2 }, gap: LABEL.gap, round: true, leader: LABEL.leader, obstacles, avoid: stems });

  const formatTick = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = scale.ticks.map((tick) => ({ y: roundCoordinate(heightOf(tick)), textLines: measureLines([formatTick(tick)], { style: TYPE_SCALE.small, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.textLines.width));
  const axisX = left - SCALE.gutter;
  const axisTitle = wrapEyebrow(yAxis.unit ? `${yAxis.label} (${yAxis.unit})` : yAxis.label, { maxWidth: 160, wordCap: Infinity, measureText });
  const bodyLeft = axisX - SCALE.tick - SCALE.labelGap - tickWidth, bodyTop = Math.min(top, ticks.at(-1).y - axisTitle.height - 12);
  const dx = roundCoordinate(pad - bodyLeft), dy = roundCoordinate(pad - bodyTop);
  const move = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];

  const drawn = [...new Set(payoffs)].sort((first, second) => second - first), samples = drawn.length > 1 ? [drawn[0], drawn.at(-1)] : drawn;
  const heading = wrapEyebrow(`${valueLabel} (${unit})`, { maxWidth: 300, measureText });
  const keyY = dy + KEY.gap, rowY = keyY + heading.height + KEY.headingGap, rowHeight = radiusOf(samples[0]) * 2;
  const formatSample = amountFormatter(payoffs, undefined, localize.language);
  let keyX = pad;
  const keyCircles = samples.map((value) => {
    const radius = radiusOf(value), amount = measureLines([formatSample(value)], { style: TYPE_SCALE.smallStrong, measureText });
    const circle = { cx: keyX + radius, cy: rowY + rowHeight - radius, radius, amount, textX: keyX + radius * 2 + KEY.textGap, textY: roundCoordinate(rowY + rowHeight - radius - amount.height / 2) };
    keyX += radius * 2 + KEY.textGap + Math.ceil(amount.width) + KEY.itemGap;
    return circle;
  });
  const states = capacity === undefined ? [] : [{ within: true, text: capacityLabel }, { within: false, text: localize("Above the line") }].map((state) => {
    const textLines = measureLines([state.text], { style: TYPE_SCALE.small, measureText });
    const entry = { ...state, textLines, cx: keyX + KEY.sample, cy: roundCoordinate(rowY + rowHeight - KEY.sample - 1), textX: keyX + KEY.sample * 2 + KEY.textGap, textY: roundCoordinate(rowY + rowHeight - KEY.sample - 1 - textLines.height / 2) };
    keyX += KEY.sample * 2 + KEY.textGap + Math.ceil(textLines.width) + KEY.itemGap;
    return entry;
  });
  const note = measureLines([localize("Fruit area is proportional to the payoff")], { style: TYPE_SCALE.small, measureText });
  const noteBelow = keyX + note.width + pad > right + dx + pad;
  return {
    width: evenCeil(Math.max(right + dx + pad, keyX - KEY.itemGap + pad, noteBelow ? pad * 2 + note.width : keyX + note.width + pad)),
    height: evenCeil(rowY + rowHeight + (noteBelow ? 8 + note.height : 0) + pad),
    ground: { x1: roundCoordinate(axisX + dx - 6), x2: roundCoordinate(right + dx), y: dy },
    trunk: [[-TRUNK.foot, 0], [-TRUNK.neck, canopyY], [TRUNK.neck, canopyY], [TRUNK.foot, 0]].map(move),
    lobes: lobes.map((lobe) => ({ x: roundCoordinate(lobe.x + dx), y: roundCoordinate(lobe.y + dy), radius: lobe.radius })),
    stemTop: roundCoordinate(canopyY + dy),
    fruits: fruits.map((fruit) => ({ ...fruit, x: roundCoordinate(fruit.x + dx), y: roundCoordinate(fruit.y + dy) })),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: move(point.leader.first), last: move(point.leader.last) },
    })),
    reach: reach && { y: roundCoordinate(reach.y + dy), x1: roundCoordinate(left + dx), x2: roundCoordinate(right + dx), text: reach.text, textX: roundCoordinate(reach.x + dx), textY: roundCoordinate(reach.textY + dy) },
    axis: {
      x: roundCoordinate(axisX + dx), y1: ticks[0].y + dy, y2: ticks.at(-1).y + dy,
      ticks: ticks.map((tick) => ({ y: roundCoordinate(tick.y + dy), textLines: tick.textLines })),
      title: { textLines: axisTitle, x: roundCoordinate(bodyLeft + dx), y: roundCoordinate(ticks.at(-1).y + dy - axisTitle.height - 12) },
    },
    key: { heading, y: keyY, circles: keyCircles, states, note: { textLines: note, x: noteBelow ? pad : keyX, y: noteBelow ? rowY + rowHeight + 8 : roundCoordinate(rowY + rowHeight - note.height) } },
  };
}

function Fruit({ fruit, accent }) {
  const theme = useTheme(), top = roundCoordinate(fruit.y - fruit.radius);
  return <g className="fruit">
    <path d={FRUIT.leaf} transform={`translate(${fruit.x} ${top}) scale(${roundCoordinate(Math.max(0.55, fruit.radius / FRUIT.maxRadius))})`} fill={mixHex(accent, theme.colors.surface, 0.45)} />
    <circle cx={fruit.x} cy={fruit.y} r={fruit.radius} fill={fruit.within ? accent : theme.colors.surface} stroke={accent} strokeWidth={FRUIT.lineWidth} />
    {fruit.within && <ellipse cx={roundCoordinate(fruit.x - fruit.radius * 0.34)} cy={roundCoordinate(fruit.y - fruit.radius * 0.38)} rx={roundCoordinate(fruit.radius * 0.26)} ry={roundCoordinate(fruit.radius * 0.16)} fill={theme.colors.surface} fillOpacity={0.3} />}
  </g>;
}

export function FruitTreeBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const bark = mixHex(theme.colors.muted, theme.colors.surface, TRUNK.paint);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {layout.reach && <rect className="fruit-reach" x={layout.reach.x1} y={layout.reach.y} width={layout.reach.x2 - layout.reach.x1} height={layout.ground.y - layout.reach.y} fill={accent} fillOpacity={REACH.opacity} />}
    <polygon className="fruit-trunk" points={layout.trunk.map((point) => point.join(",")).join(" ")} fill={bark} />
    {layout.fruits.map((fruit) => <line key={fruit.key} x1={fruit.x} y1={fruit.y - fruit.radius} x2={fruit.x} y2={layout.stemTop} stroke={bark} strokeWidth={FRUIT.stemWidth} />)}
    <g className="fruit-canopy" fill={mixHex(accent, theme.colors.surface, CANOPY.tint)}>
      {layout.lobes.map((lobe, index) => <circle key={index} cx={lobe.x} cy={lobe.y} r={lobe.radius} />)}
    </g>
    <g className="fruit-canopy-light" fill={mixHex(accent, theme.colors.surface, CANOPY.light)}>
      {layout.lobes.map((lobe, index) => <circle key={index} cx={roundCoordinate(lobe.x - lobe.radius * 0.16)} cy={roundCoordinate(lobe.y - lobe.radius * 0.2)} r={roundCoordinate(lobe.radius * 0.7)} />)}
    </g>
    <Connector x1={layout.ground.x1} y1={layout.ground.y} x2={layout.ground.x2} y2={layout.ground.y} lineWidth={2} color={theme.colors.muted} cap="round" />
    {layout.reach && <g>
      <Connector x1={layout.reach.x1} y1={layout.reach.y} x2={layout.reach.x2} y2={layout.reach.y} lineWidth={1.5} color={accent} dash={DASHES.dashed} />
      <PlotAnnotation x={layout.reach.textX} y={layout.reach.textY} width={layout.reach.text.width} height={layout.reach.text.height}>
        <TitleBlock titleBlock={layout.reach.text} x={layout.reach.textX} y={layout.reach.textY} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>}
    {layout.fruits.map((fruit) => <Fruit key={fruit.key} fruit={fruit} accent={accent} />)}
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <line x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} stroke={theme.colors.muted} strokeWidth={1} />}
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}>
        <TitleBlock titleBlock={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} mutedColor={theme.colors.body} />
      </PlotAnnotation>
    </g>)}
    <Connector x1={layout.axis.x} y1={layout.axis.y1} x2={layout.axis.x} y2={layout.axis.y2} lineWidth={1.5} color={theme.colors.muted} />
    {layout.axis.ticks.map((tick, index) => <g key={index}>
      <Connector x1={layout.axis.x - SCALE.tick} y1={tick.y} x2={layout.axis.x} y2={tick.y} lineWidth={1.5} color={theme.colors.muted} />
      <TextLines textLines={tick.textLines} x={layout.axis.x - SCALE.tick - SCALE.labelGap} y={roundCoordinate(tick.y - tick.textLines.height / 2)} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.axis.title.textLines} x={layout.axis.title.x} y={layout.axis.title.y} textColor={theme.colors.muted} />
    <TextLines textLines={layout.key.heading} x={layout.key.circles[0].cx - layout.key.circles[0].radius} y={layout.key.y} textColor={theme.colors.muted} />
    {layout.key.circles.map((circle, index) => <g key={index}>
      <circle cx={circle.cx} cy={circle.cy} r={circle.radius} fill={accent} fillOpacity={0.2} stroke={accent} strokeWidth={1.5} />
      <TextLines textLines={circle.amount} x={circle.textX} y={circle.textY} textColor={theme.colors.strong} />
    </g>)}
    {layout.key.states.map((state, index) => <g key={index}>
      <circle cx={state.cx} cy={state.cy} r={KEY.sample - 1} fill={state.within ? accent : theme.colors.surface} stroke={accent} strokeWidth={FRUIT.lineWidth} />
      <TextLines textLines={state.textLines} x={state.textX} y={state.textY} textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.key.note.textLines} x={layout.key.note.x} y={layout.key.note.y} textColor={theme.colors.muted} />
  </g>;
}
