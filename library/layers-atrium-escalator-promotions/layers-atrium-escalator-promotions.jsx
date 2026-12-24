import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, countShareText, evenCeil, mixHex,
  roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The building is drawn in a cabinet view: u runs right, z up, and v from the back wall (0) to the cut front (depth);
// a point depth units back shifts shiftX right and shiftY up, so every slab and wall shows its top, front and right face.
const VIEW = Object.freeze({ depth: 20, shiftX: 1.2, shiftY: 0.6 });
// Storeys are pitch tall from slab to slab, slabs slab thick; the back wall is back deep.
const STOREY = Object.freeze({ pitch: 70, slab: 8, back: 2 });
// Side walls are thick wide, with a door opening door tall at every floor.
const WALL = Object.freeze({ thick: 8, door: 28 });
// Every escalator climbs one storey at angle degrees on steps treads; riders stand on every tread but the last, which
// meets the upper landing. Landings run landing past each end, the truss is truss deep below the incline, the handrail
// stands rail above the tread line and turns round a newel at each end.
const ESCALATOR = Object.freeze({ angle: 30, steps: 9, landing: 22, truss: 9, rail: 16.5, railWidth: 2.4, plate: 2.5 });
// The open floor between the left wall's inner face and the first landing, at least clear, and the gap between a
// promotion count and the landing it sits over.
const INTERIOR = Object.freeze({ clear: 16, labelGap: 4, rightClear: 16 });
// A floor opening starts margin before the first rider whose head would come within clearance of the slab above.
const OPENING = Object.freeze({ clearance: 3, margin: 3 });
// Queues on the terraces: the figure nearest the door stands lead from the wall, then one every pitch; the terrace runs
// tail past the farthest figure, and its arrow and count sit arrowRise above the floor, the count labelGap above that.
const QUEUE = Object.freeze({ lead: 12, pitch: 14, tail: 10, arrowRise: 29, labelGap: 2, wallClear: 14 });
// A person figure facing right with its feet at the origin, drawn at scale, height tall and halfWidth either side of
// center once scaled; the far limbs are mixed far toward the surface for depth.
const FIGURE = Object.freeze({
  scale: 1.15, height: 24, halfWidth: 6, head: { x: 0.6, y: -17.6, radius: 3.4 }, torso: { top: -13.2, bottom: -6.8, width: 4.6 }, limb: 2.2, far: 0.45,
  walker: { near: { leg: [3, 0], arm: [2.8, -8.2] }, far: { leg: [-2.8, 0], arm: [-2.4, -8.4] } },
  rider: { near: { leg: [0.9, 0], arm: [4.6, -11] }, far: { leg: [-0.6, 0], arm: [-1.8, -8.6] } },
  shoulder: [0.2, -12.4], hip: [0, -6.8],
});
// Back walls take this much of the edge role over the soft one, so the interior reads as a room.
const BACK_WALL = Object.freeze({ shade: 0.5 });
// Glass balustrades let the riders show through.
const GLASS = Object.freeze({ fill: 0.3, rim: 1 });
// The ledger sits reach right of the building with columns columnGap apart; level names wrap at labelWidth, and each
// level's split bar is bar wide and barHeight tall, barGap under its share.
const LEDGER = Object.freeze({ reach: 30, columnGap: 28, labelWidth: 150, wordCap: 350, headerGap: 10, bar: 84, barHeight: 6, barGap: 4, shareMin: 84 });
// The key sits gap below the building, each swatch swatchGap before its text and entries itemGap apart.
const KEY = Object.freeze({ gap: 18, swatchGap: 6, itemGap: 18, width: 320 });

const RADIANS = (ESCALATOR.angle * Math.PI) / 180;
const RUN = STOREY.pitch / Math.tan(RADIANS);
const TRUSS_FOOT = ESCALATOR.truss / Math.sin(RADIANS);
const HALF_DEPTH = VIEW.depth / 2;

const cabinet = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (VIEW.depth - v) * VIEW.shiftX), roundCoordinate(y - z - (VIEW.depth - v) * VIEW.shiftY)];
const floorTop = (index) => index * STOREY.pitch + STOREY.slab;
const tokenCount = (count, markValue) => count / markValue;

// The first tread whose rider's head would come within clearance of the slab above, seen at the cut front.
function firstOpenTread() {
  const headroom = STOREY.pitch - STOREY.slab - HALF_DEPTH * VIEW.shiftY - OPENING.clearance;
  const rise = STOREY.pitch / ESCALATOR.steps;
  for (let tread = 1; tread < ESCALATOR.steps; tread += 1) if (tread * rise + FIGURE.height > headroom) return tread;
  return ESCALATOR.steps;
}

// The escalator climbing from floor z0, its lower landing ending at start: tread line, truss, step teeth, glass and rail,
// and the foot point of each rider, spread evenly over the treads below the top one.
function buildEscalator(start, z0, riders) {
  const rise = STOREY.pitch / ESCALATOR.steps, run = RUN / ESCALATOR.steps, z1 = z0 + STOREY.pitch, end = start + RUN;
  const treadLine = [[start - ESCALATOR.landing, z0], [start, z0], [end, z1], [end + ESCALATOR.landing, z1]];
  const teeth = [[start, z0]];
  for (let step = 0; step < ESCALATOR.steps; step += 1) teeth.push([start + step * run, z0 + (step + 1) * rise], [start + (step + 1) * run, z0 + (step + 1) * rise]);
  const places = ESCALATOR.steps - 1;
  const treads = Array.from({ length: riders }, (_, index) => 1 + Math.floor(((index + 0.5) * places) / riders));
  return {
    treadLine, teeth,
    truss: [[start, z0], [end, z1], [end + TRUSS_FOOT, z1], [start + TRUSS_FOOT, z0]],
    plates: [[start - ESCALATOR.landing, start], [end, end + ESCALATOR.landing]].map(([left, right]) => ({ left, right, z: left < start + 1 ? z0 : z1 })),
    riders: treads.map((tread) => [start + (tread - 0.5) * run, z0 + tread * rise]),
  };
}

// Everything in u, z grid units before projection; the page placement comes after the extent is known.
function buildAtrium(parameters, labels) {
  const { levels, markValue } = parameters;
  const longestQueue = Math.max(1, ...levels.flatMap((level) => [level.inCount, level.outCount].map((count) => tokenCount(count, markValue))));
  const queueSpan = QUEUE.lead + (longestQueue - 1) * QUEUE.pitch + FIGURE.halfWidth + QUEUE.tail;
  const terraceLeft = Math.ceil(Math.max(queueSpan, QUEUE.tail + labels.inWidth + QUEUE.wallClear));
  const terraceRight = Math.ceil(Math.max(queueSpan, QUEUE.tail + labels.outWidth + QUEUE.wallClear));
  const inside = terraceLeft + WALL.thick;
  const start = Math.ceil(inside + Math.max(INTERIOR.clear + ESCALATOR.landing, INTERIOR.clear + labels.upWidth + INTERIOR.labelGap));
  const end = start + RUN;
  const rightWall = Math.ceil(end + Math.max(ESCALATOR.landing, TRUSS_FOOT) + INTERIOR.rightClear);
  const outside = rightWall + WALL.thick, total = outside + terraceRight;
  const openTread = firstOpenTread(), run = RUN / ESCALATOR.steps;
  const railLimit = ((STOREY.pitch - STOREY.slab - HALF_DEPTH * VIEW.shiftY - ESCALATOR.rail) * run * ESCALATOR.steps) / STOREY.pitch;
  const opening = [start + Math.min((openTread - 0.5) * run - FIGURE.halfWidth - OPENING.margin, railLimit), end + TRUSS_FOOT];

  const slabs = [], walls = [], backs = [];
  levels.forEach((level, index) => {
    const floor = floorTop(index), ceiling = (index + 1) * STOREY.pitch;
    const spans = index > 0 ? [[0, opening[0]], [opening[1], total]] : [[0, total]];
    spans.forEach(([left, right]) => slabs.push({ at: [left, 0, index * STOREY.pitch], size: [right - left, VIEW.depth, STOREY.slab] }));
    backs.push({ at: [inside, 0, floor], size: [rightWall - inside, STOREY.back, ceiling - floor] });
    [terraceLeft, rightWall].forEach((left) => walls.push({ at: [left, 0, floor + WALL.door], size: [WALL.thick, VIEW.depth, ceiling - floor - WALL.door] }));
  });
  slabs.push({ at: [terraceLeft, 0, levels.length * STOREY.pitch], size: [outside - terraceLeft, VIEW.depth, STOREY.slab] });

  const floors = levels.map((level, index) => {
    const floor = floorTop(index);
    const queue = (count, from, direction) => Array.from({ length: tokenCount(count, markValue) }, (_, token) => [from + direction * (QUEUE.lead + token * QUEUE.pitch), floor]);
    const hires = queue(level.inCount, terraceLeft, -1), exits = queue(level.outCount, outside, 1);
    const farHire = hires.length ? hires[hires.length - 1][0] - FIGURE.halfWidth : terraceLeft - QUEUE.lead - FIGURE.halfWidth;
    const farExit = exits.length ? exits[exits.length - 1][0] + FIGURE.halfWidth : outside + QUEUE.lead + FIGURE.halfWidth;
    return {
      floor, hires, exits,
      inArrow: { from: [Math.min(farHire, terraceLeft - QUEUE.wallClear), floor + QUEUE.arrowRise], to: [terraceLeft, floor + QUEUE.arrowRise] },
      outArrow: { from: [outside, floor + QUEUE.arrowRise], to: [Math.max(farExit, outside + QUEUE.wallClear), floor + QUEUE.arrowRise] },
      escalator: index < levels.length - 1 ? buildEscalator(start, floor, tokenCount(levels[index + 1].upCount, markValue)) : null,
      upLabelAt: [start - INTERIOR.labelGap, floor + STOREY.pitch - STOREY.slab - HALF_DEPTH * VIEW.shiftY - OPENING.clearance],
      middle: floor + (STOREY.pitch - STOREY.slab) / 2,
    };
  });
  return { slabs, walls, backs, floors, total, terraceLeft, outside, ground: [[0, 0], [total, 0], [total, VIEW.depth], [0, VIEW.depth]] };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function projectAtrium(atrium, project) {
  const mid = ([u, z]) => project([u, HALF_DEPTH, z]);
  const faces = (box) => boxFaces(project, box.at, box.size);
  const slabs = atrium.slabs.map(faces), walls = atrium.walls.map(faces), backs = atrium.backs.map((box) => faces(box).left);
  const floors = atrium.floors.map((floor) => ({
    hires: floor.hires.map(mid), exits: floor.exits.map(mid),
    inArrow: { from: mid(floor.inArrow.from), to: mid(floor.inArrow.to) }, outArrow: { from: mid(floor.outArrow.from), to: mid(floor.outArrow.to) },
    upLabelAt: mid(floor.upLabelAt), middle: mid([atrium.total, floor.middle])[1],
    escalator: floor.escalator && {
      treadLine: floor.escalator.treadLine.map(mid), teeth: floor.escalator.teeth.map(mid), truss: floor.escalator.truss.map(mid),
      plates: floor.escalator.plates.map((plate) => [mid([plate.left, plate.z]), mid([plate.right, plate.z])]),
      riders: floor.escalator.riders.map(mid),
    },
  }));
  const contact = contactShadow(project, atrium.ground, 0, 3);
  const points = [...slabs, ...walls].flatMap((solid) => [solid.top, solid.left, solid.right].flat());
  return { slabs, walls, backs, floors, contact, extent: extentOf([...points, ...contact]) };
}

// The handrail's outline over a tread line: up the near newel, along the line rail above it, down the far newel.
function railPath(treadLine, rail) {
  const radius = rail / 2, first = treadLine[0], last = treadLine[treadLine.length - 1];
  const raised = treadLine.map(([x, y]) => `${x} ${roundCoordinate(y - rail)}`);
  return `M${first[0]} ${first[1]}A${radius} ${radius} 0 0 1 ${raised[0]}L${raised.slice(1).join("L")}A${radius} ${radius} 0 0 1 ${last[0]} ${last[1]}`;
}

export function layoutAtriumEscalators(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { levels, markValue, unit, upLabel, inLabel, outLabel } = parameters;
  const format = amountFormatter([markValue, ...levels.flatMap((level) => [level.count, level.inCount, level.outCount, level.upCount ?? 0])], undefined, localize.language);
  const countLines = (count) => wrapLines(format(count), { style: TYPE_SCALE.smallStrong, maxWidth: LEDGER.wordCap, wordCap: Infinity, measureText });
  const counts = levels.map((level) => ({ in: countLines(level.inCount), out: countLines(level.outCount), up: level.upCount === undefined ? null : countLines(level.upCount) }));
  const widest = (part) => Math.max(0, ...counts.map((count) => count[part]?.width ?? 0));
  const atrium = buildAtrium(parameters, { inWidth: widest("in"), outWidth: widest("out"), upWidth: widest("up") });

  const wrap = (text, textStyle, maxWidth = LEDGER.labelWidth) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LEDGER.wordCap, measureText });
  const shares = levels.map((level) => countShareText(level.upCount ?? 0, (level.upCount ?? 0) + level.inCount, localize.language));
  const rows = levels.map((level, index) => ({
    label: wrap(level.label, style.title), headcount: wrap(`${format(level.count)} ${unit}`, TYPE_SCALE.small, LEDGER.wordCap), share: wrap(shares[index], style.title),
    split: (level.upCount ?? 0) + level.inCount ? (level.upCount ?? 0) / ((level.upCount ?? 0) + level.inCount) : null,
  }));
  const headers = { label: wrapEyebrow(localize("Level"), { maxWidth: LEDGER.labelWidth, wordCap: LEDGER.wordCap, measureText }), share: wrapEyebrow(localize("Filled from inside"), { maxWidth: LEDGER.wordCap, wordCap: LEDGER.wordCap, measureText }) };
  const labelWidth = Math.ceil(Math.max(headers.label.width, ...rows.flatMap((row) => [row.label.width, row.headcount.width])));
  const shareWidth = Math.ceil(Math.max(LEDGER.shareMin, LEDGER.bar, headers.share.width, ...rows.map((row) => row.share.width)));
  const rowHeight = (row) => Math.max(row.label.height + row.headcount.height, row.share.height + LEDGER.barGap + LEDGER.barHeight);

  const draft = projectAtrium(atrium, cabinet(0, 0));
  const headerHeight = Math.max(headers.label.height, headers.share.height);
  const firstRowTop = Math.min(...draft.floors.map((floor, index) => floor.middle - rowHeight(rows[index]) / 2));
  const top = Math.min(draft.extent.minY, firstRowTop - LEDGER.headerGap - headerHeight);
  const originX = padding - draft.extent.minX, originY = padding - top;
  const project = cabinet(originX, originY), solids = projectAtrium(atrium, project);

  const labelLeft = Math.ceil(solids.extent.maxX + LEDGER.reach), shareLeft = labelLeft + labelWidth + LEDGER.columnGap;
  const ledgerRows = rows.map((row, index) => {
    const top = roundCoordinate(solids.floors[index].middle - rowHeight(row) / 2);
    return { ...row, top, headcountTop: top + row.label.height, barTop: top + row.share.height + LEDGER.barGap };
  });
  const headerTop = roundCoordinate(Math.min(...ledgerRows.map((row) => row.top)) - LEDGER.headerGap - headerHeight);

  const flows = solids.floors.map((floor, index) => ({
    ...floor,
    inCount: { lines: counts[index].in, x: floor.inArrow.from[0], y: roundCoordinate(floor.inArrow.from[1] - QUEUE.labelGap - counts[index].in.height) },
    outCount: { lines: counts[index].out, x: floor.outArrow.to[0], y: roundCoordinate(floor.outArrow.to[1] - QUEUE.labelGap - counts[index].out.height) },
    upCount: floor.escalator && { lines: counts[index + 1].up, x: floor.upLabelAt[0], y: roundCoordinate(floor.upLabelAt[1]) },
  }));

  const keyTop = solids.extent.maxY + KEY.gap, keyStyle = TYPE_SCALE.small;
  const keyRow = Math.max(keyStyle.lineSpacing, FIGURE.height);
  let keyX = solids.extent.minX;
  const keyEntries = [["up", upLabel], ["in", inLabel], ["out", outLabel], [null, localize("{0} per figure: {1}", [unit, format(markValue)])]].map(([kind, text]) => {
    const lines = wrapLines(text, { style: keyStyle, maxWidth: KEY.width, wordCap: Infinity, measureText });
    let swatch = null;
    if (kind) {
      swatch = { kind, at: [roundCoordinate(keyX + FIGURE.halfWidth), roundCoordinate(keyTop + keyRow)] };
      keyX += FIGURE.halfWidth * 2 + KEY.swatchGap;
    }
    const entry = { swatch, lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyRow - lines.height) / 2 + 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });

  const right = Math.max(shareLeft + shareWidth, keyX - KEY.itemGap);
  const bottom = Math.max(keyTop + keyRow, ...ledgerRows.map((row) => row.top + rowHeight(row)));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    solids, flows, ledgerRows, headers, headerTop, keyEntries, columns: { labelLeft, shareLeft, shareRight: shareLeft + shareWidth },
  };
}

function FigureShape({ kind, color }) {
  const theme = useTheme(), pale = mixHex(color, theme.colors.surface, FIGURE.far), pose = FIGURE[kind];
  const limb = (from, to, stroke) => <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={stroke} strokeWidth={FIGURE.limb} strokeLinecap="round" />;
  return <g transform={`scale(${FIGURE.scale})`}>
    {limb(FIGURE.hip, pose.far.leg, pale)}
    {limb(FIGURE.shoulder, pose.far.arm, pale)}
    {limb(FIGURE.hip, pose.near.leg, color)}
    <line x1={0} y1={FIGURE.torso.top} x2={0} y2={FIGURE.torso.bottom} stroke={color} strokeWidth={FIGURE.torso.width} strokeLinecap="round" />
    {limb(FIGURE.shoulder, pose.near.arm, color)}
    <circle cx={FIGURE.head.x} cy={FIGURE.head.y} r={FIGURE.head.radius} fill={color} />
  </g>;
}

function Escalator({ escalator, paint, riderId }) {
  const { colors } = useTheme();
  const steel = mixHex(colors.muted, colors.surface, 0.4), treads = mixHex(colors.muted, colors.surface, 0.62);
  const line = (points) => points.map((point) => point.join(",")).join(" ");
  const glass = `${railPath(escalator.treadLine, ESCALATOR.rail)}L${escalator.treadLine.slice(0, -1).reverse().map(([x, y]) => `${x} ${y}`).join("L")}Z`;
  return <g>
    <StyleShape points={escalator.truss} color={steel} treatment={paint} radius={1} light="upright" />
    <polygon points={line(escalator.teeth)} fill={treads} />
    {escalator.plates.map(([from, to], index) => <rect key={index} x={from[0]} y={from[1] - ESCALATOR.plate} width={roundCoordinate(to[0] - from[0])} height={ESCALATOR.plate} fill={steel} />)}
    {escalator.riders.map(([x, y], index) => <use key={index} href={`#${riderId}`} x={x} y={y} />)}
    <path d={glass} fill={colors.soft} fillOpacity={GLASS.fill} stroke={colors.surface} strokeWidth={GLASS.rim} strokeLinejoin="round" />
    <path d={railPath(escalator.treadLine, ESCALATOR.rail)} fill="none" stroke={colors.strong} strokeWidth={ESCALATOR.railWidth} strokeLinecap="round" strokeLinejoin="round" />
  </g>;
}

export function AtriumEscalatorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const [upColor, inColor] = options.accents ?? [colors.palette[0], colors.palette[1 % colors.palette.length]];
  const outColor = colors.muted;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, columns, headers } = layout;
  const figureId = (kind, color) => scopedId("atrium-figure", [kind, color, FIGURE.height]);
  const ids = { up: figureId("rider", upColor), in: figureId("walker", inColor), out: figureId("walker", outColor) };
  const ink = { up: accentShade(upColor, theme), in: accentShade(inColor, theme), out: colors.body };
  const arrow = (flow, color) => <Connector x1={flow.from[0]} y1={flow.from[1]} x2={flow.to[0]} y2={flow.to[1]} color={color} lineWidth={1.5} head headStyle="open" />;
  return <g>
    <defs>
      <g id={ids.up}><FigureShape kind="rider" color={upColor} /></g>
      <g id={ids.in}><FigureShape kind="walker" color={inColor} /></g>
      <g id={ids.out}><FigureShape kind="walker" color={outColor} /></g>
    </defs>
    <SolidShadow points={solids.contact} kind="contact" />
    {solids.backs.map((face, index) => <StyleShape key={index} points={face} color={mixHex(colors.soft, colors.edge, BACK_WALL.shade)} treatment={paint} radius={0} />)}
    {solids.walls.map((faces, index) => <StyleSolid key={index} faces={faces} color={colors.edge} treatment={paint} />)}
    {solids.slabs.map((faces, index) => <StyleSolid key={index} faces={faces} color={colors.edge} treatment={paint} />)}
    {layout.flows.map((flow, index) => <g key={index}>
      {flow.hires.map(([x, y], token) => <use key={token} href={`#${ids.in}`} x={x} y={y} />)}
      {flow.escalator && <Escalator escalator={flow.escalator} paint={paint} riderId={ids.up} />}
      {flow.exits.map(([x, y], token) => <use key={token} href={`#${ids.out}`} x={x} y={y} />)}
      {arrow(flow.inArrow, inColor)}
      {arrow(flow.outArrow, outColor)}
      <TextLines textLines={flow.inCount.lines} x={flow.inCount.x} y={flow.inCount.y} textColor={ink.in} />
      <TextLines textLines={flow.outCount.lines} x={flow.outCount.x} y={flow.outCount.y} anchor="end" textColor={ink.out} />
      {flow.upCount && <TextLines textLines={flow.upCount.lines} x={flow.upCount.x} y={flow.upCount.y} anchor="end" textColor={ink.up} />}
    </g>)}
    <TextLines textLines={headers.label} x={columns.labelLeft} y={layout.headerTop} textColor={colors.muted} />
    <TextLines textLines={headers.share} x={columns.shareLeft} y={layout.headerTop} textColor={colors.muted} />
    {layout.ledgerRows.map((row, index) => <g key={index}>
      <TextLines textLines={row.label} x={columns.labelLeft} y={row.top} textColor={colors.strong} />
      <TextLines textLines={row.headcount} x={columns.labelLeft} y={row.headcountTop} textColor={colors.muted} />
      <TextLines textLines={row.share} x={columns.shareLeft} y={row.top} textColor={ink.up} />
      {row.split !== null && <g>
        <rect x={columns.shareLeft} y={row.barTop} width={roundCoordinate(LEDGER.bar * row.split)} height={LEDGER.barHeight} fill={upColor} />
        <rect x={roundCoordinate(columns.shareLeft + LEDGER.bar * row.split)} y={row.barTop} width={roundCoordinate(LEDGER.bar * (1 - row.split))} height={LEDGER.barHeight} fill={inColor} />
      </g>}
    </g>)}
    {layout.keyEntries.map((entry, index) => <g key={index}>
      {entry.swatch && <use href={`#${ids[entry.swatch.kind]}`} x={entry.swatch.at[0]} y={entry.swatch.at[1]} />}
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
