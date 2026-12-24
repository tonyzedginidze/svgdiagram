import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Pill, Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLegendItem, measurePill, mixHex, roundCoordinate, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const PIPE = Object.freeze({ maxDiameter: 168, ellipseRatio: 0.2, minStage: 92, reducer: 44, wall: 5, bands: 42 });
const COLLAR = Object.freeze({ inset: 5, width: 8, rise: 4, bands: 14 });
const CORE = Object.freeze({ lead: 30, tail: 20, headLength: 22, headRise: 8, bands: 22 });
const LABEL = Object.freeze({ maxWidth: 124, wordCap: 150, leaderGap: 5, leaderReach: 16, rowGap: 4 });
const KEY = Object.freeze({ gap: 32, top: 26, tick: 8, textGap: 10, maxWidth: 280, scaleShare: 4 });
const PADDING = 24;

// Light on a round side seen from the front: level 1 is the highlight, -1 the core shadow, at heights from the top
// edge (-1) to the bottom edge (1), where reflected light lifts the last sliver.
const ROUND_LIGHT = Object.freeze([[-1, -0.45], [-0.55, 1], [-0.08, 0.2], [0.45, -0.55], [0.84, -1], [1, -0.55]]);

function lightLevel(height) {
  const upper = ROUND_LIGHT.findIndex(([stop]) => stop >= height);
  if (upper <= 0) return ROUND_LIGHT[Math.max(upper, 0)][1];
  const [fromStop, fromLevel] = ROUND_LIGHT[upper - 1], [toStop, toLevel] = ROUND_LIGHT[upper];
  return fromLevel + ((height - fromStop) / (toStop - fromStop)) * (toLevel - fromLevel);
}

const roundShade = ({ base, light, shade, lit, shaded }) => (height) => {
  const level = lightLevel(height);
  return level >= 0 ? mixHex(base, light, level * lit) : mixHex(base, shade, -level * shaded);
};

const niceBelow = (limit) => {
  const exponent = Math.floor(Math.log10(limit));
  const factor = [5, 2, 1].find((candidate) => Number(`${candidate}e${exponent}`) <= limit);
  return Number(`${factor}e${exponent}`);
};

export function layoutCapacityPipe({ stages, unit }, measureText, localize = englishLabels) {
  const capacities = stages.map((stage) => stage.capacity);
  const largest = Math.max(...capacities), throughput = Math.min(...capacities);
  const format = amountFormatter(capacities, undefined, localize.language);
  const withUnit = (amount) => (unit ? `${format(amount)} ${unit}` : format(amount));
  const radiusOf = (capacity) => roundCoordinate((capacity / largest) * PIPE.maxDiameter / 2);
  const small = (text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: KEY.maxWidth, measureText });
  const constraintPill = measurePill(localize("Constraint"), { size: "sm", measureText });

  const names = stages.map((stage) => wrapLines(stage.title, { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const amounts = capacities.map((capacity) => wrapLines(format(capacity), { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const unused = capacities.map((capacity) => (capacity === throughput ? null : small(localize("{0} unused", [format(capacity - throughput)]))));
  const columnWidth = Math.max(constraintPill.width, ...[...names, ...amounts, ...unused.filter(Boolean)].map((block) => block.width));
  const stageLength = evenCeil(Math.max(PIPE.minStage, columnWidth - PIPE.reducer + 12));
  const pitch = stageLength + PIPE.reducer;

  const maxRadius = PIPE.maxDiameter / 2, coreRadius = radiusOf(throughput);
  const namesHeight = Math.max(...names.map((block) => block.height));
  const axis = PADDING + namesHeight + LABEL.leaderReach + COLLAR.rise + maxRadius;
  const pipeStart = PADDING + CORE.lead + 4;
  const sections = stages.map((stage, index) => {
    const start = pipeStart + index * pitch, radius = radiusOf(stage.capacity);
    return { start, end: start + stageLength, center: start + stageLength / 2, radius, constraint: stage.capacity === throughput, name: names[index], amount: amounts[index], unused: unused[index] };
  });
  const pipeEnd = sections.at(-1).end;
  const coreEnd = roundCoordinate(pipeEnd + sections.at(-1).radius * PIPE.ellipseRatio + CORE.tail);
  const amountsTop = axis + maxRadius + COLLAR.rise + LABEL.leaderReach;
  const amountRowHeight = amounts[0].height + LABEL.rowGap + Math.max(constraintPill.height, TYPE_SCALE.small.lineSpacing);
  const width = evenCeil(Math.max(coreEnd + CORE.headLength, sections.at(-1).center + columnWidth / 2) + PADDING);

  const scaleAmount = niceBelow(largest / KEY.scaleShare);
  const scaleLength = roundCoordinate((scaleAmount / largest) * PIPE.maxDiameter);
  const scaleText = small(localize("Diameter of {0}", [withUnit(scaleAmount)]));
  const legend = [
    { tone: "core", item: measureLegendItem({ label: localize("Throughput of {0}", [withUnit(throughput)]) }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
    { tone: "shell", item: measureLegendItem({ label: localize("Unused capacity") }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
  ];
  const keyHeight = Math.max(scaleLength, scaleText.height, ...legend.map(({ item }) => item.height));
  const scaleWidth = KEY.tick + KEY.textGap + scaleText.width;
  const keyWidth = scaleWidth + legend.reduce((sum, { item }) => sum + KEY.gap + item.width, 0);
  const keyTop = evenCeil(amountsTop + amountRowHeight + KEY.top);
  const keyLeft = roundCoordinate(Math.max(PADDING, (pipeStart + pipeEnd) / 2 - keyWidth / 2));
  let cursor = keyLeft + scaleWidth;
  const legendItems = legend.map(({ tone, item }) => {
    const x = cursor + KEY.gap;
    cursor = x + item.width;
    return { tone, item, x, y: roundCoordinate(keyTop + (keyHeight - item.height) / 2) };
  });

  return {
    width: Math.max(width, evenCeil(keyLeft + keyWidth + PADDING)), height: evenCeil(keyTop + keyHeight + PADDING),
    axis, sections, coreRadius, coreStart: PADDING, coreEnd, namesBottom: PADDING + namesHeight, amountsTop, constraintPill,
    key: { top: keyTop, left: keyLeft, height: keyHeight, scaleLength, scaleText, legendItems },
  };
}

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// The part of a round body from the given height (-1 its top edge, 1 its bottom edge) down to its bottom edge. The body
// follows nodes ({ x, radius }) along the axis, flaring smoothly wherever the radius changes; each end is the half of its
// elliptical rim that bulges left (-1), right (1), or a flat cut (0).
function roundBodyPath({ nodes, axis, startBulge, endBulge }, height) {
  const first = nodes[0], last = nodes.at(-1);
  const reach = Math.sqrt(1 - height * height) * PIPE.ellipseRatio;
  const xAt = (index, at) => nodes[index].x + (index === 0 ? startBulge * reach * first.radius * at : index === nodes.length - 1 ? endBulge * reach * last.radius * at : 0);
  const step = (from, to, at) => {
    const y = (index) => axis + at * nodes[index].radius;
    const target = point(xAt(to, at === height ? 1 : 0), y(to));
    if (nodes[from].radius === nodes[to].radius) return `L${target}`;
    const middle = (nodes[from].x + nodes[to].x) / 2;
    return `C${point(middle, y(from))} ${point(middle, y(to))} ${target}`;
  };
  const rim = (node, bulge, sweep, target) => (bulge === 0 ? `L${target}` : `A${roundCoordinate(node.radius * PIPE.ellipseRatio)} ${node.radius} 0 0 ${sweep} ${target}`);
  const forward = nodes.slice(1).map((_, index) => step(index, index + 1, height));
  const backward = nodes.slice(1).map((_, index) => step(nodes.length - 1 - index, nodes.length - 2 - index, 1));
  const start = point(xAt(0, 1), axis + height * first.radius);
  return [
    `M${start}`, ...forward,
    rim(last, endBulge, endBulge > 0 ? 1 : 0, point(last.x, axis + last.radius)), ...backward,
    rim(first, startBulge, startBulge < 0 ? 1 : 0, start), "Z",
  ].join("");
}

// Paints a round body as overlapping slices from the top edge down, each in the light its height receives.
function RoundBody({ body, bands, shade }) {
  return <g>
    {Array.from({ length: bands }, (_, index) => {
      const height = -1 + (2 * index) / bands;
      return <path key={index} d={roundBodyPath(body, height)} fill={shade(height + 1 / bands)} />;
    })}
  </g>;
}

function FlowHead({ x, axis, radius, bands, shade }) {
  const rise = radius + CORE.headRise;
  return <g>
    {Array.from({ length: bands }, (_, index) => {
      const height = -1 + (2 * index) / bands;
      return <path key={index} d={`M${point(x, axis + height * rise)}L${point(x + CORE.headLength, axis)}L${point(x, axis + rise)}Z`} fill={shade(height + 1 / bands)} />;
    })}
  </g>;
}

function Leader({ x, from, to }) {
  return Math.abs(to - from) >= 6 ? <Connector x1={x} y1={from} x2={x} y2={to} /> : null;
}

export function CapacityPipeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const shellBase = mixHex(accent, colors.surface, 0.66);
  const shades = {
    shell: roundShade({ base: shellBase, light, shade: accent, lit: 0.72, shaded: 0.3 }),
    core: roundShade({ base: accent, light, shade: dark, lit: 0.42, shaded: 0.3 }),
    collar: roundShade({ base: mixHex(accent, colors.surface, 0.58), light, shade: accent, lit: 0.75, shaded: 0.4 }),
    constraintCollar: roundShade({ base: mixHex(accent, dark, 0.14), light, shade: dark, lit: 0.36, shaded: 0.32 }),
  };
  const { axis, sections, coreRadius, key } = layout;
  const first = sections[0], last = sections.at(-1);
  const shell = { axis, startBulge: -1, endBulge: 1, nodes: sections.flatMap(({ start, end, radius }) => [{ x: start, radius }, { x: end, radius }]) };
  const core = { axis, startBulge: -1, endBulge: 0, nodes: [{ x: layout.coreStart + coreRadius * PIPE.ellipseRatio, radius: coreRadius }, { x: layout.coreEnd, radius: coreRadius }] };
  const collars = sections.flatMap(({ start, end, radius, constraint }) => [start + COLLAR.inset, end - COLLAR.inset - COLLAR.width].map((x) => ({
    constraint, body: { axis, startBulge: 1, endBulge: 1, nodes: [{ x, radius: radius + COLLAR.rise }, { x: x + COLLAR.width, radius: radius + COLLAR.rise }] },
  })));
  const rimRadius = first.radius, boreRadius = Math.max(first.radius - PIPE.wall, 1);
  const scaleX = key.left + KEY.tick / 2, scaleTop = roundCoordinate(key.top + (key.height - key.scaleLength) / 2);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <RoundBody body={shell} bands={PIPE.bands} shade={shades.shell} />
    <ellipse cx={first.start} cy={axis} rx={roundCoordinate(rimRadius * PIPE.ellipseRatio)} ry={rimRadius} fill={mixHex(shellBase, light, 0.55)} />
    <ellipse cx={first.start} cy={axis} rx={roundCoordinate(boreRadius * PIPE.ellipseRatio)} ry={boreRadius} fill={mixHex(shellBase, accent, 0.5)} />
    <RoundBody body={core} bands={CORE.bands} shade={shades.core} />
    <ellipse cx={core.nodes[0].x} cy={axis} rx={roundCoordinate(coreRadius * PIPE.ellipseRatio)} ry={coreRadius} fill={mixHex(accent, light, 0.4)} />
    <FlowHead x={layout.coreEnd} axis={axis} radius={coreRadius} bands={CORE.bands} shade={shades.core} />
    {collars.map(({ body, constraint }, index) => <RoundBody key={index} body={body} bands={COLLAR.bands} shade={constraint ? shades.constraintCollar : shades.collar} />)}
    {sections.map((section, index) => {
      const reach = section.radius + COLLAR.rise + LABEL.leaderGap;
      const detailTop = layout.amountsTop + section.amount.height + LABEL.rowGap;
      return <g key={index}>
        <TextLines textLines={section.name} x={section.center} y={layout.namesBottom - section.name.height} anchor="middle" textColor={colors.strong} />
        <Leader x={section.center} from={layout.namesBottom + LABEL.leaderGap} to={axis - reach} />
        <Leader x={section.center} from={axis + reach} to={layout.amountsTop - LABEL.leaderGap} />
        <TextLines textLines={section.amount} x={section.center} y={layout.amountsTop} anchor="middle" textColor={colors.strong} />
        {section.constraint
          ? <Pill pill={layout.constraintPill} x={roundCoordinate(section.center - layout.constraintPill.width / 2)} y={detailTop} color={accent} />
          : <TextLines textLines={section.unused} x={section.center} y={detailTop} anchor="middle" textColor={colors.muted} />}
      </g>;
    })}
    <Connector x1={scaleX} y1={scaleTop} x2={scaleX} y2={scaleTop + key.scaleLength} color={colors.muted} />
    {[scaleTop, scaleTop + key.scaleLength].map((y) => <Connector key={y} x1={key.left} y1={y} x2={key.left + KEY.tick} y2={y} color={colors.muted} />)}
    <TextLines textLines={key.scaleText} x={key.left + KEY.tick + KEY.textGap} y={roundCoordinate(key.top + (key.height - key.scaleText.height) / 2)} />
    {key.legendItems.map(({ tone, item, x, y }) => <LegendItem key={tone} legendItem={item} x={x} y={y} color={tone === "core" ? accent : shellBase} swatchBorder={tone === "shell"} />)}
  </g>;
}
