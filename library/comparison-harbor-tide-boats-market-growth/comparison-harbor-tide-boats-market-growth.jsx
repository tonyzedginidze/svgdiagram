import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, intersectParts, measureLines, mixHex, paletteColor,
  prismFaceFills, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A cabinet view: the front plane of the harbor is drawn true to scale, and each unit of depth behind it shifts the page
// dx right and dy up, so the water's surface, the decks and the quay show behind the front.
const VIEW = Object.freeze({ dx: 0.5, dy: 0.3 });
// One boat's hull: length, height from keel to deck, beam (depth), the topsides from the load line up to the deck, the
// keel's inset from the bow and the stern, the sheer's rise at the bow and the share of the length it spans.
const HULL = Object.freeze({ length: 108, height: 70, beam: 32, freeboard: 18, keelFore: 22, keelAft: 8, sheer: 7, sheerSpan: 0.1, bowSamples: 6 });
// The wheelhouse on deck: its span as shares of the hull length, its height and inset from the hull's sides, and its
// window's inset, drop from the roof and height.
const CABIN = Object.freeze({ from: 0.52, to: 0.84, height: 26, inset: 5, window: { inset: 5, top: 6, height: 7 } });
// The mast: its position as a share of the hull length, width, and the gap between the flag's foot and the deck.
const MAST = Object.freeze({ at: 0.12, width: 4, clearance: 50 });
// Flags: the text's wrap width, padding, the gap between name and figures, the board's depth and its drop from the
// masthead.
const FLAG = Object.freeze({ textWidth: 96, padX: 8, padY: 6, lineGap: 2, depth: 3, drop: 2 });
// The vertical scale: the height, in px, that the largest difference from the reference takes (kept below the hull's
// draft under its load line so every boat still floats), and the most px one percentage point may take.
const SCALE = Object.freeze({ reach: 40, max: 14 });
// The basin: the water between the quay and the boats' backs, the water beyond the staff and the last boat, the seabed's
// clearance under the deepest keel and its thickness.
const BASIN = Object.freeze({ back: 26, margin: 12, clearance: 12, seabed: 8 });
// Boats: the gap from the staff to the first hull and between neighbours, beyond each one's receding side.
const BOAT = Object.freeze({ lead: 18, gap: 12 });
// The quay wall behind the basin: its depth and how far its top stands above the water; bollards' width and height,
// and their positions as shares of the hull length.
const QUAY = Object.freeze({ depth: 22, above: 22 });
const BOLLARD = Object.freeze({ width: 7, height: 9, depth: 7, at: [0.08, 0.9] });
// The tide staff: its depth, tick length, the padding around tick labels, the smallest page gap between ticks, the
// staff's height above the highest load line or water and the margin kept clear at its ends.
const STAFF = Object.freeze({ depth: 8, tick: 7, pad: 5, tickGap: 20, headroom: 26, margin: 6 });
// The plate naming the reference: its text width, padding, gap to the water and line gaps.
const PLATE = Object.freeze({ textWidth: 150, pad: 10, gap: 22, lineGap: 4 });
// Water material: the hue's mix toward the theme surface and each face's opacity.
const WATER = Object.freeze({ tint: 0.3, top: 0.82, front: 0.72, right: 0.8, rim: 0.7 });
// Material mixes from the theme's roles: topsides, bottom paint, wheelhouse window, mast, quay, seabed, staff board.
const TONE = Object.freeze({ topsides: 0.2, bottom: 0.45, window: 0.4, mast: 0.25, quay: 0.3, seabed: 0.6, staff: 0.5 });
const TICK_STEPS = Object.freeze([1, 2, 2.5, 5]);

const FAR = 1e5;
const FRONT = BASIN.back + HULL.beam;

const cabinet = (x, y) => ([a, b, c]) => [roundCoordinate(x + a + (FRONT - c) * VIEW.dx), roundCoordinate(y - b - (FRONT - c) * VIEW.dy)];
const rect = (a0, b0, a1, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];

// The hull's profile in [along, up] from its bow at the keel: a flat keel, a raked stern, a flat deck that sweeps up
// toward the bow, and a curved stem back down to the keel.
function hullProfile() {
  const { length: L, height: H, keelFore, keelAft, sheer, sheerSpan, bowSamples } = HULL;
  const bowTop = [0, H + sheer], control = [2, H * 0.3], foot = [keelFore, 0];
  const stem = Array.from({ length: bowSamples }, (_, step) => {
    const t = (step + 1) / (bowSamples + 1);
    return [0, 1].map((axis) => (1 - t) ** 2 * bowTop[axis] + 2 * (1 - t) * t * control[axis] + t ** 2 * foot[axis]);
  });
  return [foot, [L - keelAft, 0], [L, H], [L * sheerSpan, H], [(L * sheerSpan) / 2, H + sheer * 0.35], bowTop, ...stem];
}

// Horizontal bands of a ring between successive levels, each as the polygons ([outer, ...holes]) it leaves.
function bands(ring, levels) {
  const cuts = [-FAR, ...levels, FAR];
  return cuts.slice(1).map((to, index) => ({ from: cuts[index], to, parts: intersectParts(ring, rect(-FAR, cuts[index], FAR, to)) }))
    .filter((band) => band.parts.length);
}

// A solid extruded from a profile ring between depth c and c + depth, split at the waterline into the parts under it
// (painted before the water) and above it.
function splitSolid(project, ring, c, depth, waterLevel, item, levels = []) {
  const all = [...new Set([...levels, waterLevel])].sort((a, b) => a - b);
  return bands(ring, all).flatMap((band) => band.parts.map((rings) => ({
    ...item, band, layer: band.to <= waterLevel ? "below" : "above", faces: extrusionFaces(project, rings, c, depth),
  })));
}

function niceStep(scale) {
  for (let power = -2; power < 6; power++) {
    const step = TICK_STEPS.map((base) => base * 10 ** power).find((candidate) => candidate * scale >= STAFF.tickGap);
    if (step) return step;
  }
  throw new Error("No tick step fits the staff");
}

const decimals = (value) => (String(value).split(".")[1] ?? "").length;

// Everything the harbor paints, in the two layers either side of the water, back to front within each.
function harborScene(project, plan) {
  const { waterLevel, boats, staff, a0, a1, quayTop } = plan;
  const solids = [
    ...splitSolid(project, rect(a0, -BASIN.seabed, a1, 0), -QUAY.depth, FRONT + QUAY.depth, waterLevel, { kind: "seabed" }),
    ...splitSolid(project, rect(a0, 0, a1, quayTop), -QUAY.depth, QUAY.depth, waterLevel, { kind: "quay" }),
    ...boats.flatMap((boat) => BOLLARD.at.map((share) => splitSolid(project, rect(boat.a + share * HULL.length - BOLLARD.width / 2, quayTop, boat.a + share * HULL.length + BOLLARD.width / 2, quayTop + BOLLARD.height),
      -QUAY.depth / 2 - BOLLARD.depth / 2, BOLLARD.depth, waterLevel, { kind: "bollard" })).flat()),
    ...splitSolid(project, rect(0, 0, staff.width, staff.top), FRONT - STAFF.depth, STAFF.depth, waterLevel, { kind: "staff" }),
    ...boats.flatMap((boat) => {
      const keel = boat.loadLine - (HULL.height - HULL.freeboard), deck = keel + HULL.height;
      const hull = hullProfile().map(([a, b]) => [boat.a + a, keel + b]);
      const mastA = boat.a + MAST.at * HULL.length, mastC = FRONT - HULL.beam / 2;
      const cabinC = FRONT - HULL.beam + CABIN.inset, cabinDepth = HULL.beam - CABIN.inset * 2;
      return [
        ...splitSolid(project, hull, FRONT - HULL.beam, HULL.beam, waterLevel, { kind: "hull", boat: boat.index, loadLine: boat.loadLine }, [boat.loadLine]),
        ...splitSolid(project, rect(boat.a + CABIN.from * HULL.length, deck, boat.a + CABIN.to * HULL.length, deck + CABIN.height), cabinC, cabinDepth, waterLevel, { kind: "cabin", boat: boat.index }),
        ...splitSolid(project, rect(mastA, deck, mastA + MAST.width, boat.mastTop), mastC - MAST.width / 2, MAST.width, waterLevel, { kind: "mast", boat: boat.index }),
        ...splitSolid(project, rect(mastA + MAST.width, boat.mastTop - FLAG.drop - boat.flag.height, mastA + MAST.width + boat.flag.width, boat.mastTop - FLAG.drop),
          mastC - FLAG.depth / 2, FLAG.depth, waterLevel, { kind: "flag", boat: boat.index }),
      ];
    }),
  ];
  const corner = (a, b, c) => project([a, b, c]);
  const water = {
    top: [corner(a0, waterLevel, 0), corner(a1, waterLevel, 0), corner(a1, waterLevel, FRONT), corner(a0, waterLevel, FRONT)],
    right: [corner(a1, 0, FRONT), corner(a1, 0, 0), corner(a1, waterLevel, 0), corner(a1, waterLevel, FRONT)],
    front: [corner(a0, 0, FRONT), corner(a1, 0, FRONT), corner(a1, waterLevel, FRONT), corner(a0, waterLevel, FRONT)],
  };
  const lines = boats.flatMap((boat) => BOLLARD.at.map((share) => {
    const a = boat.a + share * HULL.length;
    return { from: corner(a, quayTop + BOLLARD.height / 2, -QUAY.depth / 2), to: corner(a + (share < 0.5 ? 6 : -6), boat.loadLine + HULL.freeboard, FRONT - HULL.beam) };
  }));
  return { solids, water, lines };
}

const scenePoints = (scene) => [
  ...scene.solids.flatMap(({ faces }) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...Object.values(scene.water).flat(),
];

export function layoutHarborTide({ valueLabel, referenceLine, boats }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const reference = referenceLine.value;
  const differences = boats.map((boat) => sumAmounts([boat.value, -reference]));
  const widest = Math.max(0, ...differences.map(Math.abs));
  const scale = widest ? Math.min(SCALE.max, SCALE.reach / widest) : SCALE.max;
  const percent = amountFormatter([reference, ...boats.map((boat) => boat.value)], { suffix: "%" }, localize.language);
  const points = amountFormatter(differences.map(Math.abs), { suffix: localize("pts") }, localize.language);
  const signed = (difference) => (difference > 0 ? `+${points(difference)}` : difference < 0 ? `-${points(-difference)}` : points(0));

  const flags = boats.map((boat, index) => {
    const name = wrapLines(boat.label, { style: style.title, maxWidth: FLAG.textWidth, wordCap: Infinity, measureText });
    const figures = wrapLines(`${percent(boat.value)} · ${signed(differences[index])}`, { style: TYPE_SCALE.small, maxWidth: FLAG.textWidth, wordCap: Infinity, measureText });
    return { name, figures, width: evenCeil(Math.max(name.width, figures.width) + FLAG.padX * 2), textHeight: name.height + FLAG.lineGap + figures.height };
  });
  const flagHeight = evenCeil(Math.max(...flags.map((flag) => flag.textHeight)) + FLAG.padY * 2);
  const mastHeight = flagHeight + FLAG.drop + MAST.clearance;

  const lowest = Math.min(...differences) * scale;
  const waterLevel = roundCoordinate(BASIN.clearance + HULL.height - HULL.freeboard - lowest);
  const loadLines = differences.map((difference) => roundCoordinate(waterLevel + difference * scale));
  const valueAt = (level) => reference + (level - waterLevel) / scale;

  const staffTop = roundCoordinate(Math.max(waterLevel, ...loadLines) + STAFF.headroom);
  const step = niceStep(scale), places = decimals(step);
  const tickValues = [];
  for (let k = Math.ceil(valueAt(STAFF.margin) / step); k * step <= valueAt(staffTop - STAFF.margin); k++) tickValues.push(Number((k * step).toFixed(places)));
  const tickFormat = amountFormatter(tickValues, { suffix: "%" }, localize.language);
  const ticks = tickValues.map((value) => ({ value, level: waterLevel + (value - reference) * scale, text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const staffWidth = evenCeil(Math.max(...ticks.map((tick) => tick.text.width)) + STAFF.tick + STAFF.pad * 3);

  const mastRight = MAST.at * HULL.length + MAST.width;
  const pitch = Math.ceil(Math.max(HULL.length + HULL.beam * VIEW.dx, mastRight + Math.max(...flags.map((flag) => flag.width)) + FLAG.depth * VIEW.dx) + BOAT.gap);
  const boatPlan = boats.map((boat, index) => ({
    index, a: staffWidth + BOAT.lead + index * pitch, loadLine: loadLines[index], mastTop: loadLines[index] + HULL.freeboard + mastHeight,
    flag: { width: flags[index].width, height: flagHeight },
  }));
  boatPlan.forEach((boat) => {
    if (boat.mastTop - FLAG.drop - flagHeight <= waterLevel) throw new Error("A flag must fly clear of the water");
  });
  const plan = {
    waterLevel, boats: boatPlan, staff: { width: staffWidth, top: staffTop }, quayTop: waterLevel + QUAY.above,
    a0: -BASIN.margin, a1: boatPlan.at(-1).a + HULL.length + BASIN.margin,
  };

  const plate = {
    eyebrow: wrapEyebrow(valueLabel, { maxWidth: PLATE.textWidth, wordCap: Infinity, measureText }),
    title: wrapLines(referenceLine.label, { style: style.title, maxWidth: PLATE.textWidth, wordCap: Infinity, measureText }),
    value: measureLines([percent(reference)], { style: TYPE_SCALE.bodyStrong, measureText }),
  };
  plate.width = evenCeil(Math.max(plate.eyebrow.width, plate.title.width, plate.value.width) + PLATE.pad * 2);
  plate.height = evenCeil(plate.eyebrow.height + plate.title.height + plate.value.height + PLATE.lineGap * 2 + PLATE.pad * 2);

  const draftProject = cabinet(0, 0);
  const draftWater = draftProject([0, waterLevel, FRONT]);
  const draftPlate = { left: draftProject([plan.a0, 0, FRONT])[0] - PLATE.gap - plate.width, top: draftWater[1] - plate.height / 2 };
  const draft = [...scenePoints(harborScene(draftProject, plan)), [draftPlate.left, draftPlate.top], [draftPlate.left + plate.width, draftPlate.top + plate.height]];
  const minX = Math.min(...draft.map(([x]) => x)), maxX = Math.max(...draft.map(([x]) => x));
  const minY = Math.min(...draft.map(([, y]) => y)), maxY = Math.max(...draft.map(([, y]) => y));
  const originX = roundCoordinate(padding - minX), originY = roundCoordinate(padding - minY);
  const project = cabinet(originX, originY);
  const scene = harborScene(project, plan);
  const water = project([0, waterLevel, FRONT]);

  const flagFaces = boatPlan.map((boat) => {
    const mastA = boat.a + MAST.at * HULL.length + MAST.width, top = boat.mastTop - FLAG.drop;
    const [x, y] = project([mastA, top, FRONT - HULL.beam / 2 + FLAG.depth / 2]);
    return { x: x + FLAG.padX, nameY: y + FLAG.padY, figuresY: y + FLAG.padY + flags[boat.index].name.height + FLAG.lineGap, ...flags[boat.index] };
  });
  const windows = boatPlan.map((boat) => {
    const deck = boat.loadLine + HULL.freeboard;
    const [x0, y0] = project([boat.a + CABIN.from * HULL.length + CABIN.window.inset, deck + CABIN.height - CABIN.window.top, FRONT - CABIN.inset]);
    const [x1] = project([boat.a + CABIN.to * HULL.length - CABIN.window.inset, 0, FRONT - CABIN.inset]);
    return { x: x0, y: y0, width: x1 - x0, height: CABIN.window.height };
  });
  const staffLeft = project([0, 0, FRONT])[0];
  const staffTicks = ticks.map((tick) => ({ ...tick, y: project([0, tick.level, FRONT])[1] }));
  const plateBox = { x: roundCoordinate(draftPlate.left + originX), y: roundCoordinate(draftPlate.top + originY), width: plate.width, height: plate.height };

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    scene, flagFaces, windows,
    staff: { left: staffLeft, ticks: staffTicks },
    waterY: water[1],
    plate: { ...plate, ...plateBox, leader: { from: [plateBox.x + plate.width, water[1]], to: [staffLeft, water[1]] } },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function StaffTicks({ left, ticks }) {
  const { colors } = useTheme();
  return <g>
    {ticks.map((tick) => <g key={tick.value}>
      <line x1={left} y1={tick.y} x2={left + STAFF.tick} y2={tick.y} stroke={colors.strong} strokeWidth={1.5} />
      <TextLines textLines={tick.text} x={left + STAFF.tick + STAFF.pad} y={tick.y - tick.text.height / 2} textColor={colors.strong} />
    </g>)}
  </g>;
}

function FlagText({ face }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={face.name} x={face.x} y={face.nameY} textColor={colors.strong} />
    <TextLines textLines={face.figures} x={face.x} y={face.figuresY} textColor={colors.body} />
  </g>;
}

export function HarborTideBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const cyan = paletteColor("cyan");
  const waterFills = prismFaceFills(mixHex(cyan, colors.surface, WATER.tint), theme);
  const topsides = mixHex(colors.rule, colors.surface, TONE.topsides);
  const materials = {
    seabed: mixHex(colors.rule, colors.muted, TONE.seabed),
    quay: mixHex(colors.rule, colors.muted, TONE.quay),
    bollard: mixHex(colors.muted, colors.strong, TONE.mast),
    staff: mixHex(colors.rule, colors.surface, TONE.staff),
    cabin: topsides,
    mast: mixHex(colors.muted, colors.strong, TONE.mast),
    flag: accent,
  };
  const bottom = mixHex(colors.muted, colors.strong, TONE.bottom);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, staff, plate } = layout;

  const solid = (item, key) => {
    const color = item.kind === "hull" ? (item.band.to <= item.loadLine ? bottom : topsides) : materials[item.kind];
    const labels = item.kind === "staff" ? { top: <StaffTicks left={staff.left} ticks={staff.ticks} /> }
      : item.kind === "flag" ? { top: <FlagText face={layout.flagFaces[item.boat]} /> }
        : item.kind === "cabin" ? { top: <rect {...layout.windows[item.boat]} rx={2} fill={mixHex(colors.muted, colors.strong, TONE.window)} /> }
          : {};
    return <StyleSolid key={key} faces={item.faces} color={color} treatment={paint} labels={labels} />;
  };
  const below = scene.solids.filter((item) => item.layer === "below");
  const above = scene.solids.filter((item) => item.layer === "above");
  const backAbove = above.filter((item) => ["seabed", "quay", "bollard"].includes(item.kind));
  const frontAbove = above.filter((item) => !["seabed", "quay", "bollard"].includes(item.kind));

  return <g>
    {below.map((item, index) => solid(item, `below-${index}`))}
    <g>
      <polygon points={pointList(scene.water.top)} fill={waterFills.top} fillOpacity={WATER.top} />
      <polygon points={pointList(scene.water.right)} fill={waterFills.right} fillOpacity={WATER.right} />
      <polygon points={pointList(scene.water.front)} fill={waterFills.left} fillOpacity={WATER.front} />
      <polyline points={pointList([scene.water.front[3], scene.water.front[2], scene.water.right[2]])} fill="none" stroke={colors.surface} strokeOpacity={WATER.rim} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
    {backAbove.map((item, index) => solid(item, `back-${index}`))}
    {scene.lines.map((line, index) => <Connector key={index} x1={line.from[0]} y1={line.from[1]} x2={line.to[0]} y2={line.to[1]} color={colors.muted} lineWidth={1} />)}
    {frontAbove.map((item, index) => solid(item, `front-${index}`))}

    <Connector x1={plate.leader.from[0]} y1={plate.leader.from[1]} x2={plate.leader.to[0]} y2={plate.leader.to[1]} color={accentShade(cyan, theme)} lineWidth={1} dash="dotted" />
    <Marker x={plate.leader.to[0]} y={plate.leader.to[1]} size="sm" color={cyan} />
    <Surface x={plate.x} y={plate.y} width={plate.width} height={plate.height} />
    <TextLines textLines={plate.eyebrow} x={plate.x + PLATE.pad} y={plate.y + PLATE.pad} textColor={colors.muted} />
    <TextLines textLines={plate.title} x={plate.x + PLATE.pad} y={plate.y + PLATE.pad + plate.eyebrow.height + PLATE.lineGap} textColor={colors.strong} />
    <TextLines textLines={plate.value} x={plate.x + PLATE.pad} y={plate.y + PLATE.pad + plate.eyebrow.height + plate.title.height + PLATE.lineGap * 2} textColor={accentShade(cyan, theme)} />
  </g>;
}
