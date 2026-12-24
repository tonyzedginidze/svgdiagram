import React from "react";
import {
  englishLabels,
  AmountLabel, Connector, LegendItem, Pill, SOLID_FACE_RADIUS, StyleCard, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, cardShadowReach, evenCeil,
  measureAmountLabel, measureLegendItem, measureLines, measurePill, mixHex, offsetBand, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The key row names both measures; its items sit gap apart, each at most maxWidth wide, below px above the plots.
const KEY = Object.freeze({ gap: 24, maxWidth: 260, below: 16 });
// One value scale serves both directions from the ground line: its largest tick sits at least plot px from the ground,
// and its tick labels keep tickGap px apart.
const SCALE = Object.freeze({ plot: 168, ticks: 6, tickGap: 4 });
// Tick labels end gap px left of the axis line; a tick mark reaches tick px either side of it.
const AXIS = Object.freeze({ gap: 8, tick: 3 });
// The soil slab's top face recedes rise px up and shear px right; its topsoil band is topsoil px deep, and it ends below
// px under the lowest root label.
const SLAB = Object.freeze({ rise: 12, shear: 10, topsoil: 7, below: 10 });
// Each stage's card is width wide with pad inside; its pill, title and description stack textGap apart.
const COLUMN = Object.freeze({ width: 140, pad: 12, textGap: 6 });
// A value label sits gap px beyond the tip it reads.
const TAG = Object.freeze({ gap: 5 });
// Stem half width at the ground (base + growth per px of height, at most max) and at its top; its lean per px of height
// (at most swayMax); the terminal bud's share of the height (at most budMax) and its half width per px of length.
const STEM = Object.freeze({ base: 1.4, growth: 0.016, max: 3.4, top: 0.7, sway: 0.05, swayMax: 8, bud: 0.28, budMax: 15, budWidth: 0.34 });
// Leaf nodes start at first of the shoot (at least firstMin px up) and climb pitch px apart. A leaf is base + growth per
// px of plant height long (at most max), shortens by taper toward the top, and is dropped below min px. Its half width
// is width of its length; it rises at angle radians low on the stem to angle + lift at the top, and keeps clear px under
// the shoot's tip and reach px inside the column.
const LEAF = Object.freeze({ first: 0.16, firstMin: 10, pitch: 22, base: 12, growth: 0.2, max: 48, taper: 0.35, min: 8, width: 0.24, angle: 0.5, lift: 0.5, clear: 2, reach: 10, samples: 10 });
// Lateral roots leave the taproot from start of its depth (at least startMin px) every pitch px down to stop of it; each
// reaches out reachBase + reach of the remaining depth and drops fall of it; a rootlet branches at fork along it.
const ROOTS = Object.freeze({ start: 0.08, startMin: 5, pitch: 13, stop: 0.82, reachBase: 6, reach: 0.75, fall: 0.5, fork: 0.5, twig: 0.24, wiggle: 0.04, wiggleMax: 3, tip: 0.35, samples: 9 });
// A soil mound around each stem base: half width beyond the stem and height.
const MOUND = Object.freeze({ width: 8, height: 4 });

const point = (x, y) => [roundCoordinate(x), roundCoordinate(y)];

function quadratic(p0, p1, p2, samples) {
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples, u = 1 - t;
    return point(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]);
  });
}

function cubic(p0, p1, p2, p3, samples) {
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples, u = 1 - t;
    const at = (axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis];
    return point(at(0), at(1));
  });
}

const tapered = (count, from, to) => Array.from({ length: count }, (_, index) => from + (to - from) * index / (count - 1));

// A leaf from base along the unit direction, length long: two halves either side of its midrib, the upper one first.
function leafHalves(base, direction, length, halfWidth) {
  const normal = [-direction[1], direction[0]];
  const tip = [base[0] + direction[0] * length, base[1] + direction[1] * length];
  const half = (sign) => cubic(
    base,
    [base[0] + direction[0] * length * 0.18 + normal[0] * halfWidth * 1.25 * sign, base[1] + direction[1] * length * 0.18 + normal[1] * halfWidth * 1.25 * sign],
    [base[0] + direction[0] * length * 0.68 + normal[0] * halfWidth * 1.05 * sign, base[1] + direction[1] * length * 0.68 + normal[1] * halfWidth * 1.05 * sign],
    tip, LEAF.samples,
  );
  const [a, b] = [half(1), half(-1)];
  const meanY = (points) => points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  return meanY(a) <= meanY(b) ? [a, b] : [b, a];
}

// The shoot standing height px above the ground at (x, ground): a tapered stem, alternating leaves that stay below the
// bud, and the bud whose tip is the datum.
function layoutShoot(x, ground, height, lean, reach) {
  if (height === 0) return { stem: null, bud: null, leaves: [], baseHalf: STEM.base, tip: point(x, ground) };
  const budLength = Math.min(STEM.budMax, height * STEM.bud), stemHeight = height - budLength;
  const sway = lean * Math.min(STEM.swayMax, height * STEM.sway);
  const baseHalf = Math.min(STEM.max, STEM.base + height * STEM.growth);
  const top = [x + sway, ground - stemHeight];
  const stemAt = (rise) => {
    const t = rise / stemHeight, u = 1 - t;
    return [u * u * x + 2 * u * t * (x - sway * 0.7) + t * t * top[0], ground - rise];
  };
  const centerline = stemHeight >= 2 ? quadratic([x, ground], [x - sway * 0.7, ground - stemHeight / 2], top, 12) : null;
  const stem = centerline && offsetBand(centerline, tapered(centerline.length, baseHalf, STEM.top)).points;
  const bud = leafHalves(point(...top), [0, -1], budLength, budLength * STEM.budWidth);

  const leaves = [], longest = Math.min(LEAF.max, LEAF.base + height * LEAF.growth);
  const tipY = ground - height;
  for (let rise = Math.max(LEAF.firstMin, height * LEAF.first), side = -lean || 1; rise < stemHeight; rise += LEAF.pitch, side = -side) {
    const share = rise / height, angle = LEAF.angle + LEAF.lift * share;
    const direction = [side * Math.cos(angle), -Math.sin(angle)];
    const node = stemAt(rise);
    for (let length = longest * (1 - LEAF.taper * share); length >= LEAF.min; length *= 0.85) {
      const halves = leafHalves(point(node[0] + direction[0] * 1.5, node[1]), direction, length, length * LEAF.width);
      const points = halves.flat();
      if (points.some(([px, py]) => py < tipY + LEAF.clear || Math.abs(px - x) > reach)) continue;
      leaves.push(halves);
      break;
    }
  }
  return { stem, bud, leaves, baseHalf, tip: point(x, tipY) };
}

// The root system reaching depth px below the ground at (x, ground): a tapered taproot ending exactly at the depth, and
// lateral roots with rootlets that stay above it.
function layoutRoots(x, ground, depth, lean, reach, baseHalf) {
  if (depth === 0) return { roots: [], tip: point(x, ground) };
  const wiggle = lean * Math.min(ROOTS.wiggleMax, depth * ROOTS.wiggle);
  const taproot = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    return point(x + wiggle * Math.sin(t * Math.PI * 2), ground + depth * t);
  });
  const halfAt = (t) => baseHalf * 0.9 + (ROOTS.tip - baseHalf * 0.9) * t;
  const roots = depth >= 2 ? [offsetBand(taproot, taproot.map((_, index) => halfAt(index / 12))).points] : [];
  for (let drop = Math.max(ROOTS.startMin, depth * ROOTS.start), index = 0; drop < depth * ROOTS.stop; drop += ROOTS.pitch, index += 1) {
    const sides = index === 0 ? [-1, 1] : [index % 2 ? lean : -lean];
    const remaining = depth - drop, t = drop / depth;
    const start = [x + wiggle * Math.sin(t * Math.PI * 2), ground + drop];
    for (const side of sides) {
      const span = Math.min(reach, ROOTS.reachBase + remaining * ROOTS.reach);
      const end = [start[0] + side * span, start[1] + remaining * ROOTS.fall];
      const lateral = quadratic(start, [start[0] + side * span * 0.6, start[1] + remaining * 0.06], end, ROOTS.samples);
      const startHalf = Math.max(0.5, halfAt(t) * 0.6);
      roots.push(offsetBand(lateral, tapered(lateral.length, startHalf, 0.25)).points);
      const fork = lateral[Math.round(ROOTS.samples * ROOTS.fork)];
      if (span * ROOTS.twig >= 4) {
        const twigEnd = [fork[0] + side * span * ROOTS.twig * 0.6, fork[1] + remaining * ROOTS.twig];
        const twig = quadratic(fork, [fork[0] + side * span * ROOTS.twig * 0.1, fork[1] + remaining * ROOTS.twig * 0.6], twigEnd, 5);
        roots.push(offsetBand(twig, tapered(twig.length, startHalf * 0.6, 0.2)).points);
      }
    }
  }
  return { roots, tip: point(x, ground + depth) };
}

function measureTicks(scale, format, measureText) {
  return scale.ticks.map((value) => ({ value, text: measureLines([format(value)], { style: TYPE_SCALE.small, measureText }) }));
}

export function layoutGrowthPlants({ stages, valueLabel, rootLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap } = styleGeometry(options), style = styleText(options), reach = cardShadowReach(options);
  const values = stages.map((stage) => stage.value), rootValues = stages.map((stage) => stage.rootValue);
  const format = amountFormatter([...values, ...rootValues], { prefix, suffix }, localize.language);
  const scale = valueScale([0, ...values, ...rootValues], { ticks: SCALE.ticks });
  const ticks = measureTicks(scale, amountFormatter(scale.ticks, { prefix, suffix }, localize.language), measureText);
  const plot = Math.ceil(Math.max(SCALE.plot, scale.minimumLength(ticks.map((tick) => tick.text.height), SCALE.tickGap)));
  const zero = scale.position(0) * plot;
  // The distance of a value from the ground line, the same px per unit above and below it.
  const reachOf = (value) => scale.position(value) * plot - zero;
  const reachTick = (list) => ticks.find((tick) => tick.value >= Math.max(...list));
  const shootTicks = ticks.filter((tick) => tick.value > 0 && tick.value <= reachTick(values).value);
  const rootTicks = ticks.filter((tick) => tick.value > 0 && tick.value <= reachTick(rootValues).value);
  const shootPlot = reachOf(reachTick(values).value), rootPlot = reachOf(reachTick(rootValues).value);
  const tickHeight = Math.max(...ticks.map((tick) => tick.text.height));
  const axisWidth = Math.ceil(Math.max(...ticks.map((tick) => tick.text.width)));

  const keys = [valueLabel, rootLabel].map((label) => measureLegendItem({ label }, { size: "sm", maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }));
  const keyHeight = Math.max(...keys.map((key) => key.height));

  const inner = COLUMN.width - COLUMN.pad * 2;
  const cards = stages.map((stage) => {
    const pill = measurePill(stage.label, { size: "sm", measureText });
    const title = wrapLines(stage.title, { style: style.title, maxWidth: inner, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: inner, wordCap: Infinity, measureText });
    return { pill, title, description, height: pill.height + COLUMN.textGap + title.height + COLUMN.textGap / 2 + description.height };
  });
  const cardHeight = evenCeil(COLUMN.pad * 2 + Math.max(...cards.map((card) => card.height))) + reach;
  const columnWidth = evenCeil(Math.max(COLUMN.width, COLUMN.pad * 2 + Math.max(...cards.flatMap(({ pill, title, description }) => [pill.width, title.width, description.width]))));
  const cardWidth = columnWidth + reach, pitch = cardWidth + gap;

  const tags = values.map((value) => measureAmountLabel(format(value), measureText));
  const rootTags = rootValues.map((value) => measureAmountLabel(format(value), measureText));
  const heights = values.map(reachOf);
  const depths = rootValues.map(reachOf);

  const axisX = padding + axisWidth + AXIS.gap + AXIS.tick;
  const slabLeft = axisX;
  const firstCard = slabLeft + gap;
  const above = Math.max(shootPlot + tickHeight / 2, ...heights.map((height, index) => Math.max(height, SLAB.rise) + TAG.gap + tags[index].height));
  const ground = roundCoordinate(padding + keyHeight + KEY.below + above);
  const below = Math.max(rootPlot + tickHeight / 2, ...depths.map((depth, index) => depth + TAG.gap + rootTags[index].height));
  const soilBottom = roundCoordinate(ground + below + SLAB.below);
  const slabRight = roundCoordinate(firstCard + stages.length * pitch);
  const cardTop = soilBottom + gap;
  const columnReach = pitch / 2 - LEAF.reach;

  const plants = stages.map((stage, index) => {
    const x = roundCoordinate(firstCard + index * pitch + columnWidth / 2), lean = index % 2 ? 1 : -1;
    const shoot = layoutShoot(x, ground, heights[index], lean, columnReach);
    const roots = layoutRoots(x, ground, depths[index], -lean, columnReach, shoot.baseHalf);
    const tag = tags[index], rootTag = rootTags[index];
    return {
      index, x, shoot, roots, card: cards[index],
      mound: { half: roundCoordinate(shoot.baseHalf + MOUND.width), height: MOUND.height },
      tag, tagX: roundCoordinate(x - tag.width / 2), tagY: roundCoordinate(Math.min(shoot.tip[1], ground - SLAB.rise) - TAG.gap - tag.height),
      rootTag, rootTagX: roundCoordinate(x - rootTag.width / 2), rootTagY: roundCoordinate(roots.tip[1] + TAG.gap),
      cardX: roundCoordinate(firstCard + index * pitch), cardTop,
    };
  });

  const slab = {
    front: [[slabLeft, ground], [slabRight, ground], [slabRight, soilBottom], [slabLeft, soilBottom]],
    top: [[slabLeft, ground], [slabLeft + SLAB.shear, ground - SLAB.rise], [slabRight + SLAB.shear, ground - SLAB.rise], [slabRight, ground]],
    end: [[slabRight, ground], [slabRight + SLAB.shear, ground - SLAB.rise], [slabRight + SLAB.shear, soilBottom - SLAB.rise], [slabRight, soilBottom]],
    topsoil: [[slabLeft, ground], [slabRight, ground], [slabRight, ground + SLAB.topsoil], [slabLeft, ground + SLAB.topsoil]],
  };
  const keyItems = keys.map((key, index) => ({ key, x: padding + (index ? keys[0].width + KEY.gap : 0), y: padding }));
  const tickRows = [
    ...shootTicks.map((tick) => ({ ...tick, kind: "shoot", y: roundCoordinate(ground - reachOf(tick.value)) })),
    ...rootTicks.map((tick) => ({ ...tick, kind: "root", y: roundCoordinate(ground + reachOf(tick.value)) })),
  ];
  const right = Math.max(slabRight + SLAB.shear, ...keyItems.map((item) => item.x + item.key.width));
  return {
    width: evenCeil(right + padding),
    height: evenCeil(cardTop + cardHeight + padding),
    ground, soilBottom, slab, plants, keyItems, tickRows, axisX, slabRight,
    axisTop: roundCoordinate(ground - shootPlot), axisBottom: roundCoordinate(ground + rootPlot), cardHeight, cardWidth,
  };
}

// A stage's label pill, title and description inside its card, in the card's own text roles.
function StageText({ card, x, y, accent }) {
  const { colors } = useTheme();
  const titleY = y + card.pill.height + COLUMN.textGap;
  return <g>
    <Pill pill={card.pill} x={x} y={y} color={accent} />
    <TextLines textLines={card.title} x={x} y={titleY} textColor={colors.strong} />
    <TextLines textLines={card.description} x={x} y={titleY + card.title.height + COLUMN.textGap / 2} textColor={colors.muted} />
  </g>;
}

const polygon = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

export function GrowthPlantsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const soil = prismFaceFills(theme.colors.edge, theme);
  const topsoil = mixHex(soil.left, theme.colors.muted, 0.22);
  const soilRule = mixHex(soil.left, theme.colors.muted, 0.35);
  const leafLit = mixHex(accent, theme.colors.surface, 0.28), stem = accentShade(accent, theme), root = theme.colors.muted;
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {layout.tickRows.filter((tick) => tick.kind === "shoot").map((tick) =>
      <Connector key={tick.value} x1={layout.axisX} y1={tick.y} x2={layout.slabRight} y2={tick.y} lineWidth={1} dash="dashed" />)}
    <StyleShape points={layout.slab.top} color={soil.top} treatment={treatment} radius={SOLID_FACE_RADIUS} />
    <StyleShape points={layout.slab.end} color={soil.right} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={layout.slab.front} color={soil.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    <path d={polygon(layout.slab.topsoil)} fill={topsoil} />
    {layout.tickRows.filter((tick) => tick.kind === "root").map((tick) =>
      <Connector key={tick.value} x1={layout.axisX} y1={tick.y} x2={layout.slabRight} y2={tick.y} lineWidth={1} dash="dashed" color={soilRule} />)}
    {layout.plants.map((plant) => <g key={plant.index}>
      {plant.roots.roots.map((points, index) => <path key={index} d={polygon(points)} fill={root} />)}
      {plant.shoot.stem && <path d={polygon(plant.shoot.stem)} fill={stem} />}
      {plant.shoot.leaves.map(([upper, lower], index) => <g key={index}>
        <path d={polygon(lower)} fill={accent} />
        <path d={polygon(upper)} fill={leafLit} />
      </g>)}
      {plant.shoot.bud && <g>
        <path d={polygon(plant.shoot.bud[1])} fill={accent} />
        <path d={polygon(plant.shoot.bud[0])} fill={leafLit} />
      </g>}
      <path d={`M${plant.x - plant.mound.half} ${layout.ground}Q${plant.x} ${layout.ground - plant.mound.height * 2} ${plant.x + plant.mound.half} ${layout.ground}Z`} fill={topsoil} />
      <AmountLabel label={plant.tag} x={plant.tagX} y={plant.tagY} color={accent} />
      <AmountLabel label={plant.rootTag} x={plant.rootTagX} y={plant.rootTagY} color={root} backdrop={soil.left} />
      <StyleCard x={plant.cardX} y={plant.cardTop} width={layout.cardWidth} height={layout.cardHeight} color={accent}>
        <StageText card={plant.card} x={plant.cardX + COLUMN.pad} y={plant.cardTop + COLUMN.pad} accent={accent} />
      </StyleCard>
    </g>)}
    <Connector x1={layout.axisX} y1={layout.axisTop} x2={layout.axisX} y2={layout.axisBottom} lineWidth={1} color={theme.colors.muted} />
    {layout.tickRows.map((tick) => <g key={`${tick.kind}-${tick.value}`}>
      <Connector x1={layout.axisX - AXIS.tick} y1={tick.y} x2={layout.axisX} y2={tick.y} lineWidth={1} color={theme.colors.muted} />
      <TextLines textLines={tick.text} x={layout.axisX - AXIS.tick - AXIS.gap} y={tick.y - tick.text.height / 2} anchor="end" textColor={tick.kind === "shoot" ? accentShade(accent, theme) : theme.colors.muted} />
    </g>)}
    {layout.keyItems.map((item, index) => <LegendItem key={index} legendItem={item.key} x={item.x} y={item.y} color={index ? root : accent} />)}
  </g>;
}
