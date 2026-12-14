import React from "react";
import {
  BADGE_SIZES, Badge, StyleCard, Surface, TYPE_SCALE, TextLines, cardShadowReach, evenCeil, itemColors, mixHex,
  roundCoordinate, stackOffsets, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Text columns: the topic pill, a branch label riding its line, and a sub-item riding its twig.
const TEXT = Object.freeze({ topic: 180, branch: 170, point: 190, wordCap: 420 });
// The tapered trunk from the topic to a branch's line: widths at the topic and where the line begins, and its reach.
const TRUNK = Object.freeze({ start: 18, end: 5, minReach: 76, slope: 0.5, startInset: 10, startSpread: 0.55 });
// The line a branch label rides on: the gap between word and line, and the length past the last word.
const SHELF = Object.freeze({ lift: 5, tail: 14, endWidth: 3 });
// Twigs from a branch's line to its sub-items, and the thin line each sub-item rides on.
const TWIG = Object.freeze({ start: 3, end: 1.6, minReach: 34, slope: 0.45, lift: 4, tail: 10, endWidth: 1.2, pitchGap: 8 });
// How far a twig and an alternate branch move toward the surface, so depth separates neighbours in one accent.
const TONE = Object.freeze({ alternate: 0.32, twig: 0.4 });
const CURVE_SAMPLES = 24;

function wrap(text, maxWidth, style, measureText, treatment) {
  return wrapLines(text, { style, maxWidth, wordCap: TEXT.wordCap * treatment.textScale, measureText });
}

// A branch's sub-items stacked about its line: each item's line sits under its text, offsets relative to the branch line.
function measureTwigs(points, measureText, treatment) {
  const items = points.map((text) => ({ block: wrap(text, TEXT.point, TYPE_SCALE.body, measureText, treatment) }));
  items.forEach((item) => { item.height = item.block.height + TWIG.lift; });
  const offsets = stackOffsets(items.map((item) => item.height), TWIG.pitchGap);
  const total = items.length ? offsets.at(-1) + items.at(-1).height : 0;
  items.forEach((item, index) => { item.lineOffset = offsets[index] + item.height - total / 2; });
  const width = Math.max(0, ...items.map((item) => item.block.width));
  const spread = items.length ? Math.max(...items.map((item) => Math.abs(item.lineOffset))) : 0;
  return { items, total, width, spread };
}

export function layoutTaperedMindMap({ topic, branches }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const topicBlock = wrap(topic, TEXT.topic, style.title, measureText, treatment);
  const topicWidth = evenCeil(topicBlock.width + treatment.padding * 2.4 + shadow);
  const topicHeight = evenCeil(Math.max(topicBlock.height, badgeSize) + treatment.padding * 2 + shadow);

  const measured = branches.map((branch, index) => {
    const label = wrap(branch.label, TEXT.branch, style.title, measureText, treatment);
    const twigs = measureTwigs(branch.points, measureText, treatment);
    const rowHeight = Math.max(label.height, badgeSize);
    const shelfLength = badgeSize + treatment.gap + label.width + SHELF.tail;
    const twigReach = twigs.items.length ? Math.max(TWIG.minReach, twigs.spread * TWIG.slope) : 0;
    const up = Math.max(rowHeight + SHELF.lift, twigs.total / 2);
    const down = Math.max(TRUNK.end, twigs.total / 2);
    return { index, label, twigs, rowHeight, shelfLength, twigReach, up, down };
  });

  // Right side takes the first half in order, clockwise from the top; the left side continues from the bottom up.
  const split = Math.ceil(measured.length / 2);
  const sides = [
    { side: 1, group: measured.slice(0, split) },
    { side: -1, group: measured.slice(split).reverse() },
  ].map((entry) => {
    const offsets = stackOffsets(entry.group.map((branch) => branch.up + branch.down), treatment.gap * 2);
    const height = entry.group.length ? offsets.at(-1) + entry.group.at(-1).up + entry.group.at(-1).down : 0;
    return { ...entry, offsets, height };
  });

  const height = evenCeil(Math.max(topicHeight, ...sides.map((side) => side.height)) + treatment.padding * 2);
  const centerY = height / 2;
  const placedSides = sides.map((entry) => {
    const lines = entry.group.map((branch, at) => centerY - entry.height / 2 + entry.offsets[at] + branch.up);
    const spread = Math.max(0, ...lines.map((y) => Math.abs(y - centerY)));
    const trunkReach = Math.max(TRUNK.minReach, spread * TRUNK.slope);
    const reach = trunkReach + Math.max(0, ...entry.group.map((branch) => branch.shelfLength + branch.twigReach + (branch.twigs.width ? branch.twigs.width + SHELF.tail : 0)));
    return { ...entry, lines, trunkReach, reach };
  });

  const [right, left] = placedSides;
  const centerX = treatment.padding + left.reach + topicWidth / 2;
  const width = evenCeil(centerX + topicWidth / 2 + right.reach + treatment.padding);
  const startBand = (topicHeight - shadow) * TRUNK.startSpread;

  const placed = placedSides.flatMap(({ side, group, lines, trunkReach }) => group.map((branch, at) => {
    const lineY = lines[at];
    const startY = group.length > 1 ? centerY - startBand / 2 + (startBand * at) / (group.length - 1) : centerY;
    const startX = centerX + side * (topicWidth / 2 - TRUNK.startInset);
    const shelfX = centerX + side * (topicWidth / 2 + trunkReach);
    const shelfEnd = shelfX + side * branch.shelfLength;
    const twigX = shelfEnd + side * branch.twigReach;
    return { ...branch, side, lineY, startX, startY, shelfX, shelfEnd, twigX };
  }));

  return { width, height, centerX, centerY, topic: { block: topicBlock, width: topicWidth, height: topicHeight }, branches: placed, treatment, style, shadow, badgeSize };
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

// A horizontal-tangent S-curve from start to end, then a straight run to runEnd, sampled with a width at each point.
function strokeSamples([x0, y0], [x1, y1], runEnd, widths) {
  const reach = (x1 - x0) / 2;
  const curve = Array.from({ length: CURVE_SAMPLES + 1 }, (_, index) => {
    const t = index / CURVE_SAMPLES;
    return { point: cubicPoint([x0, y0], [x0 + reach, y0], [x1 - reach, y1], [x1, y1], t), width: widths.start + (widths.middle - widths.start) * Math.pow(t, 0.8) };
  });
  const run = [0.5, 1].map((t) => ({ point: [x1 + (runEnd - x1) * t, y1], width: widths.middle + (widths.end - widths.middle) * t }));
  return [...curve, ...run];
}

// The filled outline of a tapered stroke: one side forward, a round cap, the other side back.
function taperedPath(samples) {
  const normals = samples.map(({ point }, index) => {
    const before = samples[Math.max(0, index - 1)].point, after = samples[Math.min(samples.length - 1, index + 1)].point;
    const dx = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dx, dy) || 1;
    return [-dy / length, dx / length];
  });
  const offset = (sign) => samples.map(({ point, width }, index) => [roundCoordinate(point[0] + sign * normals[index][0] * width / 2), roundCoordinate(point[1] + sign * normals[index][1] * width / 2)]);
  const forward = offset(1), back = offset(-1).reverse();
  const cap = roundCoordinate(samples.at(-1).width / 2);
  const sweep = samples.at(-1).point[0] >= samples[0].point[0] ? 0 : 1;
  return `M${forward.map((p) => p.join(" ")).join("L")}A${cap} ${cap} 0 0 ${sweep} ${back[0].join(" ")}L${back.slice(1).map((p) => p.join(" ")).join("L")}Z`;
}

function Branch({ branch, source, layout, color, twigColor }) {
  const { treatment, badgeSize } = layout;
  const { side, lineY, shelfX, shelfEnd, twigX } = branch;
  const trunk = taperedPath(strokeSamples([branch.startX, branch.startY], [shelfX, lineY], shelfEnd, { start: TRUNK.start, middle: TRUNK.end, end: SHELF.endWidth }));
  const rowBottom = lineY - SHELF.lift;
  const badgeX = side > 0 ? shelfX : shelfX - badgeSize;
  const labelX = shelfX + side * (badgeSize + treatment.gap);
  return <g>
    {branch.twigs.items.map((item, index) => {
      const y = lineY + item.lineOffset;
      const runEnd = twigX + side * (item.block.width + TWIG.tail);
      return <g key={index}>
        <path d={taperedPath(strokeSamples([shelfEnd, lineY], [twigX, y], runEnd, { start: TWIG.start, middle: TWIG.end, end: TWIG.endWidth }))} fill={twigColor} />
        <TextLines textLines={item.block} x={twigX + side * 2} y={y - TWIG.lift - item.block.height} anchor={side > 0 ? "start" : "end"} />
      </g>;
    })}
    <path d={trunk} fill={color} />
    <Badge icon={source.icon} size={treatment.icon} x={badgeX} y={rowBottom - (branch.rowHeight + badgeSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={branch.label} x={labelX} y={rowBottom - (branch.rowHeight + branch.label.height) / 2} anchor={side > 0 ? "start" : "end"} />
  </g>;
}

export function TaperedMindMapBody({ branches, layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const base = itemColors(branches.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const colors = base.map((color, index) => (options.colors === "palette" || index % 2 === 0 ? color : mixHex(color, theme.colors.surface, TONE.alternate)));
  const { topic, centerX, centerY, treatment, shadow } = layout;
  const topicLeft = centerX - topic.width / 2, topicTop = centerY - topic.height / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.branches.map((branch) => <Branch key={branch.index} branch={branch} source={branches[branch.index]} layout={layout} color={colors[branch.index]} twigColor={mixHex(colors[branch.index], theme.colors.surface, TONE.twig)} />)}
    <StyleCard x={topicLeft} y={topicTop} width={topic.width} height={topic.height} color={accent} treatment={treatment}>
      <TextLines textLines={topic.block} x={topicLeft + (topic.width - shadow) / 2} y={topicTop + (topic.height - shadow - topic.block.height) / 2} anchor="middle" />
    </StyleCard>
  </g>;
}
