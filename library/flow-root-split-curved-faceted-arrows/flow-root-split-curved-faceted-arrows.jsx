import React from "react";
import {
  englishLabels,
  SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxesOverlap, evenCeil, extrudedWalls, mixHex, offsetBand,
  prismFaceFills, roundCoordinate, seriesColors, shareTexts, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Shaft widths: the parts' widths at the heads add up to whole px; at the root each is root of its head width, packed
// with gap px between neighbours; each centerline is sampled samples times.
const SHAFT = Object.freeze({ whole: 190, root: 0.5, gap: 3, samples: 40 });
// Arrowheads: each wing reaches wing px plus wingShare of the shaft width past the shaft; the head is length times its
// base width long.
const HEAD = Object.freeze({ wing: 9, wingShare: 0.2, length: 0.62 });
// The fan: head bases sit on a circle around the root, evenly between spread degrees either side of upright (step
// degrees per arrow when fewer arrows need less); the circle starts at minRadius px and grows by grow px until arrows and labels clear. Shafts leave the root
// upright for rise of their reach and turn into their heading over bend of it.
const FAN = Object.freeze({ spread: 60, step: 20, minRadius: 210, maxRadius: 1200, grow: 6, rise: 0.5, bend: 0.32 });
// Every solid recedes this page offset: right and up.
const DEPTH = Object.freeze([7, -9]);
// Labels: text width, first gap past the head tip and the step it moves out by, clearance from every solid, gap
// between lines; heads within upright degrees of vertical carry their label above the tip.
const LABEL = Object.freeze({ width: 172, gap: 10, push: 2, clear: 6, lineGap: 2, upright: 20 });
// The root plinth: padding around its text, margin past the root bundle, height of its slab below the text; the
// note's gap below it and its width.
const PLINTH = Object.freeze({ padX: 18, padY: 9, margin: 22, noteGap: 8, noteWidth: 280 });
// The plinth's neutral fill sits this far from the muted ink toward the card surface; part fills this far toward it.
const TONE = Object.freeze({ plinth: 0.72, pastel: 0.06 });

const NOTE = "Shaft widths to scale at the heads; fan angles show order";

const smoothstep = (t) => t * t * (3 - 2 * t);
const add = ([x, y], [dx, dy], scale = 1) => [x + dx * scale, y + dy * scale];
const rounded = ([x, y]) => [roundCoordinate(x), roundCoordinate(y)];

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [0, 1].map((axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
}

function segmentsCross([a, b], [c, d]) {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

const edgesOf = (points) => points.map((point, index) => [point, points[(index + 1) % points.length]]);
const outlinesCross = (first, second) => edgesOf(first).some((edge) => edgesOf(second).some((other) => segmentsCross(edge, other)));
const pointInBox = ([x, y], box, gap) => x > box.left - gap && x < box.right + gap && y > box.top - gap && y < box.bottom + gap;
// Whether an edge enters a box grown by gap: an end inside it, or a crossing of one of its sides.
function edgeMeetsBox(edge, box, gap) {
  if (edge.some((point) => pointInBox(point, box, gap))) return true;
  const [l, r, t, b] = [box.left - gap, box.right + gap, box.top - gap, box.bottom + gap];
  return edgesOf([[l, t], [r, t], [r, b], [l, b]]).some((side) => segmentsCross(edge, side));
}

// One arrow: a tapered band along a cubic from its root slot (upright) to its head base on the fan circle (along its
// heading), then a head whose ridge runs from the base's middle to the tip.
function buildArrow({ rootX, rootWidth, width, heading, radius }) {
  const direction = [Math.sin(heading), -Math.cos(heading)];
  const start = [rootX, 0], base = [radius * direction[0], radius * direction[1]];
  const reach = Math.hypot(base[0] - start[0], base[1] - start[1]);
  const controls = [add(start, [0, -1], reach * FAN.rise), add(base, direction, -reach * FAN.bend)];
  const ts = Array.from({ length: SHAFT.samples + 1 }, (_, index) => index / SHAFT.samples);
  const centerline = ts.map((t) => bezier(start, controls[0], controls[1], base, t));
  const halfWidths = ts.map((t) => (rootWidth + (width - rootWidth) * smoothstep(t)) / 2);
  const band = offsetBand(centerline, halfWidths);
  const left = [direction[1], -direction[0]];
  const wingHalf = width / 2 + HEAD.wing + width * HEAD.wingShare;
  const head = {
    base: rounded(base),
    tip: rounded(add(base, direction, wingHalf * 2 * HEAD.length)),
    leftWing: rounded(add(base, left, wingHalf)),
    rightWing: rounded(add(base, left, -wingHalf)),
  };
  const outline = [...band.left, head.leftWing, head.tip, head.rightWing, ...[...band.right].reverse()];
  // The upper of the head's two faces catches the light; upright heads light their left face.
  const leftLit = left[1] <= 1e-9;
  return { outline, band, head, direction, leftLit, heading };
}

function measureLabel(part, index, { format, shares, unit, style, measureText }) {
  const title = wrapLines(part.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const amount = format(part.value);
  const figure = wrapLines(unit === "%" ? amount : `${amount} · ${shares[index]}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const width = Math.ceil(Math.max(title.width, figure.width, description.width));
  return { title, figure, description, width, height: title.height + figure.height + description.height + LABEL.lineGap * 2 };
}

const solidEdges = (outline) => [...edgesOf(outline), ...edgesOf(outline.map((point) => add(point, DEPTH)))];

// The label box beyond an arrow's tip: above it for near-upright heads, aligned to the side the head leans to; beside
// it otherwise, centered on the tip's height. It starts gap past the tip and moves outward until it clears its own
// arrow's solid.
function placeLabel(label, arrow) {
  const { tip } = arrow.head, degrees = (arrow.heading * 180) / Math.PI, edges = solidEdges(arrow.outline);
  const upright = Math.abs(degrees) <= LABEL.upright;
  const anchor = upright && Math.abs(degrees) < 1e-6 ? "middle" : degrees < 0 ? "end" : "start";
  const half = Math.abs(arrow.head.leftWing[0] - arrow.head.rightWing[0]) / 2;
  for (let reach = LABEL.gap; ; reach += LABEL.push) {
    let textX, top;
    if (upright) {
      textX = anchor === "middle" ? tip[0] : anchor === "end" ? tip[0] + half : tip[0] - half;
      top = tip[1] - reach - label.height;
    } else {
      textX = anchor === "end" ? tip[0] - reach : tip[0] + reach;
      top = tip[1] - label.height / 2;
    }
    const left = anchor === "start" ? textX : anchor === "end" ? textX - label.width : textX - label.width / 2;
    const box = { ...label, anchor, textX: roundCoordinate(textX), top: roundCoordinate(top), left, right: left + label.width, bottom: top + label.height };
    if (!edges.some((edge) => edgeMeetsBox(edge, box, LABEL.clear))) return box;
  }
}

function headings(count) {
  const half = Math.min(FAN.spread, FAN.step * (count - 1));
  return Array.from({ length: count }, (_, index) => ((-half + (2 * half * index) / (count - 1)) * Math.PI) / 180);
}

export function layoutRootSplitArrows({ sourceLabel, total, unit, parts }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = parts.map((part) => part.value);
  const format = amountFormatter([total, ...values], { suffix: unit }, localize.language);
  const shares = shareTexts(values, localize.language);
  const labels = parts.map((part, index) => measureLabel(part, index, { format, shares, unit, style, measureText }));
  const widths = values.map((value) => (SHAFT.whole * value) / total);
  const rootWidths = widths.map((width) => width * SHAFT.root);
  const bundle = rootWidths.reduce((sum, width) => sum + width, 0) + SHAFT.gap * (parts.length - 1);
  const rootXs = rootWidths.map((width, index) => -bundle / 2 + rootWidths.slice(0, index).reduce((sum, previous) => sum + previous + SHAFT.gap, 0) + width / 2);

  const source = {
    title: wrapLines(sourceLabel, { style: style.title, maxWidth: PLINTH.noteWidth, wordCap: Infinity, measureText }),
    figure: wrapLines(`${format(total)} · ${localize.percent(100)}`, { style: TYPE_SCALE.smallStrong, maxWidth: PLINTH.noteWidth, wordCap: Infinity, measureText }),
  };
  const sourceText = Math.ceil(Math.max(source.title.width, source.figure.width));
  const plinthWidth = evenCeil(Math.max(bundle + PLINTH.margin * 2, sourceText + PLINTH.padX * 2));
  const plinthHeight = evenCeil(source.title.height + LABEL.lineGap + source.figure.height + PLINTH.padY * 2);
  const plinth = [[-plinthWidth / 2, 0], [plinthWidth / 2, 0], [plinthWidth / 2, plinthHeight], [-plinthWidth / 2, plinthHeight]];
  const note = wrapLines(localize(NOTE), { style: TYPE_SCALE.small, maxWidth: PLINTH.noteWidth, wordCap: Infinity, measureText });
  const noteTop = plinthHeight + PLINTH.noteGap;
  const fixedBoxes = [
    { left: -plinthWidth / 2, right: plinthWidth / 2 + DEPTH[0], top: DEPTH[1], bottom: plinthHeight },
    { left: -note.width / 2, right: note.width / 2, top: noteTop, bottom: noteTop + note.height },
  ];

  const angles = headings(parts.length);
  let arrows, placed;
  for (let radius = FAN.minRadius; ; radius += FAN.grow) {
    if (radius > FAN.maxRadius) throw new Error("The split arrows found no fan radius that clears their heads and labels");
    arrows = angles.map((heading, index) => buildArrow({ rootX: rootXs[index], rootWidth: rootWidths[index], width: widths[index], heading, radius }));
    placed = arrows.map((arrow, index) => placeLabel(labels[index], arrow));
    const crossing = arrows.some((arrow, index) => index && outlinesCross(arrows[index - 1].outline, arrow.outline));
    const marks = arrows.flatMap((arrow) => solidEdges(arrow.outline));
    const crowded = placed.some((box, index) => (
      placed.some((other, otherIndex) => otherIndex !== index && boxesOverlap(box, other, LABEL.clear))
      || fixedBoxes.some((other) => boxesOverlap(box, other, LABEL.clear))
      || marks.some((edge) => edgeMeetsBox(edge, box, LABEL.clear))
    ));
    if (!crossing && !crowded) break;
  }

  const outlines = [plinth, ...arrows.map((arrow) => arrow.outline)];
  const points = outlines.flatMap((outline) => [...outline, ...outline.map((point) => add(point, DEPTH))]);
  const minX = Math.min(...points.map(([x]) => x), ...placed.map((box) => box.left), -note.width / 2);
  const maxX = Math.max(...points.map(([x]) => x), ...placed.map((box) => box.right), note.width / 2);
  const minY = Math.min(...points.map(([, y]) => y), ...placed.map((box) => box.top));
  const maxY = Math.max(...points.map(([, y]) => y), noteTop + note.height);
  const shift = (point) => rounded([point[0] + padding - minX, point[1] + padding - minY]);
  const [dx, dy] = [padding - minX, padding - minY];
  const solid = (outline, cuts) => ({
    front: outline.map(shift),
    walls: extrudedWalls(outline.map(shift), DEPTH, { cuts }),
  });

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    plinth: {
      ...solid(plinth, []),
      title: source.title, figure: source.figure,
      x: roundCoordinate(dx), y: roundCoordinate(dy + PLINTH.padY),
    },
    note: { lines: note, x: roundCoordinate(dx), y: roundCoordinate(dy + noteTop) },
    arrows: arrows.map((arrow, index) => {
      const { tip, leftWing, rightWing, base } = arrow.head;
      const faces = [[tip, leftWing, base], [tip, base, rightWing]].map((face) => face.map(shift));
      return {
        ...solid(arrow.outline, [arrow.outline.length - 1]),
        lit: arrow.leftLit ? faces[0] : faces[1],
        shaded: arrow.leftLit ? faces[1] : faces[0],
        label: { ...placed[index], textX: roundCoordinate(placed[index].textX + dx), top: roundCoordinate(placed[index].top + dy) },
      };
    }),
  };
}

export function RootSplitArrowsBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.arrows.length, { palette: options.palette || theme.colors.palette, theme })
    .map((tone) => mixHex(tone, theme.colors.surface, TONE.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const plinthColor = mixHex(theme.colors.muted, theme.colors.surface, TONE.plinth);
  const walls = (solid, color, key) => {
    const fills = prismFaceFills(color, theme);
    return solid.walls.map((wall, index) => (
      <StyleShape key={`${key}-${index}`} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={0} light="upright" />
    ));
  };
  const { plinth, note } = layout;
  return <g>
    {walls(plinth, plinthColor, "plinth")}
    <StyleShape points={plinth.front} color={plinthColor} treatment={paint} radius={SOLID_FACE_RADIUS} />
    {layout.arrows.map((arrow, index) => walls(arrow, tones[index], index))}
    {layout.arrows.map((arrow, index) => {
      const fills = prismFaceFills(tones[index], theme);
      return <g key={index}>
        <StyleShape points={arrow.front} color={fills.left} treatment={paint} radius={0} />
        <StyleShape points={arrow.lit} color={fills.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={arrow.shaded} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
      </g>;
    })}
    <TextLines textLines={plinth.title} x={plinth.x} y={plinth.y} anchor="middle" textColor={theme.colors.strong} />
    <TextLines textLines={plinth.figure} x={plinth.x} y={plinth.y + plinth.title.height + LABEL.lineGap} anchor="middle" textColor={theme.colors.body} />
    <TextLines textLines={note.lines} x={note.x} y={note.y} anchor="middle" textColor={theme.colors.muted} />
    {layout.arrows.map(({ label }, index) => {
      const figureY = label.top + label.title.height + LABEL.lineGap;
      return <g key={index}>
        <TextLines textLines={label.title} x={label.textX} y={label.top} anchor={label.anchor} textColor={accentShade(tones[index], theme)} />
        <TextLines textLines={label.figure} x={label.textX} y={figureY} anchor={label.anchor} textColor={theme.colors.strong} />
        <TextLines textLines={label.description} x={label.textX} y={figureY + label.figure.height + LABEL.lineGap} anchor={label.anchor} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
