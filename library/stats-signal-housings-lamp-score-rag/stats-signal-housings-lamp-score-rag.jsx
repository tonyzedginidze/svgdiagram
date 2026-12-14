import React from "react";
import {
  Connector, Pill, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, evenCeil, extrusionFaces, measurePill, mixHex, roundCoordinate, scopedId, styleGeometry,
  styleText, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

export const LAMP_COUNT = 5;
export const SIGNAL_TONES = Object.freeze(["positive", "warning", "negative"]);

// Depth toward the viewer moves a point this far left and down per unit, so the housings show their top and right sides.
const VIEW = Object.freeze({ left: 0.5, down: 0.34 });
// Each lens has radius lens inside a bezel ring of bezel; lamps sit gap apart inside a housing padded pad, its corners
// rounded corner, depth deep.
const HOUSING = Object.freeze({ lens: 15, bezel: 3, gap: 10, pad: 13, corner: 18, depth: 30 });
// A hood is a curved shell thickness thick wrapping each lamp from the from to the to angle (degrees), standing depth out.
const HOOD = Object.freeze({ thickness: 3, depth: 14, from: -24, to: 204, step: 12 });
// The target pointer juts reach from the housing's rim and is twice half tall.
const POINTER = Object.freeze({ reach: 11, half: 6 });
// Each housing heads a column text wide, columns gap apart; labels start below the floor by top, rows rowGap apart.
const COLUMN = Object.freeze({ text: 124, gap: 16, top: 18, rowGap: 6, scoreGap: 6 });
// The key sits gap below the labels: entries spaced item apart, a mark then its text markGap past it; the mini housing
// is width by height with dots of dot radius.
const KEY = Object.freeze({ gap: 22, item: 28, markGap: 8, width: 12, height: 44, dot: 3 });
// The lens glass: how far its center lightens, its rim deepens, and how strongly the highlight shows lit and unlit.
const GLASS = Object.freeze({ center: 0.5, rim: 0.18, lit: 0.42, unlit: 0.14, unlitInk: 0.35 });

const lampOuter = HOUSING.lens + HOUSING.bezel;
const housingWidth = 2 * (lampOuter + HOUSING.pad);
const housingHeight = 2 * HOUSING.pad + LAMP_COUNT * 2 * lampOuter + (LAMP_COUNT - 1) * HOUSING.gap;
const lampCenter = (index) => HOUSING.pad + lampOuter + index * (2 * lampOuter + HOUSING.gap);
const levelHeight = (target) => lampCenter(target - 1) + lampOuter + HOUSING.gap / 2;

// [a, b, h]: a right along the front, b up from the floor, h toward the viewer, with the front face at h = 0.
const frontProjection = (x, y) => ([a, b, h]) => [roundCoordinate(x + a - h * VIEW.left), roundCoordinate(y - b + h * VIEW.down)];

function arc(center, radius, from, to, step) {
  const count = Math.ceil(Math.abs(to - from) / step);
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = ((from + ((to - from) * index) / count) * Math.PI) / 180;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
}

function roundedRect(width, height, radius) {
  return [
    ...arc([width - radius, radius], radius, -90, 0, 15), ...arc([width - radius, height - radius], radius, 0, 90, 15),
    ...arc([radius, height - radius], radius, 90, 180, 15), ...arc([radius, radius], radius, 180, 270, 15),
  ];
}

// extrusionFaces sees the front plane as its floor and depth as height, so its cap is the front face and its upward
// sides are tops: the largest upward side takes the lit top, and the front face the solid's base color.
function frontSolid(project, ring, near, far) {
  const faces = extrusionFaces(project, [ring], near, far - near);
  const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0));
  const upward = faces.sides.filter((side) => side.facing === "left");
  const top = upward.reduce((largest, side) => (area(side.points) > area(largest.points) ? side : largest), upward[0]);
  return { top: top.points, sides: [...faces.sides.filter((side) => side !== top), { facing: "left", points: faces.top }] };
}

const hoodRing = (center) => {
  const inner = lampOuter, outer = lampOuter + HOOD.thickness;
  return [...arc(center, outer, HOOD.from, HOOD.to, HOOD.step), ...arc(center, inner, HOOD.to, HOOD.from, HOOD.step)];
};

// One housing's body, shadow and hoods with its front face's left edge at x = 0: every housing shares it.
function housingPrototype(floorY) {
  const project = frontProjection(0, floorY), inset = HOUSING.corner / 2;
  return {
    body: frontSolid(project, roundedRect(housingWidth, housingHeight, HOUSING.corner), -HOUSING.depth, 0),
    shadow: [[inset, -HOUSING.depth - 2], [housingWidth - inset, -HOUSING.depth - 2], [housingWidth - inset, 4], [inset, 4]].map(([a, h]) => project([a, 0, h])),
    hoods: Array.from({ length: LAMP_COUNT }, (_, index) => frontSolid(project, hoodRing([housingWidth / 2, lampCenter(index)]), 0, HOOD.depth)).reverse(),
  };
}

function housingAt(x, floorY, item) {
  const project = frontProjection(x, floorY);
  const lamps = Array.from({ length: LAMP_COUNT }, (_, index) => ({ index, lit: index < item.value, center: project([housingWidth / 2, lampCenter(index), 0]) }));
  const target = item.target === undefined ? undefined : (() => {
    const level = levelHeight(item.target);
    const ring = [[0, level], [-POINTER.reach, level - POINTER.half], [-POINTER.reach, level + POINTER.half]];
    return { pointer: frontSolid(project, ring, -HOUSING.depth, 0), line: [project([HOUSING.corner / 2, level, 0]), project([housingWidth - HOUSING.corner / 2, level, 0])] };
  })();
  return { x: roundCoordinate(x), lamps, target };
}

export function layoutSignalHousings({ housings, valueLabel, targetLabel }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const textWidth = Math.max(COLUMN.text, ...housings.flatMap((item) => [wordFitWidth(item.name, style.title, { maxWidth: COLUMN.text, wordCap: Infinity, measureText }), wordFitWidth(item.description, TYPE_SCALE.small, { maxWidth: COLUMN.text, wordCap: Infinity, measureText })]));
  const pitch = textWidth + COLUMN.gap;
  const backRise = Math.ceil(HOUSING.depth * VIEW.down);
  const floorY = padding + backRise + housingHeight;
  const texts = housings.map((item) => {
    const pill = measurePill(item.status, { size: "sm", measureText });
    const score = wrapLines(`${item.value}/${LAMP_COUNT}`, { style: TYPE_SCALE.smallStrong, maxWidth: textWidth, measureText });
    return {
      name: wrapLines(item.name, { style: style.title, maxWidth: textWidth, measureText }),
      pill, score, rowWidth: pill.width + COLUMN.scoreGap + score.width,
      description: wrapLines(item.description, { style: TYPE_SCALE.small, maxWidth: textWidth, measureText }),
    };
  });
  const nameHeight = Math.max(...texts.map((text) => text.name.height));
  const rowHeight = Math.max(...texts.map((text) => Math.max(text.pill.height, text.score.height)));
  const descriptionHeight = Math.max(...texts.map((text) => text.description.height));
  const nameY = floorY + COLUMN.top, rowY = nameY + nameHeight + COLUMN.rowGap, descriptionY = rowY + rowHeight + COLUMN.rowGap;

  const columns = housings.map((item, index) => {
    const center = padding + index * pitch + textWidth / 2;
    const text = texts[index], rowLeft = center - text.rowWidth / 2;
    return {
      index, tone: STATUS_TONES[item.tone], center, text, housing: housingAt(center - housingWidth / 2, floorY, item),
      pillX: roundCoordinate(rowLeft), pillY: roundCoordinate(rowY + (rowHeight - text.pill.height) / 2),
      scoreX: roundCoordinate(rowLeft + text.pill.width + COLUMN.scoreGap), scoreY: roundCoordinate(rowY + (rowHeight - text.score.height) / 2),
    };
  });

  const keyY = descriptionY + descriptionHeight + KEY.gap;
  const valueText = wrapLines(valueLabel, { style: TYPE_SCALE.small, maxWidth: textWidth * 2, wordCap: Infinity, measureText });
  const targetText = targetLabel === undefined ? undefined : wrapLines(targetLabel, { style: TYPE_SCALE.small, maxWidth: textWidth * 2, wordCap: Infinity, measureText });
  const markWidths = [KEY.width, POINTER.reach * 2];
  const entries = [valueText, targetText].map((text, kind) => text && { kind, text, width: markWidths[kind] + KEY.markGap + text.width }).filter(Boolean);
  const keyWidth = entries.reduce((sum, entry) => sum + entry.width, 0) + (entries.length - 1) * KEY.item;
  const rowWidth = housings.length * pitch - COLUMN.gap;
  let keyX = padding + (rowWidth - keyWidth) / 2;
  const key = entries.map((entry) => {
    const placed = { ...entry, x: roundCoordinate(keyX), textX: roundCoordinate(keyX + markWidths[entry.kind] + KEY.markGap), textY: roundCoordinate(keyY + (KEY.height - entry.text.height) / 2) };
    keyX += entry.width + KEY.item;
    return placed;
  });
  return {
    width: evenCeil(padding * 2 + Math.max(rowWidth, keyWidth)), height: evenCeil(keyY + KEY.height + padding),
    prototype: housingPrototype(floorY), columns, nameY, descriptionY, keyY, key,
  };
}

function Lens({ lamp, tone, colors }) {
  const [x, y] = lamp.center;
  const fill = lamp.lit ? `url(#${scopedId("signal-lens", [tone, colors.light])})` : colors.unlit;
  return <g>
    <circle cx={x} cy={y} r={lampOuter} fill={colors.bezel} />
    <circle cx={x} cy={y} r={HOUSING.lens} fill={fill} />
    <ellipse cx={x - HOUSING.lens * 0.32} cy={y - HOUSING.lens * 0.42} rx={HOUSING.lens * 0.46} ry={HOUSING.lens * 0.24} transform={`rotate(-24 ${x - HOUSING.lens * 0.32} ${y - HOUSING.lens * 0.42})`} fill={colors.light} fillOpacity={lamp.lit ? GLASS.lit : GLASS.unlit} />
  </g>;
}

function LensGradient({ tone, colors }) {
  return <radialGradient id={scopedId("signal-lens", [tone, colors.light])} cx="0.42" cy="0.4" r="0.62">
    <stop offset="0" stopColor={mixHex(tone, colors.light, GLASS.center)} />
    <stop offset="0.65" stopColor={tone} />
    <stop offset="1" stopColor={mixHex(tone, colors.ink, GLASS.rim)} />
  </radialGradient>;
}

export function SignalHousingsBody({ layout, options }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const ink = dark ? theme.colors.surface : theme.colors.strong, light = dark ? theme.colors.strong : theme.colors.surface;
  const housing = mixHex(ink, theme.colors.muted, 0.3);
  const colors = { ink, light, housing, bezel: mixHex(housing, ink, 0.45), unlit: mixHex(ink, housing, GLASS.unlitInk) };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = [...new Set(layout.columns.map((column) => column.tone))];
  const bodyId = scopedId("signal-housing", [housing, theme.mode, layout.prototype.shadow.flat().join("_")]);
  const hoodsId = scopedId("signal-hoods", [housing, theme.mode, layout.prototype.shadow.flat().join("_")]);
  return <g>
    <defs>{tones.map((tone) => <LensGradient key={tone} tone={tone} colors={colors} />)}</defs>
    <defs>
      <g id={bodyId}>
        <SolidShadow points={layout.prototype.shadow} kind="contact" />
        <StyleSolid faces={layout.prototype.body} color={housing} treatment={paint} />
      </g>
      <g id={hoodsId}>{layout.prototype.hoods.map((hood, index) => <StyleSolid key={index} faces={hood} color={housing} treatment={paint} />)}</g>
    </defs>
    {layout.columns.map(({ index, tone, housing: solid }) => <g key={index}>
      {solid.target && <StyleSolid faces={solid.target.pointer} color={theme.colors.strong} treatment={paint} />}
      <use href={`#${bodyId}`} transform={`translate(${solid.x} 0)`} />
      {solid.target && <Connector x1={solid.target.line[0][0]} y1={solid.target.line[0][1]} x2={solid.target.line[1][0]} y2={solid.target.line[1][1]} color={light} lineWidth={1.5} dash="dotted" />}
      {solid.lamps.map((lamp) => <Lens key={lamp.index} lamp={lamp} tone={tone} colors={colors} />)}
      <use href={`#${hoodsId}`} transform={`translate(${solid.x} 0)`} />
    </g>)}
    {layout.columns.map(({ index, tone, center, text, pillX, pillY, scoreX, scoreY }) => <g key={index}>
      <TextLines textLines={text.name} x={center} y={layout.nameY} anchor="middle" textColor={theme.colors.strong} />
      <Pill pill={text.pill} x={pillX} y={pillY} color={tone} variant="tint" />
      <TextLines textLines={text.score} x={scoreX} y={scoreY} textColor={theme.colors.strong} />
      <TextLines textLines={text.description} x={center} y={layout.descriptionY} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.key.map((entry) => <g key={entry.kind}>
      {entry.kind === 0 ? <KeyHousing x={entry.x} y={layout.keyY} colors={colors} /> : <KeyPointer x={entry.x} y={layout.keyY + KEY.height / 2} colors={colors} color={theme.colors.strong} />}
      <TextLines textLines={entry.text} x={entry.textX} y={entry.textY} textColor={theme.colors.body} />
    </g>)}
  </g>;
}

// A small housing with its lower lamps lit, keying lamps lit from the bottom as the score.
function KeyHousing({ x, y, colors }) {
  const pitch = KEY.height / LAMP_COUNT;
  return <g>
    <rect x={x} y={y} width={KEY.width} height={KEY.height} rx={KEY.width / 2} fill={colors.housing} />
    {Array.from({ length: LAMP_COUNT }, (_, index) => (
      <circle key={index} cx={x + KEY.width / 2} cy={y + KEY.height - pitch * (index + 0.5)} r={KEY.dot} fill={index < 3 ? colors.light : colors.unlit} />
    ))}
  </g>;
}

// The target pointer beside a stretch of housing rim, keying the target tick.
function KeyPointer({ x, y, colors, color }) {
  const tip = x + POINTER.reach;
  return <g>
    <rect x={tip} y={y - KEY.height / 4} width={POINTER.reach} height={KEY.height / 2} rx={3} fill={colors.housing} />
    <polygon points={`${tip},${y} ${x},${y - POINTER.half} ${x},${y + POINTER.half}`} fill={color} />
  </g>;
}
