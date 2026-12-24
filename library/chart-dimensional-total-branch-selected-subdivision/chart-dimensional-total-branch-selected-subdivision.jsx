import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  SOLID_FACE_RADIUS,
  StyleShape,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  anyBoxesOverlap,
  evenCeil,
  intersectParts,
  isometricProjection,
  measureLines,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  sumAmounts,
  useTheme,
  valuePosition,
  visibleParts,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

const BODY = Object.freeze({ height: 320, root: 146, bend: 132, plate: 190, gap: 36,
  childBend: 126, childPlate: 154, childGap: 26, depth: 18, steps: 24, margin: 16 });
const CLEARANCE = 7;
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, spec]) => [name, spec.default])));
const smooth = t => t * t * (3 - 2 * t);
const distinct = points => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});
const rectangle = ({ x, y, width, height }, inset = 0) => [[x - inset, y - inset],
  [x + width + inset, y - inset], [x + width + inset, y + height + inset], [x - inset, y + height + inset]];
const boundary = (startX, endX, fromY, toY) => Array.from({ length: BODY.steps + 1 }, (_, step) => {
  const t = step / BODY.steps;
  return [startX + (endX - startX) * t, fromY + (toY - fromY) * smooth(t)];
});

export function layoutBudgetTree({ totalLabel, segments, breakdownOf, breakdown, prefix, suffix }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const total = sumAmounts(segments.map(part => part.value));
  const scale = value => valuePosition(value, 0, total) * BODY.height;
  const format = amountFormatter([total, ...segments.map(part => part.value), ...breakdown.map(part => part.value)], { prefix, suffix }, localize.language);
  const measurePart = part => measureLines([`${part.label}  ${format(part.value)}`], { style: textStyle.title, measureText });
  const segmentTexts = segments.map(measurePart), childTexts = breakdown.map(measurePart);
  const rootTitle = wrapLines(totalLabel, { style: textStyle.title, maxWidth: BODY.root - CLEARANCE * 2,
    wordCap: Infinity, measureText });
  const rootAmount = measureLines([format(total)], { style: TYPE_SCALE.display, measureText });
  const rootWidth = evenCeil(Math.max(BODY.root, rootAmount.width + CLEARANCE * 2, rootTitle.width + CLEARANCE * 2));
  const plateWidth = evenCeil(Math.max(BODY.plate, ...segmentTexts.map(text => text.width + CLEARANCE * 2)));
  const childWidth = evenCeil(Math.max(BODY.childPlate, ...childTexts.map(text => text.width + CLEARANCE * 2)));
  const splitX = rootWidth, plateX = splitX + BODY.bend, junctionX = plateX + plateWidth;
  const childX = junctionX + BODY.childBend, endX = childX + childWidth;
  const selectedIndex = segments.findIndex(part => part.label === breakdownOf);
  const parents = segments.map((part, index) => {
    const start = index ? sumAmounts(segments.slice(0, index).map(part => part.value)) : 0;
    const stop = sumAmounts(segments.slice(0, index + 1).map(part => part.value));
    const shift = (index - (segments.length - 1) / 2) * BODY.gap;
    const top = scale(start), bottom = scale(stop), height = bottom - top;
    return { ...part, index, start, stop, top, bottom, height, shift,
      upper: boundary(splitX, plateX, top, top + shift),
      lower: boundary(splitX, plateX, bottom, bottom + shift), text: segmentTexts[index],
      plate: { x: plateX, y: top + shift, width: plateWidth, height } };
  });
  const selected = parents[selectedIndex];
  const children = breakdown.map((part, index) => {
    const start = index ? sumAmounts(breakdown.slice(0, index).map(part => part.value)) : 0;
    const stop = sumAmounts(breakdown.slice(0, index + 1).map(part => part.value));
    const top = selected.top + selected.shift + scale(start), bottom = selected.top + selected.shift + scale(stop);
    const shift = (index - (breakdown.length - 1) / 2) * BODY.childGap, height = scale(stop) - scale(start);
    return { ...part, index, start, stop, top, bottom, height, shift,
      upper: boundary(junctionX, childX, top, top + shift),
      lower: boundary(junctionX, childX, bottom, bottom + shift), text: childTexts[index],
      plate: { x: childX, y: top + shift, width: childWidth, height } };
  });
  const numeric = [...parents, ...children];
  for (const part of numeric) {
    if (part.height < 0.02 || roundCoordinate(part.top) === roundCoordinate(part.bottom)) {
      throw new TextFitError(`${part.label} is positive but its exact amount thickness is below coordinate resolution`);
    }
    if (part.height < part.text.height + CLEARANCE * 2) {
      throw new TextFitError(`${part.label}'s full caption does not fit its exact amount thickness; use a less fragmented supplied allocation`);
    }
  }
  const childWalk = children.flatMap(child => [...child.upper,
    [endX, child.top + child.shift], [endX, child.bottom + child.shift], ...[...child.lower].reverse()]);
  const outline = distinct([[0, 0], [splitX, 0], ...parents.flatMap(part => [
    ...part.upper, [junctionX, part.top + part.shift],
    ...(part.index === selectedIndex ? childWalk : [[junctionX, part.bottom + part.shift]]),
    [plateX, part.bottom + part.shift], ...[...part.lower].reverse(),
  ]), [0, BODY.height]]);
  const rootFront = rectangle({ x: 0, y: 0, width: rootWidth, height: BODY.height });
  for (const part of numeric) part.points = distinct([...part.upper,
    [part.plate.x + part.plate.width, part.plate.y], [part.plate.x + part.plate.width, part.plate.y + part.height],
    ...[...part.lower].reverse()]);

  function place(offsetX = 0, offsetY = 0) {
    const project = isometricProjection({ x: offsetX, y: offsetY, unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
    const at = ([x, y], back = 0) => project([x / 2, -x / 2 - back, -y]);
    const front = outline.map(point => at(point));
    const walls = [];
    outline.forEach((point, index) => {
      const next = outline[(index + 1) % outline.length];
      const dx = next[0] - point[0], dy = next[1] - point[1];
      if (-dx * BODY.depth / Math.sqrt(3) - dy * BODY.depth >= -0.000001) return;
      const kind = Math.abs(dx) < 0.000001 ? "end" : "roof";
      const previous = walls.at(-1);
      if (previous?.kind === kind && previous.lastIndex === index - 1) {
        previous.front.push(at(next)); previous.back.push(at(next, BODY.depth)); previous.lastIndex = index;
      } else walls.push({ kind, firstIndex: index, lastIndex: index,
        front: [at(point), at(next)], back: [at(point, BODY.depth), at(next, BODY.depth)] });
    });
    if (walls.length > 1 && walls[0].firstIndex === 0 && walls.at(-1).lastIndex === outline.length - 1
      && walls[0].kind === walls.at(-1).kind) {
      const last = walls.pop();
      walls[0].front = [...last.front.slice(0, -1), ...walls[0].front];
      walls[0].back = [...last.back.slice(0, -1), ...walls[0].back];
    }
    const faces = walls.map(wall => ({ kind: wall.kind, points: distinct([...wall.front, ...[...wall.back].reverse()]) }));
    const placedParts = numeric.map((part, index) => ({ ...part, level: index < parents.length ? 1 : 2,
      points: part.points.map(point => at(point)),
      upper: part.upper.map(point => at(point)), lower: part.lower.map(point => at(point)),
      plate: { ...part.plate, x: part.plate.x + offsetX, y: part.plate.y + offsetY } }));
    const labels = placedParts.map(part => ({ part, text: part.text,
      x: roundCoordinate(part.plate.x + (part.plate.width - part.text.width) / 2),
      y: roundCoordinate(part.plate.y + (part.height - part.text.height) / 2),
      width: part.text.width, height: part.text.height }));
    const rootBlockHeight = rootTitle.height + 10 + rootAmount.height;
    if (rootBlockHeight + CLEARANCE * 2 > BODY.height) throw new TextFitError("The whole caption does not fit its true root face");
    const rootLabels = [
      { text: rootTitle, x: offsetX + (rootWidth - rootTitle.width) / 2, y: offsetY + (BODY.height - rootBlockHeight) / 2,
        width: rootTitle.width, height: rootTitle.height },
      { text: rootAmount, x: offsetX + (rootWidth - rootAmount.width) / 2,
        y: offsetY + (BODY.height - rootBlockHeight) / 2 + rootTitle.height + 10, width: rootAmount.width, height: rootAmount.height },
    ];
    const silhouettes = [front, ...faces.map(face => face.points)];
    const placedRoot = rootFront.map(point => at(point));
    for (const label of [...labels, ...rootLabels]) {
      const owner = label.part ? rectangle(label.part.plate) : placedRoot;
      if (visibleParts(rectangle(label, CLEARANCE - 0.01), [owner]).length) {
        throw new TextFitError("A complete allocation caption leaves its actual owned front face");
      }
      if (faces.some(face => intersectParts(rectangle(label, 3), face.points).length)) {
        throw new TextFitError("A visible material face crowds an allocation caption");
      }
    }
    if (anyBoxesOverlap([...labels, ...rootLabels].map(label => ({ left: label.x, top: label.y,
      right: label.x + label.width, bottom: label.y + label.height })), 4)) throw new TextFitError("Allocation captions overlap");
    return { offsetX, offsetY, front, faces, silhouettes, labels, rootLabels, rootFront: placedRoot, parts: placedParts };
  }
  const initial = place();
  const points = initial.silhouettes.flat();
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return { ...place(roundCoordinate(BODY.margin - minX), roundCoordinate(BODY.margin - minY)),
    width: evenCeil(maxX - minX + BODY.margin * 2), height: evenCeil(maxY - minY + BODY.margin * 2),
    total, selectedIndex, amountHeight: BODY.height, rootWidth, plateX, junctionX, childX, endX, depth: BODY.depth };
}

export function BudgetTreeBody({ layout, options }) {
  const theme = useTheme(), fills = prismFaceFills(options.accent ?? theme.colors.accent, theme);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {layout.faces.map((face, index) => <StyleShape key={index} points={face.points}
      color={face.kind === "end" ? fills.right : fills.top} treatment={treatment}
      radius={SOLID_FACE_RADIUS} light={face.kind === "end" ? "upright" : undefined} />)}
    <StyleShape points={layout.front} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {[...layout.rootLabels, ...layout.labels].map((label, index) => <TextLines key={index}
        textLines={label.text} x={label.x} y={label.y} />)}
    </StyleShape>
  </g>;
}
