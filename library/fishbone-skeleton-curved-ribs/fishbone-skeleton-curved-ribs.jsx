import React from "react";
import {
  Surface, TextLines, TitleBlock, accentTint, evenCeil, mixHex, offsetBand, roundCoordinate, roundedPolygonPath, styleGeometry, styleText, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ cause: 150, category: 160, effect: 140, wordCap: 260 });
// A rib leaves the spine at its column and sweeps back toward the tail by sweep of its height. lead is the bare root
// below the innermost cause, step lengthens each column toward the head, and bend shapes the curve between root and tip.
const RIB = Object.freeze({ sweep: 0.45, lead: 40, step: 14, tipClear: 8, rootHalf: 5, tipHalf: 1.3, knob: 3, samples: 24, labelGap: 8, clearance: 16, bendRun: 0.6, bendRise: 1.1 });
const BARB = Object.freeze({ gap: 6, rootHalf: 1.4, tipHalf: 0.5 });
const SPINE = Object.freeze({ headHalf: 9.5, tailHalf: 4, vertebra: 20, joint: 2, waist: 0.7, neck: 30, corner: 2.5 });
const TAIL = Object.freeze({ rays: 9, spread: 40, long: 58, short: 32, rootHalf: 2.4, tipHalf: 0.7, bow: 0.12 });
// The head's half height falls from the gill edge to the snout as (1 - u^power)^round; the text ends at textReach of its length.
const HEAD = Object.freeze({ padX: 16, padY: 10, textGap: 4, textReach: 0.62, power: 2, round: 0.56, bulge: 9, samples: 28, backSamples: 8, aspect: 1.3, eye: 6.5, eyeAt: 0.72, eyeRise: 0.45, mouthAt: 0.86, mouthDrop: 9, mouthInset: 3 });

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
const headProfile = (u) => (1 - u ** HEAD.power) ** HEAD.round;

function ribCurve(height) {
  const run = height * RIB.sweep;
  const runAt = (t) => run * (RIB.bendRun * t + (1 - RIB.bendRun) * t * t);
  const riseAt = (t) => height * (RIB.bendRise * t - (RIB.bendRise - 1) * t * t);
  const parameterAt = (rise) => (RIB.bendRise - Math.sqrt(RIB.bendRise ** 2 - 4 * (RIB.bendRise - 1) * rise / height)) / (2 * (RIB.bendRise - 1));
  return { run, runAt, riseAt, runAtRise: (rise) => runAt(parameterAt(rise)) };
}

function ribOutline(rootX, spineY, direction, curve) {
  const steps = Array.from({ length: RIB.samples + 1 }, (_, index) => index / RIB.samples);
  const centerline = steps.map((t) => [rootX - curve.runAt(t), spineY + direction * curve.riseAt(t)]);
  const halfWidths = steps.map((t) => RIB.tipHalf + (RIB.rootHalf - RIB.tipHalf) * (1 - t) ** 1.6);
  return polygonPath(offsetBand(centerline, halfWidths).points);
}

function barbOutline(fromX, toX, y) {
  return polygonPath([[fromX, y - BARB.tipHalf], [toX, y - BARB.rootHalf], [toX, y + BARB.rootHalf], [fromX, y + BARB.tipHalf]].map((point) => point.map(roundCoordinate)));
}

function vertebraOutlines(startX, endX, spineY) {
  const count = Math.max(1, Math.round((endX - startX) / SPINE.vertebra)), pitch = (endX - startX) / count;
  const halfAt = (x) => SPINE.tailHalf + (SPINE.headHalf - SPINE.tailHalf) * (x - startX) / (endX - startX);
  return Array.from({ length: count }, (_, index) => {
    const x0 = startX + index * pitch + SPINE.joint / 2, x1 = startX + (index + 1) * pitch - SPINE.joint / 2, middle = (x0 + x1) / 2;
    const corners = [[x0, -halfAt(x0)], [middle, -halfAt(middle) * SPINE.waist], [x1, -halfAt(x1)], [x1, halfAt(x1)], [middle, halfAt(middle) * SPINE.waist], [x0, halfAt(x0)]];
    return roundedPolygonPath(corners.map(([x, offset]) => [roundCoordinate(x), roundCoordinate(spineY + offset)]), SPINE.corner);
  });
}

const tailRays = Array.from({ length: TAIL.rays }, (_, index) => {
  const turn = -1 + 2 * index / (TAIL.rays - 1), angle = turn * TAIL.spread * Math.PI / 180;
  const length = TAIL.short + (TAIL.long - TAIL.short) * Math.abs(turn);
  return { reach: length * Math.cos(angle), drop: length * Math.sin(angle), bow: turn * length * TAIL.bow };
});
const tailReach = Math.max(...tailRays.map((ray) => ray.reach));

function tailOutlines(rootX, spineY) {
  return tailRays.map(({ reach, drop, bow }) => polygonPath(offsetBand(
    [[rootX, spineY], [rootX - reach / 2, spineY + drop / 2 - bow], [rootX - reach, spineY + drop]],
    [TAIL.rootHalf, (TAIL.rootHalf + TAIL.tipHalf) / 2, TAIL.tipHalf],
  ).points));
}

function headOutline(backX, spineY, length, halfHeight) {
  const along = Array.from({ length: HEAD.samples + 1 }, (_, index) => 1 - (1 - index / HEAD.samples) ** 2);
  const top = along.map((u) => [backX + u * length, spineY - halfHeight * headProfile(u)]);
  const bottom = along.slice(0, -1).reverse().map((u) => [backX + u * length, spineY + halfHeight * headProfile(u)]);
  const gill = Array.from({ length: HEAD.backSamples - 1 }, (_, index) => {
    const v = (index + 1) / HEAD.backSamples;
    return [backX - HEAD.bulge * (1 - (2 * v - 1) ** 2), spineY + halfHeight - v * halfHeight * 2];
  });
  return polygonPath([...top, ...bottom, ...gill].map((point) => point.map(roundCoordinate)));
}

export function layoutSkeleton({ effect, groups }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const { padding, gap, textScale } = treatment;
  const wordCap = TEXT.wordCap * textScale;
  const names = groups.map((group) => wrapLines(group.name, { style: style.title, maxWidth: TEXT.category * textScale, wordCap, measureText }));
  const causes = groups.map((group) => group.causes.map((cause) => wrapLines(cause, { style: style.description, maxWidth: TEXT.cause, wordCap: TEXT.wordCap, measureText })));
  const effectBlock = wrapTitleBlock({ title: effect.label, description: effect.description }, { maxWidth: TEXT.effect * textScale, wordCap, measureText, style });

  const causeWidth = Math.ceil(Math.max(0, ...causes.flat().map((block) => block.width)));
  const rowPitch = Math.max(style.description.lineSpacing, ...causes.flat().map((block) => block.height)) + gap - 2;
  const rows = Math.max(1, ...causes.map((list) => list.length));
  const nameHeight = Math.max(...names.map((block) => block.height));
  const columnCount = Math.ceil(groups.length / 2);
  const columns = Array.from({ length: columnCount }, (_, column) => {
    const height = RIB.lead + RIB.step * column + rows * rowPitch + RIB.tipClear;
    const members = [column * 2, column * 2 + 1].filter((index) => index < groups.length);
    return { height, curve: ribCurve(height), members, textWidth: Math.max(causeWidth + BARB.gap, ...members.map((index) => names[index].width)) };
  });
  const tallest = columns[columnCount - 1].height;

  const headHalf = Math.ceil((effectBlock.height / 2 + HEAD.padY) / headProfile(HEAD.textReach));
  const headLength = Math.ceil(Math.max((HEAD.padX + effectBlock.width + HEAD.textGap) / HEAD.textReach, headHalf * 2 * HEAD.aspect));
  const spineY = Math.round(padding + Math.max(nameHeight + RIB.labelGap + tallest, headHalf));

  const rootXs = [];
  columns.forEach((column, index) => {
    const previous = columns[index - 1];
    const leftEdge = previous
      ? rootXs[index - 1] - previous.curve.runAtRise(RIB.lead + RIB.step * index) + RIB.rootHalf + RIB.clearance
      : padding;
    rootXs.push(Math.round(leftEdge + column.textWidth + column.curve.run));
  });
  const tailX = Math.round(padding + tailReach);
  const headBackX = rootXs[columnCount - 1] + SPINE.neck;

  const ribs = groups.map((_, index) => {
    const column = Math.floor(index / 2), direction = index % 2 === 0 ? -1 : 1;
    const { height, curve } = columns[column], rootX = rootXs[column];
    const tipX = roundCoordinate(rootX - curve.run), tipY = spineY + direction * height;
    return {
      outline: ribOutline(rootX, spineY, direction, curve), tipX, tipY,
      name: names[index], nameY: direction < 0 ? tipY - RIB.labelGap - names[index].height : tipY + RIB.labelGap,
      causes: causes[index].map((block, row) => {
        const rise = height - RIB.tipClear - (row + 0.5) * rowPitch, y = roundCoordinate(spineY + direction * rise);
        return { block, textX: tipX - BARB.gap, textY: roundCoordinate(y - block.height / 2), barb: barbOutline(tipX - BARB.gap / 2, rootX - curve.runAtRise(rise), y) };
      }),
    };
  });

  return {
    width: evenCeil(headBackX + headLength + padding),
    height: evenCeil(spineY * 2),
    spineY, ribs, effectBlock, headBackX, headLength, headHalf,
    vertebrae: vertebraOutlines(tailX, headBackX - HEAD.bulge + SPINE.joint, spineY),
    tail: tailOutlines(tailX, spineY),
    head: headOutline(headBackX, spineY, headLength, headHalf),
  };
}

export function SkeletonBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const bone = mixHex(colors.line, colors.muted, 0.45);
  const { spineY, headBackX, headLength, headHalf } = layout;
  const eyeX = roundCoordinate(headBackX + headLength * HEAD.eyeAt), eyeY = roundCoordinate(spineY - headHalf * headProfile(HEAD.eyeAt) * HEAD.eyeRise);
  const snoutX = headBackX + headLength - HEAD.mouthInset, mouthX = roundCoordinate(headBackX + headLength * HEAD.mouthAt);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g fill={bone}>
      {layout.tail.map((ray, index) => <path key={index} d={ray} />)}
      {layout.ribs.map((rib, index) => <g key={index}>
        <path d={rib.outline} />
        <circle cx={rib.tipX} cy={rib.tipY} r={RIB.knob} />
        {rib.causes.map((cause, row) => <path key={row} d={cause.barb} />)}
      </g>)}
      {layout.vertebrae.map((vertebra, index) => <path key={index} d={vertebra} />)}
    </g>
    <path d={layout.head} fill={accentTint(accent, theme)} stroke={accent} strokeWidth={1.5} strokeLinejoin="round" />
    <circle cx={eyeX} cy={eyeY} r={HEAD.eye} fill={colors.surface} stroke={accent} strokeWidth={1.5} />
    <path d={`M${snoutX} ${spineY}Q${roundCoordinate((snoutX + mouthX) / 2)} ${spineY + 2} ${mouthX} ${spineY + HEAD.mouthDrop}`} fill="none" stroke={accent} strokeWidth={1.5} strokeLinecap="round" />
    <TitleBlock titleBlock={layout.effectBlock} x={headBackX + HEAD.padX} y={roundCoordinate(spineY - layout.effectBlock.height / 2)} />
    {layout.ribs.map((rib, index) => <g key={index}>
      <TextLines textLines={rib.name} x={rib.tipX + RIB.knob} y={rib.nameY} anchor="end" textColor={colors.strong} />
      {rib.causes.map((cause, row) => <TextLines key={row} textLines={cause.block} x={cause.textX} y={cause.textY} anchor="end" />)}
    </g>)}
  </g>;
}
