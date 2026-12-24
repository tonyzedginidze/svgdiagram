import React from "react";
import {
  englishLabels,
  AmountLabel, BADGE_SIZES, Badge, Connector, Pill, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, boxFaces,
  contactShadow, diagonalFloorPoint, evenCeil, extrusionFaces, isometricProjection, measureAmountLabel, measureBadgeLabel, measurePill, mixHex, prismFaceFills,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Floors stand corner-on, so their front faces run straight across the page (along) and face the viewer, and depth
// runs up the page behind them; one height unit is one page pixel.
const VIEW = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const SLAB = Object.freeze({
  // Floor depth from back to front edge; each end is chamfered half of it, so its end faces follow the grid axes.
  depth: 80,
  // Room around the text on a floor's front face, the number badge, and the gaps between badge, name and description.
  padX: 16,
  padY: 10,
  badge: "sm",
  badgeGap: 10,
  columnGap: 18,
  // Widest a level name and a description wrap to.
  labelWidth: 170,
  descriptionWidth: 280,
  // How far floors move from the accent toward the surface, from the first floor (faintest) to the top one, and the
  // current floor's mix.
  faintest: 0.82,
  deepest: 0.6,
  current: 0.3,
});
const GROUND = Object.freeze({
  // The scale key on the ground slab's front face: a dimension glyph this tall and wide, then the text.
  glyphHeight: 22,
  glyphWidth: 10,
  textWidth: 300,
  textGap: 2,
  // The darker band where the ground meets the canvas.
  contact: 4,
});
const GAP = Object.freeze({
  // Tallest floor gap, the most all gaps together may take, and the least that still shows a ladder between floors.
  max: 120,
  total: 640,
  min: 30,
  // Smallest value allowed beside the largest, so every gap holds a ladder at the shared scale.
  ratio: 4,
});
const LADDER = Object.freeze({
  // Ladder centre from the floor end, half the distance between rails, rail section, and ladder plane from the front.
  inset: 46,
  halfWidth: 14,
  rail: 3,
  front: 20,
  // Opening in the floor around the ladder: half its width, and its front and back edges measured from the front.
  holeHalfWidth: 26,
  holeFront: 9,
  holeBack: 31,
  // How far the rails rise above the floor they reach, the first rung's height and the rung pitch.
  rise: 20,
  firstRung: 10,
  pitch: 13,
  rungWidth: 2,
  // How far the ladder moves from the accent's shade toward the strongest ink.
  ink: 0.25,
});
const DIMENSION = Object.freeze({
  // Distance of the gap's dimension line inboard of the rails, its arrowheads, and the value label's distance from it.
  offset: 20,
  head: Object.freeze({ length: 6, halfWidth: 4 }),
  lineWidth: 1.5,
  labelGap: 6,
});
const CURRENT = Object.freeze({
  // The current-level pill stands this far behind its floor's front edge, at least gap clear of ladders and labels.
  lift: 5,
  gap: 12,
});

const sumOf = (values) => values.reduce((sum, value) => sum + value, 0);

// Pixels per supplied unit: the largest gap is at most GAP.max tall and all gaps together at most GAP.total.
export function gapScale(values) {
  return Math.min(GAP.max / Math.max(...values), GAP.total / sumOf(values));
}

export const GAP_RATIO = GAP.ratio;

// A [u, v] floor point from its position across the page and its depth from the floor's back edge.
const floorPoint = (along, depth) => diagonalFloorPoint([along, depth]);

function slabRing(length) {
  const half = SLAB.depth / 2;
  return [[0, 0], [length, 0], [length + half, half], [length, SLAB.depth], [0, SLAB.depth], [-half, half]].map(([along, depth]) => floorPoint(along, depth));
}

function holeRing(center) {
  const left = center - LADDER.holeHalfWidth, right = center + LADDER.holeHalfWidth;
  const back = SLAB.depth - LADDER.holeBack, front = SLAB.depth - LADDER.holeFront;
  return [[left, back], [right, back], [right, front], [left, front]].map(([along, depth]) => floorPoint(along, depth));
}

function frontText(level, index, measureText, style) {
  const label = wrapLines(level.label, { style: style.title, maxWidth: SLAB.labelWidth, wordCap: Infinity, measureText });
  const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: SLAB.descriptionWidth, wordCap: Infinity, measureText });
  return { label, description, number: measureBadgeLabel(String(index + 1), { size: SLAB.badge, measureText }) };
}

function groundText(valueLabel, measureText, localize) {
  const eyebrow = wrapEyebrow(localize("Floor gaps to scale"), { maxWidth: GROUND.textWidth, wordCap: Infinity, measureText });
  const label = wrapLines(valueLabel, { style: TYPE_SCALE.small, maxWidth: GROUND.textWidth, wordCap: Infinity, measureText });
  return { eyebrow, label, width: Math.ceil(Math.max(eyebrow.width, label.width)), height: eyebrow.height + GROUND.textGap + label.height };
}

// One ladder from the floor at z to the floor whose top is at top, centred at along: rungs and rails below the upper
// floor's top (painted before that floor, which hides them except through its opening) and above it.
function ladderParts(project, center, z, top) {
  const depth = SLAB.depth - LADDER.front, end = top + LADDER.rise;
  const rail = (along, from, to) => {
    const back = depth - LADDER.rail, [u, v] = [(along + back) / 2, (back - along) / 2];
    return boxFaces(project, [u, v, from], [LADDER.rail, LADDER.rail, to - from]);
  };
  const rails = (from, to) => [-1, 1].map((side) => rail(center + side * LADDER.halfWidth, from, to));
  const rungs = [];
  for (let height = z + LADDER.firstRung; height <= end - LADDER.firstRung / 2; height += LADDER.pitch) {
    const [x1, y1] = project([...floorPoint(center - LADDER.halfWidth, depth), height]);
    const [x2] = project([...floorPoint(center + LADDER.halfWidth, depth), height]);
    rungs.push({ x1, x2, y: y1, below: height < top });
  }
  return {
    below: { rails: rails(z, top), rungs: rungs.filter((rung) => rung.below) },
    above: { rails: rails(top, end), rungs: rungs.filter((rung) => !rung.below) },
  };
}

export function layoutFloorLadders({ levels, unit, valueLabel, currentMarker }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[SLAB.badge].badgeSize;
  const texts = levels.map((level, index) => frontText(level, index, measureText, style));
  const labelColumn = Math.ceil(Math.max(...texts.map((text) => text.label.width)));
  const descriptionColumn = Math.ceil(Math.max(...texts.map((text) => text.description.width)));
  const thickness = evenCeil(Math.max(badgeSize, ...texts.flatMap((text) => [text.label.height, text.description.height])) + SLAB.padY * 2);
  const ground = groundText(valueLabel, measureText, localize);
  const groundThickness = evenCeil(Math.max(GROUND.glyphHeight, ground.height) + SLAB.padY * 2);
  const rowWidth = badgeSize + SLAB.badgeGap + labelColumn + SLAB.columnGap + descriptionColumn;
  const length = evenCeil(Math.max(rowWidth, GROUND.glyphWidth + SLAB.badgeGap + ground.width) + SLAB.padX * 2);

  const values = levels.map((level) => level.value);
  const scale = gapScale(values), format = amountFormatter(values, { suffix: unit }, localize.language);
  const amounts = values.map((value) => measureAmountLabel(format(value), measureText));
  let top = groundThickness;
  const floors = levels.map((level, index) => {
    const gap = roundCoordinate(level.value * scale);
    if (gap < GAP.min) throw new Error(`Floor gap ${index + 1} is ${gap}px, under the ${GAP.min}px a ladder needs`);
    const from = top, bottom = from + gap;
    top = bottom + thickness;
    const side = index % 2 === 0 ? -1 : 1;
    return { index, from, bottom, top, gap, side, center: side < 0 ? LADDER.inset : length - LADDER.inset, current: currentMarker?.currentLevel === level.label };
  });

  const geometry = (project) => {
    const ring = slabRing(length);
    const front = (along, z) => project([...floorPoint(along, SLAB.depth), z]);
    const groundFaces = extrusionFaces(project, [ring], 0, groundThickness);
    const placed = floors.map((floor) => {
      const hole = holeRing(floor.center);
      const outer = extrusionFaces(project, [ring], floor.bottom, thickness);
      const holed = extrusionFaces(project, [ring, hole], floor.bottom, thickness);
      const back = SLAB.depth - LADDER.holeBack;
      const holeWall = [
        [floor.center - LADDER.holeHalfWidth, floor.bottom], [floor.center + LADDER.holeHalfWidth, floor.bottom],
        [floor.center + LADDER.holeHalfWidth, floor.top], [floor.center - LADDER.holeHalfWidth, floor.top],
      ].map(([along, z]) => project([...floorPoint(along, back), z]));
      const [left, frontTop] = front(0, floor.top);
      return {
        ...floor, holeWall, faces: { top: holed.top, holes: holed.holes, sides: outer.sides }, ladder: ladderParts(project, floor.center, floor.from, floor.top),
        frontLeft: left, frontTop,
      };
    });
    const [groundLeft, groundTop] = front(0, groundThickness);
    const shadow = contactShadow(project, ring, 0, GROUND.contact);
    const points = [...groundFaces.top, ...groundFaces.sides.flatMap((side) => side.points), ...shadow,
      ...placed.flatMap((floor) => [...floor.faces.top, ...floor.faces.sides.flatMap((side) => side.points), ...floor.ladder.above.rails.flatMap((rail) => [...rail.top, ...rail.left, ...rail.right])])];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { ground: { faces: groundFaces, shadow, left: groundLeft, top: groundTop }, floors: placed, front, bounds };
  };
  const draft = geometry(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const { ground: groundSlab, floors: placed, front, bounds } = geometry(isometricProjection({ x: padding - draft.bounds.minX, y: padding - draft.bounds.minY, ...VIEW }));

  const midY = (frontTop) => roundCoordinate(frontTop + thickness / 2);
  const slabs = placed.map((floor) => {
    const text = texts[floor.index], center = midY(floor.frontTop);
    const badgeX = floor.frontLeft + SLAB.padX, labelX = badgeX + badgeSize + SLAB.badgeGap, descriptionX = labelX + labelColumn + SLAB.columnGap;
    const [x] = front(floor.center + -floor.side * (LADDER.halfWidth + DIMENSION.offset), floor.from);
    const [, low] = front(0, floor.from), [, high] = front(0, floor.bottom);
    const amount = amounts[floor.index];
    const amountX = floor.side < 0 ? x + DIMENSION.labelGap : x - DIMENSION.labelGap - amount.width;
    return {
      ...floor, text,
      badge: { x: roundCoordinate(badgeX), y: roundCoordinate(center - badgeSize / 2) },
      label: { x: roundCoordinate(labelX), y: roundCoordinate(center - text.label.height / 2) },
      description: { x: roundCoordinate(descriptionX), y: roundCoordinate(center - text.description.height / 2) },
      dimension: { x: roundCoordinate(x), y1: roundCoordinate(high), y2: roundCoordinate(low) },
      amount: { label: amount, x: roundCoordinate(amountX), y: roundCoordinate((low + high) / 2 - amount.height / 2) },
    };
  });

  let current;
  if (currentMarker) {
    const floor = slabs.find((slab) => slab.current);
    const pill = measurePill(currentMarker.currentLabel, { size: "sm", measureText });
    const next = slabs[floor.index + 1];
    const [holeLeft] = front(floor.center - LADDER.holeHalfWidth, floor.top), [holeRight] = front(floor.center + LADDER.holeHalfWidth, floor.top);
    const blocks = [[holeLeft, holeRight]];
    if (next) {
      const [railLeft] = front(next.center - LADDER.halfWidth - LADDER.rail, floor.top), [railRight] = front(next.center + LADDER.halfWidth + LADDER.rail, floor.top);
      blocks.push([Math.min(railLeft, next.amount.x, next.dimension.x), Math.max(railRight, next.amount.x + next.amount.label.width, next.dimension.x)]);
    }
    const [slabLeft] = front(0, floor.top), [slabRight] = front(length, floor.top);
    const leftEdge = Math.max(slabLeft, ...blocks.filter(([, right]) => right < (slabLeft + slabRight) / 2).map(([, right]) => right + CURRENT.gap));
    const rightEdge = Math.min(slabRight, ...blocks.filter(([left]) => left > (slabLeft + slabRight) / 2).map(([left]) => left - CURRENT.gap));
    if (rightEdge - leftEdge < pill.width) throw new TextFitError(`currentMarker.currentLabel "${currentMarker.currentLabel}" is too wide for the floor between its ladders`);
    current = { pill, x: roundCoordinate((leftEdge + rightEdge - pill.width) / 2), y: roundCoordinate(floor.frontTop - CURRENT.lift - pill.height) };
  }

  const glyphX = groundSlab.left + SLAB.padX, groundCenter = groundSlab.top + groundThickness / 2;
  const groundTextTop = roundCoordinate(groundCenter - ground.height / 2);
  return {
    width: evenCeil(bounds.maxX + padding), height: evenCeil(bounds.maxY + padding), slabs, current,
    ground: {
      faces: groundSlab.faces, shadow: groundSlab.shadow, text: ground,
      glyph: { x: roundCoordinate(glyphX + GROUND.glyphWidth / 2), y1: roundCoordinate(groundCenter - GROUND.glyphHeight / 2), y2: roundCoordinate(groundCenter + GROUND.glyphHeight / 2) },
      eyebrow: { x: roundCoordinate(glyphX + GROUND.glyphWidth + SLAB.badgeGap), y: groundTextTop },
      label: { x: roundCoordinate(glyphX + GROUND.glyphWidth + SLAB.badgeGap), y: roundCoordinate(groundTextTop + ground.eyebrow.height + GROUND.textGap) },
    },
  };
}

function FloorFront({ slab, accent }) {
  const { colors } = useTheme();
  return <>
    <Badge label={slab.text.number} size={SLAB.badge} x={slab.badge.x} y={slab.badge.y} color={accent} variant={slab.current ? "solid" : undefined} />
    <TextLines textLines={slab.text.label} x={slab.label.x} y={slab.label.y} textColor={colors.strong} />
    <TextLines textLines={slab.text.description} x={slab.description.x} y={slab.description.y} textColor={colors.muted} />
  </>;
}

function GroundKey({ ground }) {
  const { colors } = useTheme();
  return <>
    <Connector x1={ground.glyph.x} y1={ground.glyph.y1} x2={ground.glyph.x} y2={ground.glyph.y2} color={colors.muted} lineWidth={DIMENSION.lineWidth} head={DIMENSION.head} startHead={DIMENSION.head} />
    <TextLines textLines={ground.text.eyebrow} x={ground.eyebrow.x} y={ground.eyebrow.y} textColor={colors.muted} />
    <TextLines textLines={ground.text.label} x={ground.label.x} y={ground.label.y} textColor={colors.strong} />
  </>;
}

function Ladder({ part, ink, treatment }) {
  return <g>
    {part.rungs.map((rung, index) => <Connector key={index} x1={rung.x1} y1={rung.y} x2={rung.x2} y2={rung.y} color={ink} lineWidth={LADDER.rungWidth} />)}
    {part.rails.map((rail, index) => <StyleSolid key={index} faces={rail} color={ink} treatment={treatment} />)}
  </g>;
}

export function FloorLaddersBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ink = mixHex(accentShade(accent, theme), theme.colors.strong, LADDER.ink);
  const count = layout.slabs.length;
  const floorColor = (slab) => mixHex(accent, theme.colors.surface, slab.current ? SLAB.current : SLAB.faintest - ((SLAB.faintest - SLAB.deepest) * slab.index) / (count - 1));
  return <g>
    <SolidShadow kind="contact" points={layout.ground.shadow} />
    <StyleSolid faces={layout.ground.faces} color={theme.colors.edge} treatment={paint} labels={{ left: <GroundKey ground={layout.ground} /> }} />
    {layout.slabs.map((slab) => {
      const color = floorColor(slab);
      return <g key={slab.index}>
        <StyleShape points={slab.holeWall} color={prismFaceFills(color, theme).right} treatment={paint} light="upright" />
        <Ladder part={slab.ladder.below} ink={ink} treatment={paint} />
        <StyleSolid faces={slab.faces} color={color} treatment={paint} labels={{ left: <FloorFront slab={slab} accent={accent} /> }} />
        <Ladder part={slab.ladder.above} ink={ink} treatment={paint} />
      </g>;
    })}
    {layout.slabs.map((slab) => <g key={slab.index}>
      <Connector x1={slab.dimension.x} y1={slab.dimension.y1} x2={slab.dimension.x} y2={slab.dimension.y2} color={theme.colors.muted} lineWidth={DIMENSION.lineWidth} head={DIMENSION.head} startHead={DIMENSION.head} />
      <AmountLabel label={slab.amount.label} x={slab.amount.x} y={slab.amount.y} color={accent} />
    </g>)}
    {layout.current && <Pill pill={layout.current.pill} x={layout.current.x} y={layout.current.y} color={accent} variant="solid" />}
  </g>;
}
