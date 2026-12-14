import React from "react";
import {
  Connector, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measureLines, mixHex, roundCoordinate, roundedRectPath, scopedId, seriesColors, styleGeometry, styleText, textOn,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The arrow flies left to right along cy: a round shaft of radius, fletching length long at its tail, and a broadhead
// whose tip sticks in the target's bull.
const SHAFT = Object.freeze({ radius: 4.5, edge: 0.5 });
const FLETCH = Object.freeze({ length: 72, height: 26, set: 10, middle: 5, nock: 7 });
const HEAD = Object.freeze({ length: 40, halfWidth: 13, ferrule: 12 });
// Each pennant hangs from a sleeve wrapped round the shaft: a swallow-tailed flag width wide and height long, its sides
// waving by wave px over waves periods, its number centered numberAt down its length.
const PENNANT = Object.freeze({ width: 78, height: 104, notch: 26, sleeve: 18, sleeveOver: 4, wave: 3, waves: 0.8, samples: 14, numberAt: 0.36, fold: 9, edgeShade: 0.2 });
// The target is a short drum seen from its face: rings concentric ellipses depth times as wide as tall, thickness px deep.
const TARGET = Object.freeze({ radius: 58, depth: 0.36, thickness: 20, rings: 5 });
const LABEL = Object.freeze({ width: 170, textGap: 26, stem: 16, titleGap: 3, goalWidth: 150, goalGap: 12 });
const GAP = Object.freeze({ tail: 36, head: 48, pennants: 34 });
const SHADOW = Object.freeze({ x: 4, y: 5, opacity: 0.08 });

const pointsPath = (points) => `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
const wave = (t) => PENNANT.wave * Math.sin(2 * Math.PI * PENNANT.waves * t);

function pennantShape(center, top) {
  const half = PENNANT.width / 2, ts = Array.from({ length: PENNANT.samples + 1 }, (_, index) => index / PENNANT.samples);
  const left = ts.map((t) => [center - half + wave(t), top + t * PENNANT.height]);
  const right = ts.map((t) => [center + half + wave(t), top + t * PENNANT.height]).reverse();
  const notch = [center + wave(1), top + PENNANT.height - PENNANT.notch];
  return { outline: pointsPath([...left, notch, ...right]), notch: notch.map(roundCoordinate) };
}

export function layoutArrowPennants({ steps, goal }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.display, measureText });
    return { title, description, number, above: index % 2 === 0, width: Math.max(title.width, description.width), height: title.height + LABEL.titleGap + description.height };
  });
  const goalText = wrapLines(goal, { style: style.title, maxWidth: LABEL.goalWidth, wordCap: Infinity, measureText });
  const goalAbove = !labels.at(-1).above;
  const labelWidth = Math.max(...labels.map((label) => label.width));
  const pitch = Math.ceil(Math.max(PENNANT.width + GAP.pennants, (labelWidth + LABEL.textGap) / 2));

  const sleeveHalf = PENNANT.sleeve / 2;
  const reachUp = Math.max(...labels.filter((label) => label.above).map((label) => label.height)) + LABEL.stem + sleeveHalf;
  const reachDown = Math.max(0, ...labels.filter((label) => !label.above).map((label) => label.height + LABEL.stem));
  const goalReach = TARGET.radius + LABEL.goalGap + goalText.height;
  const cy = Math.round(padding + Math.max(reachUp, FLETCH.height + SHAFT.radius, TARGET.radius, goalAbove ? goalReach : 0));
  const flagTop = cy + sleeveHalf;
  const flagBottom = flagTop + PENNANT.height;

  const tail = padding + FLETCH.set;
  const firstCenter = Math.ceil(Math.max(tail + FLETCH.length + GAP.tail + PENNANT.width / 2, padding + labels[0].width / 2));
  const pennants = labels.map((label, index) => {
    const center = firstCenter + pitch * index, shape = pennantShape(center, flagTop);
    const sleeveWidth = PENNANT.width + PENNANT.sleeveOver * 2;
    const blockTop = label.above ? cy - sleeveHalf - LABEL.stem - label.height : flagBottom + LABEL.stem;
    return {
      ...label, index, center, ...shape,
      sleeve: roundedRectPath({ x: center - sleeveWidth / 2, y: cy - sleeveHalf, width: sleeveWidth, height: PENNANT.sleeve, radius: sleeveHalf / 1.5 }),
      fold: { x: center - PENNANT.width / 2 - PENNANT.wave, y: flagTop, width: PENNANT.width + PENNANT.wave * 2, height: PENNANT.fold },
      numberX: roundCoordinate(center + wave(PENNANT.numberAt)), numberY: roundCoordinate(flagTop + PENNANT.height * PENNANT.numberAt - label.number.height / 2),
      stem: label.above ? { from: [center, cy - sleeveHalf], to: [center, blockTop + label.height] } : { from: shape.notch, to: [shape.notch[0], blockTop] },
      titleY: roundCoordinate(blockTop),
    };
  });

  const goalHalf = Math.max(goalText.width / 2, TARGET.radius * TARGET.depth + TARGET.thickness / 2);
  const lastCenter = pennants.at(-1).center;
  const sameSide = pennants.length > 1 ? pennants.at(-2).center + labelWidth / 2 + LABEL.textGap + goalHalf : 0;
  const rx = TARGET.radius * TARGET.depth;
  const pennantEnd = lastCenter + PENNANT.width / 2 + PENNANT.wave;
  const clearFlags = goalAbove ? 0 : pennantEnd + LABEL.textGap + goalText.width / 2;
  const goalX = Math.ceil(Math.max(lastCenter + PENNANT.width / 2 + GAP.head + HEAD.length + TARGET.thickness / 2, sameSide, clearFlags));
  const tx = goalX - TARGET.thickness / 2;
  const headBase = tx - HEAD.length;
  const ry = TARGET.radius, back = tx + TARGET.thickness;
  const rings = Array.from({ length: TARGET.rings }, (_, index) => {
    const share = 1 - index / TARGET.rings;
    return { rx: roundCoordinate(rx * share), ry: roundCoordinate(ry * share) };
  });
  const side = `M${tx} ${cy - ry}L${back} ${cy - ry}A${roundCoordinate(rx)} ${ry} 0 0 1 ${back} ${cy + ry}L${tx} ${cy + ry}A${roundCoordinate(rx)} ${ry} 0 0 0 ${tx} ${cy - ry}Z`;
  const goalY = goalAbove ? cy - goalReach : cy + ry + LABEL.goalGap;

  const shaftTop = cy - SHAFT.radius, shaftBottom = cy + SHAFT.radius;
  const vane = (sign) => {
    const edge = sign < 0 ? shaftTop : shaftBottom, h = sign * FLETCH.height;
    return `M${tail + FLETCH.length} ${edge}C${roundCoordinate(tail + FLETCH.length * 0.6)} ${roundCoordinate(edge + h * 0.12)} ${roundCoordinate(tail + FLETCH.length * 0.28)} ${roundCoordinate(edge + h * 0.8)} ${roundCoordinate(tail - FLETCH.set * 0.6)} ${edge + h}L${tail + FLETCH.set} ${edge}Z`;
  };
  const middleTop = shaftTop - FLETCH.middle, middleBottom = shaftBottom + FLETCH.middle, rear = roundCoordinate(tail - FLETCH.set * 0.6);
  const front = roundCoordinate(tail + FLETCH.length * 0.92), bend = roundCoordinate(tail + FLETCH.length * 0.45), shoulder = roundCoordinate(tail + FLETCH.length * 0.2);
  const middleVane = `M${front} ${cy}Q${bend} ${middleTop} ${shoulder} ${middleTop}L${rear} ${middleTop}L${roundCoordinate(tail + FLETCH.set * 0.4)} ${cy}L${rear} ${middleBottom}L${shoulder} ${middleBottom}Q${bend} ${middleBottom} ${front} ${cy}Z`;
  const arrow = {
    shaft: { x: tail - FLETCH.nock, y: shaftTop, width: headBase - tail + FLETCH.nock, height: SHAFT.radius * 2 },
    nock: roundedRectPath({ x: tail - FLETCH.nock - 2, y: shaftTop - 1, width: FLETCH.nock + 2, height: SHAFT.radius * 2 + 2, radius: SHAFT.radius }),
    vanes: [vane(-1), vane(1)], middleVane,
    ferrule: roundedRectPath({ x: headBase - HEAD.ferrule, y: shaftTop - 1, width: HEAD.ferrule + 4, height: SHAFT.radius * 2 + 2, radius: 2 }),
    headUpper: pointsPath([[headBase, cy], [headBase - 4, cy - HEAD.halfWidth], [tx, cy]]),
    headLower: pointsPath([[headBase, cy], [tx, cy], [headBase - 4, cy + HEAD.halfWidth]]),
  };

  const right = Math.max(back + rx, goalX + goalText.width / 2, ...pennants.map((pennant) => pennant.center + pennant.width / 2)) + SHADOW.x;
  const bottom = Math.max(flagBottom + reachDown, cy + ry, goalAbove ? 0 : goalY + goalText.height) + SHADOW.y;
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    cy, pennants, arrow, goal: { text: goalText, x: goalX, y: roundCoordinate(goalY) },
    target: { tx, side, rings, back },
  };
}

function Gradient({ id, stops, horizontal = false }) {
  return <linearGradient id={id} x1="0" y1="0" x2={horizontal ? "1" : "0"} y2={horizontal ? "0" : "1"}>
    {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

export function ArrowPennantsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const ink = theme.mode === "dark" ? colors.soft : colors.strong;
  const fills = seriesColors(layout.pennants.length, { palette: options.palette || colors.palette, theme });
  const { arrow, target, cy } = layout;
  const steel = mixHex(colors.muted, colors.edge, 0.3), steelEdge = mixHex(steel, ink, 0.45);
  const accent = colors.accent, accentEdge = mixHex(accent, ink, 0.25);
  const gradient = (prefix, stops, horizontal) => ({ id: scopedId(prefix, stops.flat()), stops, horizontal });
  const shaft = gradient("pennant-shaft", [[0, mixHex(steel, colors.surface, 0.55)], [0.4, steel], [1, mixHex(steel, ink, 0.4)]]);
  const drum = gradient("pennant-drum", [[0, mixHex(accent, ink, 0.18)], [1, mixHex(accent, ink, 0.45)]], true);
  const fold = gradient("pennant-fold", [[0, ink, 0.22], [1, ink, 0]]);
  const flags = layout.pennants.map((_, index) => {
    const fill = fills[index];
    return {
      fill, edge: mixHex(fill, ink, PENNANT.edgeShade),
      cloth: gradient("pennant-cloth", [[0, mixHex(fill, ink, 0.1)], [0.32, mixHex(fill, colors.surface, 0.16)], [0.62, fill], [1, mixHex(fill, ink, 0.14)]], true),
      sleeve: gradient("pennant-sleeve", [[0, mixHex(fill, colors.surface, 0.3)], [0.45, mixHex(fill, ink, 0.12)], [1, mixHex(fill, ink, 0.32)]]),
    };
  });
  const gradients = [shaft, drum, fold, ...flags.flatMap((flag) => [flag.cloth, flag.sleeve])];
  const unique = [...new Map(gradients.map((entry) => [entry.id, entry])).values()];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>{unique.map((entry) => <Gradient key={entry.id} {...entry} />)}</defs>
    {theme.mode !== "dark" && <g fill={colors.strong} opacity={SHADOW.opacity} transform={`translate(${SHADOW.x} ${SHADOW.y})`}>
      <path d={target.side} />
      <ellipse cx={target.tx} cy={cy} rx={target.rings[0].rx} ry={target.rings[0].ry} />
      {layout.pennants.map((pennant) => <path key={pennant.index} d={pennant.outline} />)}
    </g>}
    <path d={target.side} fill={`url(#${drum.id})`} stroke={accentEdge} strokeWidth={1} />
    {target.rings.map((ring, index) => <ellipse key={index} cx={target.tx} cy={cy} rx={ring.rx} ry={ring.ry} fill={index % 2 ? colors.surface : accent} stroke={index ? "none" : accentEdge} strokeWidth={1} />)}
    <rect {...arrow.shaft} fill={`url(#${shaft.id})`} stroke={steelEdge} strokeWidth={SHAFT.edge} />
    <path d={arrow.nock} fill={steelEdge} />
    <path d={arrow.vanes[1]} fill={accentShade(accent, theme)} stroke={accentEdge} strokeWidth={1} strokeLinejoin="round" />
    <path d={arrow.vanes[0]} fill={accent} stroke={accentEdge} strokeWidth={1} strokeLinejoin="round" />
    <path d={arrow.middleVane} fill={mixHex(accent, colors.surface, 0.35)} stroke={accentEdge} strokeWidth={1} strokeLinejoin="round" />
    {layout.pennants.map((pennant) => {
      const flag = flags[pennant.index];
      return <g key={pennant.index}>
        <path d={pennant.outline} fill={`url(#${flag.cloth.id})`} stroke={flag.edge} strokeWidth={1} strokeLinejoin="round" />
        <rect {...pennant.fold} fill={`url(#${fold.id})`} />
        <path d={pennant.sleeve} fill={`url(#${flag.sleeve.id})`} stroke={flag.edge} strokeWidth={1} />
        <TextLines textLines={pennant.number} x={pennant.numberX} y={pennant.numberY} anchor="middle" textColor={textOn(flag.fill)} />
        <Connector x1={pennant.stem.from[0]} y1={pennant.stem.from[1]} x2={pennant.stem.to[0]} y2={pennant.stem.to[1]} color={flag.edge} lineWidth={1.5} />
        <TextLines textLines={pennant.title} x={pennant.center} y={pennant.titleY} anchor="middle" textColor={accentShade(flag.fill, theme)} />
        <TextLines textLines={pennant.description} x={pennant.center} y={pennant.titleY + pennant.title.height + LABEL.titleGap} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
    <path d={arrow.ferrule} fill={steel} stroke={steelEdge} strokeWidth={1} />
    <path d={arrow.headLower} fill={mixHex(steel, ink, 0.3)} stroke={steelEdge} strokeWidth={1} strokeLinejoin="round" />
    <path d={arrow.headUpper} fill={mixHex(steel, colors.surface, 0.35)} stroke={steelEdge} strokeWidth={1} strokeLinejoin="round" />
    <TextLines textLines={layout.goal.text} x={layout.goal.x} y={layout.goal.y} anchor="middle" textColor={accentShade(accent, theme)} />
  </g>;
}
