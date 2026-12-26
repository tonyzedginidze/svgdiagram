import React from "react";
import {
  englishLabels,
  ColorScale, DASHES, LegendItem, STATUS_TONES, SolidShadow, StyleSolid, TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, contactShadow, evenCeil, extrusionFaces,
  measureColorScale, measureLegendItem, measureLines, mixHex, paletteColor, prismFaceFills, roundCoordinate, scopedId, styleGeometry, sumAmounts, textOn,
  useTheme,
} from "svgdiagram-ai/kit";

// The counter is seen from the front and above: one grid unit toward the viewer (v) moves depth px down the page, one
// unit up (z) moves rise px up it, and u runs straight across.
const VIEW = Object.freeze({ depth: 0.5, rise: 0.86 });
// The belt's slot centerline is a stadium of radius around its two ends and a straight run of at least minStraight;
// slots sit at least minPitch apart along it. The band is halfWidth either side of the centerline and height thick,
// with a lighter steel trim along both edges and crescent seams between slots, bowed bow units along the travel.
const BELT = Object.freeze({ radius: 72, halfWidth: 30, height: 6, minStraight: 64, minPitch: 58, trim: 3.5, bow: 4, seam: 1.2 });
// A plate: a foot ring under a rim disc, sampled at segments points around. The well ring sits at well of the radius;
// an open slot is a recess of the plate's radius less recessInset.
const PLATE = Object.freeze({ radius: 21, foot: 13, footHeight: 2, rimHeight: 3.5, well: 0.7, segments: 36, recessInset: 2, faintest: 0.8, contact: 1.5 });
// Two rolls on each plate in progress, offset units either side of the plate's center and back units toward the back;
// a nori wrap of nori units shows round the rice, with a filling of filling radius.
const ROLL = Object.freeze({ radius: 6.5, height: 8, offset: 8, back: 1, nori: 1.3, filling: 2.4, segments: 24 });
// Finished plates stand in stacks of up to size, pitch units apart in height, between units apart along the counter and
// gap units clear of the belt.
const STACK = Object.freeze({ size: 8, pitch: 5.5, between: 10, gap: 24, contact: 2 });
// The counter: margin units of top around the belt and the stacks, height units tall, its corners rounded to radius.
const COUNTER = Object.freeze({ margin: 22, height: 38, radius: 26, corner: 8, contact: 4 });
// Readouts on the counter front sit pad px in from its straight run, gap px apart.
const READOUT = Object.freeze({ pad: 14, gap: 26 });
// The key sits gap px under the counter, its entries between px apart.
const KEY = Object.freeze({ gap: 18, between: 26, labelWidth: 220 });
// How far the counter's wood leans from its palette hue toward the surface, the belt's steel from the rule role toward
// the muted ink, and the trim from the steel toward the surface.
const MATERIAL = Object.freeze({ wood: 0.74, steel: 0.12, trim: 0.55, seam: 0.3, recess: 0.08, recessEdge: 0.35, finished: 0.35, nori: 0.72, rice: 0.06, filling: 0.25 });

const project = ([u, v, z]) => [roundCoordinate(u), roundCoordinate(v * VIEW.depth - z * VIEW.rise)];

const circle = ([u, v], radius, segments) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});

// The stadium a belt edge or the centerline follows: right end, back run, left end, and back along the front run.
function stadium(straight, radius, steps = 24) {
  const arc = (centerU, from) => Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from - (step * Math.PI) / steps;
    return [centerU + radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  return [...arc(straight / 2, Math.PI / 2), ...arc(-straight / 2, -Math.PI / 2)];
}

function roundedRect(left, right, back, front, radius, steps = 8) {
  const corner = (centerU, centerV, from) => Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + (step * Math.PI) / (2 * steps);
    return [centerU + radius * Math.cos(angle), centerV + radius * Math.sin(angle)];
  });
  return [
    ...corner(right - radius, front - radius, 0), ...corner(left + radius, front - radius, Math.PI / 2),
    ...corner(left + radius, back + radius, Math.PI), ...corner(right - radius, back + radius, (3 * Math.PI) / 2),
  ];
}

// The point a distance along the centerline from the front run's left end, travelling right along the front, and the
// unit tangent of travel there.
function beltPoint(distance, straight, radius) {
  const arc = Math.PI * radius, perimeter = 2 * straight + 2 * arc;
  let s = ((distance % perimeter) + perimeter) % perimeter;
  if (s < straight) return { at: [-straight / 2 + s, radius], tangent: [1, 0] };
  s -= straight;
  if (s < arc) {
    const angle = Math.PI / 2 - s / radius;
    return { at: [straight / 2 + radius * Math.cos(angle), radius * Math.sin(angle)], tangent: [Math.sin(angle), -Math.cos(angle)] };
  }
  s -= arc;
  if (s < straight) return { at: [straight / 2 - s, -radius], tangent: [-1, 0] };
  s -= straight;
  const angle = -Math.PI / 2 - s / radius;
  return { at: [-straight / 2 + radius * Math.cos(angle), radius * Math.sin(angle)], tangent: [Math.sin(angle), -Math.cos(angle)] };
}

const ringAt = (ring, z) => ring.map(([u, v]) => project([u, v, z]));

// One plate standing at the origin, with its rolls when it carries work.
function buildPlate(withRolls) {
  const rimBase = PLATE.footHeight, top = rimBase + PLATE.rimHeight;
  const rim = circle([0, 0], PLATE.radius, PLATE.segments);
  const rolls = withRolls ? [-1, 1].map((side) => {
    const center = [side * ROLL.offset, -ROLL.back];
    return {
      faces: extrusionFaces(project, [circle(center, ROLL.radius, ROLL.segments)], top, ROLL.height),
      rice: ringAt(circle(center, ROLL.radius - ROLL.nori, ROLL.segments), top + ROLL.height),
      filling: ringAt(circle(center, ROLL.filling, ROLL.segments), top + ROLL.height),
    };
  }) : [];
  return {
    foot: extrusionFaces(project, [circle([0, 0], PLATE.foot, PLATE.segments)], 0, PLATE.footHeight),
    rim: extrusionFaces(project, [rim], rimBase, PLATE.rimHeight),
    well: ringAt(circle([0, 0], PLATE.radius * PLATE.well, PLATE.segments), top),
    glint: ringAt(rim.filter(([, v]) => v >= 0).sort((a, b) => a[0] - b[0]), top),
    rolls,
    height: top + (withRolls ? ROLL.height : 0),
  };
}

const days = (count, localize) => localize(count === 1 ? "{0} day" : "{0} days", [count]);

// The mean of whole days, exact to one decimal or marked as rounded.
function averageText(ages, localize) {
  if (!ages.length) return localize("No work in progress");
  const total = sumAmounts(ages), tenths = (total * 10) / ages.length;
  const shown = Math.round(tenths) / 10;
  return localize(Number.isInteger(tenths) ? "Average age {0} days" : "Average age about {0} days", [localize.decimal(shown)]);
}

export function layoutSushiBelt({ capacity, threshold, ages, completed }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const straight = Math.max(BELT.minStraight, (capacity * BELT.minPitch - 2 * Math.PI * BELT.radius) / 2);
  const pitch = (2 * straight + 2 * Math.PI * BELT.radius) / capacity;
  const outer = BELT.radius + BELT.halfWidth, inner = BELT.radius - BELT.halfWidth;

  const slots = Array.from({ length: capacity }, (_, index) => {
    const { at } = beltPoint((index + 0.5) * pitch, straight, BELT.radius);
    return { index, at, age: ages[index], center: project([...at, BELT.height]) };
  });
  const seams = Array.from({ length: capacity }, (_, index) => {
    const { at: [u, v], tangent: [tu, tv] } = beltPoint(index * pitch, straight, BELT.radius);
    const [nu, nv] = [-tv, tu], reach = BELT.halfWidth;
    return [[u - nu * reach, v - nv * reach], [u + tu * 2 * BELT.bow, v + tv * 2 * BELT.bow], [u + nu * reach, v + nv * reach]].map(([pu, pv]) => project([pu, pv, BELT.height]));
  });

  const stale = ages.filter((age) => age > threshold).length;
  const line = (text) => measureLines([text], { style: TYPE_SCALE.bodyStrong, measureText });
  const readouts = [localize("{0} of {1} slots filled", [ages.length, capacity]), localize("{0} over {1}", [stale, days(threshold, localize)]), averageText(ages, localize)].map(line);
  const done = line(localize("{0} done today", [completed]));
  const readoutWidth = readouts.reduce((sum, block) => sum + block.width, 0) + READOUT.gap * readouts.length + done.width;

  const stackCount = Math.max(1, Math.ceil(completed / STACK.size));
  const stackSpan = stackCount * 2 * PLATE.radius + (stackCount - 1) * STACK.between;
  const left = -straight / 2 - outer - COUNTER.margin;
  const right = Math.max(straight / 2 + outer + STACK.gap + stackSpan + COUNTER.margin, left + readoutWidth + 2 * (COUNTER.radius + READOUT.pad));
  const back = -outer - COUNTER.margin, front = outer + COUNTER.margin;
  const stacks = Array.from({ length: stackCount }, (_, index) => {
    const u = right - COUNTER.margin - PLATE.radius - (stackCount - 1 - index) * (2 * PLATE.radius + STACK.between);
    const count = Math.max(0, Math.min(STACK.size, completed - index * STACK.size));
    return { u, count, plates: Array.from({ length: count }, (_, level) => project([u, 0, level * STACK.pitch])) };
  });

  const counterRing = roundedRect(left, right, back, front, COUNTER.corner);
  const counter = extrusionFaces(project, [counterRing], -COUNTER.height, COUNTER.height);
  const belt = extrusionFaces(project, [stadium(straight, outer), stadium(straight, inner)], 0, BELT.height);
  const trims = [[outer, outer - BELT.trim], [inner + BELT.trim, inner]].map(([from, to]) => [stadium(straight, from), stadium(straight, to)].map((ring) => ringAt(ring, BELT.height)));

  const plate = buildPlate(true), finished = buildPlate(false);
  const filled = slots.filter((slot) => slot.age !== undefined).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]);
  const points = [
    ...counter.top, ...counter.sides.flatMap((side) => side.points),
    ...filled.flatMap((slot) => circle(slot.at, PLATE.radius, 12).map(([u, v]) => project([u, v, BELT.height + plate.height]))),
    ...stacks.flatMap((stack) => circle([stack.u, 0], PLATE.radius, 12).map(([u, v]) => project([u, v, stack.count * STACK.pitch + finished.height]))),
  ];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  const offset = [roundCoordinate(padding - minX), roundCoordinate(padding - minY)];

  const faceTop = front * VIEW.depth, faceHeight = COUNTER.height * VIEW.rise;
  const readoutY = roundCoordinate(faceTop + (faceHeight - TYPE_SCALE.bodyStrong.lineSpacing) / 2);
  let readoutX = left + COUNTER.radius + READOUT.pad;
  const placedReadouts = readouts.map((block) => {
    const placed = { block, x: roundCoordinate(readoutX), y: readoutY };
    readoutX += block.width + READOUT.gap;
    return placed;
  });

  const keyStyle = { ...TITLE_BLOCK_STYLE, title: TYPE_SCALE.smallStrong };
  const legend = (label) => measureLegendItem({ label }, { size: "sm", shape: "circle", maxWidth: KEY.labelWidth, measureText, style: keyStyle });
  const scale = measureColorScale({ low: localize("0 days"), high: days(threshold, localize) }, { measureText });
  const keyEntries = [{ kind: "scale", measured: scale }, { kind: "stale", measured: legend(localize("Over {0}", [days(threshold, localize)])) }, { kind: "open", measured: legend(localize("Open slot")) }];
  const keyHeight = Math.max(...keyEntries.map((entry) => entry.measured.height));
  const keyTop = maxY + offset[1] + KEY.gap;
  let keyX = padding;
  const key = keyEntries.map((entry) => {
    const placed = { ...entry, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyHeight - entry.measured.height) / 2) };
    keyX += entry.measured.width + KEY.between;
    return placed;
  });

  return {
    width: evenCeil(Math.max(maxX + offset[0], keyX - KEY.between) + padding),
    height: evenCeil(keyTop + keyHeight + padding),
    offset, threshold, counter, belt, trims, seams, slots, filled, stacks, plate, finished,
    counterShadow: contactShadow(project, counterRing, -COUNTER.height, COUNTER.contact),
    plateShadow: contactShadow(project, circle([0, 0], PLATE.foot, 16), 0, PLATE.contact),
    stackShadow: contactShadow(project, circle([0, 0], PLATE.foot, 16), 0, STACK.contact),
    recess: ringAt(circle([0, 0], PLATE.radius - PLATE.recessInset, PLATE.segments), 0),
    readouts: placedReadouts,
    done: { block: done, x: roundCoordinate(right - COUNTER.radius - READOUT.pad - done.width), y: readoutY },
    key,
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");
const ringPath = (ring) => `M${ring.map((point) => point.join(",")).join("L")}Z`;

function Sides({ faces, fills }) {
  return faces.sides.map((side, index) => <polygon key={index} points={pointsText(side.points)} fill={side.facing === "right" ? fills.right : fills.left} />);
}

function Plate({ plate, color, rollTones }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  return <g>
    <Sides faces={plate.foot} fills={prismFaceFills(mixHex(color, theme.colors.strong, 0.1), theme)} />
    <Sides faces={plate.rim} fills={fills} />
    <polygon points={pointsText(plate.rim.top)} fill={fills.top} />
    <polygon points={pointsText(plate.well)} fill="none" stroke={mixHex(color, theme.colors.strong, 0.18)} strokeOpacity={0.45} strokeWidth={1} />
    {theme.mode !== "dark" && <polyline points={pointsText(plate.glint)} fill="none" stroke={theme.colors.surface} strokeOpacity={0.8} strokeWidth={1} strokeLinecap="round" />}
    {plate.rolls.map((roll, index) => <g key={index}>
      <Sides faces={roll.faces} fills={rollTones.nori} />
      <polygon points={pointsText(roll.faces.top)} fill={rollTones.nori.top} />
      <polygon points={pointsText(roll.rice)} fill={rollTones.rice} />
      <polygon points={pointsText(roll.filling)} fill={rollTones.filling} />
    </g>)}
  </g>;
}

export function SushiBeltBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(paletteColor("amber"), colors.surface, MATERIAL.wood);
  const steel = mixHex(colors.rule, colors.muted, MATERIAL.steel);
  const trim = mixHex(steel, colors.surface, MATERIAL.trim);
  const recess = mixHex(steel, colors.strong, MATERIAL.recess), recessEdge = mixHex(steel, colors.strong, MATERIAL.recessEdge);
  const finishedColor = mixHex(colors.rule, colors.surface, MATERIAL.finished);
  const emerald = paletteColor("emerald");
  const rollTones = {
    nori: prismFaceFills(mixHex(emerald, colors.strong, MATERIAL.nori), theme),
    rice: mixHex(colors.surface, colors.rule, MATERIAL.rice),
    filling: mixHex(emerald, colors.surface, MATERIAL.filling),
  };
  const plateColor = (age) => (age > layout.threshold ? STATUS_TONES.negative : mixHex(accent, colors.surface, PLATE.faintest * (1 - age / layout.threshold)));
  const plateColors = [...new Set(layout.filled.map((slot) => plateColor(slot.age)))];
  const plateId = (color) => scopedId("sushi-plate", [color, PLATE.radius, "rolls"]);
  const finishedId = scopedId("sushi-plate", [finishedColor, PLATE.radius, "empty"]);
  const shadowId = scopedId("sushi-plate-shadow", [PLATE.foot, PLATE.contact]);
  const ink = textOn(wood);
  const [dx, dy] = layout.offset;

  return <g>
    <defs>
      {plateColors.map((color) => <g key={color} id={plateId(color)}><Plate plate={layout.plate} color={color} rollTones={rollTones} /></g>)}
      <g id={finishedId}><Plate plate={layout.finished} color={finishedColor} rollTones={rollTones} /></g>
      <g id={shadowId}><SolidShadow points={layout.plateShadow} kind="contact" /></g>
    </defs>
    <g transform={`translate(${dx} ${dy})`}>
      <SolidShadow points={layout.counterShadow} kind="contact" />
      <StyleSolid faces={layout.counter} color={wood} treatment={paint} />
      <StyleSolid faces={layout.belt} color={steel} treatment={paint} />
      {layout.trims.map((rings, index) => <path key={index} d={rings.map(ringPath).join("")} fill={trim} fillRule="evenodd" />)}
      {layout.slots.filter((slot) => slot.age === undefined).map((slot) => <polygon key={slot.index} transform={`translate(${slot.center[0]} ${slot.center[1]})`} points={pointsText(layout.recess)} fill={recess} stroke={recessEdge} strokeWidth={1} strokeDasharray={DASHES.dotted} />)}
      {layout.seams.map(([from, bend, to], index) => <path key={index} d={`M${from.join(",")}Q${bend.join(",")} ${to.join(",")}`} fill="none" stroke={mixHex(steel, colors.strong, MATERIAL.seam)} strokeWidth={BELT.seam} strokeLinecap="round" />)}
      {layout.filled.map((slot) => <g key={slot.index}>
        <use href={`#${shadowId}`} x={slot.center[0]} y={slot.center[1]} />
        <use href={`#${plateId(plateColor(slot.age))}`} x={slot.center[0]} y={slot.center[1]} />
      </g>)}
      {layout.stacks.map((stack, index) => stack.count
        ? <g key={index}>
          <SolidShadow points={layout.stackShadow.map(([x, y]) => [roundCoordinate(x + stack.plates[0][0]), y])} kind="contact" />
          {stack.plates.map(([x, y], level) => <use key={level} href={`#${finishedId}`} x={x} y={y} />)}
        </g>
        : <polygon key={index} transform={`translate(${roundCoordinate(stack.u)} 0)`} points={pointsText(layout.recess)} fill="none" stroke={recessEdge} strokeWidth={1} strokeDasharray={DASHES.dotted} />)}
      {layout.readouts.map((readout, index) => <TextLines key={index} textLines={readout.block} x={readout.x} y={readout.y} textColor={ink} />)}
      <TextLines textLines={layout.done.block} x={layout.done.x} y={layout.done.y} textColor={ink} />
    </g>
    {layout.key.map((entry) => {
      if (entry.kind === "scale") return <ColorScale key={entry.kind} colorScale={entry.measured} x={entry.x} y={entry.y} lowColor={plateColor(0)} highColor={plateColor(layout.threshold)} />;
      if (entry.kind === "stale") return <LegendItem key={entry.kind} legendItem={entry.measured} x={entry.x} y={entry.y} color={STATUS_TONES.negative} />;
      return <LegendItem key={entry.kind} legendItem={entry.measured} x={entry.x} y={entry.y} color={recess} swatchBorder />;
    })}
  </g>;
}
