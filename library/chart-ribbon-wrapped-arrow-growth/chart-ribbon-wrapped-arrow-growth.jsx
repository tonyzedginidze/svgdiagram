import React from "react";
import {
  englishLabels,
  StyleShape,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  TwistShade,
  amountFormatter,
  evenCeil,
  intersectParts,
  itemColors,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// The arrow's shaft lies along y = 0 seen square from the side. A ribbon winds around it as a helix, one turn per
// milestone: a turn's front half climbs from its bottom tip to its top tip over the shaft at one radius, exactly its
// value on the shared scale, so both tips stand that far from the shaft's center line; its back half passes behind the
// shaft, easing that radius into the next turn's. Seen from the side every edge of a helix is a half cosine, so each
// band thins to its edge-on tip where the ribbon turns over the shaft.
const RIBBON = Object.freeze({
  // The radius of the largest value's turn.
  maxRadius: 150,
  // How far a front band advances along the shaft from its bottom tip to its top tip, as a share of its radius: one
  // slant for every turn.
  slant: 0.64,
  // Room either side of the value printed across a front band where it crosses the shaft.
  padX: 8,
  // Samples along each half turn of an edge.
  samples: 36,
});
// The shaft and its arrowhead: half its thickness, the bare shaft before the first turn and after the last, and the head.
const SHAFT = Object.freeze({ radius: 10, tail: 40, lead: 34, headLength: 32, headRadius: 22 });
// The smallest turn clears the shaft by at least this much at its tips.
const TURN = Object.freeze({ minClearance: 8 });
// The turns share one pitch, grown in steps from the narrowest that keeps neighbouring front bands apart until every
// label clears every band and every other label.
const PITCH = Object.freeze({ step: 2, max: 2000 });
// Each milestone's title and description stand upright beyond its turn's tip, above for the first and alternating.
const LABEL = Object.freeze({ maxWidth: 156, gap: 10, lineGap: 2, clearance: 6 });
// The scale note under the drawing.
const NOTE = Object.freeze({ gap: 14, maxWidth: 560 });

const box = ({ left, top, right, bottom }, grow = 0) => [[left - grow, top - grow], [right + grow, top - grow], [right + grow, bottom + grow], [left - grow, bottom + grow]];
const boxesOverlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const halfCosine = (from, to) => Array.from({ length: RIBBON.samples + 1 }, (_, index) => from + ((to - from) * index) / RIBBON.samples);

export function layoutWrappedArrow({ milestones, prefix, suffix }, measureText, options, localize = englishLabels) {
  const style = styleText(options), geometry = styleGeometry(options), scale = geometry.textScale;
  const format = amountFormatter(milestones.map((milestone) => milestone.value), { prefix, suffix }, localize.language);
  const values = milestones.map((milestone) => measureLines([format(milestone.value)], { style: style.title, measureText }));
  const highest = Math.max(...milestones.map((milestone) => milestone.value));
  const radii = milestones.map((milestone) => roundCoordinate(valuePosition(milestone.value, 0, highest) * RIBBON.maxRadius));
  if (Math.min(...radii) < SHAFT.radius + TURN.minClearance) throw new Error("A ribbon turn must clear the shaft");
  const runs = radii.map((radius) => radius * RIBBON.slant);

  // A band is as wide along the shaft as its widest value, plus the drift of its slanted edges across the value's height.
  const drift = (index, half) => (runs[index] / Math.PI) * Math.asin(Math.min(1, half / radii[index]));
  const width = evenCeil(Math.max(...values.map((value, index) => value.width + RIBBON.padX * 2 + drift(index, value.height / 2) * 2)));

  const labels = milestones.map((milestone, index) => {
    const titleLines = wrapLines(milestone.title, { style: style.title, maxWidth: LABEL.maxWidth * scale, wordCap: Infinity, measureText });
    const description = milestone.description === undefined ? undefined
      : wrapLines(milestone.description, { style: TYPE_SCALE.small, maxWidth: LABEL.maxWidth * scale, wordCap: Infinity, measureText });
    const height = titleLines.height + (description ? LABEL.lineGap + description.height : 0);
    return { title: titleLines, description, width: Math.max(titleLines.width, description?.width ?? 0), height, above: index % 2 === 0 };
  });

  // The leading edge of a half turn: [x, y] at angle phi, where phi 0 is the bottom tip, pi the top tip and 2 pi the
  // next bottom tip; x runs linearly from fromX to toX and the radius eases from fromRadius to toRadius.
  const edge = ({ fromX, toX, fromRadius, toRadius, start }) => halfCosine(start, start + Math.PI).map((phi) => {
    const t = (phi - start) / Math.PI, radius = fromRadius + ((toRadius - fromRadius) * (1 - Math.cos(t * Math.PI))) / 2;
    return [fromX + (toX - fromX) * t, radius * Math.cos(phi)];
  });
  const band = (leading) => [...leading, ...[...leading].reverse().map(([x, y]) => [x + width, y])].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);

  const place = (pitch) => {
    const centers = radii.map((_, index) => index * pitch);
    const fronts = radii.map((radius, index) => band(edge({
      fromX: centers[index] - runs[index] / 2 - width / 2, toX: centers[index] + runs[index] / 2 - width / 2, fromRadius: radius, toRadius: radius, start: 0,
    })));
    const backs = radii.slice(1).map((radius, index) => band(edge({
      fromX: centers[index] + runs[index] / 2 - width / 2, toX: centers[index + 1] - runs[index + 1] / 2 - width / 2, fromRadius: radii[index], toRadius: radius, start: Math.PI,
    })));
    const boxes = labels.map((label, index) => {
      const tipX = centers[index] + (label.above ? runs[index] / 2 : -runs[index] / 2);
      const top = label.above ? -radii[index] - LABEL.gap - label.height : radii[index] + LABEL.gap;
      return { left: tipX - label.width / 2, top, right: tipX + label.width / 2, bottom: top + label.height };
    });
    return { centers, fronts, backs, boxes };
  };

  const fits = ({ fronts, backs, boxes }) => {
    const bandsApart = fronts.slice(1).every((front, index) => !intersectParts(front, fronts[index]).length);
    const shapes = [...fronts, ...backs];
    const labelsClear = boxes.every((labelBox, index) => !shapes.some((shape) => intersectParts(box(labelBox, LABEL.clearance), shape).length)
      && boxes.every((other, at) => at === index || !boxesOverlap(labelBox, { left: other.left - LABEL.clearance, top: other.top - LABEL.clearance, right: other.right + LABEL.clearance, bottom: other.bottom + LABEL.clearance })));
    return bandsApart && labelsClear;
  };

  const narrowest = evenCeil(Math.max(...runs.slice(1).map((run, index) => (run + runs[index]) / 2 + width)));
  let pitch = narrowest, placed = place(pitch);
  while (!fits(placed)) {
    pitch += PITCH.step;
    if (pitch > PITCH.max) throw new Error("Wrapped arrow found no pitch that keeps every label clear");
    placed = place(pitch);
  }
  const { centers, fronts, backs, boxes } = placed;

  const faces = values.map((value, index) => {
    const textBox = { left: centers[index] - value.width / 2, top: -value.height / 2, right: centers[index] + value.width / 2, bottom: value.height / 2 };
    if (visibleParts(box(textBox), [fronts[index]]).length) throw new TextFitError(`Milestone ${index + 1}'s value must fit its front band`);
    return { value, x: centers[index], y: roundCoordinate(textBox.top) };
  });

  const shaftStart = Math.min(...fronts[0].map(([x]) => x)) - SHAFT.tail;
  const headBase = Math.max(...fronts.at(-1).map(([x]) => x)) + SHAFT.lead;
  const shaft = [[shaftStart, -SHAFT.radius], [headBase, -SHAFT.radius], [headBase, SHAFT.radius], [shaftStart, SHAFT.radius]];
  const head = [[headBase - 1, -SHAFT.headRadius], [headBase + SHAFT.headLength, 0], [headBase - 1, SHAFT.headRadius]];

  const note = wrapLines(localize("Each turn rises from the shaft's center line as far as its value, on one scale"), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, wordCap: Infinity, measureText });
  const points = [...fronts.flat(), ...backs.flat(), ...shaft, ...head, ...boxes.flatMap((labelBox) => box(labelBox))];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), drawingBottom = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding, dx = pad - minX, dy = pad - minY;
  const shift = (polygon) => polygon.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
  const noteY = roundCoordinate(drawingBottom + dy + NOTE.gap);
  return {
    width: evenCeil(Math.max(maxX - minX, note.width) + pad * 2),
    height: evenCeil(noteY + note.height + pad),
    axisY: roundCoordinate(dy),
    shaft: shift(shaft),
    head: shift(head),
    backs: backs.map(shift),
    fronts: fronts.map((front, index) => ({
      points: shift(front),
      tips: { top: [roundCoordinate(centers[index] + runs[index] / 2 + dx), roundCoordinate(-radii[index] + dy)], bottom: [roundCoordinate(centers[index] - runs[index] / 2 + dx), roundCoordinate(radii[index] + dy)] },
      center: [roundCoordinate(centers[index] + dx), roundCoordinate(dy)],
      face: { ...faces[index], x: roundCoordinate(faces[index].x + dx), y: roundCoordinate(faces[index].y + dy) },
    })),
    labels: labels.map((label, index) => ({ ...label, x: roundCoordinate((boxes[index].left + boxes[index].right) / 2 + dx), y: roundCoordinate(boxes[index].top + dy) })),
    note,
    noteX: pad,
    noteY,
  };
}

export function WrappedArrowBody({ layout, options }) {
  const theme = useTheme(), count = layout.fronts.length;
  const accent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(count, { colors: "palette", palette: options.palette || theme.colors.palette })
    : rampColors(accent, count, { faintest: 0.62, deepest: 0, theme });
  const reverse = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong;
  const shaftColor = mixHex(theme.colors.muted, theme.colors.surface, 0.5);
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      {layout.backs.map((points, index) => (
        <StyleShape key={`back-${index}`} points={points} color={mixHex(colors[index], reverse, 0.34)} treatment={treatment} radius={0} />
      ))}
      <StyleShape points={layout.shaft} color={shaftColor} treatment={treatment} radius={2} light="upright" />
      <StyleShape points={layout.head} color={shaftColor} treatment={treatment} radius={2} light="upright" />
      {layout.fronts.map((front, index) => (
        <StyleShape key={`front-${index}`} points={front.points} color={colors[index]} treatment={treatment} radius={0}>
          <TwistShade points={front.points} from={front.center} to={front.tips.top} color={colors[index]} tone="light" />
          <TwistShade points={front.points} from={front.center} to={front.tips.bottom} color={colors[index]} toward={accent} />
          <TextLines textLines={front.face.value} x={front.face.x} y={front.face.y} anchor="middle" />
        </StyleShape>
      ))}
      {layout.labels.map((label, index) => (
        <g key={`label-${index}`}>
          <TextLines textLines={label.title} x={label.x} y={label.y} anchor="middle" />
          {label.description && <TextLines textLines={label.description} x={label.x} y={label.y + label.title.height + LABEL.lineGap} anchor="middle" textColor={theme.colors.muted} />}
        </g>
      ))}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
