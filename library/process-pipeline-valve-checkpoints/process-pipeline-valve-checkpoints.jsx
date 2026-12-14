import React from "react";
import {
  Badge, Connector, Surface, TYPE_SCALE, TextLines, accentTint, badgeDimensions, evenCeil, itemColors, measureBadgeLabel, mixHex, roundCoordinate, scopedId,
  styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The pipe seen from the side: its diameter, the inlet run before the first valve, the shortest straight run after the
// last one, the centerline radius of the outlet elbow, and the open inlet end's rim and bore.
const PIPE = Object.freeze({
  diameter: 30, // outer diameter of every pipe run, the elbow and the vertical leg
  inlet: 76, // straight run from the open inlet to the first valve's flange
  run: 44, // shortest straight run from the last valve's flange to the elbow
  bend: 26, // centerline radius of the outlet elbow
  rim: 0.22, // half-width of the inlet's elliptical rim per unit of pipe radius
  wall: 3, // wall thickness shown at the open inlet
});
// A valve: its round body seen face on, the seat around the icon, the bolt circle between them, and the neck carrying
// the body's flanges out to the pipe.
const VALVE = Object.freeze({
  radius: 44, // outer radius of the round body
  face: 29, // radius of the light face that seats the icon badge
  bolts: 8, // bolts on the body's bolt circle
  bolt: 2.6, // bolt head radius
  neck: 4, // how far the body's neck runs past its rim before its flange, and how far it rises past the pipe
  badge: "lg", // icon badge in the face
});
// A flanged joint: two plates bolted together across the pipe.
const FLANGE = Object.freeze({
  plate: 5, // thickness of one plate along the pipe
  gap: 1, // gasket gap between the plates
  rise: 9, // how far a plate stands proud of the pipe
  stud: 3, // thickness of a bolt stud
  studReach: 2, // how far a stud's ends show past the plates
});
// The bonnet, stem and spoked handwheel on top of each valve; the wheel is seen from slightly above.
const STEM = Object.freeze({ width: 6, length: 22, bonnetWidth: 20, bonnetHeight: 12, bonnetOverlap: 4 });
const WHEEL = Object.freeze({ rx: 28, ry: 8, rim: 4, spoke: 2.5, spokes: 4, hubRx: 6, hubRy: 3.5 });
// A flow arrow inside a pipe run, and the clear run each side of it.
const FLOW = Object.freeze({ length: 30, margin: 12 });
// The outlet: the collar and tapered nozzle on the vertical leg, the drops falling from it and the pool they fill.
const SPOUT = Object.freeze({ leg: 0, collar: 7, collarRise: 4, nozzle: 9, taper: 5, mouth: 2.5 });
const DROP = Object.freeze({ count: 2, radius: 4.5, height: 13, minGap: 4 });
const POOL = Object.freeze({ rx: 38, ry: 6, ripple: 0.5 });
// Captions sit under every valve and the pool on one shared top line: number, label, description.
const CAPTION = Object.freeze({
  maxWidth: 148, // wrap width of a caption
  columnGap: 20, // smallest gap between neighboring captions
  top: 22, // clearance between a valve body and its number
  lineGap: 6, // gap between number, label and description
  number: "sm", // number badge
});
const PADDING = 20;

// Light across a round pipe seen from the side, from its lit top edge (0) to its bottom edge (1): positive levels mix
// toward the light, negative toward the shade.
const ROUND_PROFILE = Object.freeze([[0, 0.3], [0.22, 0.62], [0.55, 0], [0.86, -0.32], [1, -0.16]]);
// How far a valve's neck and flanges reach along the pipe from its center.
const VALVE_REACH = VALVE.radius + VALVE.neck + 2 * FLANGE.plate + FLANGE.gap;
const JOINT = 2 * FLANGE.plate + FLANGE.gap;

const stageNumber = (index) => String(index + 1).padStart(2, "0");

export function layoutPipelineValves({ stages, outcome }, measureText, options) {
  const text = styleText(options);
  const wrap = (content, style) => wrapLines(content, { style, maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText });
  const numberSize = badgeDimensions(CAPTION.number).badgeSize;
  const captions = stages.map((stage, index) => {
    const number = measureBadgeLabel(stageNumber(index), { size: CAPTION.number, measureText });
    const label = wrap(stage.label, text.title), description = wrap(stage.description, TYPE_SCALE.body);
    return { number, label, description, width: Math.max(numberSize, label.width, description.width), height: numberSize + label.height + description.height + 2 * CAPTION.lineGap };
  });
  const outcomeLabel = wrap(outcome.label, text.title);
  const outcomeDescription = outcome.description === undefined ? null : wrap(outcome.description, TYPE_SCALE.body);
  const outcomeCaption = {
    label: outcomeLabel, description: outcomeDescription,
    width: Math.max(2 * POOL.rx, outcomeLabel.width, outcomeDescription?.width ?? 0),
    height: numberSize + CAPTION.lineGap + outcomeLabel.height + (outcomeDescription ? CAPTION.lineGap + outcomeDescription.height : 0),
  };

  const radius = PIPE.diameter / 2;
  const widest = Math.max(...captions.map(({ width }) => width));
  const pitch = evenCeil(Math.max(2 * VALVE_REACH + FLOW.length + 2 * FLOW.margin, widest + CAPTION.columnGap));
  const axis = PADDING + WHEEL.ry + WHEEL.rim / 2 + STEM.length + VALVE.radius;
  const inletX = PADDING;
  const pipeStart = inletX + roundCoordinate(radius * PIPE.rim);
  const firstX = PADDING + Math.max(PIPE.inlet + VALVE_REACH, captions[0].width / 2);
  const valves = stages.map((stage, index) => ({ index, icon: stage.icon, x: firstX + index * pitch, caption: captions[index] }));
  const last = valves.at(-1);
  const clearance = (last.caption.width + outcomeCaption.width) / 2 + CAPTION.columnGap;
  const bendX = evenCeil(last.x + Math.max(VALVE_REACH + PIPE.run, clearance - PIPE.bend));
  const outletX = bendX + PIPE.bend;

  // Flow arrows ride the free runs between flanges: the inlet, every run between valves, and the outlet run when its
  // length leaves room after the elbow's flange.
  const runs = [
    [pipeStart + radius * PIPE.rim, valves[0].x - VALVE_REACH],
    ...valves.slice(1).map((valve, index) => [valves[index].x + VALVE_REACH, valve.x - VALVE_REACH]),
    [last.x + VALVE_REACH, bendX - JOINT],
  ];
  const arrows = runs.filter(([from, to]) => to - from >= FLOW.length + 2 * FLOW.margin).map(([from, to]) => roundCoordinate((from + to) / 2 - FLOW.length / 2));

  const legTop = axis + PIPE.bend, collarTop = legTop + SPOUT.leg, nozzleTop = collarTop + SPOUT.collar, mouthY = nozzleTop + SPOUT.nozzle;
  const dropZone = DROP.count * DROP.height + (DROP.count + 1) * DROP.minGap;
  const captionTop = evenCeil(Math.max(axis + VALVE.radius + CAPTION.top, mouthY + dropZone + POOL.ry - numberSize / 2));
  const poolY = captionTop + numberSize / 2;
  const fall = poolY - POOL.ry - mouthY, gap = (fall - DROP.count * DROP.height) / (DROP.count + 1);
  const drops = Array.from({ length: DROP.count }, (_, index) => roundCoordinate(mouthY + gap * (index + 1) + DROP.height * index));

  const right = Math.max(outletX + radius + JOINT, outletX + outcomeCaption.width / 2, last.x + last.caption.width / 2);
  const bottom = captionTop + Math.max(outcomeCaption.height, ...captions.map(({ height }) => height));
  return {
    width: evenCeil(right + PADDING), height: evenCeil(bottom + PADDING),
    axis, inletX, pipeStart, valves, arrows, bendX, outletX, legTop, collarTop, nozzleTop, mouthY, drops, poolY, captionTop, numberSize, outcomeCaption,
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

function profileStops(tone, offsetOf) {
  return ROUND_PROFILE.map(([at, level]) => ({ offset: roundCoordinate(offsetOf(at) * 1000) / 1000, color: tone(level) }))
    .sort((a, b) => a.offset - b.offset)
    .map(({ offset, color }) => <stop key={offset} offset={offset} stopColor={color} />);
}

// A round part's light across its box: "down" runs the profile from top to bottom, "left" from the right edge (the
// outside of the elbow, which faces the light) to the left.
function RoundGradient({ id, tone, direction }) {
  const [x1, y1, x2, y2] = direction === "down" ? [0, 0, 0, 1] : [1, 0, 0, 0];
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>{profileStops(tone, (at) => at)}</linearGradient>;
}

// The elbow's light follows its bend: the outer wall, the top of the straight run, stays lit all the way round.
function ElbowGradient({ id, tone, cx, cy, outer }) {
  return <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={outer}>
    {profileStops(tone, (at) => (outer - at * PIPE.diameter) / outer)}
  </radialGradient>;
}

// A bolted flange pair across a pipe running along the given orientation, its first plate starting at "at".
function Flange({ at, axis, orientation, plateFills, studFill }) {
  const radius = PIPE.diameter / 2, span = 2 * (radius + FLANGE.rise);
  const studs = [-1, 1].map((side) => axis + side * (radius + FLANGE.rise / 2) - FLANGE.stud / 2);
  const plates = [at, at + FLANGE.plate + FLANGE.gap];
  const box = (along, across, length, thickness) => (orientation === "horizontal"
    ? { x: along, y: across, width: length, height: thickness } : { x: across, y: along, width: thickness, height: length });
  return <g>
    {plates.map((start, index) => <rect key={start} {...box(start, axis - span / 2, FLANGE.plate, span)} rx={1.5} fill={plateFills[index]} />)}
    {studs.map((across) => <rect key={across} {...box(at - FLANGE.studReach, across, JOINT + 2 * FLANGE.studReach, FLANGE.stud)} rx={1} fill={studFill} />)}
  </g>;
}

function Handwheel({ x, y, tones }) {
  const { rx, ry } = WHEEL;
  const spokes = Array.from({ length: WHEEL.spokes }, (_, index) => {
    const angle = ((45 + (360 / WHEEL.spokes) * index) * Math.PI) / 180;
    return { front: Math.sin(angle) > 0, x2: roundCoordinate(x + rx * Math.cos(angle)), y2: roundCoordinate(y + ry * Math.sin(angle)) };
  });
  const spoke = ({ x2, y2 }) => <line key={`${x2} ${y2}`} x1={x} y1={y} x2={x2} y2={y2} stroke={tones.spoke} strokeWidth={WHEEL.spoke} strokeLinecap="round" />;
  return <g>
    <path d={`M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}`} fill="none" stroke={tones.back} strokeWidth={WHEEL.rim} />
    {spokes.filter(({ front }) => !front).map(spoke)}
    <ellipse cx={x} cy={y} rx={WHEEL.hubRx} ry={WHEEL.hubRy} fill={tones.hub} />
    {spokes.filter(({ front }) => front).map(spoke)}
    <path d={`M${x + rx} ${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}`} fill="none" stroke={tones.front} strokeWidth={WHEEL.rim} strokeLinecap="round" />
    <path d={`M${x + rx - 4} ${y + 3}A${rx - 1} ${ry - 1} 0 0 1 ${x - rx + 4} ${y + 3}`} fill="none" stroke={tones.glint} strokeWidth={1} opacity={0.7} />
  </g>;
}

function Valve({ x, axis, icon, color, ids, tones, steel }) {
  const radius = PIPE.diameter / 2, neckReach = VALVE.radius + VALVE.neck, neckRise = radius + VALVE.neck;
  const badgeSize = badgeDimensions(VALVE.badge).badgeSize;
  const top = axis - VALVE.radius, wheelY = top - STEM.length;
  const bolts = Array.from({ length: VALVE.bolts }, (_, index) => {
    const angle = ((180 / VALVE.bolts + (360 / VALVE.bolts) * index) * Math.PI) / 180, ring = (VALVE.radius + VALVE.face) / 2;
    return [roundCoordinate(x + ring * Math.sin(angle)), roundCoordinate(axis - ring * Math.cos(angle))];
  });
  const flanges = [x - neckReach - JOINT, x + neckReach];
  return <g>
    <rect x={x - neckReach} y={axis - neckRise} width={2 * neckReach} height={2 * neckRise} fill={`url(#${ids.body})`} />
    {flanges.map((at, index) => <Flange key={at} at={at} axis={axis} orientation="horizontal"
      plateFills={index === 0 ? [`url(#${ids.flange})`, `url(#${ids.valveFlange})`] : [`url(#${ids.valveFlange})`, `url(#${ids.flange})`]} studFill={steel.stud} />)}
    <rect x={x - STEM.width / 2} y={wheelY} width={STEM.width} height={top - wheelY} fill={`url(#${ids.rod})`} />
    <rect x={x - STEM.bonnetWidth / 2} y={top - STEM.bonnetHeight + STEM.bonnetOverlap} width={STEM.bonnetWidth} height={STEM.bonnetHeight} rx={2} fill={`url(#${ids.flange})`} />
    <circle cx={x} cy={axis} r={VALVE.radius} fill={`url(#${ids.body})`} stroke={tones.edge} strokeWidth={1} />
    {bolts.map(([bx, by]) => <circle key={`${bx} ${by}`} cx={bx} cy={by} r={VALVE.bolt} fill={tones.bolt} stroke={tones.edge} strokeWidth={0.75} />)}
    <circle cx={x} cy={axis} r={VALVE.face} fill={tones.face} stroke={tones.seat} strokeWidth={2} />
    <Badge icon={icon} size={VALVE.badge} radius="full" x={x - badgeSize / 2} y={axis - badgeSize / 2} color={color} />
    <Handwheel x={x} y={wheelY} tones={tones.wheel} />
  </g>;
}

function Drop({ x, top, fill, glint }) {
  const { radius, height } = DROP, center = top + height - radius;
  const d = `M${x} ${top}C${x + radius * 0.3} ${roundCoordinate(top + height * 0.3)} ${x + radius} ${roundCoordinate(center - radius * 0.6)} ${x + radius} ${roundCoordinate(center)}`
    + `A${radius} ${radius} 0 0 1 ${x - radius} ${roundCoordinate(center)}C${x - radius} ${roundCoordinate(center - radius * 0.6)} ${x - radius * 0.3} ${roundCoordinate(top + height * 0.3)} ${x} ${top}Z`;
  return <g>
    <path d={d} fill={fill} />
    <ellipse cx={roundCoordinate(x - radius * 0.4)} cy={roundCoordinate(center - 0.5)} rx={1.2} ry={2} fill={glint} opacity={0.8} />
  </g>;
}

export function PipelineValveBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const accents = itemColors(layout.valves.length, { ...options, accent, palette: options.palette || colors.palette });
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const toneOf = (base) => (level) => (level >= 0 ? mixHex(base, light, level) : mixHex(base, dark, -level));
  const steelBase = mixHex(colors.line, colors.muted, 0.45), flangeBase = mixHex(steelBase, dark, 0.12);
  const steel = { stud: mixHex(steelBase, dark, 0.45), bore: mixHex(steelBase, dark, 0.5), rim: mixHex(steelBase, light, 0.4) };
  const { axis, valves, bendX, outletX, legTop, collarTop, nozzleTop, mouthY } = layout;
  const radius = PIPE.diameter / 2, outer = PIPE.bend + radius, inner = PIPE.bend - radius;

  const ids = {
    pipe: scopedId("valve-pipe", [steelBase, light, dark]),
    rod: scopedId("valve-rod", [steelBase, light, dark]),
    flange: scopedId("valve-flange", [flangeBase, light, dark]),
    collar: scopedId("valve-collar", [flangeBase, light, dark]),
    elbow: scopedId("valve-elbow", [steelBase, light, dark, bendX, axis]),
  };
  const valveIds = (color) => ({
    ...ids, body: scopedId("valve-body", [color, light, dark]), valveFlange: scopedId("valve-body-flange", [color, light, dark]),
  });
  const distinct = [...new Set(accents)];
  const valveTones = (color) => {
    const tone = toneOf(color);
    return {
      edge: tone(-0.35), bolt: tone(0.55), face: colors.surface, seat: mixHex(color, colors.surface, 0.45),
      wheel: { back: tone(-0.3), front: color, spoke: tone(-0.12), hub: tone(-0.25), glint: tone(0.6) },
    };
  };
  const elbowPath = `M${bendX} ${axis - radius}A${outer} ${outer} 0 0 1 ${bendX + outer} ${axis + PIPE.bend}`
    + `L${bendX + inner} ${axis + PIPE.bend}A${inner} ${inner} 0 0 0 ${bendX} ${axis + radius}Z`;
  const rimRx = roundCoordinate(radius * PIPE.rim), boreRadius = radius - PIPE.wall;
  const mouthRadius = radius - SPOUT.taper;
  const outcomeTop = layout.captionTop + layout.numberSize + CAPTION.lineGap;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <RoundGradient id={ids.pipe} tone={toneOf(steelBase)} direction="down" />
      <RoundGradient id={ids.rod} tone={toneOf(steelBase)} direction="left" />
      <RoundGradient id={ids.flange} tone={toneOf(flangeBase)} direction="down" />
      <RoundGradient id={ids.collar} tone={toneOf(flangeBase)} direction="left" />
      <ElbowGradient id={ids.elbow} tone={toneOf(steelBase)} cx={bendX} cy={axis + PIPE.bend} outer={outer} />
      {distinct.map((color) => <g key={color}>
        <RoundGradient id={valveIds(color).body} tone={toneOf(color)} direction="down" />
        <RoundGradient id={valveIds(color).valveFlange} tone={toneOf(mixHex(color, dark, 0.15))} direction="down" />
      </g>)}
    </defs>

    <rect x={layout.pipeStart} y={axis - radius} width={bendX - layout.pipeStart} height={PIPE.diameter} fill={`url(#${ids.pipe})`} />
    <ellipse cx={layout.pipeStart} cy={axis} rx={rimRx} ry={radius} fill={steel.rim} />
    <ellipse cx={layout.pipeStart} cy={axis} rx={roundCoordinate(boreRadius * PIPE.rim)} ry={boreRadius} fill={steel.bore} />
    <path d={elbowPath} fill={`url(#${ids.elbow})`} />
    <rect x={outletX - radius} y={legTop} width={PIPE.diameter} height={collarTop - legTop + 1} fill={`url(#${ids.rod})`} />
    <polygon points={polygon([[outletX - radius, nozzleTop], [outletX + radius, nozzleTop], [outletX + mouthRadius, mouthY], [outletX - mouthRadius, mouthY]])} fill={`url(#${ids.rod})`} />
    <ellipse cx={outletX} cy={mouthY} rx={mouthRadius} ry={SPOUT.mouth} fill={steel.bore} />
    <rect x={outletX - radius - SPOUT.collarRise} y={collarTop} width={PIPE.diameter + 2 * SPOUT.collarRise} height={SPOUT.collar} rx={1.5} fill={`url(#${ids.collar})`} />
    <Flange at={bendX - JOINT} axis={axis} orientation="horizontal" plateFills={[`url(#${ids.flange})`, `url(#${ids.flange})`]} studFill={steel.stud} />

    {layout.arrows.map((x) => <Connector key={x} x1={x} y1={axis} x2={x + FLOW.length} y2={axis} color={light} head />)}

    {valves.map(({ index, icon, x }) => <Valve key={index} x={x} axis={axis} icon={icon} color={accents[index]} ids={valveIds(accents[index])} tones={valveTones(accents[index])} steel={steel} />)}

    {layout.drops.map((top) => <Drop key={top} x={outletX} top={top} fill={accent} glint={light} />)}
    <ellipse cx={outletX} cy={layout.poolY} rx={POOL.rx} ry={POOL.ry} fill={accentTint(accent, theme)} stroke={accent} strokeWidth={1} />
    <ellipse cx={outletX} cy={layout.poolY} rx={POOL.rx * POOL.ripple} ry={POOL.ry * POOL.ripple} fill="none" stroke={accent} strokeWidth={1} opacity={0.55} />

    {valves.map(({ index, x, caption }) => {
      const labelTop = layout.captionTop + layout.numberSize + CAPTION.lineGap;
      return <g key={index}>
        <Badge label={caption.number} size={CAPTION.number} radius="full" x={x - layout.numberSize / 2} y={layout.captionTop} color={accents[index]} />
        <TextLines textLines={caption.label} x={x} y={labelTop} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={caption.description} x={x} y={labelTop + caption.label.height + CAPTION.lineGap} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.outcomeCaption.label} x={outletX} y={outcomeTop} anchor="middle" textColor={colors.strong} />
    {layout.outcomeCaption.description && <TextLines textLines={layout.outcomeCaption.description} x={outletX} y={outcomeTop + layout.outcomeCaption.label.height + CAPTION.lineGap} anchor="middle" textColor={colors.muted} />}
  </g>;
}
