import React from "react";
import {
  englishLabels,
  StyleShape, SOLID_FACE_RADIUS, Surface, TYPE_SCALE, TextFitError, TextLines, evenCeil, extrudedWalls, intersectParts, itemColors, measureLines, prismFaceFills,
  rampColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every loop is a racetrack centred on one spine running from the left turn's center (0, 0) to the right turn's center
// (straight, 0): its centerline lies radius px from the spine, so all loops are exact offsets of one another with
// concentric semicircle ends. The innermost radius is at least inner px, more when the core label needs it; the straight
// is at least straight px, more when the core label is wider.
const STADIUM = Object.freeze({ inner: 54, straight: 180 });
// Each band is width px across; neighboring bands leave gap px between them, so the pitch is width plus gap.
const BAND = Object.freeze({ width: 26, gap: 20 });
// Arcs are sampled at most step radians apart.
const ARC = Object.freeze({ step: Math.PI / 36 });
// The arrowhead that ends each loop on its left turn: flare px wider than the band on each side, length px from its
// square base to its tip.
const HEAD = Object.freeze({ flare: 6, length: 18 });
// Every head stops with its lowest point clear px above the top of the first tab's wall, so all loops break open on one
// crisp line and the tabs run through the opening.
const OPENING = Object.freeze({ clear: 10 });
// The bands are plates with real thickness receding along offset (up and right, under the shared light).
const WALL = Object.freeze({ offset: [3, -8] });
// The lit rim where a plate's front meets its top.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// Each loop starts at a tab on the far left, a straight run of its own band: its number and title sit pad px inside the
// tab's square start, numberGap px apart, the title on one line of at most title px; the text column stays lead px clear
// of the outermost loop's head.
const TAB = Object.freeze({ style: TYPE_SCALE.smallStrong, pad: 12, numberGap: 8, title: 210, lead: 18 });
// Each loop's one-line note sits gap px left of its tab, ending at the tab, at most width px long.
const NOTE = Object.freeze({ style: TYPE_SCALE.small, gap: 14, width: 300 });
// The schematic caption sits above the notes, gap px over the first tab's wall.
const CAPTION = Object.freeze({ style: TYPE_SCALE.small, gap: 14, text: "Schematic: nesting shows scope, not duration" });
// The core label is wrapped to width px and sits pad px clear of the innermost band and its wall.
const CORE = Object.freeze({ width: 180, pad: 12 });

const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return point[0] !== next[0] || point[1] !== next[1];
  });
}

function arcSamples(from, to, at) {
  const count = Math.max(2, Math.ceil(Math.abs(to - from) / ARC.step) + 1);
  return Array.from({ length: count }, (_, index) => at(from + (to - from) * index / (count - 1)));
}

// A point on the left turn, angle radians round from its top toward its bottom, at distance px from the spine.
const leftTurn = (angle, distance) => [-distance * Math.sin(angle), -distance * Math.cos(angle)];

// One edge of a loop, distance px from the spine, in travel order: from the tab's start right along the bottom, round the
// right turn, back left along the top and down the left turn to end radians.
function loopEdge(geometry, distance, end) {
  return [
    [geometry.tabStart, distance],
    [0, distance],
    ...arcSamples(Math.PI / 2, -Math.PI / 2, (angle) => [geometry.straight + distance * Math.cos(angle), distance * Math.sin(angle)]),
    ...arcSamples(0, end, (angle) => leftTurn(angle, distance)),
  ];
}

// The arrowhead at end radians on the left turn of the loop radius px from the spine: square to the band, pointing along
// the turn.
function headPoints(radius, end) {
  const base = leftTurn(end, radius), outward = [-Math.sin(end), -Math.cos(end)], along = [-Math.cos(end), Math.sin(end)];
  const half = BAND.width / 2 + HEAD.flare;
  return [
    [base[0] - outward[0] * half, base[1] - outward[1] * half],
    [base[0] + along[0] * HEAD.length, base[1] + along[1] * HEAD.length],
    [base[0] + outward[0] * half, base[1] + outward[1] * half],
  ];
}

// Where on the left turn a loop of this radius must end so its head's lowest point lands on the opening line.
function headEnd(radius, opening) {
  const lowest = (end) => Math.max(...headPoints(radius, end).map((point) => point[1]), leftTurn(end, radius + BAND.width / 2)[1]);
  let low = Math.PI / 2, high = Math.PI * 0.95;
  if (lowest(low) > opening) throw new Error("The loop heads cannot clear the first tab");
  for (let step = 0; step < 48; step++) {
    const middle = (low + high) / 2;
    if (lowest(middle) > opening) high = middle;
    else low = middle;
  }
  return low;
}

function loopOutline(geometry, radius, end) {
  const inner = loopEdge(geometry, radius - BAND.width / 2, end);
  const outer = loopEdge(geometry, radius + BAND.width / 2, end);
  return withoutRepeats([...inner, ...headPoints(radius, end), ...outer.reverse()].map(roundPoint));
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

export function layoutNestedRacetrackLoops({ loops, center }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), coreStyle = styleText(options).title;
  const count = loops.length, pitch = BAND.width + BAND.gap;
  const wallRise = -WALL.offset[1];

  const core = wrapLines(center, { style: coreStyle, maxWidth: CORE.width, wordCap: Infinity, measureText });
  const innerRadius = Math.max(STADIUM.inner, Math.ceil((core.height + CORE.pad * 2 + wallRise) / 2 + BAND.width / 2));
  const straight = Math.max(STADIUM.straight, Math.ceil(core.width + CORE.pad * 2));
  const radii = loops.map((_, index) => innerRadius + index * pitch);

  const numbers = loops.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: TAB.style, measureText }));
  const titles = loops.map((loop, index) => {
    const title = measureLines([loop.title], { style: TAB.style, measureText });
    if (title.width > TAB.title) throw new TextFitError(`Loop ${index + 1}'s title is too long for one line of its tab`);
    return title;
  });
  const notes = loops.map((loop, index) => {
    const note = measureLines([loop.description], { style: NOTE.style, measureText });
    if (note.width > NOTE.width) throw new TextFitError(`Loop ${index + 1}'s description is too long for one line beside its tab`);
    return note;
  });
  const numberWidth = Math.max(...numbers.map((number) => number.width));
  const textWidth = numberWidth + TAB.numberGap + Math.max(...titles.map((title) => title.width));
  const outermost = radii.at(-1) + BAND.width / 2 + HEAD.flare;
  const tabStart = -outermost - TAB.lead - textWidth - TAB.pad * 2;
  const geometry = { straight, tabStart };

  const opening = innerRadius - BAND.width / 2 - wallRise - OPENING.clear;
  const bands = radii.map((radius, index) => {
    const end = headEnd(radius, opening);
    const outline = loopOutline(geometry, radius, end);
    const walls = extrudedWalls(outline, WALL.offset);
    const top = radius - TAB.style.lineSpacing / 2;
    return {
      outline, walls,
      number: { block: numbers[index], at: [roundCoordinate(tabStart + TAB.pad), roundCoordinate(top)] },
      title: { block: titles[index], at: [roundCoordinate(tabStart + TAB.pad + numberWidth + TAB.numberGap), roundCoordinate(top)] },
    };
  });
  const solids = bands.map((band) => [band.outline, ...band.walls.map((wall) => wall.points)]);
  solids.forEach((parts, index) => solids.slice(index + 1).forEach((others) => {
    if (parts.some((part) => others.some((other) => intersectParts(part, other).length))) throw new Error("Neighboring loops overlap");
  }));

  const noteRight = tabStart - NOTE.gap;
  const noteBoxes = notes.map((note, index) => ({ left: noteRight - note.width, right: noteRight, top: radii[index] - note.height / 2, bottom: radii[index] + note.height / 2 }));
  const caption = wrapLines(localize(CAPTION.text), { style: CAPTION.style, maxWidth: NOTE.width, wordCap: Infinity, measureText });
  const captionBottom = innerRadius - BAND.width / 2 - wallRise - CAPTION.gap;
  const captionBox = { left: noteRight - caption.width, right: noteRight, top: captionBottom - caption.height, bottom: captionBottom };

  const coreTop = (-(innerRadius - BAND.width / 2) + (innerRadius - BAND.width / 2 - wallRise)) / 2 - core.height / 2;
  const coreBox = { left: straight / 2 - core.width / 2, right: straight / 2 + core.width / 2, top: coreTop, bottom: coreTop + core.height };

  const ink = [...solids.flat(2), ...[...noteBoxes, captionBox, coreBox].flatMap(boxCorners)];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    bands,
    notes: notes.map((note, index) => ({ block: note, at: [roundCoordinate(noteRight), roundCoordinate(noteBoxes[index].top)] })),
    caption: { block: caption, at: [roundCoordinate(noteRight), roundCoordinate(captionBox.top)] },
    core: { block: core, at: [roundCoordinate(straight / 2), roundCoordinate(coreTop)] },
  };
}

// Tab text reads its ink inside its band's own contrast context.
function TabText({ number, title }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={number.block} x={number.at[0]} y={number.at[1]} textColor={colors.muted} />
    <TextLines textLines={title.block} x={title.at[0]} y={title.at[1]} textColor={colors.strong} />
  </g>;
}

export function NestedRacetrackLoopsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.bands.length;
  const bases = options.colors === "palette"
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.62, theme }).reverse();
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.bands.map((band, index) => {
        const fills = prismFaceFills(bases[index], theme);
        return <g key={`walls-${index}`}>
          {band.walls.map((wall, part) => (
            <StyleShape key={part} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
          ))}
        </g>;
      })}
      {layout.bands.map((band, index) => <g key={`front-${index}`}>
        <StyleShape points={band.outline} color={bases[index]} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
          <TabText number={band.number} title={band.title} />
        </StyleShape>
        {lit && band.walls.filter((wall) => wall.facing === "top").map((wall, part) => (
          <polyline key={part} points={toPoints(wall.points.slice(0, wall.points.length / 2))} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>)}
      <TextLines textLines={layout.core.block} x={layout.core.at[0]} y={layout.core.at[1]} anchor="middle" textColor={colors.strong} />
      {layout.notes.map((note, index) => (
        <TextLines key={`note-${index}`} textLines={note.block} x={note.at[0]} y={note.at[1]} anchor="end" textColor={colors.body} />
      ))}
      <TextLines textLines={layout.caption.block} x={layout.caption.at[0]} y={layout.caption.at[1]} anchor="end" textColor={colors.muted} />
    </g>
  </g>;
}
