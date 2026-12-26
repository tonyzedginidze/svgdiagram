import React from "react";
import {
  englishLabels,
  CALLOUT,
  Connector,
  Marker,
  Pill,
  SolidShadow,
  StyleSolid,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  boxFaces,
  contactShadow,
  evenCeil,
  intersectParts,
  isometricProjection,
  itemColors,
  markerExtent,
  measurePill,
  mixHex,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  uprightFaceTransform,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A path runs away from the viewer along -v, up and to the right on the page, and every stage is a half-annulus shell
// standing astride it: the arch's axis lies along the path, its front cut face carries the stage number, its outer roof
// takes the top's light and, through the opening, its inner wall shows in shade. The path ends in a projected arrow.
const SLOPE = 1 / Math.sqrt(3);
// The outer roof faces the viewer from the arch's +u foot up to this angle; past it the roof turns away and the inner
// wall faces the viewer through the opening instead (cos a + (2 / sqrt 3) sin a = 0 under the isometric view).
const SILHOUETTE = Math.PI - Math.atan(Math.sqrt(3) / 2);
const ARCH = Object.freeze({
  // Least outer radius of every arch, so even narrow numbers leave an opening the path is seen through.
  radius: 104,
  // Room left and right of the widest number across the band, and the number's lift above the path.
  numberInset: 10,
  numberLift: 6,
  // Samples per half turn of a curved edge.
  steps: 32,
  // How far each stage's palette color is mixed toward the card surface for its shell.
  tint: 0.45,
});
// How deep along the path an arch reaches: equal when no durations are given, otherwise the shortest duration takes
// `shortest` and every other one its exact multiple, never past `longest`.
const DEPTH = Object.freeze({ uniform: 48, shortest: 24, longest: 120 });
export const DURATION_RATIO = DEPTH.longest / DEPTH.shortest;
// The path slab: how far it reaches past each arch's feet, its thickness, how far it starts before the first arch and
// runs past the last before the arrow, and the spread of its contact band.
const PATH = Object.freeze({ margin: 12, thickness: 12, lead: 24, tail: 30, contactSpread: 3 });
// The arrow solid that ends the path: shaft length (long enough to clear the last arch, which hides the floor just behind it), head
// length, and how far its strong neutral is mixed toward the surface.
const ARROW = Object.freeze({ shaft: 96, head: 84, tint: 0.5 });
// Room between arches beyond what the next number and the cast shadow need.
const GAP = Object.freeze({ clearance: 8 });
// Stage labels: wrap width and long-word cap, least leader run, search step, clearance from solids and other labels,
// gap under a duration pill, marker size, and how many steps the search may take.
const LABEL = Object.freeze({ text: 176, wordCap: 260, reach: 24, step: 2, clearance: 6, pillGap: 6, marker: "sm", tries: 400 });
const GOAL = Object.freeze({ text: 168, wordCap: 240, gap: 14 });
const NOTE = Object.freeze({ gap: 12, uniform: "Equal arch depths are schematic" });
// Room around the body for rounded face corners and marker rings.
const MARGIN = styleGeometry({ spacing: "compact" }).padding;

const scaledNote = (unit, localize) => localize("Arch depth drawn to scale in {0}", [unit]);

// Sample angles from `from` to `to` (radians, either direction), every half-turn step plus both ends.
function sweep(from, to) {
  const step = Math.PI / ARCH.steps, direction = Math.sign(to - from), angles = [from];
  let index = direction > 0 ? Math.floor(from / step) + 1 : Math.ceil(from / step) - 1;
  for (; direction > 0 ? index * step < to : index * step > to; index += direction) angles.push(index * step);
  angles.push(to);
  return angles;
}

// Page points with consecutive repeats dropped, so no face has a zero-length edge.
function distinct(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

const rectPolygon = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const grow = (rect, by) => ({ left: rect.left - by, top: rect.top - by, right: rect.right + by, bottom: rect.bottom + by });
const rectsOverlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const hitsPolygon = (rect, polygon) => intersectParts(rectPolygon(rect), polygon).length > 0;

// Moves a label away from the path until its padded box clears every solid and every placed label and leader, and its
// leader clears every placed label.
function settle(place, direction, { solids, placed }) {
  for (let offset = 0, tries = 0; tries < LABEL.tries; offset += LABEL.step * direction, tries += 1) {
    const candidate = place(offset), box = grow(candidate.box, LABEL.clearance);
    const blocked = solids.some((polygon) => hitsPolygon(box, polygon))
      || placed.some((rect) => rectsOverlap(box, rect))
      || (candidate.leader && placed.some((rect) => rectsOverlap(candidate.leader, rect)));
    if (!blocked) return candidate;
  }
  throw new Error("A stage label found no clear place beside the arch path");
}

export function layoutArchPath(parameters, measureText, options, localize = englishLabels) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    capScale = Math.max(1, text.title.size / TYPE_SCALE.title.size),
    labelStyle = { ...TITLE_BLOCK_STYLE, title: text.title },
    { stages, timing } = parameters,
    project = isometricProjection({ x: 0, y: 0, unitX: 1, unitY: SLOPE, unitZ: 1 });

  const numbers = stages.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: LABEL.wordCap, measureText }));
  const numberWidth = Math.max(...numbers.map((number) => number.width)),
    numberHeight = Math.max(...numbers.map((number) => number.height)),
    band = evenCeil(numberWidth + ARCH.numberInset * 2),
    numberTop = ARCH.numberLift + numberHeight,
    // The number's outer top corner, numberInset in from the outer edge and numberTop above the path, stays inside the arch.
    outer = Math.max(ARCH.radius, evenCeil((ARCH.numberInset ** 2 + numberTop ** 2) / (2 * ARCH.numberInset))),
    inner = outer - band;

  const shortest = timing && Math.min(...timing.durations);
  const depths = stages.map((_, index) => timing ? DEPTH.shortest * (timing.durations[index] / shortest) : DEPTH.uniform);
  // Each unit of height casts this much floor shadow toward -v under the shared light.
  const shadowReach = -Math.min(...shadowFootprint(project, [[0, 0]], 1).map(([, v]) => v));
  // A gap as wide as the band keeps the next arch's number clear of the nearer arch; the roof's shadow ends before it.
  const gap = evenCeil(Math.max(band, shadowReach * outer) + GAP.clearance),
    fronts = depths.reduce((list, depth, index) => [...list, index ? list[index - 1] - depths[index - 1] - gap : 0], []);

  const halfWidth = outer + PATH.margin,
    pathFront = PATH.lead,
    join = fronts.at(-1) - depths.at(-1) - PATH.tail,
    neck = join - ARROW.shaft,
    tip = neck - ARROW.head,
    shaftWidth = inner;
  const road = boxFaces(project, [-halfWidth, join, -PATH.thickness], [halfWidth * 2, pathFront - join, PATH.thickness]);
  // The shaft is as wide as the arches' opening and the head as wide as the path.
  const arrowOutline = [[-shaftWidth, join], [-shaftWidth, neck], [-halfWidth, neck], [0, tip], [halfWidth, neck], [shaftWidth, neck], [shaftWidth, join]];
  const arrow = prismFaces(project, arrowOutline, -PATH.thickness, PATH.thickness);
  const pathContact = contactShadow(project, [[-halfWidth, pathFront], [halfWidth, pathFront], [halfWidth, neck], [0, tip], [-halfWidth, neck]], -PATH.thickness, PATH.contactSpread);

  const at = (radius, angle, v) => project([radius * Math.cos(angle), v, radius * Math.sin(angle)]);
  const arc = (radius, from, to, v) => sweep(from, to).map((angle) => at(radius, angle, v));
  const arches = stages.map((stage, index) => {
    const front = fronts[index], depth = depths[index], back = front - depth;
    const faces = {
      top: distinct([...arc(outer, 0, SILHOUETTE, front), ...arc(outer, SILHOUETTE, 0, back)]),
      sides: [
        { facing: "right", points: distinct([...arc(inner, SILHOUETTE, Math.PI, front), ...arc(inner, Math.PI, SILHOUETTE, back)]) },
        { facing: "left", points: distinct([...arc(outer, 0, Math.PI, front), ...arc(inner, Math.PI, 0, front)]) },
      ],
    };
    // The shell's floor shadow: its feet and, behind them, the roof's shadow, with the light through the opening left open.
    const castOutline = [
      [-outer, front],
      ...sweep(Math.PI, 0).map((angle) => [inner * Math.cos(angle), front - shadowReach * inner * Math.sin(angle)]),
      [outer, front],
      ...sweep(0, Math.PI).map((angle) => [outer * Math.cos(angle), back - shadowReach * outer * Math.sin(angle)]),
    ];
    const foot = (left, right) => contactShadow(project, [[left, back], [right, back], [right, front], [left, front]], 0, PATH.contactSpread);
    return {
      index,
      faces,
      number: { textLines: numbers[index], x: (inner + outer) / 2, y: -numberTop, transform: uprightFaceTransform(project, [0, front, 0], [1, 0]) },
      shadows: [
        { kind: "cast", points: distinct(castOutline.map(([u, v]) => project([u, v, 0]))) },
        { kind: "contact", points: foot(-outer, -inner) },
        { kind: "contact", points: foot(inner, outer) },
      ],
      above: at(outer, SILHOUETTE, front - depth / 2),
      below: project([outer, front - depth / 2, 0]),
    };
  });

  const solids = [road.top, road.left, road.right, arrow.top, ...arrow.sides.map((side) => side.points), ...arches.flatMap((arch) => [arch.faces.top, ...arch.faces.sides.map((side) => side.points)])];
  const placed = [];

  const noteLines = wrapLines(timing ? scaledNote(timing.unit, localize) : localize(NOTE.uniform), { style: TYPE_SCALE.small, maxWidth: halfWidth * 2, measureText });
  const noteLeft = project([-halfWidth, pathFront, -PATH.thickness]), noteBelow = project([halfWidth, pathFront, -PATH.thickness]);
  const note = { textLines: noteLines, x: noteLeft[0], y: roundCoordinate(noteBelow[1] + PATH.contactSpread * 2 + NOTE.gap) };
  const noteBox = { left: note.x, top: note.y, right: note.x + noteLines.width, bottom: note.y + noteLines.height };
  placed.push(grow(noteBox, LABEL.clearance));

  let goal = null;
  if (parameters.goal !== undefined) {
    const lines = wrapLines(parameters.goal, { style: text.title, maxWidth: GOAL.text, wordCap: GOAL.wordCap * capScale, measureText });
    const [tipX, tipY] = project([0, tip, 0]);
    goal = settle((offset) => {
      const x = roundCoordinate(tipX + GOAL.gap), y = roundCoordinate(tipY - lines.height / 2 + offset);
      return { textLines: lines, x, y, box: { left: x, top: y, right: x + lines.width, bottom: y + lines.height } };
    }, -1, { solids, placed });
    placed.push(grow(goal.box, LABEL.clearance));
  }

  const reach = markerExtent(LABEL.marker);
  const measured = stages.map((stage, index) => {
    const block = wrapTitleBlock({ title: stage.title, description: stage.description }, { maxWidth: LABEL.text, wordCap: LABEL.wordCap * capScale, measureText, style: labelStyle });
    const pill = timing ? measurePill(`${localize.decimal(timing.durations[index])} ${timing.unit}`, { measureText }) : null;
    const blockTop = pill ? pill.height + LABEL.pillGap : 0;
    return { block, pill, blockTop, width: Math.max(block.width, pill ? pill.width : 0), height: blockTop + block.height, lineY: blockTop + block.title.style.lineSpacing / 2 };
  });
  // Labels alternate below and above, starting below the first arch; above labels end at their leader, below ones start there.
  const labelAt = (index, offset) => {
    const label = measured[index], up = index % 2 === 1, [anchorX, anchorY] = up ? arches[index].above : arches[index].below;
    const top = roundCoordinate(up ? anchorY - reach - LABEL.reach - label.height + offset : anchorY + reach + LABEL.reach - label.lineY + offset);
    const lineY = roundCoordinate(top + label.lineY);
    const left = up ? roundCoordinate(anchorX - CALLOUT.gap - label.width) : anchorX;
    const right = up ? anchorX : roundCoordinate(anchorX + CALLOUT.gap + label.width);
    return {
      ...label, index, up, anchorX, anchorY, top, lineY,
      box: { left, top, right, bottom: top + label.height },
      leader: { left: anchorX - 1, right: anchorX + 1, top: Math.min(lineY, anchorY), bottom: Math.max(lineY, anchorY) },
    };
  };
  const order = [
    ...stages.map((_, index) => index).filter((index) => index % 2 === 1),
    ...stages.map((_, index) => index).filter((index) => index % 2 === 0).reverse(),
  ];
  const labels = [];
  for (const index of order) {
    const label = settle((offset) => labelAt(index, offset), index % 2 === 1 ? -1 : 1, { solids, placed });
    placed.push(grow(label.box, LABEL.clearance), label.leader);
    labels[index] = label;
  }

  const points = [
    ...solids.flat(),
    ...pathContact,
    ...arches.flatMap((arch) => arch.shadows.flatMap((shadow) => shadow.points)),
    ...[noteBox, ...(goal ? [goal.box] : []), ...labels.map((label) => label.box)].flatMap(rectPolygon),
    ...arches.flatMap((arch) => [arch.above, arch.below]).flatMap(([x, y]) => [[x - reach, y - reach], [x + reach, y + reach]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    shift: [Math.ceil(MARGIN - minX), Math.ceil(MARGIN - minY)],
    geometry,
    count: stages.length,
    road,
    arrow,
    pathContact,
    arches,
    labels,
    goal,
    note,
    reach,
  };
}

// A stage number in the strongest ink its front face's card theme gives.
function FaceNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function ArchPathBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.count, { colors: "palette", palette: options.palette || theme.colors.palette }),
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    [shiftX, shiftY] = layout.shift;
  return (
    <g transform={`translate(${shiftX} ${shiftY})`}>
      <SolidShadow kind="contact" points={layout.pathContact} />
      <StyleSolid faces={layout.arrow} color={mixHex(theme.colors.strong, theme.colors.surface, ARROW.tint)} treatment={paint} />
      <StyleSolid faces={layout.road} color={theme.colors.edge} treatment={paint} />
      {layout.arches.flatMap((arch) => arch.shadows.map((shadow, index) => <SolidShadow key={`${arch.index}-${index}`} kind={shadow.kind} points={shadow.points} />))}
      {[...layout.arches].reverse().map((arch) => (
        <StyleSolid
          key={arch.index}
          faces={arch.faces}
          color={mixHex(colors[arch.index], theme.colors.surface, ARCH.tint)}
          treatment={paint}
          labels={{
            left: (
              <g transform={arch.number.transform}>
                <FaceNumber textLines={arch.number.textLines} x={arch.number.x} y={arch.number.y} />
              </g>
            ),
          }}
        />
      ))}
      {layout.labels.map((label) => {
        const textX = label.up ? label.anchorX - CALLOUT.gap : label.anchorX + CALLOUT.gap,
          anchor = label.up ? "end" : "start",
          endY = label.up ? label.anchorY - layout.reach : label.anchorY + layout.reach;
        return (
          <g key={label.index}>
            <Connector x1={label.anchorX} y1={label.lineY} x2={label.anchorX} y2={endY} />
            <Marker x={label.anchorX} y={label.anchorY} size={LABEL.marker} color={colors[label.index]} />
            {label.pill && <Pill pill={label.pill} x={label.up ? textX - label.pill.width : textX} y={label.top} color={colors[label.index]} />}
            <TitleBlock titleBlock={label.block} x={textX} y={label.top + label.blockTop} anchor={anchor} />
          </g>
        );
      })}
      {layout.goal && <TextLines textLines={layout.goal.textLines} x={layout.goal.x} y={layout.goal.y} textColor={theme.colors.strong} />}
      <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
    </g>
  );
}
