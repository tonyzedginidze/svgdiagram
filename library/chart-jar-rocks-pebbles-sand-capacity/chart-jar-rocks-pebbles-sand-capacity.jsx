import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, decimalIntegerGrid, evenCeil, measureLines, mixHex, roundCoordinate, scopedId, seededRandom,
  seriesColors, smoothPath, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A nonzero layer thinner than this share of the capacity is too thin to hold a row of stones or grains.
export const MINIMUM_SHARE = 0.05;

// The jar's inner half-width, its height from the floor to the capacity line, the glass wall and floor thickness, and
// tilt, the depth of every level's ellipse as a share of its half-width.
const JAR = Object.freeze({ half: 116, height: 300, wall: 5, floor: 10, tilt: 0.16 });
// Above the capacity line: the shoulder rising to the mouth, the mouth's inset from the outer wall, and the neck under the lid.
const MOUTH = Object.freeze({ shoulder: 26, inset: 14, neck: 8 });
// The screw lid: its overhang past the mouth, height, and ridges spread over ridgeArc radians of its front.
const LID = Object.freeze({ overhang: 4, height: 26, ridges: 19, ridgeArc: 1.4, ridgeInset: 4 });
// Glass highlights as shares of the inner half-width from the left wall, each a strip width wide at an opacity.
const HIGHLIGHTS = Object.freeze([{ at: 0.16, width: 8, opacity: 0.45 }, { at: 0.34, width: 2, opacity: 0.4 }, { at: 1.74, width: 4, opacity: 0.3 }]);
const SHADOW = Object.freeze({ spread: 10, depth: 4, drop: 2, opacity: 0.1 });
// Stones sit in columns spread over arc radians each side of the jar's front, so outer stones foreshorten; each fills
// fill of its cell, no wider than maxAspect times its height, its outline jittered by up to jitter of its radius through
// points corners. Stone units come from steps (times a power of ten), aiming for a count within each layer's counts and
// never above its maximum, a rock at least rockFactor pebbles.
const STONE = Object.freeze({ arc: 1.08, fill: 1.04, maxAspect: 1.55, jitter: 0.13, points: 9, steps: [1, 2, 2.5, 3, 4, 5], counts: [[3, 8], [8, 24]], rockFactor: 2 });
// Sand grains every pitch px of arc and of height, each a radius, scattered by up to scatter of the pitch.
const SAND = Object.freeze({ pitch: 4.6, radius: 0.85, scatter: 0.45, seed: 7 });
// The ruler left of the jar: its gap from the glass, tick length, the gap to its labels, and the labels' spacing.
const RULER = Object.freeze({ gap: 14, tick: 6, labelGap: 6, spread: 4 });
// Labels right of the jar: their gap from the glass, text width, spacing, the leaders' anchor as a share of the inner
// half-width right of center, and the line gaps inside a label.
const LABEL = Object.freeze({ gap: 34, width: 196, spread: 16, anchor: 0.58, lineGap: 2, leaderGap: 8 });
// The key under the jar: its gap below the glass, a sample stone's half-width, and the gaps around it.
const KEY = Object.freeze({ gap: 18, stone: 9, stoneGap: 6, entryGap: 22 });

const RX = JAR.half, RY = roundCoordinate(RX * JAR.tilt);
const GX = RX + JAR.wall, GRY = roundCoordinate(GX * JAR.tilt);
const MOUTH_X = GX - MOUTH.inset, LID_X = MOUTH_X + LID.overhang, LID_RY = roundCoordinate(LID_X * JAR.tilt);

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const dip = (dx) => RY * Math.sqrt(Math.max(0, 1 - (dx / RX) ** 2));

// The front of a cylinder slice between two levels: the near half of the top ellipse, down the right wall, back along
// the near half of the bottom ellipse.
function frontBand(cx, top, bottom) {
  return `M${point(cx - RX, top)}A${RX} ${RY} 0 0 0 ${point(cx + RX, top)}L${point(cx + RX, bottom)}A${RX} ${RY} 0 0 1 ${point(cx - RX, bottom)}Z`;
}

// The glass silhouette: rounded floor, straight walls up to the capacity line, a curved shoulder into the mouth.
function glassOutline(cx, { capY, neckY, glassBottom }) {
  const left = cx - GX, right = cx + GX, mouthY = capY - MOUTH.shoulder;
  return `M${point(left, glassBottom)}A${GX} ${GRY} 0 0 0 ${point(right, glassBottom)}L${point(right, capY)}`
    + `C${point(right, capY - MOUTH.shoulder * 0.7)} ${point(cx + MOUTH_X, capY - MOUTH.shoulder * 0.6)} ${point(cx + MOUTH_X, mouthY)}`
    + `L${point(cx + MOUTH_X, neckY)}L${point(cx - MOUTH_X, neckY)}L${point(cx - MOUTH_X, mouthY)}`
    + `C${point(cx - MOUTH_X, capY - MOUTH.shoulder * 0.6)} ${point(left, capY - MOUTH.shoulder * 0.7)} ${point(left, capY)}Z`;
}

function lidSide(cx, top) {
  return `M${point(cx - LID_X, top)}L${point(cx - LID_X, top + LID.height)}A${LID_X} ${LID_RY} 0 0 0 ${point(cx + LID_X, top + LID.height)}L${point(cx + LID_X, top)}A${LID_X} ${LID_RY} 0 0 1 ${point(cx - LID_X, top)}Z`;
}

function lidRidges(cx, top) {
  return Array.from({ length: LID.ridges }, (_, index) => {
    const angle = -LID.ridgeArc / 2 + (LID.ridgeArc * index) / (LID.ridges - 1);
    const x = cx + LID_X * Math.sin(angle), drop = LID_RY * Math.cos(angle);
    return { x: roundCoordinate(x), y1: roundCoordinate(top + drop + LID.ridgeInset), y2: roundCoordinate(top + LID.height + drop - LID.ridgeInset) };
  });
}

// Whether amount is a whole number of units, compared on one exact decimal grid.
function wholeUnits(amount, unit) {
  const { values: [a, b] } = decimalIntegerGrid([amount, unit]);
  return a % b === 0n;
}

const unitCandidates = (amount) => {
  const start = Math.floor(Math.log10(amount)) - 2;
  return Array.from({ length: 5 }, (_, power) => STONE.steps.map((step) => Number(`${step}e${start + power}`))).flat();
};

// The largest round unit that divides a layer exactly into a count within its range, else the smallest exact unit
// under its maximum, else the smallest unit under it, which leaves one smaller stone for the remainder.
function stoneUnit(amount, [fewest, most], floor) {
  const fitting = unitCandidates(amount).filter((unit) => unit >= floor && Math.ceil(amount / unit) <= most);
  const exact = fitting.filter((unit) => wholeUnits(amount, unit));
  return exact.filter((unit) => amount / unit >= fewest).at(-1) ?? exact[0] ?? fitting[0];
}

// A layer's stones: rows chosen so cells come closest to round, filled from the bottom, every row spread over the
// jar's front arc and offset from its neighbors, each outline jittered from a seed so renders repeat.
function packStones({ cx, top, bottom, amount, unit, layerIndex }) {
  const whole = Math.floor(amount / unit), rest = wholeUnits(amount, unit) ? 0 : (amount - whole * unit) / unit;
  const total = whole + (rest > 0 ? 1 : 0), height = bottom - top, arcWidth = 2 * STONE.arc * RX;
  const rows = Array.from({ length: total }, (_, index) => index + 1)
    .reduce((best, count) => {
      const score = Math.abs(Math.log((arcWidth / Math.ceil(total / count)) / (height / count)));
      return score < best.score ? { count, score } : best;
    }, { count: 1, score: Infinity }).count;
  const base = Math.floor(total / rows), extra = total % rows, cellHeight = height / rows;
  const random = seededRandom(layerIndex * 977 + total);
  const stones = [];
  for (let row = 0; row < rows; row += 1) {
    const inRow = base + (row < extra ? 1 : 0), cellAngle = (2 * STONE.arc) / inRow, level = bottom - cellHeight * (row + 0.5);
    const shift = rows > 1 && inRow > 1 ? (row % 2 ? 0.22 : -0.22) * cellAngle : 0;
    for (let column = 0; column < inRow; column += 1) {
      const angle = -STONE.arc + cellAngle * (column + 0.5) + shift, index = stones.length;
      const scale = index === total - 1 && rest > 0 ? Math.sqrt(rest) : 1;
      const ry = (cellHeight / 2) * STONE.fill * scale, rx = Math.min((cellAngle * RX / 2) * STONE.fill * scale, ry * STONE.maxAspect) * Math.cos(angle);
      const x = cx + RX * Math.sin(angle), y = level + dip(x - cx) + (random() - 0.5) * (cellHeight - ry * 2) * 0.3, tilt = (random() - 0.5) * 0.5;
      const corners = Array.from({ length: STONE.points }, (_, corner) => {
        const theta = (2 * Math.PI * corner) / STONE.points + (random() - 0.5) * 0.35, reach = 1 + (random() - 0.5) * 2 * STONE.jitter;
        const px = Math.cos(theta) * rx * reach, py = Math.sin(theta) * ry * reach;
        return [roundCoordinate(x + px * Math.cos(tilt) - py * Math.sin(tilt)), roundCoordinate(y + px * Math.sin(tilt) + py * Math.cos(tilt))];
      });
      stones.push({ index, path: smoothPath(corners, { curve: "catmullRom", closed: true }), x, y, rx, ry, turn: Math.abs(angle), partial: scale < 1 });
    }
  }
  return stones.reverse();
}

// Sand grains spread evenly over the jar's front arc, so they crowd toward the walls as on a real cylinder.
function sandGrains(cx, top, bottom) {
  const random = seededRandom(SAND.seed), grains = [[], []];
  const columns = Math.floor((2 * STONE.arc * RX) / SAND.pitch), rows = Math.max(1, Math.floor((bottom - top) / SAND.pitch));
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const angle = -STONE.arc * 1.2 + ((2 * STONE.arc * 1.2) * (column + 0.5 + (random() - 0.5) * SAND.scatter)) / columns;
      const x = cx + RX * Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angle)));
      const level = top + ((bottom - top) * (row + 0.5 + (random() - 0.5) * SAND.scatter)) / rows;
      grains[random() < 0.55 ? 0 : 1].push(`M${point(x - SAND.radius, level + dip(x - cx))}a${SAND.radius} ${SAND.radius} 0 1 0 ${SAND.radius * 2} 0a${SAND.radius} ${SAND.radius} 0 1 0 ${-SAND.radius * 2} 0`);
    }
  }
  return grains.map((parts) => parts.join(""));
}

function sampleStone(x, y, half) {
  const corners = Array.from({ length: STONE.points }, (_, corner) => {
    const theta = (2 * Math.PI * corner) / STONE.points, reach = 1 + (corner % 3 === 0 ? 0.08 : corner % 2 ? -0.06 : 0);
    return [roundCoordinate(x + Math.cos(theta) * half * reach), roundCoordinate(y + Math.sin(theta) * half * 0.78 * reach)];
  });
  return { path: smoothPath(corners, { curve: "catmullRom", closed: true }), x, y, rx: half, ry: half * 0.78, turn: 0 };
}

export function layoutJarStones({ unit, capacity, capacityLabel, remainingLabel, layers }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const filled = sumAmounts(layers.map((layer) => layer.value)), remaining = sumAmounts([capacity, -filled]);
  const cumulative = layers.map((_, index) => sumAmounts(layers.slice(0, index + 1).map((layer) => layer.value)));
  const format = amountFormatter([capacity, remaining, ...cumulative, ...layers.map((layer) => layer.value)], undefined, localize.language);
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });

  const pebbleUnit = layers[1].value > 0 ? stoneUnit(layers[1].value, STONE.counts[1], 0) : null;
  const rockUnit = layers[0].value > 0 ? stoneUnit(layers[0].value, STONE.counts[0], pebbleUnit ? pebbleUnit * STONE.rockFactor : 0) : null;
  const units = [rockUnit, pebbleUnit];
  const unitFormat = amountFormatter(units.filter((value) => value !== null).concat(capacity), undefined, localize.language);

  const lidTop = padding + LID_RY, neckY = lidTop + LID.height - 2, capY = neckY + MOUTH.neck + MOUTH.shoulder;
  const baseY = capY + JAR.height, glassBottom = baseY + JAR.floor;
  const levelOf = (value) => roundCoordinate(baseY - (value / capacity) * JAR.height);

  const rulerEntries = [
    { value: 0, text: line(format(0), TYPE_SCALE.small) },
    ...cumulative.filter((value, index) => value > 0 && value < capacity && cumulative.indexOf(value) === index).map((value) => ({ value, text: line(format(value), TYPE_SCALE.small) })),
  ];
  const capacityText = {
    title: wrapLines(capacityLabel, { style: TYPE_SCALE.smallStrong, maxWidth: 150, wordCap: Infinity, measureText }),
    value: line(localize("Capacity {0}", [format(capacity)]), TYPE_SCALE.small),
  };
  capacityText.width = Math.max(capacityText.title.width, capacityText.value.width);
  capacityText.height = capacityText.title.height + capacityText.value.height;
  const rulerWidth = Math.ceil(Math.max(capacityText.width, ...rulerEntries.map((entry) => entry.text.width)));
  const rulerX = padding + rulerWidth + RULER.labelGap + RULER.tick;
  const cx = roundCoordinate(rulerX + RULER.gap + GX);

  const rulerBlocks = [
    { center: capY, height: capacityText.height },
    ...rulerEntries.map((entry) => ({ center: levelOf(entry.value), height: entry.text.height })),
  ];
  const rulerTops = spreadLabels(rulerBlocks, { top: padding, gap: RULER.spread });

  const spans = layers.map((layer, index) => ({ index, top: levelOf(cumulative[index]), bottom: levelOf(index ? cumulative[index - 1] : 0) }));
  const bands = spans.map((band, index) => {
    const layer = layers[index];
    const stones = index < 2 && layer.value > 0 ? packStones({ cx, top: band.top, bottom: band.bottom, amount: layer.value, unit: units[index], layerIndex: index }) : [];
    return { ...band, path: layer.value > 0 ? frontBand(cx, band.top, band.bottom) : null, stones, grains: index === 2 && layer.value > 0 ? sandGrains(cx, band.top, band.bottom) : null };
  });
  const surfaceBand = [...bands].reverse().find((band) => layers[band.index].value > 0) ?? null;

  const anchorX = roundCoordinate(cx + RX * LABEL.anchor), anchorDip = dip(anchorX - cx);
  const textX = roundCoordinate(cx + GX + LABEL.gap);
  const entries = layers.map((layer, index) => ({
    index, title: wrapLines(layer.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }), value: line(format(layer.value), TYPE_SCALE.bodyStrong),
    description: wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    anchorY: roundCoordinate((bands[index].top + bands[index].bottom) / 2 + anchorDip),
  }));
  if (remaining > 0) {
    entries.push({ index: 3, title: wrapLines(remainingLabel, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }), value: line(format(remaining), TYPE_SCALE.bodyStrong), description: null,
      anchorY: roundCoordinate((levelOf(filled) + capY) / 2 + anchorDip) });
  }
  entries.forEach((entry) => {
    entry.height = entry.title.height + LABEL.lineGap + entry.value.height + (entry.description ? LABEL.lineGap + entry.description.height : 0);
    entry.width = Math.max(entry.title.width, entry.value.width, entry.description?.width ?? 0);
  });
  const labelTops = spreadLabels(entries.map((entry) => ({ center: entry.anchorY, height: entry.height })), { top: padding, gap: LABEL.spread });
  entries.forEach((entry, order) => {
    entry.top = labelTops[order];
    entry.leaderY = roundCoordinate(entry.top + entry.title.style.lineSpacing / 2);
  });

  const keyY = roundCoordinate(glassBottom + GRY + SHADOW.depth + KEY.gap);
  const keyHeading = line(localize("In {0}:", [unit]), TYPE_SCALE.smallStrong);
  const keyEntries = units.map((value, index) => (value === null ? null : { index, text: line(localize(index ? "pebble = {0}" : "rock = {0}", [unitFormat(value)]), TYPE_SCALE.small) })).filter(Boolean);
  const keyWidth = keyHeading.width + keyEntries.reduce((sum, entry) => sum + KEY.entryGap + KEY.stone * 2 + KEY.stoneGap + entry.text.width, 0);
  let keyX = roundCoordinate(cx - keyWidth / 2);
  const key = { heading: { x: keyX, text: keyHeading }, entries: [] };
  keyX += keyHeading.width;
  keyEntries.forEach((entry) => {
    keyX += KEY.entryGap;
    const half = entry.index ? KEY.stone * 0.7 : KEY.stone;
    key.entries.push({ ...entry, stone: sampleStone(keyX + KEY.stone, keyY + keyHeading.height / 2, half), textX: roundCoordinate(keyX + KEY.stone * 2 + KEY.stoneGap) });
    keyX += KEY.stone * 2 + KEY.stoneGap + entry.text.width;
  });
  const labelRight = textX + Math.max(...entries.map((entry) => entry.width));

  return {
    width: evenCeil(Math.max(labelRight, keyX, cx + GX) + padding),
    height: evenCeil(Math.max(keyY + keyHeading.height, ...entries.map((entry) => entry.top + entry.height), glassBottom + GRY + SHADOW.depth) + padding),
    cx, anchorX, textX, rulerX, key, keyY, entries, bands, surfaceBand,
    capacityText: { ...capacityText, top: rulerTops[0] },
    ruler: rulerEntries.map((entry, index) => ({ ...entry, y: levelOf(entry.value), top: rulerTops[index + 1] })),
    levels: { lidTop, neckY, capY, baseY, glassBottom },
    outline: glassOutline(cx, { capY, neckY, glassBottom }),
    lid: lidSide(cx, lidTop), ridges: lidRidges(cx, lidTop),
  };
}

function Stone({ stone, gradient, edge, outline, shade }) {
  const { colors } = useTheme();
  return <g>
    <path d={stone.path} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    {stone.turn > 0.5 && <path d={stone.path} fill={shade} fillOpacity={roundCoordinate((1 - Math.cos(stone.turn)) * 0.4)} />}
    <ellipse cx={roundCoordinate(stone.x - stone.rx * 0.28)} cy={roundCoordinate(stone.y - stone.ry * 0.4)} rx={roundCoordinate(stone.rx * 0.34)} ry={roundCoordinate(stone.ry * 0.18)}
      fill={colors.surface} fillOpacity={0.18} />
    <path d={stone.path} fill="none" stroke={edge} strokeOpacity={0.35} strokeWidth={0.6} />
  </g>;
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each stone reads as a rounded solid.
function StoneGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.72" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

export function JarStonesBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const palette = seriesColors(3, { palette: options.palette || colors.palette, theme });
  const tones = palette.map((tone, index) => (index < 2 ? mixHex(tone, colors.muted, 0.45) : mixHex(tone, colors.surface, 0.15)));
  const stoneStops = tones.map((tone) => [[0, mixHex(tone, colors.surface, 0.55)], [0.5, tone], [0.85, mixHex(tone, ink, 0.25)], [1, mixHex(tone, ink, 0.4)]]);
  const gradients = stoneStops.map((stops) => scopedId("jar-stone", stops.flat()));
  const metalStops = [[0, mixHex(colors.muted, ink, 0.35)], [0.28, mixHex(colors.muted, colors.surface, 0.5)], [0.55, colors.muted], [1, mixHex(colors.muted, ink, 0.5)]];
  const metal = scopedId("jar-metal", metalStops.flat());
  const clips = layout.bands.map((band) => (band.path ? scopedId("jar-band", [layout.cx, band.top, band.bottom]) : null));
  const glassEdge = mixHex(colors.edge, colors.muted, 0.4);
  const { levels, cx } = layout;
  const markerColor = (index) => (index < 3 ? palette[index] : colors.muted);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {stoneStops.map((stops, index) => <StoneGradient key={index} id={gradients[index]} stops={stops} />)}
      <linearGradient id={metal} x1="0" y1="0" x2="1" y2="0">{metalStops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}</linearGradient>
      {layout.bands.map((band, index) => band.path && <clipPath key={index} id={clips[index]}><path d={band.path} /></clipPath>)}
    </defs>

    {!dark && <ellipse cx={cx} cy={levels.glassBottom + SHADOW.drop} rx={GX + SHADOW.spread} ry={GRY + SHADOW.depth} fill={colors.strong} fillOpacity={SHADOW.opacity} />}
    <path d={layout.outline} fill={colors.surface} fillOpacity={0.6} />
    <ellipse cx={cx} cy={levels.baseY} rx={RX} ry={RY} fill={mixHex(colors.surface, colors.edge, 0.5)} />

    {layout.bands.map((band, index) => band.path && <g key={index} clipPath={`url(#${clips[index]})`}>
      <path d={band.path} fill={index < 2 ? mixHex(tones[index], ink, 0.62) : mixHex(tones[2], colors.surface, 0.3)} />
      {band.grains && <path d={band.grains[0]} fill={mixHex(tones[2], ink, 0.35)} />}
      {band.grains && <path d={band.grains[1]} fill={mixHex(tones[2], colors.surface, 0.65)} />}
      {band.stones.map((stone) => <Stone key={stone.index} stone={stone} gradient={gradients[index]} edge={colors.surface} outline={mixHex(tones[index], ink, 0.55)} shade={ink} />)}
    </g>)}
    {layout.surfaceBand && <ellipse cx={cx} cy={layout.surfaceBand.top} rx={RX} ry={RY}
      fill={layout.surfaceBand.index === 2 ? mixHex(tones[2], colors.surface, 0.5) : mixHex(tones[layout.surfaceBand.index], ink, 0.45)} stroke={mixHex(tones[layout.surfaceBand.index], ink, 0.2)} strokeWidth={1} />}

    <ellipse cx={cx} cy={levels.capY} rx={RX} ry={RY} fill="none" stroke={colors.muted} strokeWidth={1.2} strokeDasharray="5 4" />
    {HIGHLIGHTS.map((strip, index) => <rect key={index} x={roundCoordinate(cx - RX + RX * strip.at - strip.width / 2)} y={roundCoordinate(levels.capY - MOUTH.shoulder * 0.2)} width={strip.width}
      height={roundCoordinate(levels.baseY - levels.capY + MOUTH.shoulder * 0.2 - RY)} rx={strip.width / 2} fill={colors.surface} fillOpacity={dark ? strip.opacity / 2 : strip.opacity} />)}
    <path d={`M${point(cx - RX, levels.capY)}L${point(cx - RX, levels.baseY)}A${RX} ${RY} 0 0 0 ${point(cx + RX, levels.baseY)}L${point(cx + RX, levels.capY)}`} fill="none" stroke={glassEdge} strokeOpacity={0.5} strokeWidth={1} />
    <path d={layout.outline} fill="none" stroke={glassEdge} strokeWidth={1.6} strokeLinejoin="round" />

    <path d={layout.lid} fill={`url(#${metal})`} stroke={glassEdge} strokeWidth={1} />
    {layout.ridges.map((ridge, index) => <line key={index} x1={ridge.x} y1={ridge.y1} x2={ridge.x} y2={ridge.y2} stroke={mixHex(colors.muted, ink, 0.35)} strokeOpacity={0.5} strokeWidth={1} />)}
    <ellipse cx={cx} cy={levels.lidTop} rx={LID_X} ry={LID_RY} fill={mixHex(colors.muted, colors.surface, 0.35)} stroke={glassEdge} strokeWidth={1} />

    <Connector x1={layout.rulerX} y1={levels.capY} x2={layout.rulerX} y2={levels.baseY} color={colors.line} lineWidth={1.5} />
    <Connector x1={layout.rulerX - RULER.tick} y1={levels.capY} x2={cx - RX} y2={levels.capY} color={colors.muted} lineWidth={1} dash="dashed" />
    <TextLines textLines={layout.capacityText.title} x={layout.rulerX - RULER.tick - RULER.labelGap} y={layout.capacityText.top} anchor="end" textColor={colors.strong} />
    <TextLines textLines={layout.capacityText.value} x={layout.rulerX - RULER.tick - RULER.labelGap} y={layout.capacityText.top + layout.capacityText.title.height} anchor="end" textColor={colors.muted} />
    {layout.ruler.map((entry) => <g key={entry.value}>
      <Connector x1={layout.rulerX - RULER.tick} y1={entry.y} x2={layout.rulerX} y2={entry.y} color={colors.line} lineWidth={1.5} />
      <TextLines textLines={entry.text} x={layout.rulerX - RULER.tick - RULER.labelGap} y={entry.top} anchor="end" textColor={colors.muted} />
    </g>)}

    {layout.entries.map((entry) => <g key={entry.index}>
      <Connector x1={layout.anchorX} y1={entry.anchorY} x2={layout.textX - LABEL.leaderGap} y2={entry.leaderY} color={colors.muted} lineWidth={1} />
      <Marker x={layout.anchorX} y={entry.anchorY} size="sm" color={markerColor(entry.index)} />
      <TextLines textLines={entry.title} x={layout.textX} y={entry.top} textColor={colors.strong} />
      <TextLines textLines={entry.value} x={layout.textX} y={entry.top + entry.title.height + LABEL.lineGap} textColor={entry.index < 3 ? accentShade(palette[entry.index], theme) : colors.muted} />
      {entry.description && <TextLines textLines={entry.description} x={layout.textX} y={entry.top + entry.title.height + LABEL.lineGap * 2 + entry.value.height} textColor={colors.muted} />}
    </g>)}

    <TextLines textLines={layout.key.heading.text} x={layout.key.heading.x} y={layout.keyY} textColor={colors.muted} />
    {layout.key.entries.map((entry) => <g key={entry.index}>
      <Stone stone={entry.stone} gradient={gradients[entry.index]} edge={colors.surface} outline={mixHex(tones[entry.index], ink, 0.55)} shade={ink} />
      <TextLines textLines={entry.text} x={entry.textX} y={layout.keyY} textColor={colors.strong} />
    </g>)}
  </g>;
}
