import React from "react";
import {
  englishLabels,
  Connector, TYPE_SCALE, TextFitError, TextLines, amountFormatter, anyBoxesOverlap, evenCeil, measureLines, mixHex, placeRadialLabel, pointOnCircle, roundCoordinate, styleGeometry,
  styleText, sumAmounts, useTheme, valuePosition, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The wheel's root circle is at least minRoot px; each tooth rises tooth px from the root to its tip along a straight
// back, sampled every step degrees, and drops at its locking face, which leans back undercut px at the root so the pawl
// stays seated. A period's gain is cut into equal teeth about pitch degrees apart; its arc, not the count, is the value. The locked teeth are colored over a band band px deep; the web is
// recessed seat px inside that band; depth is the thickness drawn under every part.
const WHEEL = Object.freeze({ minRoot: 132, tooth: 13, pitch: 9, undercut: 3, band: 15, seat: 6, depth: 7, step: 2, outline: 1 });
// The hub's collar holds the locked total; text is its wrap width, gap the space between its lines, pad the clearance to
// the collar's edge, ring the boss ring around it, web the least recessed band between boss and seat, which carries holes
// lightening holes of at most hole px radius, inset px clear of the ring and the seat.
const HUB = Object.freeze({ text: 136, gap: 3, pad: 12, ring: 8, web: 34, holes: 5, hole: 11, inset: 7 });
// The pawl is a curved lever width px deep riding clearance px above the tooth tips, length px from its locking face to
// its pivot, whose nose drops into the root over nose px, standing gap px off the face and lift px off the root. Its pivot
// boss has boss px radius around a pin of pin px. A compression spring of coils turns, coilWidth px across and spring px
// long, presses it down at springAt of its length from a post of anchor px radius; loop sets how far each turn curls back.
// The pivot and the post stand on a plate arm px wide, reaching from the axle under a disc of plate px radius.
const PAWL = Object.freeze({
  clearance: 3, width: 15, length: 98, nose: 22, gap: 1.5, lift: 1.5, boss: 11, pin: 4, springAt: 0.5, spring: 32, coils: 6, coilWidth: 11, loop: 1.8, wire: 1.6, lead: 3, anchor: 10,
  plate: 30, arm: 12, depth: 5, samples: 24,
});
// The dashed path of the uncut rim runs at rise of the tooth height, from gap px past the pawl's nose to the target.
const UNCUT = Object.freeze({ rise: 0.55, gap: 6, minSweep: 6 });
// Labels sit beyond leaders at least leader px past the tooth tips, offset px from the leader's end; every failed attempt
// to separate them grows the leaders by grow px, up to tries times. lineGap separates a label's two lines, gap the labels.
const LABEL = Object.freeze({ leader: 18, grow: 8, tries: 16, offset: 6, gap: 6, lineGap: 1, tail: 4, discGap: 4, line: 1.5 });
// Material tones: the wheel steel mixes the theme's rule toward its surface, the plate toward its muted role; the pawl is darker steel; shades mix a
// tone toward the theme's strongest role; the lighter locked teeth mix the accent toward the surface.
const TONE = Object.freeze({ steel: 0.35, plate: 0.2, pawl: 0.45, light: 0.32, wall: 0.3, edge: 0.22, web: 0.1, hole: 0.42, holeDeep: 0.55, boss: 0.3, wire: 0.4 });

const DEGREES = 180 / Math.PI;
// Points on circles around the axle at center.
const around = ([cx, cy]) => (radius, angle) => pointOnCircle({ cx, cy, radius, angle });
const sweepOf = (px, radius) => (px / radius) * DEGREES;
const xy = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const angleOf = ([x, y], [cx, cy]) => Math.atan2(x - cx, cy - y) * DEGREES;

function arcTo(polar, radius, start, end, clockwise = true) {
  return `A${roundCoordinate(radius)} ${roundCoordinate(radius)} 0 ${Math.abs(end - start) > 180 ? 1 : 0} ${clockwise ? 1 : 0} ${xy(polar(radius, end))}`;
}

// The back of a tooth from the root at start to its tip at end.
function toothBack(polar, { root, tip }, start, end) {
  const count = Math.max(2, Math.ceil((end - start) / WHEEL.step));
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 1) / count;
    return `L${xy(polar(root + (tip - root) * t, start + (end - start) * t))}`;
  }).join("");
}

// A run of consecutive teeth ([start, end] angles) from the root at the first start: each back rises to its tip at end,
// and its locking face drops to the root undercut degrees back.
function toothRun(polar, radii, teeth, undercut) {
  return teeth.map(([start, end], index) => `${index ? arcTo(polar, radii.root, teeth[index - 1][1] - undercut, start) : ""}`
    + `${toothBack(polar, radii, start, end)}L${xy(polar(radii.root, end - undercut))}`).join("");
}

// A period's gain cut into equal teeth as near pitch degrees apart as its arc allows, at least one.
function periodTeeth(start, end) {
  const count = Math.max(1, Math.round((end - start) / WHEEL.pitch));
  return Array.from({ length: count }, (_, index) => [start + ((end - start) * index) / count, start + ((end - start) * (index + 1)) / count]);
}

// The wheel's outline: the periods' teeth clockwise from 12 o'clock, then the uncut rim back to the start.
function wheelOutline(polar, radii, periods, undercut) {
  const teeth = periods.flat();
  return `M${xy(polar(radii.root, 0))}${toothRun(polar, radii, teeth, undercut)}${arcTo(polar, radii.root, teeth.at(-1)[1] - undercut, 360)}Z`;
}

// One period's colored band: its teeth over the band's inner arc.
function periodRegion(polar, radii, teeth, first, undercut, full) {
  const start = teeth[0][0];
  const from = !first ? start - undercut : full ? -undercut : 0;
  const to = teeth.at(-1)[1] - undercut;
  return `M${xy(polar(radii.root, from))}${from < start ? arcTo(polar, radii.root, from, start) : ""}${toothRun(polar, radii, teeth, undercut)}`
    + `L${xy(polar(radii.band, to))}${arcTo(polar, radii.band, to, from, false)}Z`;
}

function uncutRegion(polar, radii, from) {
  return `M${xy(polar(radii.root, from))}${arcTo(polar, radii.root, from, 360)}L${xy(polar(radii.band, 360))}${arcTo(polar, radii.band, 360, from, false)}Z`;
}

// A rounded bar of radius r from p to q.
function capsulePath(p, q, r) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const n = [-(q[1] - p[1]) / length * r, (q[0] - p[0]) / length * r];
  const at = (point, sign) => xy([point[0] + sign * n[0], point[1] + sign * n[1]]);
  return `M${at(p, 1)}L${at(q, 1)}A${r} ${r} 0 0 0 ${at(q, -1)}L${at(p, -1)}A${r} ${r} 0 0 0 ${at(p, 1)}Z`;
}

// Where the line through a and b leaves the circle of radius around the axle, beyond b.
function lineCircleExit(a, b, radius, [cx, cy]) {
  const d = [b[0] - a[0], b[1] - a[1]], r = [a[0] - cx, a[1] - cy];
  const qa = d[0] ** 2 + d[1] ** 2, qb = 2 * (r[0] * d[0] + r[1] * d[1]), qc = r[0] ** 2 + r[1] ** 2 - radius ** 2;
  const t = (-qb + Math.sqrt(qb ** 2 - 4 * qa * qc)) / (2 * qa);
  return [a[0] + d[0] * t, a[1] + d[1] * t];
}

// The pawl seated against the locking face at angle, its pivot, spring, post and plate, and discs labels must clear.
function pawlGeometry(polar, center, radii, angle, undercut) {
  const inner = radii.tip + PAWL.clearance, outer = inner + PAWL.width, middle = (inner + outer) / 2;
  const pivotSweep = sweepOf(PAWL.length, middle), noseSweep = sweepOf(PAWL.nose, inner), gapSweep = sweepOf(PAWL.gap, radii.root);
  const footing = polar(radii.root + PAWL.lift, angle - undercut + gapSweep);
  const top = lineCircleExit(footing, polar(radii.tip, angle + gapSweep), outer, center);
  const nose = polar(inner, angle + noseSweep);
  const pivotAngle = angle + pivotSweep;
  const body = `M${xy(top)}L${xy(footing)}L${xy(nose)}${arcTo(polar, inner, angle + noseSweep, pivotAngle)}`
    + `A${PAWL.width / 2} ${PAWL.width / 2} 0 0 0 ${xy(polar(outer, pivotAngle))}${arcTo(polar, outer, pivotAngle, angle + ((((angleOf(top, center) - angle) % 360) + 540) % 360) - 180, false)}Z`;
  const pivot = polar(middle, pivotAngle);

  const springAngle = angle + noseSweep + (pivotSweep - noseSweep) * PAWL.springAt;
  const seat = polar(outer, springAngle), post = polar(outer + PAWL.spring + PAWL.anchor, springAngle);
  const springEnd = polar(outer + PAWL.spring, springAngle);
  const axis = [(springEnd[0] - seat[0]) / PAWL.spring, (springEnd[1] - seat[1]) / PAWL.spring], across = [-axis[1], axis[0]];
  const coil = PAWL.spring - PAWL.lead * 2, curl = (PAWL.loop * coil) / (2 * Math.PI * PAWL.coils);
  const count = PAWL.coils * PAWL.samples;
  const turns = Array.from({ length: count + 1 }, (_, index) => {
    const t = index / count, phase = 2 * Math.PI * PAWL.coils * t;
    const along = PAWL.lead + coil * t - curl * Math.sin(phase), side = (PAWL.coilWidth / 2) * Math.cos(phase);
    return [seat[0] + axis[0] * along + across[0] * side, seat[1] + axis[1] * along + across[1] * side];
  });
  const spring = `M${xy(seat)}${[...turns, springEnd].map((point) => `L${xy(point)}`).join("")}`;

  const bodyDiscs = Array.from({ length: 6 }, (_, index) => ({ point: polar(middle, angle + (pivotSweep * index) / 5), radius: PAWL.width / 2 }));
  const discs = [
    ...bodyDiscs, { point: pivot, radius: PAWL.boss }, { point: post, radius: PAWL.anchor },
    { point: polar(outer + PAWL.spring / 2, springAngle), radius: PAWL.coilWidth / 2 + PAWL.wire },
    ...[0.33, 0.66].map((share) => ({ point: [pivot[0] + (post[0] - pivot[0]) * share, pivot[1] + (post[1] - pivot[1]) * share], radius: PAWL.arm })),
  ];
  return {
    body, pivot, post, spring, discs, noseAngle: angle + noseSweep,
    reachAngle: Math.max(pivotAngle + sweepOf(PAWL.boss + PAWL.arm, middle), springAngle + sweepOf(PAWL.anchor + PAWL.arm, outer + PAWL.spring)),
    plate: [capsulePath(center, pivot, PAWL.arm), capsulePath(pivot, post, PAWL.arm)],
  };
}

function measureLabel(lines, measureText) {
  const parts = lines.map(({ text, style }) => measureLines([text], { style, measureText }));
  return { parts, width: Math.max(...parts.map((part) => part.width)), height: parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * (parts.length - 1) };
}

// Where a leader from the point x, y meets its placed label box.
function leaderEnd(box, x, y) {
  if (box.side === "right") return [box.left - LABEL.tail, y];
  if (box.side === "left") return [box.right + LABEL.tail, y];
  if (box.side === "top") return [x, box.bottom + LABEL.tail];
  return [x, box.top - LABEL.tail];
}

export function layoutRatchet(parameters, measureText, options, localize = englishLabels) {
  const { observations, target, targetLabel, valueLabel, remainingLabel, prefix, suffix } = parameters;
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const values = observations.map((observation) => observation.value);
  const totals = values.map((_, index) => sumAmounts(values.slice(0, index + 1)));
  const total = totals.at(-1);
  const remaining = sumAmounts([target, -total]);
  const full = remaining === 0;
  const format = amountFormatter([...values, ...totals, target, remaining], { prefix, suffix }, localize.language);
  const angles = [0, ...totals.map((sum) => valuePosition(sum, 0, target) * 360)];

  const eyebrow = wrapEyebrow(valueLabel, { maxWidth: HUB.text, measureText });
  const amount = measureLines([format(total)], { style: TYPE_SCALE.display, measureText });
  const of = wrapLines(`${targetLabel} ${format(target)}`, { style: TYPE_SCALE.small, maxWidth: HUB.text, measureText });
  const hubText = [eyebrow, amount, of];
  const hubHeight = hubText.reduce((sum, part) => sum + part.height, 0) + HUB.gap * (hubText.length - 1);
  const hubWidth = Math.max(...hubText.map((part) => part.width));
  const collar = evenCeil(Math.hypot(hubWidth / 2, hubHeight / 2) + HUB.pad);
  const ring = collar + HUB.ring;
  const root = Math.max(WHEEL.minRoot, ring + HUB.web + WHEEL.seat + WHEEL.band);
  const radii = { root, tip: root + WHEEL.tooth, band: root - WHEEL.band, web: root - WHEEL.band - WHEEL.seat };
  const undercut = sweepOf(WHEEL.undercut, root);
  const current = angles.at(-1);
  const hole = Math.min(HUB.hole, (radii.web - ring) / 2 - HUB.inset);
  const periods = observations.map((_, index) => periodTeeth(angles[index], angles[index + 1]));
  const blocks = observations.map((observation) => measureLabel([{ text: observation.label, style: style.title }, { text: `+${format(observation.value)}`, style: TYPE_SCALE.small }], measureText));
  const remainingBlock = measureLabel([{ text: remainingLabel, style: TYPE_SCALE.smallStrong }, { text: format(remaining), style: TYPE_SCALE.small }], measureText);

  // Everything around the axle at center; built once at the origin to find the bounds, then where it is drawn.
  const scene = (center) => {
    const polar = around(center);
    const pawl = pawlGeometry(polar, center, radii, current, undercut);
    let top = center[1] - hubHeight / 2;
    const hubLines = hubText.map((lines) => {
      const placed = { lines, y: roundCoordinate(top) };
      top += lines.height + HUB.gap;
      return placed;
    });
    const uncutStart = pawl.noseAngle + sweepOf(UNCUT.gap, radii.root);
    const uncut = !full && 360 - uncutStart >= UNCUT.minSweep ? { radius: radii.root + WHEEL.tooth * UNCUT.rise, start: uncutStart } : null;
    const entries = observations.map((_, index) => ({ kind: "gain", angle: (angles[index] + angles[index + 1]) / 2, from: radii.tip, block: blocks[index] }));
    if (!full) {
      const clear = Math.min(pawl.reachAngle, 360 - UNCUT.minSweep);
      entries.push({ kind: "remaining", angle: (Math.max(clear, uncut ? uncut.start : current) + 360) / 2, from: uncut ? uncut.radius : radii.root, block: remainingBlock });
    }
    const discs = [
      { x: center[0], y: center[1], radius: radii.tip + LABEL.discGap },
      ...pawl.discs.map(({ point, radius }) => ({ x: point[0], y: point[1], radius: radius + LABEL.discGap })),
    ];
    let labels = null;
    for (let attempt = 0; attempt < LABEL.tries && !labels; attempt += 1) {
      const reach = radii.tip + LABEL.leader + attempt * LABEL.grow;
      const placed = entries.map((entry) => {
        const [x, y] = polar(reach, entry.angle);
        const box = placeRadialLabel({ x, y, angle: entry.angle, offset: LABEL.offset, width: entry.block.width, height: entry.block.height, discs });
        return { ...entry, box, start: polar(entry.from + LABEL.discGap, entry.angle), elbow: [x, y], end: leaderEnd(box, x, y) };
      });
      if (!anyBoxesOverlap(placed.map((label) => label.box), LABEL.gap)) labels = placed;
    }
    if (!labels) throw new TextFitError("Period labels are too long to sit apart around the wheel");
    const [cx, cy] = center;
    const points = [
      [cx - radii.tip, cy - radii.tip], [cx + radii.tip, cy + radii.tip + WHEEL.depth],
      ...pawl.discs.flatMap(({ point, radius }) => [[point[0] - radius, point[1] - radius], [point[0] + radius, point[1] + radius + WHEEL.depth]]),
      ...[pawl.pivot, pawl.post].flatMap((point) => [[point[0] - PAWL.arm, point[1] - PAWL.arm], [point[0] + PAWL.arm, point[1] + PAWL.arm + PAWL.depth]]),
      ...labels.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
    ];
    return {
      center, radii, collar, ring, hole, hubLines, uncut, pawl, labels,
      left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
      upper: Math.min(...points.map(([, y]) => y)), lower: Math.max(...points.map(([, y]) => y)),
      holes: Array.from({ length: HUB.holes }, (_, index) => polar((ring + radii.web) / 2, (360 / HUB.holes) * (index + 0.5))),
      outline: wheelOutline(polar, radii, periods, undercut),
      teeth: periods.map((teeth, index) => periodRegion(polar, radii, teeth, index === 0, undercut, full)),
      uncutRim: full ? null : uncutRegion(polar, radii, current - undercut),
    };
  };
  const draft = scene([0, 0]);
  const placed = scene([roundCoordinate(padding - draft.left), roundCoordinate(padding - draft.upper)]);
  return { ...placed, width: evenCeil(placed.right + padding), height: evenCeil(placed.lower + padding) };
}

// Shades of a tone toward the theme's strongest role, which on Dark is its surface.
function shadeOf(tone, theme) {
  return (amount) => mixHex(tone, theme.mode === "dark" ? theme.colors.surface : theme.colors.strong, amount);
}

function Slot({ point, radius, shade }) {
  const half = radius * 0.6;
  return <line x1={roundCoordinate(point[0] - half)} y1={roundCoordinate(point[1] - half)} x2={roundCoordinate(point[0] + half)} y2={roundCoordinate(point[1] + half)} stroke={shade(TONE.hole)} strokeWidth={1.5} strokeLinecap="round" />;
}

function Pin({ point, radius, tone, shade }) {
  return <g>
    <circle cx={point[0]} cy={roundCoordinate(point[1] + PAWL.depth)} r={radius} fill={shade(TONE.wall)} />
    <circle cx={point[0]} cy={point[1]} r={radius} fill={tone} stroke={shade(TONE.edge)} strokeWidth={WHEEL.outline} />
  </g>;
}

export function RatchetBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const steel = mixHex(colors.rule, colors.surface, TONE.steel);
  const plate = mixHex(colors.rule, colors.muted, TONE.plate);
  const pawlSteel = mixHex(colors.muted, colors.rule, TONE.pawl);
  const tones = [accent, mixHex(accent, colors.surface, TONE.light)];
  const steelShade = shadeOf(steel, theme), plateShade = shadeOf(plate, theme), pawlShade = shadeOf(pawlSteel, theme);
  const { radii, pawl, labels } = layout;
  const drop = `translate(0 ${WHEEL.depth})`;
  const [cx, cy] = layout.center;
  return <g>
    {pawl.plate.map((d, index) => <path key={`plate-wall-${index}`} d={d} transform={`translate(0 ${PAWL.depth})`} fill={plateShade(TONE.wall)} />)}
    {pawl.plate.map((d, index) => <path key={`plate-${index}`} d={d} fill={plate} />)}

    <path d={layout.outline} transform={drop} fill={steelShade(TONE.wall)} />
    {layout.teeth.map((d, index) => <path key={`tooth-wall-${index}`} d={d} transform={drop} fill={shadeOf(tones[index % 2], theme)(TONE.wall)} />)}
    <path d={layout.outline} fill={steel} stroke={steelShade(TONE.edge)} strokeWidth={WHEEL.outline} strokeLinejoin="round" />
    {layout.uncutRim && <path d={layout.uncutRim} fill={steel} stroke={steelShade(TONE.edge)} strokeWidth={WHEEL.outline} strokeLinejoin="round" />}
    {layout.teeth.map((d, index) => <path key={`tooth-${index}`} d={d} fill={tones[index % 2]} stroke={shadeOf(tones[index % 2], theme)(TONE.edge)} strokeWidth={WHEEL.outline} strokeLinejoin="round" />)}
    <circle cx={cx} cy={cy} r={radii.web} fill={steelShade(TONE.web)} />
    {layout.hole > 0 && layout.holes.map(([x, y], index) => <g key={`hole-${index}`}>
      <circle cx={x} cy={y} r={layout.hole} fill={steelShade(TONE.hole)} />
      <circle cx={x} cy={roundCoordinate(y + 1.5)} r={layout.hole - 1.5} fill={steelShade(TONE.holeDeep)} />
    </g>)}
    <circle cx={cx} cy={roundCoordinate(cy + 1.5)} r={layout.ring} fill={steelShade(TONE.boss)} />
    <circle cx={cx} cy={cy} r={layout.ring} fill={steel} stroke={steelShade(TONE.edge)} strokeWidth={WHEEL.outline} />
    <circle cx={cx} cy={cy} r={layout.collar} fill={colors.surface} stroke={steelShade(TONE.boss)} strokeWidth={WHEEL.outline} />
    {layout.hubLines.map(({ lines, y }, index) => <TextLines key={`hub-${index}`} textLines={lines} x={cx} y={y} anchor="middle" textColor={index === 1 ? colors.strong : colors.muted} />)}

    {layout.uncut && <Connector route="arc" arc={{ cx, cy, radius: layout.uncut.radius, start: layout.uncut.start, end: 360 }} dash="dashed" lineWidth={LABEL.line} head />}

    <path d={pawl.body} transform={drop} fill={pawlShade(TONE.wall)} />
    <path d={pawl.body} fill={pawlSteel} stroke={pawlShade(TONE.edge)} strokeWidth={WHEEL.outline} strokeLinejoin="round" />
    <path d={pawl.spring} fill="none" stroke={pawlShade(TONE.wire)} strokeWidth={PAWL.wire} strokeLinejoin="round" strokeLinecap="round" />
    <Pin point={pawl.pivot} radius={PAWL.boss} tone={pawlSteel} shade={pawlShade} />
    <circle cx={pawl.pivot[0]} cy={pawl.pivot[1]} r={PAWL.pin} fill={pawlShade(TONE.boss)} />
    <Pin point={pawl.post} radius={PAWL.anchor} tone={plate} shade={plateShade} />
    <Slot point={pawl.post} radius={PAWL.anchor} shade={plateShade} />

    {labels.map((label, index) => <g key={`label-${index}`}>
      <Connector x1={label.elbow[0]} y1={label.elbow[1]} x2={label.start[0]} y2={label.start[1]} lineWidth={LABEL.line} head headStyle="dot" />
      {Math.hypot(label.end[0] - label.elbow[0], label.end[1] - label.elbow[1]) > LABEL.tail && <Connector x1={label.elbow[0]} y1={label.elbow[1]} x2={label.end[0]} y2={label.end[1]} lineWidth={LABEL.line} />}
      {label.block.parts.map((part, line) => <TextLines
        key={line} textLines={part} x={label.box.textX} anchor={label.box.anchor}
        y={roundCoordinate(label.box.top + label.block.parts.slice(0, line).reduce((sum, previous) => sum + previous.height + LABEL.lineGap, 0))}
        textColor={label.kind === "remaining" || line ? colors.muted : colors.strong}
      />)}
    </g>)}
  </g>;
}
