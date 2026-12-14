import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TitleBlock, anyBoxesOverlap,
  evenCeil, itemColors, placeRadialLabel, pointOnCircle, radialBounds, roundCoordinate,
  styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Tangent circles form one figure-eight route; the crossing gap distinguishes an overpass from a branch.
const LOOP = Object.freeze({ spread: 1.3, minRadius: 104, step: 4, crossingGap: 10, edgeGap: 8, stageMargin: 24 });
// Caption cards share measured dimensions and remain outside both loop discs.
const CAPTION = Object.freeze({ maxWidth: 170, wordCap: 400, apart: 16 });
const DEGREES = 180 / Math.PI;
const TANGENT = Math.acos(1 / LOOP.spread) * DEGREES;
const RIGHT_START = 270 + TANGENT;
const RIGHT_END = 630 - TANGENT;

function arrange(stages, radius, cardWidth, cardHeight, badgeReach, gap, cx = 0, cy = 0) {
  const centers = [roundCoordinate(cx - radius * LOOP.spread), roundCoordinate(cx + radius * LOOP.spread)];
  const counts = [stages.filter((stage) => stage.loop === "first").length, stages.filter((stage) => stage.loop === "second").length];
  const counters = [0, 0];
  const points = stages.map((stage) => {
    const loop = stage.loop === "first" ? 0 : 1;
    const travel = RIGHT_START + LOOP.stageMargin + (RIGHT_END - RIGHT_START - 2 * LOOP.stageMargin) * (counters[loop]++ + 0.5) / counts[loop];
    const angle = loop ? travel : 360 - travel;
    const [x, y] = pointOnCircle({ cx: centers[loop], cy, radius, angle });
    return { loop, angle, x, y };
  });
  const discs = [...centers.map((x) => ({ x, y: cy, radius: radius + gap })), ...points.map(({ x, y }) => ({ x, y, radius: badgeReach + gap }))];
  const cards = points.map((point) => placeRadialLabel({ ...point, offset: badgeReach + gap, width: cardWidth, height: cardHeight, discs }));
  return { centers, points, cards };
}

export function layoutInfinity(loops, stages, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const badgeReach = Math.SQRT2 * iconSize / 2 + LOOP.edgeGap;
  const blocks = stages.map((stage) => wrapTitleBlock(stage, { maxWidth: CAPTION.maxWidth, wordCap: CAPTION.wordCap * treatment.textScale, measureText, style: text }));
  const names = loops.map((name) => wrapLines(name, { style: text.title, maxWidth: CAPTION.maxWidth, wordCap: CAPTION.wordCap * treatment.textScale, measureText }));
  const cardWidth = evenCeil(Math.max(...blocks.map((block) => block.width)) + treatment.padding * 2);
  const cardHeight = evenCeil(Math.max(...blocks.map((block) => block.height)) + treatment.padding * 2);
  const nameWidth = evenCeil(Math.max(...names.map((name) => name.width)) + treatment.padding * 2);
  const nameHeight = evenCeil(Math.max(...names.map((name) => name.height)) + treatment.padding * 2);
  let radius = evenCeil(Math.max(LOOP.minRadius, Math.hypot(nameWidth / 2, nameHeight / 2) + badgeReach + treatment.gap));
  let draft = arrange(stages, radius, cardWidth, cardHeight, badgeReach, treatment.gap);
  while (anyBoxesOverlap(draft.cards, CAPTION.apart + treatment.gap)) {
    radius += LOOP.step;
    draft = arrange(stages, radius, cardWidth, cardHeight, badgeReach, treatment.gap);
  }
  const bounds = radialBounds(draft.cards, draft.points.map(({ x, y }) => ({ x, y, radius: badgeReach })));
  const cx = Math.ceil(-bounds.left + treatment.padding), cy = Math.ceil(-bounds.top + treatment.padding);
  const geometry = arrange(stages, radius, cardWidth, cardHeight, badgeReach, treatment.gap, cx, cy);
  const clearance = Math.asin(badgeReach / radius) * DEGREES;
  const arcs = [];
  for (const loop of [0, 1]) {
    const direction = loop ? 1 : -1;
    const start = loop ? RIGHT_START : 360 - RIGHT_START;
    const end = loop ? RIGHT_END : 360 - RIGHT_END;
    const angles = [start, ...geometry.points.filter((point) => point.loop === loop).map((point) => point.angle), end];
    for (let i = 0; i < angles.length - 1; i++) {
      const from = angles[i] + (i ? direction * clearance : 0);
      const to = angles[i + 1] - (i < angles.length - 2 ? direction * clearance : 0);
      arcs.push({ loop, start: Math.min(from, to), end: Math.max(from, to), ...(loop ? { head: i < angles.length - 2 } : { startHead: i < angles.length - 2 }) });
    }
  }
  const tangent = (loop, angle) => pointOnCircle({ cx: geometry.centers[loop], cy, radius, angle });
  const transitions = [
    { from: tangent(0, 360 - RIGHT_END), to: tangent(1, RIGHT_START) },
    { from: tangent(1, RIGHT_END), to: tangent(0, 360 - RIGHT_START) },
  ];
  return { width: Math.ceil(bounds.right + cx + treatment.padding), height: Math.ceil(bounds.bottom + cy + treatment.padding), cx, cy, radius, badgeReach, iconSize, cardWidth, cardHeight, nameWidth, nameHeight, treatment, blocks, names, arcs, transitions, ...geometry };
}

export function InfinityBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(2, { ...options, palette: options.palette || theme.colors.palette });
  const { width, height, cx, cy, radius, treatment, blocks, names, centers, points, cards, iconSize, cardWidth, cardHeight, nameWidth, nameHeight } = layout;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  const transition = (link, key) => <Connector key={key} x1={link.from[0]} y1={link.from[1]} x2={link.to[0]} y2={link.to[1]} {...line} head />;
  const overpass = layout.transitions[0];
  const dx = overpass.to[0] - overpass.from[0], dy = overpass.to[1] - overpass.from[1], length = Math.hypot(dx, dy);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.surface} border={false} finish="flat" />
    {layout.arcs.map(({ loop, start, end, ...heads }, index) => <Connector key={index} route="arc" arc={{ cx: centers[loop], cy, radius, start, end }} {...heads} {...line} color={colors[loop]} />)}
    {transition(layout.transitions[1], "return")}
    <Connector x1={cx - dx / length * LOOP.crossingGap} y1={cy - dy / length * LOOP.crossingGap} x2={cx + dx / length * LOOP.crossingGap} y2={cy + dy / length * LOOP.crossingGap} lineWidth={LOOP.crossingGap} color={theme.colors.surface} />
    {transition(overpass, "forward")}
    {names.map((name, index) => <StyleCard key={index} x={centers[index] - nameWidth / 2} y={cy - nameHeight / 2} width={nameWidth} height={nameHeight} color={colors[index]} treatment={treatment}>
      <TextLines textLines={name} x={treatment.centered ? centers[index] : centers[index] - nameWidth / 2 + treatment.padding} y={cy - name.height / 2} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>)}
    {points.map((point, index) => <g key={index}>
      <Badge icon={stages[index].icon} x={point.x - iconSize / 2} y={point.y - iconSize / 2} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[point.loop]} />
      <StyleCard x={cards[index].left} y={cards[index].top} width={cardWidth} height={cardHeight} color={colors[point.loop]} treatment={treatment}>
        <TitleBlock titleBlock={blocks[index]} x={cards[index].left + (treatment.centered ? cardWidth / 2 : treatment.padding)} y={cards[index].top + treatment.padding} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>
    </g>)}
  </g>;
}
