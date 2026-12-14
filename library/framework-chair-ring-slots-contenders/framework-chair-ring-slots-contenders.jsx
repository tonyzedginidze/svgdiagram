import React from "react";
import {
  DASHES, LINE_WIDTHS, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxesOverlap, castShadow, contactShadow, cylinderFaces, evenCeil, floorCirclePoint,
  isometricProjection, prismFaces, roundCoordinate, scopedId, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.5, unitZ: 1 });
// A chair: its square seat's side and thickness, the legs' height and square section inset from the seat's corners, and
// the back's height above the seat with the depth of its top rail; chairs stand on a ring at least radius from the
// center and wide enough to give each chair pitch of its circumference.
const CHAIR = Object.freeze({ seat: 56, thickness: 7, legHeight: 46, leg: 7, inset: 2, backHeight: 56, rail: 13, radius: 150, pitch: 150 });
// A contender's token: a puck of radius and height; on a chair it sits offset toward the chair's front.
const TOKEN = Object.freeze({ radius: 13, height: 12, offset: 6, segments: 20 });
// The walking loop runs clearance past the reach of the chairs' corners and the standing tokens on it.
const LOOP = Object.freeze({ clearance: 12 });
// Seated names: wrapped to width, starting gap past the loop, pushed outward step px at a time (at most steps) until
// they clear every chair, token and other name; a name centers over or under its chair when its direction's
// horizontal share is below side.
const LABEL = Object.freeze({ width: 120, gap: 8, step: 3, steps: 120, side: 0.5, clearance: 4 });
// The count column beside the ring: gap from the ring, label width, the gap after the numbers, row gaps, the key dot's
// radius and its gap before the label, and the list of unseated names under the shortfall.
const COLUMN = Object.freeze({ gap: 40, label: 150, numberGap: 10, rowGap: 10, dot: 5, dotGap: 8, listGap: 6, nameGap: 2 });
// Floor shadows: the darker band around each leg and token.
const SHADOW = Object.freeze({ spread: 1.5 });

const depth = ([u, v]) => u + v;
const circleAround = ([u, v], radius, segments) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});
const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});
const facesPoints = (faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)];
const tokenBox = ([x, y]) => ({ left: x - TOKEN.radius, right: x + TOKEN.radius, top: y - TOKEN.height * VIEW.unitZ - TOKEN.radius / 2, bottom: y + TOKEN.radius / 2 });

// One chair facing outward at a floor angle: legs, seat and back as separate solids in paint order, its seated token's
// floor point, and its floor shadows.
function chairAt(project, angle, ringRadius) {
  const outward = floorCirclePoint([0, 0], 1, angle), along = [-outward[1], outward[0]];
  const center = floorCirclePoint([0, 0], ringRadius, angle);
  const at = (a, b) => [center[0] + a * outward[0] + b * along[0], center[1] + a * outward[1] + b * along[1]];
  const rect = (a0, a1, b0, b1) => [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)];
  const half = CHAIR.seat / 2, near = -half + CHAIR.inset, far = half - CHAIR.inset - CHAIR.leg;
  const seatTop = CHAIR.legHeight + CHAIR.thickness, backTop = seatTop + CHAIR.backHeight;
  const solid = (footprint, z, dz) => ({ order: depth(at(...footprint.center)), faces: prismFaces(project, footprint.points, z, dz) });
  const square = (a, b) => ({ center: [a + CHAIR.leg / 2, b + CHAIR.leg / 2], points: rect(a, a + CHAIR.leg, b, b + CHAIR.leg) });
  const legs = [near, far].flatMap((a) => [near, far].map((b) => solid(square(a, b), 0, CHAIR.legHeight))).sort((first, second) => first.order - second.order);
  const seat = { faces: prismFaces(project, rect(-half, half, -half, half), CHAIR.legHeight, CHAIR.thickness) };
  const posts = [near, far].map((b) => solid(square(near, b), seatTop, CHAIR.backHeight));
  const rail = solid({ center: [near + CHAIR.leg / 2, 0], points: rect(near, near + CHAIR.leg, near + CHAIR.leg, far) }, backTop - CHAIR.rail, CHAIR.rail);
  const token = at(CHAIR.inset + TOKEN.offset, 0);
  const back = [...posts, rail, { order: depth(token), token: project([...token, seatTop]) }].sort((first, second) => first.order - second.order);
  const footprint = rect(-half, half, -half, half);
  return {
    angle, order: depth(center), legs, seat, back, token: project([...token, seatTop]),
    shadows: [
      { kind: "cast", points: castShadow(project, footprint, 0, seatTop) },
      ...[near, far].flatMap((a) => [near, far].map((b) => ({ kind: "contact", points: contactShadow(project, square(a, b).points, 0, SHADOW.spread) }))),
    ],
    bounds: boundsOf([...legs, seat, ...posts, rail].flatMap((part) => facesPoints(part.faces))),
  };
}

// The seated name beside its chair: anchored outward from the ring's center past the loop, then pushed outward until it
// clears every obstacle and every name placed before it.
function placeName(project, chair, text, loopRadius, obstacles) {
  const [centerX, centerY] = project([0, 0, 0]);
  const [startX, startY] = project([...floorCirclePoint([0, 0], loopRadius + TOKEN.radius + LABEL.gap, chair.angle), 0]);
  const length = Math.hypot(startX - centerX, startY - centerY), [dx, dy] = [(startX - centerX) / length, (startY - centerY) / length];
  const anchor = Math.abs(dx) < LABEL.side ? "middle" : dx > 0 ? "start" : "end";
  const boxAt = (x, y) => {
    if (anchor === "middle") return { left: x - text.width / 2, right: x + text.width / 2, top: dy < 0 ? y - text.height : y, bottom: dy < 0 ? y : y + text.height };
    const left = anchor === "start" ? x : x - text.width;
    return { left, right: left + text.width, top: y - text.height / 2, bottom: y + text.height / 2 };
  };
  for (let step = 0; step <= LABEL.steps; step++) {
    const [x, y] = [startX + dx * step * LABEL.step, startY + dy * step * LABEL.step], box = boxAt(x, y);
    if (!obstacles.some((obstacle) => boxesOverlap(box, obstacle, LABEL.clearance))) {
      const textX = anchor === "middle" ? x : anchor === "start" ? box.left : box.right;
      return { text, anchor, x: roundCoordinate(textX), y: roundCoordinate(box.top), box };
    }
  }
  throw new Error(`No clear place for the name beside the chair at ${chair.angle} degrees`);
}

// Everything on the floor under one projection: the loop, the chairs back to front with their seated tokens, the
// standing tokens in the gaps nearest the front, shadows, and the seated names.
function ringAt(project, { capacity, contenders }, names) {
  const pitch = 360 / capacity;
  const ringRadius = Math.max(CHAIR.radius, (capacity * CHAIR.pitch) / (2 * Math.PI));
  const chairs = Array.from({ length: capacity }, (_, index) => chairAt(project, index * pitch, ringRadius));
  const reach = ringRadius + (CHAIR.seat / 2) * Math.SQRT2;
  const loopRadius = reach + TOKEN.radius + LOOP.clearance;
  const gaps = Array.from({ length: capacity }, (_, index) => (index + 0.5) * pitch);
  const frontness = (angle) => Math.abs(((angle - 180 + 540) % 360) - 180);
  const standingAngles = [...gaps].sort((a, b) => frontness(a) - frontness(b) || a - b).slice(0, contenders.length - capacity).sort((a, b) => a - b);
  const standing = standingAngles.map((angle) => {
    const floor = floorCirclePoint([0, 0], loopRadius, angle);
    return { angle, order: depth(floor), at: project([...floor, 0]), shadow: contactShadow(project, circleAround(floor, TOKEN.radius, TOKEN.segments), 0, SHADOW.spread) };
  });
  const [centerX, centerY] = project([0, 0, 0]);
  const loop = { cx: centerX, cy: centerY, rx: roundCoordinate(loopRadius * VIEW.unitX * Math.SQRT2), ry: roundCoordinate(loopRadius * VIEW.unitY * Math.SQRT2) };
  const obstacles = [...chairs.map((chair) => chair.bounds), ...chairs.map((chair) => tokenBox(chair.token)), ...standing.map((token) => tokenBox(token.at))];
  const labels = chairs.reduce((placed, chair, index) => [...placed, placeName(project, chair, names[index], loopRadius, [...obstacles, ...placed.map((label) => label.box)])], []);
  const scene = [...chairs.map((chair) => ({ kind: "chair", chair, order: chair.order })), ...standing.map((token) => ({ kind: "standing", token, order: token.order }))]
    .sort((a, b) => a.order - b.order);
  const bounds = boundsOf([
    ...obstacles.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]),
    ...labels.flatMap((label) => [[label.box.left, label.box.top], [label.box.right, label.box.bottom]]),
    ...chairs.flatMap((chair) => chair.shadows.flatMap((shadow) => shadow.points)),
    [loop.cx - loop.rx, loop.cy - loop.ry], [loop.cx + loop.rx, loop.cy + loop.ry],
  ]);
  return { chairs, standing, loop, labels, scene, bounds };
}

// The count column: slots, contenders and the derived shortfall, each a large number beside its heading, and the
// names left standing listed under the shortfall.
function measureColumn({ capacity, contenders, capacityLabel, contenderLabel, excessLabel }, measureText) {
  const wrap = (text, style, maxWidth = COLUMN.label) => wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
  const rows = [
    { key: "capacity", number: wrap(String(capacity), TYPE_SCALE.display), label: wrap(capacityLabel, TYPE_SCALE.bodyStrong), dot: true },
    { key: "contenders", number: wrap(String(contenders.length), TYPE_SCALE.display), label: wrap(contenderLabel, TYPE_SCALE.bodyStrong), dot: false },
    { key: "excess", number: wrap(String(contenders.length - capacity), TYPE_SCALE.display), label: wrap(excessLabel, TYPE_SCALE.bodyStrong), dot: true },
  ];
  const names = contenders.slice(capacity).map((name) => wrap(name, TYPE_SCALE.body, COLUMN.label - COLUMN.dot * 2 - COLUMN.dotGap));
  const numberWidth = Math.ceil(Math.max(...rows.map((row) => row.number.width)));
  const labelX = numberWidth + COLUMN.numberGap, textX = labelX + COLUMN.dot * 2 + COLUMN.dotGap;
  let y = 0;
  const placedRows = rows.map((row) => {
    const height = Math.max(row.number.height, row.label.height), top = y;
    y += height + COLUMN.rowGap;
    return { ...row, top, height };
  });
  y += COLUMN.listGap - COLUMN.rowGap;
  const list = names.map((name) => {
    const top = y;
    y += name.height + COLUMN.nameGap;
    return { name, top };
  });
  const width = Math.ceil(Math.max(textX + Math.max(...rows.map((row) => row.label.width), ...names.map((name) => name.width))));
  return { rows: placedRows, list, labelX, textX, numberWidth, width, height: Math.ceil(y - COLUMN.nameGap) };
}

export function layoutChairRing(parameters, measureText, options) {
  const { padding } = styleGeometry(options);
  const names = parameters.contenders.slice(0, parameters.capacity).map((name) => wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }));
  const draft = ringAt(isometricProjection({ x: 0, y: 0, ...VIEW }), parameters, names);
  const project = isometricProjection({ x: Math.ceil(padding - draft.bounds.left), y: Math.ceil(padding - draft.bounds.top), ...VIEW });
  const ring = ringAt(project, parameters, names);
  const column = measureColumn(parameters, measureText);
  const ringHeight = ring.bounds.bottom - ring.bounds.top;
  const columnX = Math.ceil(ring.bounds.right + COLUMN.gap);
  const columnY = Math.round(ring.bounds.top + Math.max(0, (ringHeight - column.height) / 2));
  const tokenFaces = cylinderFaces(isometricProjection({ x: 0, y: 0, ...VIEW }), [0, 0, 0], TOKEN.radius, TOKEN.height);
  return {
    ...ring, tokenFaces, column: { ...column, x: columnX, y: columnY },
    width: evenCeil(columnX + column.width + padding), height: evenCeil(Math.max(ring.bounds.bottom, columnY + column.height) + padding),
  };
}

function Token({ id, at }) {
  return <use href={`#${id}`} x={at[0]} y={at[1]} />;
}

export function ChairRingBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent, warning = STATUS_TONES.warning, chairColor = theme.colors.faint;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tokenId = (color) => scopedId("chair-ring-token", [color, TOKEN.radius, TOKEN.height]);
  const { column } = layout;
  const rowColor = { capacity: accent, contenders: null, excess: warning };
  return <g>
    <defs>
      {[accent, warning].map((color) => <g key={color} id={tokenId(color)}><StyleSolid faces={layout.tokenFaces} color={color} treatment={paint} /></g>)}
    </defs>
    <ellipse cx={layout.loop.cx} cy={layout.loop.cy} rx={layout.loop.rx} ry={layout.loop.ry} fill="none" stroke={theme.colors.line} strokeWidth={LINE_WIDTHS.light} strokeDasharray={DASHES.dashed} />
    {layout.chairs.flatMap((chair) => chair.shadows).map((shadow, index) => <SolidShadow key={`chair-${index}`} points={shadow.points} kind={shadow.kind} />)}
    {layout.standing.map((token, index) => <SolidShadow key={`token-${index}`} points={token.shadow} kind="contact" />)}
    {layout.scene.map((item) => item.kind === "standing"
      ? <Token key={`standing-${item.token.angle}`} id={tokenId(warning)} at={item.token.at} />
      : <g key={`chair-${item.chair.angle}`}>
        {item.chair.legs.map((leg, index) => <StyleSolid key={index} faces={leg.faces} color={chairColor} treatment={paint} />)}
        <StyleSolid faces={item.chair.seat.faces} color={chairColor} treatment={paint} />
        {item.chair.back.map((part, index) => part.token
          ? <Token key={index} id={tokenId(accent)} at={part.token} />
          : <StyleSolid key={index} faces={part.faces} color={chairColor} treatment={paint} />)}
      </g>)}
    {layout.labels.map((label, index) => <TextLines key={index} textLines={label.text} x={label.x} y={label.y} anchor={label.anchor} textColor={theme.colors.strong} />)}
    <g>
      {column.rows.map((row) => {
        const y = column.y + row.top, color = rowColor[row.key];
        const labelX = column.x + (row.dot ? column.textX : column.labelX);
        return <g key={row.key}>
          <TextLines textLines={row.number} x={column.x + column.numberWidth} y={y + (row.height - row.number.height) / 2} anchor="end" textColor={color ? accentShade(color, theme) : theme.colors.strong} />
          {row.dot && <circle cx={column.x + column.labelX + COLUMN.dot} cy={roundCoordinate(y + row.height / 2)} r={COLUMN.dot} fill={color} />}
          <TextLines textLines={row.label} x={labelX} y={y + (row.height - row.label.height) / 2} textColor={theme.colors.strong} />
        </g>;
      })}
      {column.list.map((entry, index) => <TextLines key={index} textLines={entry.name} x={column.x + column.textX} y={column.y + entry.top} textColor={theme.colors.body} />)}
    </g>
  </g>;
}
