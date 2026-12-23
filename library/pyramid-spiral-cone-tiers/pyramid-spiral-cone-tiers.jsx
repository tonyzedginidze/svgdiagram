import React from "react";
import {
  Connector, Marker, Pill, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, contactShadow, evenCeil,
  isometricProjection, itemColors, markerExtent, measureLines, measurePill, mixHex, rampColors, roundCoordinate, spreadLabels, styleGeometry,
  styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The camera looks down on the cone's axis from elevation asin(sine): a horizontal circle of radius r projects to an
// ellipse r wide and r * sine deep, heights shrink by the elevation's cosine.
const VIEW = Object.freeze({ sine: 0.32 });
// The cone of revolution every tier is cut from: baseRadius at the floor, narrowing linearly to a point. Each banded tier
// is tierHeight tall on the axis and the pointed apex tier apexHeight. A tier's top stands ledge wider than the tier above
// it, so every joint shows a lit ledge. Joints are planes tilted tilt (rise per unit of radius) and each joint's tilt turns
// turn radians further around the axis than the one below, starting from firstTurn, so the bands wind like a twisted
// spiral. Rings are sampled every 360 / samples degrees.
const CONE = Object.freeze({ baseRadius: 118, tierHeight: 62, apexHeight: 120, ledge: 9, tilt: 0.22, firstTurn: -0.3, turn: 0.6, samples: 96 });
// Each tier's number sits on its front face, at least inset from the face's edges; the apex number rests inset above
// its tier's lower joint.
const NUMBER = Object.freeze({ inset: 8 });
// Where a tier's leader leaves its flank, as a share of the tier's height on that side; the apex is pointed, so its
// leader leaves lower, where the flank still reads.
const ANCHOR = Object.freeze({ band: 0.5, apex: 0.3 });
// The line where a tier stands on the ledge below: the tier's color shaded toward the theme's ink.
const JOINT = Object.freeze({ width: 1, shade: 0.3 });
// Labels wrap to width (widening to wordCap for one long word), keep rowGap between neighbours on one side, and start
// reach beyond the cone's base radius; a leader stops textGap before its label and bends elbow before that.
const LABEL = Object.freeze({ width: 200, wordCap: 300, rowGap: 18, reach: 46, textGap: 10, elbow: 14, marker: "sm", descriptionGap: 3 });
// The contact shadow spreads shadowSpread floor units around the base; the schematic note sits gap below the shadow.
const SHADOW = Object.freeze({ spread: 5 });
const NOTE = Object.freeze({ text: "Schematic shape", gap: 18 });
// With one accent, the base is mixed this far toward the card surface and the apex keeps the full accent.
const RAMP = Object.freeze({ faintest: 0.6 });

const COSINE = Math.sqrt(1 - VIEW.sine ** 2);
const project = isometricProjection({ x: 0, y: 0, unitX: Math.SQRT1_2, unitY: VIEW.sine * Math.SQRT1_2, unitZ: COSINE });
const floorPoint = (r, angle) => {
  const across = r * Math.sin(angle), depth = r * Math.cos(angle);
  return [(across + depth) * Math.SQRT1_2, (depth - across) * Math.SQRT1_2];
};
// A point on the cone at radius r, angle (0 faces the viewer, positive turns right) and height z.
const conePoint = (r, angle, z) => project([...floorPoint(r, angle), z]);

// The joint planes from the floor (index 0, flat) up: the height of a plane at radius r and angle.
function jointHeight(index) {
  if (index === 0) return () => 0;
  const z = index * CONE.tierHeight, phase = CONE.firstTurn + index * CONE.turn;
  return (r, angle) => z + CONE.tilt * r * Math.sin(angle - phase);
}

// Where the side of a frustum narrowing by slope (radius lost per unit of height) turns away from the viewer: just behind
// the quarter turn, because the narrowing face tips up toward the camera.
const silhouetteAngle = (slope) => Math.acos(Math.max(-1, Math.min(1, -slope * VIEW.sine / COSINE)));

const RING = Array.from({ length: CONE.samples }, (_, index) => -Math.PI + (2 * Math.PI * index) / CONE.samples);
const frontAngles = (limit) => [-limit, ...RING.filter((angle) => Math.abs(angle) < limit), limit];
const ringAngles = (limit) => [...RING, -limit, limit].sort((a, b) => a - b);

// The interval of a horizontal line at y inside polygon that contains x = 0, or null when x = 0 lies outside it.
function spanAt(points, y) {
  const crossings = [];
  points.forEach(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % points.length];
    if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) crossings.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  });
  crossings.sort((a, b) => a - b);
  for (let index = 0; index + 1 < crossings.length; index += 2) {
    if (crossings[index] <= 0 && crossings[index + 1] >= 0) return [crossings[index], crossings[index + 1]];
  }
  return null;
}

function fitsFace(points, box) {
  return [box.top, box.bottom].every((y) => {
    const span = spanAt(points, y);
    return span && span[0] <= box.left - NUMBER.inset && span[1] >= box.right + NUMBER.inset;
  });
}

// Each tier from the base (index 0) up: its lit top (none on the apex), its visible round side between the two flank
// silhouettes, the joint line where it stands on the tier below, its number box and the flank points its leaders leave.
function tierModel(count, measureText) {
  const height = (count - 1) * CONE.tierHeight + CONE.apexHeight;
  const envelope = (z) => CONE.baseRadius * (1 - z / height);
  return Array.from({ length: count }, (_, index) => {
    const apex = index === count - 1, base = jointHeight(index), top = apex ? null : jointHeight(index + 1);
    const bottomRadius = envelope(index * CONE.tierHeight);
    const topRadius = apex ? 0 : envelope((index + 1) * CONE.tierHeight) + CONE.ledge;
    const limit = silhouetteAngle((bottomRadius - topRadius) / (apex ? CONE.apexHeight : CONE.tierHeight));
    const front = frontAngles(limit);
    const lower = front.map((angle) => conePoint(bottomRadius, angle, base(bottomRadius, angle)));
    const tip = conePoint(0, 0, height);
    const upper = apex ? [tip] : [...front].reverse().map((angle) => conePoint(topRadius, angle, top(topRadius, angle)));
    const side = [...lower, ...upper];
    const lid = apex ? null : ringAngles(limit).map((angle) => conePoint(topRadius, angle, top(topRadius, angle)));
    const at = (share, side) => {
      const angle = side * limit, r = bottomRadius + (topRadius - bottomRadius) * share;
      const z0 = base(bottomRadius, angle), z1 = apex ? height : top(topRadius, angle);
      return conePoint(r, angle, z0 + (z1 - z0) * share);
    };
    const share = apex ? ANCHOR.apex : ANCHOR.band;
    const number = measureLines([String(index + 1)], { style: TYPE_SCALE.display, measureText });
    const frontBottom = lower[front.indexOf(0) >= 0 ? front.indexOf(0) : Math.floor(front.length / 2)][1];
    const centerY = apex ? frontBottom - NUMBER.inset - number.height / 2 : (frontBottom + upper[Math.floor(upper.length / 2)][1]) / 2;
    const box = { left: -number.width / 2, right: number.width / 2, top: roundCoordinate(centerY - number.height / 2), bottom: roundCoordinate(centerY + number.height / 2) };
    if (!fitsFace(side, box)) throw new Error(`Tier ${index + 1}'s number does not fit its face; the cone's proportions are too small`);
    return { index, apex, side, lid, joint: index > 0 ? lower : null, number, numberY: box.top, flank: { [-1]: at(share, -1), [1]: at(share, 1) } };
  });
}

// The contact band where the base meets the floor.
const baseShadow = () => contactShadow(project, RING.map((angle) => floorPoint(CONE.baseRadius, angle)), 0, SHADOW.spread);

export function layoutSpiralCone({ levels }, measureText, options = {}, label) {
  const { padding, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = levels.length;
  const tiers = tierModel(count, measureText);
  const shadow = baseShadow();
  const wordCap = Math.round(LABEL.wordCap * Math.max(1, textScale));
  const blocks = levels.map((level) => wrapTitleBlock(level, {
    maxWidth: LABEL.width, wordCap, measureText, style: { title: style.title, description: TYPE_SCALE.small, gap: LABEL.descriptionGap },
  }));
  // Neighbouring tiers label on opposite sides, the apex on the right.
  const sideOf = (index) => ((count - 1 - index) % 2 === 0 ? 1 : -1);
  const markerReach = markerExtent(LABEL.marker);
  const columnEdge = CONE.baseRadius + LABEL.reach;
  const labels = [-1, 1].flatMap((side) => {
    const members = tiers.filter((tier) => sideOf(tier.index) === side);
    const tops = spreadLabels(members.map((tier) => ({ center: tier.flank[side][1], height: blocks[tier.index].height })), { top: -Infinity, gap: LABEL.rowGap });
    return members.map((tier, order) => {
      const block = blocks[tier.index], [markerX, markerY] = tier.flank[side];
      const textX = roundCoordinate(side * columnEdge), top = roundCoordinate(tops[order]), centerY = roundCoordinate(top + block.height / 2);
      const startX = roundCoordinate(markerX + side * markerReach), endX = roundCoordinate(textX - side * LABEL.textGap), elbowX = roundCoordinate(endX - side * LABEL.elbow);
      const leader = Math.abs(centerY - markerY) < 1
        ? { x1: startX, y1: markerY, x2: endX, y2: markerY }
        : { route: "orthogonal", points: [[startX, markerY], [elbowX, markerY], [elbowX, centerY], [endX, centerY]] };
      return { index: tier.index, side, block, textX, top, anchor: side > 0 ? "start" : "end", marker: { x: markerX, y: markerY }, leader };
    });
  }).sort((a, b) => a.index - b.index);

  const solidPoints = [...tiers.flatMap((tier) => [...tier.side, ...(tier.lid ?? [])]), ...shadow];
  const note = measurePill(label(NOTE.text), { measureText });
  const noteY = roundCoordinate(Math.max(...solidPoints.map(([, y]) => y)) + NOTE.gap);
  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), -Math.min(...solidPoints.map(([x]) => x)), note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), Math.max(...solidPoints.map(([x]) => x)), note.width / 2);
  const top = Math.min(...solidPoints.map(([, y]) => y), ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.top + label.block.height));
  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    count, tiers, shadow, labels, note, noteY,
  };
}

const polyline = (points) => points.map((point) => point.join(",")).join(" ");

export function SpiralConeBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.tiers.map((tier) => {
        const color = fills[tier.index];
        const number = <TextLines textLines={tier.number} x={0} y={tier.numberY} anchor="middle" />;
        return <g key={tier.index}>
          {tier.apex
            ? <StyleShape points={tier.side} color={color} treatment={treatment} radius={SOLID_FACE_RADIUS} light="round">{number}</StyleShape>
            : <StyleSolid faces={{ top: tier.lid, sides: [{ facing: "round", points: tier.side }] }} color={color} treatment={treatment} labels={{ round: number }} />}
          {tier.joint && <polyline points={polyline(tier.joint)} fill="none" stroke={mixHex(color, colors.strong, JOINT.shade)} strokeWidth={JOINT.width} strokeLinecap="round" strokeLinejoin="round" />}
        </g>;
      })}
      {layout.labels.map((label) => <Connector key={label.index} {...label.leader} cap="round" />)}
      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={LABEL.marker} color={fills[label.index]} />
        <TitleBlock titleBlock={label.block} x={label.textX} y={label.top} anchor={label.anchor} />
      </g>)}
      <Pill pill={layout.note} x={roundCoordinate(-layout.note.width / 2)} y={layout.noteY} color={colors.muted} variant="outline" />
    </g>
  </g>;
}
