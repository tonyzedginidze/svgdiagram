import React from "react";
import {
  Badge, SOLID_FACE_RADIUS, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, anyBoxesOverlap, badgeDimensions, evenCeil, extrudedWalls, insidePolygon,
  measureBadgeLabel, measureLines, prismFaceFills, rampColors, roundCoordinate, scopedId, segmentBoxRange, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every lane is width px across; neighboring lanes of one flow sit gap px apart, so their centerlines step by one pitch
// round the shared center and every turn is exactly concentric with the others.
const LANE = Object.freeze({ width: 48, gap: 8 });
// The innermost lanes of both flows wrap a hole of at least radius px round the hub badge, gap px clear of it and of
// the thickness the inner lanes show inside the hole.
const HOLE = Object.freeze({ radius: 42, gap: 6 });
// Turns are sampled at most step radians apart.
const ARC = Object.freeze({ step: Math.PI / 48 });
// Each run ends in an arrowhead length px long that flares px past both lane edges, less than the gap, so the heads of
// neighboring lanes never touch.
const HEAD = Object.freeze({ length: 26, flare: 6 });
// The lanes are plates with thickness receding along offset (up and right, under the shared light): lit tops along
// upper edges, shaded sides along edges facing right.
const WALL = Object.freeze({ offset: [3, -9] });
// The tail of each lane continues straight past the turn and slips under the other flow's innermost lane, ending in
// its middle; it reaches overlap px back into its own turn so the seam is covered.
const TAIL = Object.freeze({ overlap: 4 });
// Inside a run: the label starts inset px from the turn, the icon badge sits badgeGap px after the widest label and
// headGap px before the head.
const RUN = Object.freeze({ inset: 16, badgeGap: 12, headGap: 6, badge: "md" });
// The lane number sits on the middle of its turn, pad px clear of the lane's edges.
const NUMBER = Object.freeze({ style: TYPE_SCALE.title, angle: Math.PI * 5 / 4, pad: 3 });
// Where a tail disappears under the other flow, a contact shade depth px long darkens it toward the covering edge.
const SHADE = Object.freeze({ depth: 16, opacity: 0.2 });
// The hub badge in the hole.
const HUB = Object.freeze({ size: "lg" });
// Each flow's text column sits gap px beside the outer turn of the other flow and gap px clear of its own heads: the
// flow name, then one entry per lane, a number chip and the description wrapped to description px.
const COLUMN = Object.freeze({ gap: 18, description: 210, chip: "sm", chipGap: 10, nameGap: 8, entryGap: 12 });
// The lit rim where a plate's front meets its top.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });

const roundPoint = (point) => point.map(roundCoordinate);
const rotated = ([x, y]) => [-x, -y];

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return point[0] !== next[0] || point[1] !== next[1];
  });
}

function arc(radius, from, to) {
  const count = Math.max(2, Math.ceil(Math.abs(to - from) / ARC.step) + 1);
  return Array.from({ length: count }, (_, index) => {
    const angle = from + (to - from) * index / (count - 1);
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

// One lane of the flow that turns over the top and runs right, from inner radius inner: its turn and run as one piece
// (outer edge up the left and over the top, the run to its head, the inner edge back), and its tail as another, so the
// other flow can pass between them. The flow that runs left is the same geometry turned half a revolution.
function laneShapes(inner, end, hole) {
  const outer = inner + LANE.width, base = end - HEAD.length;
  const turn = [
    ...arc(outer, Math.PI, Math.PI * 3 / 2),
    [base, -outer], [base, -outer - HEAD.flare], [end, -(inner + outer) / 2], [base, -inner + HEAD.flare], [base, -inner],
    ...arc(inner, Math.PI * 3 / 2, Math.PI),
  ];
  const tailEnd = hole + LANE.width / 2;
  const tail = [[-outer, -TAIL.overlap], [-inner, -TAIL.overlap], [-inner, tailEnd], [-outer, tailEnd]];
  return { turn, tail };
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

function boxHitsPolygon(box, polygon) {
  const rect = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
  return boxCorners(box).some((corner) => insidePolygon(corner, [polygon]))
    || polygon.some((point, index) => segmentBoxRange(point, polygon[(index + 1) % polygon.length], rect));
}

const flip = (box) => ({ left: -box.right, right: -box.left, top: -box.bottom, bottom: -box.top });

// The first cut edge of a closed outline: where the run and turn meet the tail.
function cutEdge(points, test) {
  return points.findIndex((point, index) => test(point, points[(index + 1) % points.length]));
}

export function layoutNestedSArrowLanes({ left, right }, measureText, options) {
  const { padding } = styleGeometry(options), labelStyle = styleText(options).title;
  const pitch = LANE.width + LANE.gap;
  const lanePad = (LANE.width - badgeDimensions(RUN.badge).badgeSize) / 2;
  if (lanePad < 4) throw new Error("The lane badge does not fit across its lane");
  const hubSize = badgeDimensions(HUB.size).badgeSize;
  const hole = Math.max(HOLE.radius, hubSize / 2 + HOLE.gap - WALL.offset[1]);

  const labelFor = (text, field) => {
    const block = measureLines([text], { style: labelStyle, measureText });
    if (block.height > LANE.width - 8) throw new TextFitError(`${field} is taller than its lane`);
    return block;
  };
  // Lanes of the flow that runs right are listed top to bottom, so the first is outermost; lanes of the flow that runs
  // left lie below the hole, so their first is innermost.
  const flows = [
    { side: "left", lanes: left.lanes, radial: (index) => index, offset: 0 },
    { side: "right", lanes: right.lanes, radial: (index, count) => count - 1 - index, offset: left.lanes.length },
  ].map((flow) => ({ ...flow, labels: flow.lanes.map((lane, index) => labelFor(lane.label, `${flow.side}.lanes[${index}].label`)) }));
  const widest = Math.max(...flows.flatMap((flow) => flow.labels.map((label) => label.width)));
  const reach = RUN.inset + widest + RUN.badgeGap + badgeDimensions(RUN.badge).badgeSize + RUN.headGap + HEAD.length;

  const lanes = flows.flatMap((flow) => flow.lanes.map((lane, index) => {
    const radial = flow.radial(index, flow.lanes.length), inner = hole + radial * pitch, outer = inner + LANE.width;
    const end = reach + radial * pitch, base = end - HEAD.length, center = -(inner + outer) / 2;
    const shapes = laneShapes(inner, end, hole);
    const label = flow.labels[index];
    const badgeSize = badgeDimensions(RUN.badge).badgeSize;
    let labelBox = { left: RUN.inset, right: RUN.inset + label.width, top: center - label.height / 2, bottom: center + label.height / 2 };
    let badgeBox = { left: base - RUN.headGap - badgeSize, right: base - RUN.headGap, top: center - badgeSize / 2, bottom: center + badgeSize / 2 };
    const number = measureLines([String(flow.offset + index + 1).padStart(2, "0")], { style: NUMBER.style, measureText });
    const middle = (inner + outer) / 2;
    const numberCenter = [middle * Math.cos(NUMBER.angle), middle * Math.sin(NUMBER.angle)];
    let numberBox = { left: numberCenter[0] - number.width / 2, right: numberCenter[0] + number.width / 2, top: numberCenter[1] - number.height / 2, bottom: numberCenter[1] + number.height / 2 };
    const reachOf = boxCorners(numberBox).map(([x, y]) => Math.hypot(x, y));
    if (Math.min(...reachOf) < inner + NUMBER.pad || Math.max(...reachOf) > outer - NUMBER.pad) throw new TextFitError(`Lane ${flow.offset + index + 1}'s number does not fit its turn`);
    let turn = shapes.turn, tail = shapes.tail;
    if (flow.side === "left") {
      turn = turn.map(rotated);
      tail = tail.map(rotated);
      labelBox = flip(labelBox);
      badgeBox = flip(badgeBox);
      numberBox = flip(numberBox);
    }
    turn = withoutRepeats(turn.map(roundPoint));
    tail = tail.map(roundPoint);
    const turnCut = cutEdge(turn, (a, b) => a[1] === 0 && b[1] === 0);
    const tailCut = cutEdge(tail, (a, b) => a[1] === b[1] && Math.abs(a[1]) === TAIL.overlap);
    return {
      flow: flow.side, index, number, icon: lane.icon,
      turn, tail,
      turnWalls: extrudedWalls(turn, WALL.offset, { cuts: [turnCut] }),
      tailWalls: extrudedWalls(tail, WALL.offset, { cuts: [tailCut] }),
      label, labelAt: [roundCoordinate(flow.side === "left" ? labelBox.right : labelBox.left), roundCoordinate(labelBox.top)], labelBox,
      badgeAt: [roundCoordinate(badgeBox.left), roundCoordinate(badgeBox.top)], badgeBox,
      numberAt: [roundCoordinate((numberBox.left + numberBox.right) / 2), roundCoordinate(numberBox.top)],
    };
  }));
  lanes.forEach((lane) => {
    const runStart = lane.flow === "left" ? lane.labelBox.right <= -RUN.inset + 0.5 : lane.labelBox.left >= RUN.inset - 0.5;
    if (!runStart || anyBoxesOverlap([lane.labelBox, lane.badgeBox], RUN.badgeGap - 0.5)) throw new Error("A lane's label crosses its badge");
  });

  // A tail of the flow that runs right slips under the top edge of the innermost left-running lane, whose lit top rises
  // above it; a tail of the flow that runs left slips under the bottom edge of the innermost right-running lane.
  const shades = lanes.map((lane) => {
    const xs = lane.tail.map((point) => point[0]), [x1, x2] = [Math.min(...xs), Math.max(...xs)];
    const edge = lane.flow === "right" ? hole + WALL.offset[1] : -hole;
    const [top, bottom] = lane.flow === "right" ? [edge - SHADE.depth, edge] : [edge, edge + SHADE.depth];
    return { x: x1, y: roundCoordinate(top), width: roundCoordinate(x2 - x1), height: roundCoordinate(bottom - top), toward: lane.flow === "right" ? "bottom" : "top" };
  });

  const outerOf = (side) => hole + (flows.find((flow) => flow.side === side).lanes.length - 1) * pitch + LANE.width;
  const columns = flows.map((flow) => {
    const name = wrapLines((flow.side === "left" ? left : right).name, { style: labelStyle, maxWidth: COLUMN.description + 40, wordCap: Infinity, measureText });
    const chipSize = badgeDimensions(COLUMN.chip).badgeSize;
    const entries = flow.lanes.map((lane) => {
      const description = wrapLines(lane.description, { style: TYPE_SCALE.small, maxWidth: COLUMN.description, wordCap: Infinity, measureText });
      return { description, height: Math.max(chipSize, description.height), width: chipSize + COLUMN.chipGap + description.width };
    });
    const height = name.height + COLUMN.nameGap + entries.reduce((sum, entry) => sum + entry.height, 0) + COLUMN.entryGap * (entries.length - 1);
    const width = Math.max(name.width, ...entries.map((entry) => entry.width));
    // The left column sits above the left-running heads and left of the right-running turn; the right column mirrors it.
    const box = flow.side === "left"
      ? { right: -outerOf("right") - COLUMN.gap, bottom: hole - HEAD.flare + WALL.offset[1] - COLUMN.gap }
      : { left: outerOf("left") + COLUMN.gap, top: -hole + HEAD.flare + COLUMN.gap };
    if (flow.side === "left") Object.assign(box, { left: box.right - width, top: box.bottom - height });
    else Object.assign(box, { right: box.left + width, bottom: box.top + height });
    let y = box.top + name.height + COLUMN.nameGap;
    const placed = entries.map((entry, index) => {
      const top = y;
      y += entry.height + COLUMN.entryGap;
      return {
        ...entry, number: measureBadgeLabel(String(flow.offset + index + 1).padStart(2, "0"), { size: COLUMN.chip, measureText }),
        chipAt: [roundCoordinate(box.left), roundCoordinate(top + (entry.height - chipSize) / 2)],
        textAt: [roundCoordinate(box.left + chipSize + COLUMN.chipGap), roundCoordinate(top + (entry.height - entry.description.height) / 2)],
      };
    });
    return { side: flow.side, name, nameAt: [roundCoordinate(box.left), roundCoordinate(box.top)], entries: placed, box };
  });

  const hub = { left: -hubSize / 2, top: -hubSize / 2, right: hubSize / 2, bottom: hubSize / 2 };
  const solids = lanes.flatMap((lane) => [lane.turn, lane.tail, ...lane.turnWalls.map((wall) => wall.points), ...lane.tailWalls.map((wall) => wall.points)]);
  columns.forEach((column) => {
    if (solids.some((points) => boxHitsPolygon(column.box, points))) throw new Error(`The ${column.side} text column overlaps a lane`);
  });

  const ink = [...solids.flat(), ...[...columns.map((column) => column.box), hub].flatMap(boxCorners)];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    origin: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    lanes, shades, columns,
    hub: [roundCoordinate(hub.left), roundCoordinate(hub.top)],
  };
}

// Text inside a lane reads its ink from the lane's own contrast context.
function LaneText({ textLines, at, anchor }) {
  const { colors } = useTheme();
  return <TextLines textLines={textLines} x={at[0]} y={at[1]} anchor={anchor} textColor={colors.strong} />;
}

function ContactShade({ shade }) {
  const { colors, mode } = useTheme();
  if (mode === "dark") return null;
  const id = scopedId("lane-contact", [shade.toward, colors.strong]);
  return <g>
    <defs>
      <linearGradient id={id} x1="0" y1={shade.toward === "bottom" ? 0 : 1} x2="0" y2={shade.toward === "bottom" ? 1 : 0}>
        <stop offset="0" stopColor={colors.strong} stopOpacity={0} />
        <stop offset="1" stopColor={colors.strong} stopOpacity={SHADE.opacity} />
      </linearGradient>
    </defs>
    <rect x={shade.x} y={shade.y} width={shade.width} height={shade.height} fill={`url(#${id})`} />
  </g>;
}

function laneColors(accent, count, theme) {
  return count === 1 ? [accent] : rampColors(accent, count, { faintest: 0.32, theme }).reverse();
}

export function NestedSArrowLanesBody({ layout, options, hubIcon }) {
  const theme = useTheme(), { colors } = theme;
  const accents = options.accents ?? [colors.accent, colors.accent];
  const counts = { left: layout.columns[0].entries.length, right: layout.columns[1].entries.length };
  const flowAccent = { left: accents[0], right: accents[1] };
  const fills = { left: laneColors(accents[0], counts.left, theme), right: laneColors(accents[1], counts.right, theme) };
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  const fillOf = (lane) => fills[lane.flow][lane.index];

  const walls = (lane, list) => {
    const faces = prismFaceFills(fillOf(lane), theme);
    return list.map((wall, part) => <StyleShape key={part} points={wall.points} color={wall.facing === "top" ? faces.top : faces.right} treatment={paint} radius={SOLID_FACE_RADIUS} />);
  };
  const rims = (list) => lit && list.filter((wall) => wall.facing === "top").map((wall, part) => (
    <polyline key={`rim-${part}`} points={wall.points.slice(0, wall.points.length / 2).map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
  ));

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.lanes.map((lane, index) => <g key={`tail-walls-${index}`}>{walls(lane, lane.tailWalls)}</g>)}
      {layout.lanes.map((lane, index) => <g key={`tail-${index}`}>
        <StyleShape points={lane.tail} color={fillOf(lane)} treatment={paint} radius={SOLID_FACE_RADIUS} />
        {rims(lane.tailWalls)}
      </g>)}
      {layout.shades.map((shade, index) => <ContactShade key={`shade-${index}`} shade={shade} />)}
      {layout.lanes.map((lane, index) => <g key={`turn-walls-${index}`}>{walls(lane, lane.turnWalls)}</g>)}
      {layout.lanes.map((lane, index) => <g key={`turn-${index}`}>
        <StyleShape points={lane.turn} color={fillOf(lane)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
          <LaneText textLines={lane.label} at={lane.labelAt} anchor={lane.flow === "left" ? "end" : "start"} />
          <LaneText textLines={lane.number} at={lane.numberAt} anchor="middle" />
        </StyleShape>
        {rims(lane.turnWalls)}
        <Badge icon={lane.icon} size={RUN.badge} x={lane.badgeAt[0]} y={lane.badgeAt[1]} color={flowAccent[lane.flow]} />
      </g>)}
      <Badge icon={hubIcon} size={HUB.size} x={layout.hub[0]} y={layout.hub[1]} color={colors.accent} />
      {layout.columns.map((column) => <g key={`column-${column.side}`}>
        <TextLines textLines={column.name} x={column.nameAt[0]} y={column.nameAt[1]} textColor={colors.strong} />
        {column.entries.map((entry, index) => <g key={index}>
          <Badge label={entry.number} size={COLUMN.chip} x={entry.chipAt[0]} y={entry.chipAt[1]} color={flowAccent[column.side]} />
          <TextLines textLines={entry.description} x={entry.textAt[0]} y={entry.textAt[1]} textColor={colors.muted} />
        </g>)}
      </g>)}
    </g>
  </g>;
}
