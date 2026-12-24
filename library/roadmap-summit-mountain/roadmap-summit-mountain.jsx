import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, Pill, ProgressBar, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measurePill, measureProgressLabel, mixHex, roundCoordinate, seriesColors,
  spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The mountain is width wide at its foot and height tall; its ridge runs from the apex to ridgeFoot of the width right of
// center. Milestones below the summit sit from lowest to highest of the height, alternately right and left of the ridge
// at reach of the slope's half width there.
const MOUNTAIN = Object.freeze({ width: 440, height: 360, ridgeFoot: 0.1, lowest: 0.12, highest: 0.8, reach: 0.52, startAt: -0.2 });
// Facet shades: lit faces mix lit toward the surface at the top, fading by fade toward the foot; shaded faces mix toward
// ink. Each band splits into two triangles shade apart.
const FACET = Object.freeze({ lit: 0.55, litFade: 0.4, dark: 0.08, darkStep: 0.08, split: 0.07 });
// Paler ranges stand behind the mountain at these offsets and sizes of it.
const RANGES = Object.freeze([{ at: -0.42, width: 0.62, height: 0.42 }, { at: 0.46, width: 0.56, height: 0.36 }, { at: -0.3, width: 0.4, height: 0.28 }]);
const GROUND = Object.freeze({ overhang: 60, height: 10 });
const FLAG = Object.freeze({ pole: 40, width: 30, height: 20, wave: 5 });
const ROUTE = Object.freeze({ line: 2.5, under: 5, marker: 7, markerLine: 3 });
// Callouts stand gap px beyond the mountain's side at their height, an icon disc then the text block textGap past it.
const CALLOUT = Object.freeze({ gap: 34, badge: "md", textGap: 12, text: 220, wordCap: 270, lineGap: 4, progress: 150, spread: 18 });

const polygonPath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;

export function layoutSummitMountain({ milestones }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[CALLOUT.badge].badgeSize;
  const blocks = milestones.map((milestone) => {
    const date = milestone.date ? measurePill(milestone.date, { size: "sm", measureText }) : null;
    const title = wrapLines(milestone.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(milestone.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const progress = milestone.progress === undefined ? null : measureProgressLabel(localize.decimal(`${milestone.progress}%`), { measureText });
    const parts = [date?.height, title.height, description.height, progress && Math.max(progress.text.height, 6)].filter(Boolean);
    const width = Math.max(date?.width ?? 0, title.width, description.width, progress ? CALLOUT.progress + progress.width : 0);
    return { date, title, description, progress, width: Math.ceil(width), height: parts.reduce((sum, part) => sum + part, 0) + CALLOUT.lineGap * (parts.length - 1) };
  });
  const sideWidth = Math.max(...blocks.map((block) => block.width)) + badgeSize + CALLOUT.textGap + CALLOUT.gap;
  const half = MOUNTAIN.width / 2;
  const reach = Math.max(half + sideWidth, half + GROUND.overhang);
  const leftReach = Math.max(reach, ...RANGES.map(({ at, width }) => MOUNTAIN.width * (width / 2 - at)));
  const rightReach = Math.max(reach, ...RANGES.map(({ at, width }) => MOUNTAIN.width * (at + width / 2)));
  const cx = Math.ceil(padding + leftReach);
  const flagTop = FLAG.pole + 4;
  const tallestBlock = Math.max(...blocks.map((block) => block.height));
  const apexY = Math.round(padding + Math.max(flagTop, tallestBlock / 2));
  const baseY = apexY + MOUNTAIN.height;
  const ridgeX = (y) => cx + MOUNTAIN.width * MOUNTAIN.ridgeFoot * (y - apexY) / MOUNTAIN.height;
  const halfAt = (y) => half * (y - apexY) / MOUNTAIN.height;

  const count = milestones.length;
  const points = milestones.map((_, index) => {
    if (index === count - 1) return { x: cx, y: apexY, side: -1 };
    const rise = MOUNTAIN.lowest + (MOUNTAIN.highest - MOUNTAIN.lowest) * index / Math.max(1, count - 2);
    const y = baseY - MOUNTAIN.height * rise, side = index % 2 === 0 ? 1 : -1;
    return { x: ridgeX(y) + side * halfAt(y) * MOUNTAIN.reach, y, side };
  });
  const start = [cx + half * MOUNTAIN.startAt * 1.6, baseY];
  const route = [start, ...points.map((point) => [point.x, point.y])];

  const levels = [baseY, ...points.slice(0, -1).map((point) => point.y), apexY];
  const facets = [];
  levels.slice(0, -1).forEach((bottom, band) => {
    const top = levels[band + 1], fade = band / (levels.length - 2);
    const leftBottom = [cx - halfAt(bottom), bottom], leftTop = [cx - halfAt(top), top];
    const rightBottom = [cx + halfAt(bottom), bottom], rightTop = [cx + halfAt(top), top];
    const ridgeBottom = [ridgeX(bottom), bottom], ridgeTop = [ridgeX(top), top];
    const lit = FACET.lit - FACET.litFade * (1 - fade), dark = FACET.dark + FACET.darkStep * (1 - fade);
    facets.push(
      { points: [leftBottom, ridgeBottom, ridgeTop], tone: "lit", mix: lit },
      { points: [leftBottom, ridgeTop, leftTop], tone: "lit", mix: lit + FACET.split },
      { points: [ridgeBottom, rightBottom, rightTop], tone: "dark", mix: dark + FACET.split },
      { points: [ridgeBottom, rightTop, ridgeTop], tone: "dark", mix: dark },
    );
  });

  const sides = [-1, 1].map((side) => {
    const members = points.map((point, index) => ({ point, index })).filter(({ point }) => point.side === side);
    const tops = spreadLabels(members.map(({ point, index }) => ({ center: point.y, height: Math.max(blocks[index].height, badgeSize) })), { top: padding, gap: CALLOUT.spread });
    return members.map(({ point, index }, order) => {
      const block = blocks[index], height = Math.max(block.height, badgeSize), y = tops[order] + height / 2;
      const edge = cx + side * (half + CALLOUT.gap);
      const badgeX = side > 0 ? edge : edge - badgeSize;
      const textX = side > 0 ? badgeX + badgeSize + CALLOUT.textGap : badgeX - CALLOUT.textGap;
      let cursor = y - block.height / 2;
      const at = (part) => {
        const top = cursor;
        cursor += part + CALLOUT.lineGap;
        return roundCoordinate(top);
      };
      return {
        index, block, side, anchor: side > 0 ? "start" : "end",
        leader: { from: [roundCoordinate(point.x + side * ROUTE.marker), roundCoordinate(point.y)], to: [roundCoordinate(side > 0 ? badgeX : badgeX + badgeSize), roundCoordinate(y)] },
        badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX),
        dateY: block.date ? at(block.date.height) : null, titleY: at(block.title.height), descriptionY: at(block.description.height),
        progressY: block.progress ? at(Math.max(block.progress.text.height, 6)) : null,
        bottom: y + height / 2,
      };
    });
  }).flat().sort((first, second) => first.index - second.index);

  const ranges = RANGES.map((range) => {
    const x = cx + half * range.at * 2, w = MOUNTAIN.width * range.width / 2, h = MOUNTAIN.height * range.height;
    return polygonPath([[x - w, baseY], [x, baseY - h], [x + w, baseY]]);
  });
  const flagX = cx, flagY = apexY - FLAG.pole;
  const flag = `M${flagX} ${flagY}C${flagX + FLAG.width * 0.35} ${flagY - FLAG.wave} ${flagX + FLAG.width * 0.65} ${flagY + FLAG.wave} ${flagX + FLAG.width} ${flagY + 2}L${flagX + FLAG.width} ${flagY + FLAG.height}C${flagX + FLAG.width * 0.65} ${flagY + FLAG.height + FLAG.wave - 2} ${flagX + FLAG.width * 0.35} ${flagY + FLAG.height - FLAG.wave} ${flagX} ${flagY + FLAG.height - 2}Z`;
  const contentBottom = Math.max(baseY + GROUND.height, ...sides.map((callout) => callout.bottom));
  return {
    width: evenCeil(cx + rightReach + padding), height: evenCeil(contentBottom + padding),
    cx, apexY, baseY, facets: facets.map((facet) => ({ ...facet, d: polygonPath(facet.points) })), ranges, flag, flagX, flagY,
    ground: { x: cx - half - GROUND.overhang, width: MOUNTAIN.width + GROUND.overhang * 2 },
    route: route.map((point) => point.map(roundCoordinate)), points, callouts: sides, badgeSize,
    icons: milestones.map((milestone) => milestone.icon), progress: milestones.map((milestone) => milestone.progress),
  };
}

export function SummitMountainBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.points.length, { palette: options.palette || colors.palette, theme });
  const rock = colors.accent;
  const routePath = `M${layout.route.map((point) => point.join(" ")).join("L")}`;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.ranges.map((range, index) => <path key={index} d={range} fill={mixHex(colors.edge, colors.soft, index === 2 ? 0.2 : 0.45)} />)}
    <rect x={layout.ground.x} y={layout.baseY} width={layout.ground.width} height={GROUND.height} rx={GROUND.height / 2} fill={colors.edge} />
    {layout.facets.map((facet, index) => <path key={index} d={facet.d} fill={facet.tone === "lit" ? mixHex(rock, colors.surface, facet.mix) : mixHex(rock, colors.strong, facet.mix)} stroke={facet.tone === "lit" ? mixHex(rock, colors.surface, facet.mix) : mixHex(rock, colors.strong, facet.mix)} strokeWidth={0.6} strokeLinejoin="round" />)}
    <path d={routePath} fill="none" stroke={mixHex(rock, colors.strong, 0.45)} strokeWidth={ROUTE.under} strokeLinejoin="round" strokeLinecap="round" />
    <path d={routePath} fill="none" stroke={colors.surface} strokeWidth={ROUTE.line} strokeDasharray="5 4" strokeLinejoin="round" />
    <Connector x1={layout.flagX} y1={layout.flagY} x2={layout.flagX} y2={layout.apexY} color={colors.strong} lineWidth={2} />
    <path d={layout.flag} fill={tones.at(-1)} />
    {layout.callouts.map((callout) => <Connector key={callout.index} x1={callout.leader.from[0]} y1={callout.leader.from[1]} x2={callout.leader.to[0]} y2={callout.leader.to[1]} color={colors.muted} lineWidth={1} dash="dashed" />)}
    {layout.points.map((point, index) => <circle key={index} cx={roundCoordinate(point.x)} cy={roundCoordinate(point.y)} r={ROUTE.marker - ROUTE.markerLine / 2} fill={colors.surface} stroke={tones[index]} strokeWidth={ROUTE.markerLine} />)}
    {layout.callouts.map((callout) => {
      const milestone = callout.block, tone = tones[callout.index];
      const left = callout.side > 0 ? callout.textX : callout.textX - milestone.width;
      return <g key={callout.index}>
        <Badge icon={layout.icons[callout.index]} size={CALLOUT.badge} x={callout.badgeX} y={callout.badgeY} radius="full" color={tone} variant="solid" />
        {milestone.date && <Pill pill={milestone.date} x={callout.side > 0 ? callout.textX : callout.textX - milestone.date.width} y={callout.dateY} color={tone} variant="tint" />}
        <TextLines textLines={milestone.title} x={callout.textX} y={callout.titleY} anchor={callout.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={milestone.description} x={callout.textX} y={callout.descriptionY} anchor={callout.anchor} textColor={colors.muted} />
        {milestone.progress && <ProgressBar x={callout.side > 0 ? left : left + milestone.width - CALLOUT.progress - milestone.progress.width} y={callout.progressY + 4} length={CALLOUT.progress} value={layout.progress[callout.index] / 100} color={tone} label={milestone.progress} />}
      </g>;
    })}
  </g>;
}
