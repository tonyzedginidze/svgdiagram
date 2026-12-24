import React from "react";
import {
  englishLabels,
  LegendItem, Pill, SolidShadow, Surface, TextFitError, TextLines, amountFormatter, boxesOverlap, countShareText, evenCeil, extrudedWalls, intersectParts,
  measureLegendItem, measureLines, measurePill, mixHex, offsetBand, prismFaceFills, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, textOn,
  useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The discs, each a coin standing face-on: the first disc's radius before any value text asks for more, the most it may
// take, the clear room around a value inside its disc, the rim around the data disc as a share of its radius (so every
// stage is the same figure scaled by its value), and the coin's constant thickness below its face.
const DISC = Object.freeze({ firstRadius: 104, maxFirstRadius: 150, valuePad: 6, rim: 0.24, depth: 6 });
// The ribbon: its half width and its gap off the data disc as shares of each disc's radius, so it tapers exactly with
// the radii; the angle its crossing runs leave the axis at; how finely arcs are sampled; and the samples along a crossing.
const RIBBON = Object.freeze({ halfWidth: 0.2, gap: 0.03, steer: 36, arcStep: 4, crossingSamples: 12 });
// Stage captions: the gap off the coin, the wrap width, the gap above the drop pill, the step a blocked caption moves
// away from the axis, the clear room kept around it, and the farthest it may move.
const LABEL = Object.freeze({ gap: 10, maxWidth: 132, pillGap: 6, step: 4, clearance: 6, maxShift: 240 });
// The key under the figure: its gap below the lowest ink, the gap between its two entries and their wrap width.
const KEY = Object.freeze({ gap: 18, itemGap: 22, maxWidth: 260 });
// How far below the casting part a woven shadow falls, past the coin or ribbon thickness.
const SHADOW = Object.freeze({ drop: 3 });
// Samples on a circle drawn as a polygon (shadows and collision outlines).
const CIRCLE_SAMPLES = 72;
const DROP_ICONS = Object.freeze({ drop: "tabler:arrow-down-right", none: "tabler:minus" });

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const circlePoints = (cx, cy, radius) => Array.from({ length: CIRCLE_SAMPLES }, (_, index) => {
  const angle = (2 * Math.PI * index) / CIRCLE_SAMPLES;
  return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + radius * Math.sin(angle))];
});
const shifted = (points, dx, dy) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
const pathOf = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

// The ribbon's centerline and half width at each sample: an arc concentric with every disc, over the top of even discs
// and under the bottom of odd ones, joined by the crossing tangent between neighbours, which leaves one circle and meets
// the next at the steer angle. It starts and ends on the axis at the outer sides of the first and last discs.
function ribbonCenterline(discs) {
  const steer = toRadians(RIBBON.steer), last = discs.length - 1;
  const points = [], halfWidths = [];
  const push = (point, halfWidth) => {
    const rounded = point.map(roundCoordinate), previous = points.at(-1);
    if (previous && previous[0] === rounded[0] && previous[1] === rounded[1]) return;
    points.push(rounded);
    halfWidths.push(halfWidth);
  };
  discs.forEach((disc, index) => {
    const over = index % 2 === 0;
    const start = over ? (index === 0 ? Math.PI : Math.PI + steer) : Math.PI - steer;
    const end = over ? (index === last ? 2 * Math.PI : 2 * Math.PI - steer) : (index === last ? 0 : steer);
    const count = Math.max(2, Math.ceil(Math.abs(end - start) / toRadians(RIBBON.arcStep)));
    for (let step = 0; step <= count; step += 1) {
      const angle = start + ((end - start) * step) / count;
      push([disc.cx + disc.path * Math.cos(angle), disc.cy + disc.path * Math.sin(angle)], disc.halfWidth);
    }
    if (index === last) return;
    const next = discs[index + 1];
    const from = [disc.cx + disc.path * Math.cos(end), disc.cy + disc.path * Math.sin(end)];
    const nextStart = Math.PI + (over ? -steer : steer);
    const to = [next.cx + next.path * Math.cos(nextStart), next.cy + next.path * Math.sin(nextStart)];
    for (let step = 1; step < RIBBON.crossingSamples; step += 1) {
      const t = step / RIBBON.crossingSamples;
      push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], disc.halfWidth + (next.halfWidth - disc.halfWidth) * t);
    }
  });
  return { points, halfWidths };
}

const boxCorners = ({ left, top, right, bottom }, pad) => [[left - pad, top - pad], [right + pad, top - pad], [right + pad, bottom + pad], [left - pad, bottom + pad]];

export function layoutSerpentineDiscs({ valueLabel, dropLabel, stages }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), titleStyle = styleText(options).title;
  const values = stages.map((stage) => stage.value);
  const format = amountFormatter(values, undefined, localize.language);
  const valueTexts = values.map((value) => measureLines([format(value)], { style: titleStyle, measureText }));
  const shares = values.map((value) => Math.sqrt(value / values[0]));
  const needed = valueTexts.map((text, index) => (Math.hypot(text.width / 2, text.height / 2) + DISC.valuePad) / shares[index]);
  const firstRadius = Math.max(DISC.firstRadius, ...needed);
  if (firstRadius > DISC.maxFirstRadius) throw new TextFitError("The smallest disc cannot hold its value at one area scale with the first; supply stages whose last value is closer to the first");

  const steer = toRadians(RIBBON.steer);
  const discs = [];
  shares.forEach((share, index) => {
    const radius = firstRadius * share, halfWidth = radius * RIBBON.halfWidth;
    const path = radius * (1 + RIBBON.gap) + halfWidth;
    const previous = discs.at(-1);
    const cx = previous ? previous.cx + (previous.path + path) / Math.cos(steer) : 0;
    discs.push({ index, cx, cy: 0, radius, rim: radius * (1 + DISC.rim), halfWidth, path, over: index % 2 === 0 });
  });

  const centerline = ribbonCenterline(discs);
  const band = offsetBand(centerline.points, centerline.halfWidths).points;
  const walls = extrudedWalls(band, [0, DISC.depth]).map((wall) => wall.points);
  const coinOutline = (disc) => circlePoints(disc.cx, disc.cy, disc.rim);
  const obstacles = [band, shifted(band, 0, DISC.depth), ...discs.flatMap((disc) => [coinOutline(disc), shifted(coinOutline(disc), 0, DISC.depth)])];

  const placed = [];
  const captions = stages.map((stage, index) => {
    const disc = discs[index];
    const maxWidth = LABEL.maxWidth * geometry.textScale;
    const wordCap = Math.max(maxWidth, wordFitWidth(stage.label, titleStyle, { maxWidth, wordCap: Infinity, measureText }));
    const label = wrapLines(stage.label, { style: titleStyle, maxWidth, wordCap, measureText });
    const lost = index ? values[index - 1] - values[index] : undefined;
    const pill = index ? measurePill(countShareText(lost, values[index - 1], localize.language), { size: "sm", icon: lost ? DROP_ICONS.drop : DROP_ICONS.none, measureText }) : null;
    const width = Math.max(label.width, pill?.width ?? 0), height = label.height + (pill ? LABEL.pillGap + pill.height : 0);
    // Below a disc the ribbon passes over, above one it passes under: the side its own wrap leaves open.
    const direction = disc.over ? 1 : -1;
    const box = (shift) => {
      const top = disc.over ? disc.cy + disc.rim + DISC.depth + LABEL.gap + shift : disc.cy - disc.rim - LABEL.gap - height - shift;
      return { left: disc.cx - width / 2, right: disc.cx + width / 2, top, bottom: top + height };
    };
    const blocked = (candidate) => obstacles.some((outline) => intersectParts(boxCorners(candidate, LABEL.clearance), outline).length > 0)
      || placed.some((other) => boxesOverlap(candidate, other, LABEL.clearance));
    let shift = 0;
    while (blocked(box(shift))) {
      shift += LABEL.step;
      if (shift > LABEL.maxShift) throw new TextFitError(`The caption of stage ${index + 1} has no clear room beside its disc; shorten the stage labels`);
    }
    const placedBox = box(shift);
    placed.push(placedBox);
    return { index, label, pill, direction, box: placedBox };
  });

  const keyValue = measureLegendItem({ label: valueLabel }, { shape: "circle", maxWidth: KEY.maxWidth * geometry.textScale, measureText });
  const keyDrop = measurePill(dropLabel, { size: "sm", icon: DROP_ICONS.drop, measureText });

  const ink = [
    ...band, ...walls.flat(),
    ...discs.flatMap((disc) => [[disc.cx - disc.rim, disc.cy - disc.rim], [disc.cx + disc.rim, disc.cy + disc.rim + DISC.depth]]),
    ...captions.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  const pad = geometry.padding;
  const dx = roundCoordinate(pad - minX), dy = roundCoordinate(pad - minY);
  const keyTop = roundCoordinate(maxY + dy + KEY.gap);
  const keyHeight = Math.max(keyValue.height, keyDrop.height);
  const keyWidth = keyValue.width + KEY.itemGap + keyDrop.width;
  const at = (x) => roundCoordinate(x + dx);

  return {
    width: evenCeil(Math.max(maxX - minX, keyWidth) + pad * 2),
    height: evenCeil(keyTop + keyHeight + pad),
    geometry,
    band: shifted(band, dx, dy),
    walls: walls.map((wall) => shifted(wall, dx, dy)),
    discs: discs.map((disc) => ({
      index: disc.index, over: disc.over,
      cx: at(disc.cx), cy: roundCoordinate(disc.cy + dy), radius: roundCoordinate(disc.radius), rim: roundCoordinate(disc.rim),
      value: valueTexts[disc.index],
    })),
    captions: captions.map(({ index, label, pill, box }) => ({
      index, label, pill,
      x: at((box.left + box.right) / 2), y: roundCoordinate(box.top + dy),
      pillX: pill ? at((box.left + box.right) / 2 - pill.width / 2) : undefined,
      pillY: pill ? roundCoordinate(box.top + dy + label.height + LABEL.pillGap) : undefined,
    })),
    key: {
      value: keyValue, drop: keyDrop,
      x: pad, y: keyTop,
      dropX: roundCoordinate(pad + keyValue.width + KEY.itemGap), dropY: roundCoordinate(keyTop + (keyHeight - keyDrop.height) / 2),
      valueY: roundCoordinate(keyTop + (keyHeight - keyValue.height) / 2),
    },
  };
}

// A coin standing face-on: its thickness showing below the rim, the neutral rim, and the data disc whose area is the
// stage's value, with the value set inside it.
function Coin({ disc, color }) {
  const { colors } = useTheme();
  return <g>
    <circle cx={disc.cx} cy={disc.cy + DISC.depth} r={disc.rim} fill={colors.line} />
    <circle cx={disc.cx} cy={disc.cy} r={disc.rim} fill={colors.surface} stroke={colors.edge} strokeWidth={1} />
    <circle cx={disc.cx} cy={disc.cy} r={disc.radius} fill={color} />
    <TextLines textLines={disc.value} x={disc.cx} y={roundCoordinate(disc.cy - disc.value.height / 2)} anchor="middle" textColor={textOn(color)} />
  </g>;
}

// A shadow polygon kept to the part it falls on.
function ClippedShadow({ points, clip, idParts }) {
  const id = scopedId("serpentine-shadow", idParts);
  return <g>
    <defs><clipPath id={id}><path d={pathOf(clip)} /></clipPath></defs>
    <g clipPath={`url(#${id})`}><SolidShadow kind="cast" points={points} /></g>
  </g>;
}

export function SerpentineDiscsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const discColors = rampColors(accent, layout.discs.length, { faintest: 0.45, deepest: 0, theme }).reverse();
  const ribbon = prismFaceFills(mixHex(accent, colors.strong, 0.6), theme);
  const litId = scopedId("serpentine-ribbon", [layout.band.length, ...layout.band[0], ...layout.band.at(-1)]);
  const lit = theme.mode !== "dark";
  const [under, over] = [false, true].map((side) => layout.discs.filter((disc) => disc.over === side));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {over.map((disc) => <Coin key={disc.index} disc={disc} color={discColors[disc.index]} />)}
    {over.map((disc) => (
      <ClippedShadow key={disc.index} points={shifted(layout.band, 0, DISC.depth + SHADOW.drop)} clip={circlePoints(disc.cx, disc.cy, disc.rim)} idParts={["over", disc.cx, disc.cy, disc.rim]} />
    ))}
    {layout.walls.map((wall, index) => <path key={index} d={pathOf(wall)} fill={ribbon.left} />)}
    <path d={pathOf(layout.band)} fill={ribbon.top} />
    {lit && <g>
      <defs><clipPath id={litId}><path d={pathOf(layout.band)} /></clipPath></defs>
      <path d={pathOf(layout.band)} fill="none" stroke={colors.surface} strokeOpacity={0.35} strokeWidth={2} clipPath={`url(#${litId})`} />
    </g>}
    {under.map((disc) => (
      <ClippedShadow key={disc.index} points={circlePoints(disc.cx, disc.cy + DISC.depth + SHADOW.drop, disc.rim)} clip={layout.band} idParts={["under", disc.cx, disc.cy, disc.rim]} />
    ))}
    {under.map((disc) => <Coin key={disc.index} disc={disc} color={discColors[disc.index]} />)}
    {layout.captions.map((caption) => <g key={caption.index}>
      <TextLines textLines={caption.label} x={caption.x} y={caption.y} anchor="middle" textColor={colors.strong} />
      {caption.pill && <Pill pill={caption.pill} x={caption.pillX} y={caption.pillY} color={accent} />}
    </g>)}
    <LegendItem legendItem={layout.key.value} x={layout.key.x} y={layout.key.valueY} color={discColors[0]} />
    <Pill pill={layout.key.drop} x={layout.key.dropX} y={layout.key.dropY} color={accent} />
  </g>;
}
