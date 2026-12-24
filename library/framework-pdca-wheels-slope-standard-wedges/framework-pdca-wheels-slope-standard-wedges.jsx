import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, evenCeil, extrusionFaces, mixHex, roundCoordinate, styleGeometry, styleText, wordFitWidth, useTheme, valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// The wheel's quarters in the order the wheel turns as it rolls uphill: top left, top right, bottom right, bottom left.
export const PDCA_QUARTERS = Object.freeze(["Plan", "Do", "Check", "Act"]);
const QUARTER_SIDES = Object.freeze([[-1, 1], [1, 1], [1, -1], [-1, -1]]);

// Each unit of depth toward the viewer moves recede px left and down, so front planes stay undistorted and the tops and
// right walls of every solid show.
const VIEW = Object.freeze({ recede: 0.3 });
// Wheels and wedges are thick deep; the ramp and gauge reach margin further behind and in front of them.
const DEPTH = Object.freeze({ thick: 26, margin: 18 });
// A wheel's rim band is band wide and each quarter's arrow tip reaches tip into the next quarter's notch; quarters
// stand gap apart, labels keep pad from a quarter's edges, arcs are sampled every step degrees, and neighbouring
// wheel-and-wedge pairs keep clearance apart.
const WHEEL = Object.freeze({ band: 14, tip: 12, gap: 5, pad: 5, step: 6, clearance: 22 });
// A wedge touches its wheel touch degrees back around the rim from the contact point, and its back slope runs length
// times the wheel radius further down the slope.
const WEDGE = Object.freeze({ touch: 62, length: 0.6, pastel: 0.3 });
// The scale's full span rises rise px; the ramp runs tail past the last wheel. Ramp and gauge are a pastel neutral.
const SLOPE = Object.freeze({ rise: 220, tail: 20, pastel: 0.72 });
// The plinth row: cycle blocks gap apart, pad inside the ramp's front face, lineGap between a block's lines, and the
// scale's heading at most header wide.
const ROW = Object.freeze({ gap: 16, pad: 12, lineGap: 2, header: 104 });
// The gauge post's ticks run tick long from its left edge, labels sit gap past them, pad inside its face.
const GAUGE = Object.freeze({ tick: 10, gap: 5, pad: 8, labelGap: 2 });
// Wheels are their accent moved pastel toward the card surface.
const WHEEL_PASTEL = 0.08;

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const unit = ([u, z]) => {
  const length = Math.hypot(u, z);
  return [u / length, z / length];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const turn = ([u, z], angle) => [u * Math.cos(angle) - z * Math.sin(angle), u * Math.sin(angle) + z * Math.cos(angle)];

// An oblique view with page origin x, y: u runs right, z up, v toward the viewer.
const obliqueView = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.recede), roundCoordinate(y - z + v * VIEW.recede)];

// A [u, z] profile extruded toward the viewer from depth v to v + depth: the extrusion's top is the solid's front face.
const extrudeForward = (project, ring, v, depth) => extrusionFaces(([u, z, d]) => project([u, d, z]), [ring], v, depth);

// The top-left quarter of a wheel of this radius about its center: a pie slice gap / 2 off both axes, its rim band
// ending in an arrow tip at its leading (top) edge and notched at its trailing (left) edge for the previous quarter's tip.
function quarterRing(radius) {
  const half = WHEEL.gap / 2, inner = radius - WHEEL.band, middle = radius - WHEEL.band / 2;
  const innerZ = Math.sqrt(inner ** 2 - half ** 2), outerZ = Math.sqrt(radius ** 2 - half ** 2);
  const from = Math.atan2(outerZ, -half), to = Math.atan2(half, -outerZ);
  const count = Math.ceil((to - from) / toRadians(WHEEL.step));
  const arc = Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  return [[-half, half], [-half, innerZ], [-half + WHEEL.tip, middle], ...arc, [-middle, half + WHEEL.tip], [-innerZ, half]];
}

// Quarter k of the wheel: the top-left quarter turned k quarter turns clockwise, moved to the center.
function wheelQuarter(ring, k, [cu, cz]) {
  return ring.map((point) => {
    let [u, z] = point;
    for (let step = 0; step < k; step++) [u, z] = [z, -u];
    return [cu + u, cz + z];
  });
}

// Where a wheel of this radius resting on the slope at contact touches its wedge and where the wedge meets the slope:
// the wedge's face lies along the rim's tangent at the touch point, meeting the incoming slope at its foot.
function wedgeProfile(contact, center, incoming, radius) {
  const down = unit([contact[0] - center[0], contact[1] - center[1]]);
  const toward = turn(down, -toRadians(WEDGE.touch));
  const touch = [center[0] + toward[0] * radius, center[1] + toward[1] * radius];
  const back = (dot([contact[0] - center[0], contact[1] - center[1]], toward) - radius) / dot(incoming, toward);
  const foot = [contact[0] - incoming[0] * back, contact[1] - incoming[1] * back];
  const reach = back + WEDGE.length * radius;
  const heel = [contact[0] - incoming[0] * reach, contact[1] - incoming[1] * reach];
  return { ring: [heel, foot, touch], reach };
}

function measureTexts({ cycles, valueLabel, unit: valueUnit, minimum, maximum, stageNames }, measureText, options, localize) {
  const style = styleText(options);
  const quarters = (stageNames ?? PDCA_QUARTERS.map((name) => localize(name))).map((name) => wrapLines(name, { style: TYPE_SCALE.smallStrong, maxWidth: 120, wordCap: Infinity, measureText }));
  const format = amountFormatter([minimum, maximum, ...cycles.map((cycle) => cycle.value)], { suffix: valueUnit ?? "" }, localize.language);
  return { style, quarters, format, header: wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: ROW.header, wordCap: Infinity, measureText }) };
}

export function layoutPdcaSlope(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { cycles, minimum, maximum } = parameters;
  const { style, quarters, format, header } = measureTexts(parameters, measureText, options, localize);

  const labelWidth = Math.max(...quarters.map((text) => text.width)), labelHeight = Math.max(...quarters.map((text) => text.height));
  const half = WHEEL.gap / 2;
  const offset = [half + WHEEL.pad + labelWidth / 2, half + WHEEL.pad + labelHeight / 2];
  const radius = evenCeil(WHEEL.band + WHEEL.pad + Math.hypot(half + WHEEL.pad + labelWidth, half + WHEEL.pad + labelHeight));
  const flatReach = radius * Math.tan(toRadians(WEDGE.touch) / 2) + WEDGE.length * radius;
  const shapePitch = 2 * radius + Math.max(0, flatReach - radius) + WHEEL.clearance;
  const textWidth = Math.max(...cycles.flatMap((cycle) => [
    wordFitWidth(cycle.period, TYPE_SCALE.small, { maxWidth: shapePitch - ROW.gap, wordCap: Infinity, measureText }),
    wordFitWidth(format(cycle.value), style.title, { maxWidth: shapePitch - ROW.gap, wordCap: Infinity, measureText }),
    wordFitWidth(cycle.standard, TYPE_SCALE.small, { maxWidth: shapePitch - ROW.gap, wordCap: Infinity, measureText }),
  ]));
  const pitch = evenCeil(textWidth + ROW.gap);
  const blockWidth = pitch - ROW.gap;

  const blocks = cycles.map((cycle) => {
    const period = wrapLines(cycle.period, { style: TYPE_SCALE.small, maxWidth: blockWidth, measureText });
    const value = wrapLines(format(cycle.value), { style: style.title, maxWidth: blockWidth, measureText });
    const standard = wrapLines(cycle.standard, { style: TYPE_SCALE.small, maxWidth: blockWidth, measureText });
    return { period, value, standard, height: period.height + value.height + standard.height + 2 * ROW.lineGap };
  });
  const headerTop = Math.max(...blocks.map((block) => block.period.height)) + ROW.lineGap;
  const band = ROW.pad * 2 + Math.max(...blocks.map((block) => block.height), headerTop + header.height);

  const first = Math.max(flatReach + WHEEL.clearance, ROW.pad + header.width + ROW.gap + blockWidth / 2);
  const contacts = cycles.map((cycle, index) => [first + index * pitch, valuePosition(cycle.value, minimum, maximum) * SLOPE.rise]);
  const last = contacts.at(-1);
  const end = last[0] + Math.max(radius + SLOPE.tail, blockWidth / 2 + ROW.pad);
  const slope = [[0, contacts[0][1]], ...contacts, [end, last[1]]];

  // Each wheel touches the slope at its contact, tangent to the bisector of the slope's incoming and outgoing runs.
  const wheels = contacts.map((contact, index) => {
    const incoming = unit([contact[0] - slope[index][0], contact[1] - slope[index][1]]);
    const outgoing = unit([slope[index + 2][0] - contact[0], slope[index + 2][1] - contact[1]]);
    const along = unit([incoming[0] + outgoing[0], incoming[1] + outgoing[1]]);
    const center = [contact[0] - along[1] * radius, contact[1] + along[0] * radius];
    const wedge = wedgeProfile(contact, center, incoming, radius);
    const run = Math.hypot(contact[0] - slope[index][0], contact[1] - slope[index][1]);
    if (wedge.reach > run) throw new Error("A wedge must rest on its wheel's incoming slope");
    return { center, wedge };
  });

  const tickTexts = [minimum, maximum].map((value) => wrapLines(format(value), { style: TYPE_SCALE.smallStrong, maxWidth: 120, wordCap: Infinity, measureText }));
  const gaugeWidth = evenCeil(GAUGE.pad + GAUGE.tick + GAUGE.gap + Math.max(...tickTexts.map((text) => text.width)) + GAUGE.pad);
  const ramp = [[0, -band], [end, -band], [end, last[1]], ...[...slope.slice(1, -1)].reverse(), slope[0]];
  const gauge = [[end, -band], [end + gaugeWidth, -band], [end + gaugeWidth, SLOPE.rise], [end, SLOPE.rise]];
  const deep = DEPTH.thick + 2 * DEPTH.margin, front = DEPTH.margin + DEPTH.thick;
  const quarter = quarterRing(radius);

  const scene = (project) => {
    const at = (u, v, z) => project([u, v, z]);
    const pieces = wheels.map((wheel, index) => ({
      index,
      wedge: extrudeForward(project, wheel.wedge.ring, DEPTH.margin, DEPTH.thick),
      // Quarters farther from the viewer, who looks from the upper right, paint first.
      quarters: QUARTER_SIDES.map((side, k) => ({ k, side, ring: wheelQuarter(quarter, k, wheel.center) }))
        .sort((a, b) => a.side[0] + a.side[1] - (b.side[0] + b.side[1]))
        .map(({ k, side, ring }) => {
          const [x, y] = at(wheel.center[0] + side[0] * offset[0], front, wheel.center[1] + side[1] * offset[1]);
          return { k, faces: extrudeForward(project, ring, DEPTH.margin, DEPTH.thick), label: { x, y: roundCoordinate(y - quarters[k].height / 2) } };
        }),
    }));
    const rows = contacts.map(([u], index) => {
      const [x, top] = at(u, deep, -ROW.pad);
      const block = blocks[index];
      return { index, x, periodY: top, valueY: top + block.period.height + ROW.lineGap, standardY: top + block.period.height + block.value.height + 2 * ROW.lineGap };
    });
    const [headerX, headerY] = at(ROW.pad, deep, -ROW.pad);
    const ticks = [0, SLOPE.rise, ...contacts.map(([, z]) => z)].map((z) => {
      const [x1, y] = at(end + GAUGE.pad, deep, z);
      return { x1, x2: x1 + GAUGE.tick, y };
    });
    const tickLabels = [0, SLOPE.rise].map((z, index) => {
      const [x, y] = at(end + GAUGE.pad + GAUGE.tick + GAUGE.gap, deep, z);
      return { text: tickTexts[index], x, y: y + GAUGE.labelGap };
    });
    return {
      ramp: extrudeForward(project, ramp, 0, deep),
      gauge: extrudeForward(project, gauge, 0, deep),
      baseline: [at(0, deep, 0), at(end, deep, 0)],
      pieces, rows, ticks, tickLabels, header: { x: headerX, y: headerY + headerTop },
    };
  };
  const pointsOf = (drawn) => [drawn.ramp, drawn.gauge, ...drawn.pieces.flatMap((piece) => [piece.wedge, ...piece.quarters.map((part) => part.faces)])]
    .flatMap((faces) => [faces.top, ...faces.sides.map((side) => side.points)]).flat();
  const draft = pointsOf(scene(obliqueView(0, 0)));
  const minX = Math.min(...draft.map(([x]) => x)), minY = Math.min(...draft.map(([, y]) => y));
  const drawn = scene(obliqueView(padding - minX, padding - minY));
  const points = pointsOf(drawn);
  return {
    width: evenCeil(Math.max(...points.map(([x]) => x)) + padding),
    height: evenCeil(Math.max(...points.map(([, y]) => y)) + padding),
    ...drawn, blocks, quarterTexts: quarters, headerText: header,
  };
}

function RampText({ layout }) {
  const { colors } = useTheme();
  return <g>
    <Connector x1={layout.baseline[0][0]} y1={layout.baseline[0][1]} x2={layout.baseline[1][0]} y2={layout.baseline[1][1]} head={false} lineWidth={1} />
    <TextLines textLines={layout.headerText} x={layout.header.x} y={layout.header.y} textColor={colors.muted} />
    {layout.rows.map((row) => {
      const block = layout.blocks[row.index];
      return <g key={row.index}>
        <TextLines textLines={block.period} x={row.x} y={row.periodY} anchor="middle" textColor={colors.muted} />
        <TextLines textLines={block.value} x={row.x} y={row.valueY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={block.standard} x={row.x} y={row.standardY} anchor="middle" textColor={colors.body} />
      </g>;
    })}
  </g>;
}

function GaugeText({ layout }) {
  const { colors } = useTheme();
  return <g>
    {layout.ticks.map((tick, index) => <Connector key={index} x1={tick.x1} y1={tick.y} x2={tick.x2} y2={tick.y} head={false} lineWidth={index < 2 ? 1.5 : 1} />)}
    {layout.tickLabels.map((label, index) => <TextLines key={index} textLines={label.text} x={label.x} y={label.y} textColor={colors.strong} />)}
  </g>;
}

function QuarterText({ textLines, x, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={colors.strong} />;
}

export function PdcaSlopeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const neutral = mixHex(colors.muted, colors.surface, SLOPE.pastel);
  const wheel = mixHex(options.accent ?? colors.accent, colors.surface, WHEEL_PASTEL);
  return <g>
    <StyleSolid faces={layout.ramp} color={neutral} treatment={paint} labels={{ top: <RampText layout={layout} /> }} />
    {layout.pieces.map((piece) => <g key={piece.index}>
      <StyleSolid faces={piece.wedge} color={mixHex(colors.muted, colors.surface, WEDGE.pastel)} treatment={paint} />
      {piece.quarters.map((part) => (
        <StyleSolid key={part.k} faces={part.faces} color={wheel} treatment={paint}
          labels={{ top: <QuarterText textLines={layout.quarterTexts[part.k]} x={part.label.x} y={part.label.y} /> }} />
      ))}
    </g>)}
    <StyleSolid faces={layout.gauge} color={neutral} treatment={paint} labels={{ top: <GaugeText layout={layout} /> }} />
  </g>;
}
