import React from "react";
import {
  englishLabels,
  BRACKET, Bracket, Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces,
  intersectParts, isometricProjection, measureBracket, measureLines, prismFaceFills, rampColors, roundCoordinate, scopedId, shareTexts, styleGeometry, styleText, sumAmounts, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The bar is modelled standing on its axis (z up) and the drawing turns a quarter clockwise, plus the tilt that rests
// both ends on the floor, so z runs to the right; plate faces show at ellipse ratio unitY / unitX; the tilt stays
// within maxTilt degrees.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.2, unitZ: 0.96, turn: 90, maxTilt: 20 });
// Bar radii for the grip and the sleeves; a stub of sleeve shows past each clamp; inner collars and outer clamps as
// radius and depth; the grip starts minGrip long and grows until the labels over it clear each other.
const BAR = Object.freeze({
  grip: 7, sleeve: 11, stub: 30, minGrip: 280, attempts: 24,
  collar: Object.freeze({ radius: 22, depth: 12 }), clamp: Object.freeze({ radius: 16, depth: 14 }),
});
// The largest amount's plate has radius radius and every plate is depth thick; a rim of rim times the radius stands
// around a face recessed recess of the depth. Only a face that shows at least detail px of recess around the piece
// in front of it is drawn recessed; the others are plain discs.
const PLATE = Object.freeze({ radius: 104, depth: 26, rim: 0.82, recess: 0.3, detail: 6 });
// Circles of radius at least large take fine points and smaller ones coarse points (multiples of eight, so the
// silhouette and top points are samples), keeping every plate smooth within the renderer's markup budget.
const ROUND = Object.freeze({ large: 40, fine: 24, coarse: 16 });
// Plate labels wrap at text px, start inset px beside their leader, stand clear px above what lies under them and
// rowGap px above the row below; the two ends' labels keep sideGap px apart; a leader starts at a dot of radius dot.
const LABEL = Object.freeze({ text: 150, inset: 8, clear: 16, rowGap: 10, sideGap: 24, dot: 3, lineGap: 2 });
// End labels wrap at text px and stand gap px below the floor.
const END = Object.freeze({ text: 220, gap: 18, lineGap: 2 });
// Contact shadows reach reach px past each end's plates and are height px tall, sampled at segments points.
const SHADOW = Object.freeze({ reach: 10, height: 5, segments: 32 });
// The empty-middle bracket stands gap px below the bar, its inline label with room px to spare; the note gap px below.
const MIDDLE = Object.freeze({ gap: 12, room: 12 });
const NOTE = Object.freeze({ gap: 18 });
// Square bracket corners turn at this radius (measureBracket's square geometry), so an inline label needs it twice.
const BRACKET_CORNER = 3;

const circle = (radius) => {
  const segments = radius >= ROUND.large ? ROUND.fine : ROUND.coarse;
  return Array.from({ length: segments }, (_, index) => {
    const angle = (index * 2 * Math.PI) / segments;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
};
// The circle point a quarter turn shows at the top of the page.
const TOP_ANGLE = (3 * Math.PI) / 4;
const rotation = (degrees) => {
  const radians = (degrees * Math.PI) / 180, cos = Math.cos(radians), sin = Math.sin(radians);
  return ([x, y]) => [x * cos - y * sin, x * sin + y * cos];
};
const solidPolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];
const extent = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

function barbellPieces(left, right, grip, largest) {
  const pieces = [];
  let z = 0;
  const add = (piece) => {
    pieces.push({ ...piece, z });
    z += piece.depth;
  };
  const plate = (side) => (part, index) => ({ kind: "plate", side, index, radius: PLATE.radius * Math.sqrt(part.value / largest), depth: PLATE.depth });
  add({ kind: "bar", side: "left", radius: BAR.sleeve, depth: BAR.stub });
  add({ kind: "bar", side: "left", ...BAR.clamp });
  left.parts.map(plate("left")).reverse().forEach(add);
  add({ kind: "bar", side: "left", collar: true, ...BAR.collar });
  add({ kind: "grip", side: "middle", radius: BAR.grip, depth: grip });
  add({ kind: "bar", side: "right", collar: true, ...BAR.collar });
  right.parts.map(plate("right")).forEach(add);
  add({ kind: "bar", side: "right", ...BAR.clamp });
  add({ kind: "bar", side: "right", radius: BAR.sleeve, depth: BAR.stub });
  return pieces.map((piece, order) => ({ ...piece, cover: pieces[order + 1]?.radius ?? 0 }));
}

// A piece's faces; a plate whose face shows around the piece in front of it gets a raised rim around a recessed face.
function pieceFaces(project, { kind, z, radius, depth, cover }) {
  const inner = radius * PLATE.rim;
  if (kind !== "plate" || inner - cover < PLATE.detail) return { solid: extrusionFaces(project, [circle(radius)], z, depth) };
  const face = z + depth * (1 - PLATE.recess);
  return {
    solid: extrusionFaces(project, [circle(radius), circle(inner)], z, depth),
    web: circle(inner).map(([u, v]) => project([u, v, face])),
    webKey: [z, inner, face].map(roundCoordinate),
  };
}

// The tilt, in degrees past the quarter turn, at which the lowest points of both ends' plates meet one floor line.
function restingTilt(pieces) {
  const lowest = (side, turn) => Math.max(...pieces.filter((piece) => piece.kind === "plate" && piece.side === side).flatMap((piece) => piece.outline).map((point) => turn(point)[1]));
  const drop = (tilt) => {
    const turn = rotation(VIEW.turn + tilt);
    return lowest("left", turn) - lowest("right", turn);
  };
  let low = -VIEW.maxTilt, high = VIEW.maxTilt;
  if (!(drop(low) >= 0 && drop(high) <= 0)) throw new RangeError("The barbell's ends cannot both rest on the floor within the supported tilt");
  for (let step = 0; step < 40; step++) {
    const middle = (low + high) / 2;
    if (drop(middle) > 0) low = middle;
    else high = middle;
  }
  return roundCoordinate((low + high) / 2);
}

// How high a label spanning [left, right] may sit: clear px above every piece the span crosses.
function ceilingOver(polygons, left, right) {
  const band = [[left, -1e6], [right, -1e6], [right, 1e6], [left, 1e6]];
  const inside = polygons.flatMap((polygon) => intersectParts(polygon, band)).flat(2);
  return inside.length ? Math.min(...inside.map(([, y]) => y)) - LABEL.clear : Infinity;
}

// Plate labels stand in rows above their end, the plate nearest the middle lowest: each leader rises from its plate's
// top to its own row and the row's text runs toward the middle, so no leader crosses another row.
function plateLabelRows(entries, side, polygons) {
  const order = [...entries].sort((a, b) => (side === "left" ? b.anchor[0] - a.anchor[0] : a.anchor[0] - b.anchor[0]));
  let ceiling = Infinity;
  return order.map((entry) => {
    const { width, height } = entry.text;
    const x = side === "left" ? entry.anchor[0] + LABEL.inset : entry.anchor[0] - LABEL.inset;
    const [left, right] = side === "left" ? [entry.anchor[0], x + width] : [x - width, entry.anchor[0]];
    const bottom = Math.min(ceiling, entry.anchor[1] - LABEL.clear, ceilingOver(polygons, left, right));
    ceiling = bottom - height - LABEL.rowGap;
    return { ...entry, x, box: { left, right, top: bottom - height, bottom } };
  });
}

function barbellScene({ left, right }, grip, texts, bracketLabel) {
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const parts = [...left.parts, ...right.parts], largest = Math.max(...parts.map((part) => part.value));
  const pieces = barbellPieces(left, right, grip, largest).map((piece) => {
    const faces = pieceFaces(project, piece);
    return { ...piece, faces, outline: solidPolygons(faces.solid).flat() };
  });
  const tilt = restingTilt(pieces), turn = rotation(VIEW.turn + tilt);
  const polygons = pieces.flatMap((piece) => solidPolygons(piece.faces.solid).map((polygon) => polygon.map(turn)));
  const pagePiece = (piece) => extent(piece.outline.map(turn));

  const plates = pieces.filter((piece) => piece.kind === "plate");
  const labels = ["left", "right"].flatMap((side) => plateLabelRows(plates.filter((plate) => plate.side === side).map((plate) => {
    const z = side === "left" ? plate.z : plate.z + plate.depth;
    const anchor = turn(project([plate.radius * Math.cos(TOP_ANGLE), plate.radius * Math.sin(TOP_ANGLE), z]));
    return { side, index: plate.index, anchor, text: texts[side][plate.index] };
  }), side, polygons));

  const collars = pieces.filter((piece) => piece.collar).map(pagePiece), gripBox = pagePiece(pieces.find((piece) => piece.kind === "grip"));
  const bracket = { left: collars[0].right, right: collars[1].left, top: Math.max(gripBox.bottom, ...collars.map((box) => box.bottom)) + MIDDLE.gap };
  const bracketNeed = bracketLabel.width + 2 * (BRACKET_CORNER + BRACKET.inlineSpine + BRACKET.inlineGap) + MIDDLE.room;

  const sideLabels = (side) => labels.filter((label) => label.side === side).map((label) => label.box);
  const overlaps = sideLabels("left").flatMap((a) => sideLabels("right")
    .filter((b) => a.top < b.bottom + LABEL.sideGap && b.top < a.bottom + LABEL.sideGap)
    .map((b) => a.right + LABEL.sideGap - b.left));
  const shortfall = Math.max(0, ...overlaps, bracketNeed - (bracket.right - bracket.left));
  return { pieces, tilt, turn, labels, bracket, shortfall };
}

export function layoutBarbell(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { left, right, prefix, suffix, middleLabel } = parameters;
  const totals = [left, right].map((side) => sumAmounts(side.parts.map((part) => part.value)));
  const format = amountFormatter([...left.parts, ...right.parts].map((part) => part.value).concat(totals), { prefix, suffix }, localize.language);
  const shares = shareTexts(totals, localize.language);

  const plateText = (part) => {
    const title = wrapLines(part.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const amount = measureLines([format(part.value)], { style: TYPE_SCALE.bodyStrong, measureText });
    return { title, amount, width: Math.ceil(Math.max(title.width, amount.width)), height: title.height + LABEL.lineGap + amount.height };
  };
  const texts = { left: left.parts.map(plateText), right: right.parts.map(plateText) };
  const bracketLabel = measureLines([middleLabel], { style: TYPE_SCALE.small, measureText });

  let grip = BAR.minGrip, scene = barbellScene(parameters, grip, texts, bracketLabel);
  for (let attempt = 0; scene.shortfall > 0; attempt++) {
    if (attempt === BAR.attempts) throw new Error("The barbell's grip could not grow to separate its labels");
    grip += Math.ceil(scene.shortfall / VIEW.unitZ);
    scene = barbellScene(parameters, grip, texts, bracketLabel);
  }
  const { pieces, tilt, turn, labels, bracket } = scene;

  const pagePoints = pieces.flatMap((piece) => piece.outline.map(turn));
  const solid = extent(pagePoints);
  const floor = Math.max(...pieces.filter((piece) => piece.kind === "plate").flatMap((piece) => piece.outline.map((point) => turn(point)[1])));
  const ends = ["left", "right"].map((side, sideIndex) => {
    const box = extent(pieces.filter((piece) => piece.kind === "plate" && piece.side === side).flatMap((piece) => piece.outline.map(turn)));
    const center = (box.left + box.right) / 2, radiusX = (box.right - box.left) / 2 + SHADOW.reach;
    const name = wrapLines(parameters[side].name, { style: style.title, maxWidth: END.text, wordCap: Infinity, measureText });
    const figures = measureLines([localize("{0} total · {1}", [format(totals[sideIndex]), shares[sideIndex]])], { style: TYPE_SCALE.small, measureText });
    const shadow = Array.from({ length: SHADOW.segments }, (_, index) => {
      const angle = (index * 2 * Math.PI) / SHADOW.segments;
      return [center + radiusX * Math.cos(angle), floor + SHADOW.height * Math.sin(angle)];
    });
    const width = Math.max(name.width, figures.width), top = floor + END.gap;
    return { side, center, top, name, figures, shadow, box: { left: center - width / 2, right: center + width / 2, top, bottom: top + name.height + END.lineGap + figures.height } };
  });

  const bracketGeometry = measureBracket({ label: bracketLabel }, { length: roundCoordinate(bracket.right - bracket.left), shape: "square", side: "bottom", labelPosition: "inline" });
  const boxes = [solid, ...labels.map((label) => label.box), ...ends.map((end) => end.box), ...ends.map((end) => extent(end.shadow)),
    { left: bracket.left, right: bracket.right, top: bracket.top, bottom: bracket.top + bracketGeometry.reach + bracketLabel.height / 2 }];
  const content = {
    left: Math.min(...boxes.map((box) => box.left)), right: Math.max(...boxes.map((box) => box.right)),
    top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
  const noteLines = wrapLines(localize("Plate face area proportional to amount · plate thickness and bar length are schematic"), {
    style: TYPE_SCALE.small, maxWidth: Math.max(LABEL.text, content.right - content.left), measureText,
  });
  const shiftX = padding - content.left, shiftY = padding - content.top;
  const at = ([x, y]) => [roundCoordinate(x + shiftX), roundCoordinate(y + shiftY)];
  const noteY = roundCoordinate(content.bottom + shiftY + NOTE.gap);

  return {
    width: evenCeil(Math.max(content.right + shiftX, padding + noteLines.width) + padding),
    height: evenCeil(noteY + noteLines.height + padding),
    transform: `translate(${roundCoordinate(shiftX)} ${roundCoordinate(shiftY)}) rotate(${roundCoordinate(VIEW.turn + tilt)})`,
    pieces: pieces.map(({ kind, side, index, faces }) => ({ kind, side, index, faces })),
    labels: labels.map((label) => ({
      side: label.side, index: label.index, text: label.text, anchor: at(label.anchor),
      x: roundCoordinate(label.x + shiftX), top: roundCoordinate(label.box.top + shiftY),
    })),
    ends: ends.map((end) => ({ side: end.side, name: end.name, figures: end.figures, x: roundCoordinate(end.center + shiftX), y: roundCoordinate(end.top + shiftY), shadow: end.shadow.map(at) })),
    bracket: { geometry: bracketGeometry, x: roundCoordinate(bracket.left + shiftX), y: roundCoordinate(bracket.top + shiftY) },
    note: { lines: noteLines, x: padding, y: noteY },
  };
}

function ClipTo({ points, clipKey, children }) {
  const id = scopedId("barbell-web-clip", clipKey);
  return <g>
    <defs><clipPath id={id}><polygon points={points.map((point) => point.join(",")).join(" ")} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>;
}

export function BarbellBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const sideTones = Object.fromEntries(["left", "right"].map((side) => {
    const count = layout.labels.filter((label) => label.side === side).length;
    const ramp = count > 1 ? rampColors(accent, count, { faintest: 0.45, theme }) : [accent];
    return [side, ramp.reverse()];
  }));
  const steel = theme.colors.muted;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const toneOf = (piece) => (piece.kind === "plate" ? sideTones[piece.side][piece.index] : steel);
  return <g>
    {layout.ends.map((end) => <SolidShadow key={end.side} points={end.shadow} kind="contact" />)}
    <g transform={layout.transform}>
      {layout.pieces.map((piece, order) => {
        const color = toneOf(piece), { solid, web, webKey } = piece.faces;
        return <g key={order}>
          <StyleSolid faces={solid} color={color} treatment={paint} />
          {web && <ClipTo points={solid.holes[0]} clipKey={webKey}>
            <StyleShape points={web} color={prismFaceFills(color, theme).left} treatment={paint} radius={SOLID_FACE_RADIUS} />
          </ClipTo>}
        </g>;
      })}
    </g>
    <Bracket bracket={layout.bracket.geometry} x={layout.bracket.x} y={layout.bracket.y} textColor={theme.colors.muted} />
    {layout.labels.map((label) => {
      const tone = accentShade(sideTones[label.side][label.index], theme), anchor = label.side === "left" ? "start" : "end";
      const { title, amount } = label.text;
      return <g key={`${label.side}-${label.index}`}>
        <Connector x1={label.anchor[0]} y1={label.anchor[1]} x2={label.anchor[0]} y2={label.top} color={theme.colors.muted} lineWidth={1} />
        <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={tone} />
        <TextLines textLines={title} x={label.x} y={label.top} anchor={anchor} textColor={theme.colors.strong} />
        <TextLines textLines={amount} x={label.x} y={label.top + title.height + LABEL.lineGap} anchor={anchor} textColor={tone} />
      </g>;
    })}
    {layout.ends.map((end) => <g key={end.side}>
      <TextLines textLines={end.name} x={end.x} y={end.y} anchor="middle" textColor={accentShade(accent, theme)} />
      <TextLines textLines={end.figures} x={end.x} y={end.y + end.name.height + END.lineGap} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
