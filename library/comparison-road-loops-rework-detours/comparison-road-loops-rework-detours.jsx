import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, Pill, SolidShadow, TYPE_SCALE, TextLines, accentShade, amountFormatter, contrastRatio, evenCeil, intersectParts, measurePill, mixHex, offsetBand, prismFaceFills,
  roundCoordinate, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px one unit of floor depth climbs: the floor is seen from above and in front, so a round loop reads as an ellipse.
const VIEW = Object.freeze({ squash: 0.58 });
// Each road is width wide and thickness thick; it starts lead before the start line and ends tail past the end line, its
// centerline sampled about every step units on a loop and every straightStep on a straight. The direct route's course is
// at least minCourse long.
const ROAD = Object.freeze({ width: 30, thickness: 6, lead: 28, tail: 28, step: 6, straightStep: 12, minCourse: 380 });
// One loop: a prolate trochoid advancing advance per radian while swinging radius around, so it spans 2π·advance and
// crosses itself once. On the route with the most loops, loops and both lines stand gap apart. The second pass rides a
// deck lift above the first for plateau either side of the crossing, then ramps back to the road over ramp.
const LOOP = Object.freeze({ advance: 16, radius: 54, gap: 40, lift: 26, plateau: 24, ramp: 56 });
// Lane markings: the centre dash and space, the edge lines inset from each road edge, their widths, the start bar's depth
// and the end line's checker cells, both centred on their line.
const MARKING = Object.freeze({ dash: 9, space: 7, inset: 4, laneWidth: 2, edgeWidth: 1.5, startDepth: 5, checker: 6, checkerRows: 3, checkerColumns: 2 });
// A deck's shadow falls this far across the floor per unit of lift. A deck reaches overlap samples onto the road at each
// end, so its cut ends lie over the road rather than beside it.
const SHADOW = Object.freeze({ x: 0.45, v: 0.9, overlap: 2 });
// Floor units kept clear between a loop's far edge and the road behind it.
const ROW = Object.freeze({ clearance: 22 });
// Each route's text column is width wide, gap left of its road; its lines stack lineGap apart.
const LABEL = Object.freeze({ width: 176, gap: 20, lineGap: 3 });
// The multiple column sits gap past the road's end.
const MULTIPLE = Object.freeze({ gap: 16, lineGap: 1 });
// Start and end pills sit gap above the roads; their line marks reach reach below the front road.
const FLAG = Object.freeze({ gap: 12, reach: 10, size: "sm" });
// The note sits gap below everything above it and is width wide.
const NOTE = Object.freeze({ gap: 16, width: 560 });
// Asphalt is the strong text role mixed this far toward the card surface (light) or toward strong (dark). Lane markings
// take the card surface when it keeps markingContrast on the lit top.
const ASPHALT = Object.freeze({ light: 0.06, dark: 0.3, markingContrast: 3 });

const SPAN = 2 * Math.PI * LOOP.advance;

// The parameter where a loop's rising pass meets its falling pass: radius · sin θ = advance · (π − θ), on (0, π).
function crossingAngle() {
  let low = 0, high = Math.PI;
  for (let step = 0; step < 60; step++) {
    const middle = (low + high) / 2;
    if (LOOP.radius * Math.sin(middle) - LOOP.advance * (Math.PI - middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

// The floor course from the start line to the end line: room for the most loops any route makes, gap apart.
export function courseLength(loopCounts) {
  const most = Math.max(...loopCounts);
  return Math.max(ROAD.minCourse, most * SPAN + (most + 1) * LOOP.gap);
}

// One route's centerline on the floor, [x, v] with v toward the viewer, its loops spread evenly over the course; each
// sample's height above the road (the deck's lift) and the floor distance along it.
function routeCenterline(loopCount, course) {
  const space = (course - loopCount * SPAN) / (loopCount + 1);
  const starts = Array.from({ length: loopCount }, (_, index) => space * (index + 1) + SPAN * index);
  const points = [[-ROAD.lead, 0]], crossings = [];
  const straightTo = (x) => {
    const from = points.at(-1)[0], steps = Math.max(1, Math.ceil((x - from) / ROAD.straightStep));
    for (let step = 1; step <= steps; step++) points.push([from + ((x - from) * step) / steps, 0]);
  };
  const over = 2 * Math.PI - crossingAngle();
  const steps = Math.ceil((2 * Math.PI * (LOOP.advance + LOOP.radius)) / ROAD.step);
  starts.forEach((start) => {
    straightTo(start);
    let nearest = { gap: Infinity };
    for (let step = 1; step <= steps; step++) {
      const theta = (2 * Math.PI * step) / steps;
      points.push([start + LOOP.advance * theta + LOOP.radius * Math.sin(theta), -LOOP.radius * (1 - Math.cos(theta))]);
      if (Math.abs(theta - over) < nearest.gap) nearest = { gap: Math.abs(theta - over), index: points.length - 1 };
    }
    crossings.push(nearest.index);
  });
  straightTo(course + ROAD.tail);
  const along = points.reduce((distances, point, index) => {
    distances.push(index ? distances[index - 1] + Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) : 0);
    return distances;
  }, []);
  const lifts = along.map((distance) => Math.max(0, ...crossings.map((index) => {
    const away = Math.abs(distance - along[index]);
    if (away <= LOOP.plateau) return LOOP.lift;
    if (away >= LOOP.plateau + LOOP.ramp) return 0;
    return (LOOP.lift * (1 + Math.cos((Math.PI * (away - LOOP.plateau)) / LOOP.ramp))) / 2;
  })));
  return { points, lifts };
}

// Index ranges of the road's pieces: each deck where it lifts, and the ground runs between, sharing their end samples.
function pieceRanges(lifts) {
  const decks = [];
  lifts.forEach((lift, index) => {
    if (!lift) return;
    const last = decks.at(-1);
    if (last && last.to === index) last.to = index + 1;
    else decks.push({ from: index - 1, to: index + 1 });
  });
  const ground = [];
  let from = 0;
  decks.forEach((deck) => {
    ground.push({ from, to: deck.from });
    from = deck.to;
  });
  ground.push({ from, to: lifts.length - 1 });
  return { ground, decks: decks.map((deck) => ({ from: Math.max(0, deck.from - SHADOW.overlap), to: Math.min(lifts.length - 1, deck.to + SHADOW.overlap) })) };
}

const pathOf = (points) => `M${points.map((point) => point.join(" ")).join("L")}`;

const pageLength = (points) => points.reduce((sum, point, index) => sum + (index ? Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) : 0), 0);

function pluralLoops(count, localize) {
  return count === 0 ? localize("No loops") : count === 1 ? localize("1 loop") : localize("{0} loops", [count]);
}

export function layoutRoadLoops({ startLabel, endLabel, valueLabel, unit, routes }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = routes.map((route) => route.value);
  const format = amountFormatter(values, { suffix: unit }, localize.language);
  const direct = routes.find((route) => route.loopCount === 0).value;
  const line = (text, textStyle, maxWidth) => wrapLines(text, { style: textStyle, maxWidth, wordCap: Infinity, measureText });
  const texts = routes.map((route) => {
    const parts = [line(route.name, style.title, LABEL.width), line(`${pluralLoops(route.loopCount, localize)} · ${format(route.value)}`, TYPE_SCALE.smallStrong, LABEL.width), line(route.description, TYPE_SCALE.small, LABEL.width)];
    const multiple = line(localize.decimal(`${(route.value / direct).toFixed(1)}×`), style.title, LABEL.width);
    const caption = line(route.loopCount === 0 ? localize("direct route") : localize("the direct route"), TYPE_SCALE.small, LABEL.width);
    return { parts, height: parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * (parts.length - 1), multiple, caption };
  });
  const labelWidth = Math.max(LABEL.width, ...texts.flatMap((text) => text.parts.map((part) => part.width)));
  const multipleWidth = Math.max(...texts.flatMap((text) => [text.multiple.width, text.caption.width]));
  const course = courseLength(routes.map((route) => route.loopCount));

  const { width, thickness } = ROAD, half = width / 2;
  const loopReach = 2 * LOOP.radius + half;
  const labelPitch = Math.max(...texts.map((text) => text.height)) + LABEL.gap;
  const pitch = Math.max(loopReach + half + ROW.clearance, labelPitch / VIEW.squash);
  const startPill = measurePill(startLabel, { size: FLAG.size, measureText }), endPill = measurePill(endLabel, { size: FLAG.size, measureText });
  const note = line(localize("Each loop is one supplied repeat; loop size and road length are schematic. Multiples compare {0} with the direct route, rounded to 0.1.", [valueLabel.toLocaleLowerCase(localize.language ?? "en")]), TYPE_SCALE.small, NOTE.width);

  const sceneAt = (origin) => {
    const page = ([x, v, z]) => [roundCoordinate(origin.x + x), roundCoordinate(origin.y + v * VIEW.squash - z)];
    const roads = routes.map((route, row) => {
      const depth = row * pitch;
      const { points, lifts } = routeCenterline(route.loopCount, course);
      const floor = points.map(([x, v]) => [x, v + depth]);
      const band = offsetBand(floor, half), lines = offsetBand(floor, half - MARKING.inset);
      const tops = lifts.map((lift) => thickness + lift);
      const at = (edge, index, drop = 0) => page([edge[index][0], edge[index][1], tops[index] - drop]);
      const directions = floor.slice(0, -1).map(([x, v], index) => {
        const [nx, nv] = floor[index + 1], length = Math.hypot(nx - x, nv - v);
        return (nx - x) / length;
      });
      const centre = floor.map((_, index) => at(floor, index));
      const piece = ({ from, to }) => {
        const indices = Array.from({ length: to - from + 1 }, (_, offset) => from + offset);
        const top = [...indices.map((index) => at(band.left, index)), ...[...indices].reverse().map((index) => at(band.right, index))];
        // A wall faces the viewer where its edge's outward normal has a share toward the viewer: the left edge while the road
        // runs backward, the right edge while it runs forward.
        const sides = [[band.left, -1], [band.right, 1]].flatMap(([edge, sign]) => {
          const runs = [];
          indices.slice(0, -1).forEach((index) => {
            if (sign * directions[index] <= 0) return;
            const run = runs.at(-1);
            if (run && run.at(-1) === index) run.push(index + 1);
            else runs.push([index, index + 1]);
          });
          return runs.map((run) => ({ facing: "left", points: [...run.map((index) => at(edge, index)), ...[...run].reverse().map((index) => at(edge, index, thickness))] }));
        });
        const lane = indices.map((index) => centre[index]);
        return {
          faces: { top, sides },
          lane: pathOf(lane), laneOffset: roundCoordinate(pageLength(centre.slice(0, from + 1))),
          edges: [lines.left, lines.right].map((edge) => pathOf(indices.map((index) => at(edge, index)))),
        };
      };
      const shadowOf = ({ from, to }) => {
        const indices = Array.from({ length: to - from + 1 }, (_, offset) => from + offset);
        const cast = (edge, index) => page([edge[index][0] + SHADOW.x * lifts[index], edge[index][1] + SHADOW.v * lifts[index], thickness]);
        return [...indices.map((index) => cast(band.left, index)), ...[...indices].reverse().map((index) => cast(band.right, index))];
      };
      const ranges = pieceRanges(lifts);
      const across = half - MARKING.inset;
      const startBar = [[-MARKING.startDepth / 2, -across], [MARKING.startDepth / 2, -across], [MARKING.startDepth / 2, across], [-MARKING.startDepth / 2, across]].map(([x, v]) => page([x, v + depth, thickness]));
      const cell = (2 * across) / MARKING.checkerRows;
      const checker = Array.from({ length: MARKING.checkerRows * MARKING.checkerColumns }, (_, index) => [index % MARKING.checkerColumns, Math.floor(index / MARKING.checkerColumns)])
        .filter(([column, rowIndex]) => (column + rowIndex) % 2 === 0)
        .map(([column, rowIndex]) => {
          const x = course + MARKING.checker * (column - MARKING.checkerColumns / 2), v = -across + cell * rowIndex + depth;
          return [[x, v], [x + MARKING.checker, v], [x + MARKING.checker, v + cell], [x, v + cell]].map(([px, pv]) => page([px, pv, thickness]));
        });
      const ground = ranges.ground.map(piece);
      // A deck's shadow shows only where it falls on the road beneath: there is no floor around the roads to catch it.
      const decks = ranges.decks.map((range) => ({ ...piece(range), shadows: ground.flatMap((part) => intersectParts(shadowOf(range), part.faces.top)).map(([outer]) => outer) }));
      const everything = [...ground, ...decks].flatMap((part) => [part.faces.top, ...part.faces.sides.map((side) => side.points)]).flat();
      const [, baseY] = page([0, depth, thickness]);
      const text = texts[row];
      const labelY = roundCoordinate(baseY - text.height / 2);
      const multipleHeight = text.multiple.height + MULTIPLE.lineGap + text.caption.height;
      return {
        row, ground, decks, startBar, checker, text,
        label: { x: roundCoordinate(origin.x - ROAD.lead - LABEL.gap - labelWidth), y: labelY },
        multiple: { x: roundCoordinate(page([course + ROAD.tail, 0, 0])[0] + MULTIPLE.gap), y: roundCoordinate(baseY - multipleHeight / 2), captionY: roundCoordinate(baseY - multipleHeight / 2 + text.multiple.height + MULTIPLE.lineGap) },
        top: Math.min(...everything.map(([, y]) => y), labelY), bottom: Math.max(...everything.map(([, y]) => y), labelY + text.height),
      };
    });
    const sceneTop = Math.min(...roads.map((road) => road.top)), sceneBottom = Math.max(...roads.map((road) => road.bottom));
    const pillY = roundCoordinate(sceneTop - FLAG.gap - startPill.height);
    const flags = [[startPill, 0], [endPill, course]].map(([pill, x]) => {
      const [lineX] = page([x, 0, 0]);
      return { pill, x: roundCoordinate(lineX - pill.width / 2), y: pillY, lineX, lineTop: pillY + pill.height, lineBottom: roundCoordinate(sceneBottom + FLAG.reach) };
    });
    const noteBlock = { x: roundCoordinate(origin.x - ROAD.lead - LABEL.gap - labelWidth), y: roundCoordinate(sceneBottom + FLAG.reach + NOTE.gap) };
    const right = Math.max(roads[0].multiple.x + multipleWidth, ...flags.map((flag) => flag.x + flag.pill.width), noteBlock.x + note.width);
    const left = Math.min(roads[0].label.x, ...flags.map((flag) => flag.x));
    return { roads, flags, note: noteBlock, bounds: { left, right, top: pillY, bottom: noteBlock.y + note.height } };
  };

  const draft = sceneAt({ x: 0, y: 0 });
  const scene = sceneAt({ x: padding - draft.bounds.left, y: padding - draft.bounds.top });
  return { ...scene, noteText: note, width: evenCeil(scene.bounds.right + padding), height: evenCeil(scene.bounds.bottom + padding) };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function RoadPiece({ part, fills, lane, edge }) {
  return <g>
    {part.faces.sides.map((side, index) => <polygon key={index} points={pointList(side.points)} fill={fills.left} />)}
    <polygon points={pointList(part.faces.top)} fill={fills.top} />
    {part.edges.map((d, index) => <path key={index} d={d} fill="none" stroke={edge} strokeWidth={MARKING.edgeWidth} strokeLinejoin="round" />)}
    <path d={part.lane} fill="none" stroke={lane} strokeWidth={MARKING.laneWidth} strokeDasharray={`${MARKING.dash} ${MARKING.space}`} strokeDashoffset={part.laneOffset} />
  </g>;
}

export function RoadLoopsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const asphalt = theme.mode === "dark" ? mixHex(theme.colors.surface, theme.colors.strong, ASPHALT.dark) : mixHex(theme.colors.strong, theme.colors.surface, ASPHALT.light);
  const fills = prismFaceFills(asphalt, theme);
  const lane = contrastRatio(fills.top, theme.colors.surface) >= ASPHALT.markingContrast ? theme.colors.surface : textOn(fills.top);
  const edge = prismFaceFills(accent, theme).top, ink = accentShade(accent, theme);
  const place = (parts, y) => parts.map((part) => {
    const at = y;
    y += part.height + LABEL.lineGap;
    return at;
  });
  return <g>
    {layout.flags.map((flag, index) => <Connector key={index} x1={flag.lineX} y1={flag.lineTop} x2={flag.lineX} y2={flag.lineBottom} lineWidth={LINE_WIDTHS.hairline} dash="dashed" />)}
    {layout.roads.map((road) => <g key={road.row}>
      {road.ground.map((part, index) => <RoadPiece key={index} part={part} fills={fills} lane={lane} edge={edge} />)}
      {road.decks.map((part, index) => <g key={index}>
        {part.shadows.map((points, shadow) => <SolidShadow key={shadow} points={points} kind="contact" />)}
        <RoadPiece part={part} fills={fills} lane={lane} edge={edge} />
      </g>)}
      <polygon points={road.startBar.map((point) => point.join(",")).join(" ")} fill={lane} />
      {road.checker.map((cell, index) => <polygon key={index} points={cell.map((point) => point.join(",")).join(" ")} fill={lane} />)}
    </g>)}
    {layout.roads.map((road) => {
      const [name, meta, description] = road.text.parts, [nameY, metaY, descriptionY] = place(road.text.parts, road.label.y);
      return <g key={road.row}>
        <TextLines textLines={name} x={road.label.x} y={nameY} textColor={theme.colors.strong} />
        <TextLines textLines={meta} x={road.label.x} y={metaY} textColor={ink} />
        <TextLines textLines={description} x={road.label.x} y={descriptionY} textColor={theme.colors.muted} />
        <TextLines textLines={road.text.multiple} x={road.multiple.x} y={road.multiple.y} textColor={theme.colors.strong} />
        <TextLines textLines={road.text.caption} x={road.multiple.x} y={road.multiple.captionY} textColor={theme.colors.muted} />
      </g>;
    })}
    {layout.flags.map((flag, index) => <Pill key={index} pill={flag.pill} x={flag.x} y={flag.y} color={accent} />)}
    <TextLines textLines={layout.noteText} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
