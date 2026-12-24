import React from "react";
import {
  englishLabels,
  Bracket, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, extrusionFaces,
  STATUS_TONES, measureBracket, measureLines, mixHex, roundCoordinate, scopedId, seededRandom, shareTexts, shadowFootprint, styleGeometry, styleText, sumAmounts, unionParts,
  uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page offset of one grid unit along the log's axis (u, nearly across the page) and toward the viewer (v); z is straight up.
const VIEW = Object.freeze({ u: [1, 0.08], v: [-0.62, 0.3] });
// The log's radius; the length the whole original amount spans along the axis; the points sampled around its section.
const LOG = Object.freeze({ radius: 40, whole: 360, segments: 32 });
// The cut face: the meat's radius inside the casing, how many fat specks it holds, their radius range, and how far
// from the center they reach, all as fractions of the log's radius.
const CUT = Object.freeze({ meat: 0.9, specks: 22, speckMin: 0.05, speckMax: 0.1, reach: 0.74, speckSides: 8, seed: 7 });
// The clear run between the log's cut end and the slice row, where the knife lies; the least gap between two slices.
const SLICE = Object.freeze({ knifeGap: 64, minGap: 14 });
// The knife lies on the board along dir, its tip clear of the log's front: blade length and half width, handle length,
// half width, corner radius and height, the blade's thickness, and the rivets' radius and spacing along the handle.
const KNIFE = Object.freeze({ dir: [0.8, 0.6], clear: 8, blade: 190, half: 17, handle: 92, handleHalf: 10, corner: 6, handleHeight: 10, thickness: 3, rivet: 2.6, rivets: [0.3, 0.7] });
// The board's thickness, and its margin around the log, slices, knife and shadows on every side.
const BOARD = Object.freeze({ thickness: 26, margin: 24, textPad: 14 });
// Slice labels are at most width wide, spread apart; labels stand gap above the solids; the bracket sits bracketGap above
// them; the log's label is at most logWidth wide, the bracket's bracketWidth and the supplied board title boardWidth; lineGap separates the lines of one label.
const LABEL = Object.freeze({ width: 96, spread: 16, gap: 18, bracketGap: 10, logWidth: 150, lineGap: 2, bracketWidth: 420, boardWidth: 560 });

// How far the casing darkens from the meat's color toward the theme's ink.
const CASING = 0.35;

const projectAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u * VIEW.u[0] + v * VIEW.v[0]), roundCoordinate(y + u * VIEW.u[1] + v * VIEW.v[1] - z)];

// Lying solids are extruded along the log's axis: their profile plane is [v, z] across it and their cap the cut end.
const lyingView = (project) => ([v, z, u]) => project([u, v, z]);

const section = (radius) => Array.from({ length: LOG.segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / LOG.segments;
  return [radius * Math.cos(angle), LOG.radius + radius * Math.sin(angle)];
});

// A run of the log from start, length long, lying on the board: its visible casing as one lit face and its cut end as the top.
function lyingFaces(project, start, length) {
  const faces = extrusionFaces(lyingView(project), [section(LOG.radius)], start, length);
  const [[outline]] = unionParts(faces.sides.map((side) => side.points));
  return { top: faces.top, sides: [{ facing: "left", points: outline.map((point) => point.map(roundCoordinate)) }] };
}

// A cut face's meat and fat specks as page offsets from the face's center, the same for every cut since the log's
// section never changes.
function cutFace() {
  const offset = ([v, z]) => [roundCoordinate(v * VIEW.v[0]), roundCoordinate(v * VIEW.v[1] - z)];
  const ring = (center, radius, count) => Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    return offset([center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)]);
  });
  const random = seededRandom(CUT.seed);
  const specks = Array.from({ length: CUT.specks }, () => {
    const reach = Math.sqrt(random()) * CUT.reach * LOG.radius, angle = random() * 2 * Math.PI;
    const radius = (CUT.speckMin + random() * (CUT.speckMax - CUT.speckMin)) * LOG.radius;
    return ring([reach * Math.cos(angle), reach * Math.sin(angle)], radius, CUT.speckSides);
  });
  return { meat: ring([0, 0], CUT.meat * LOG.radius, LOG.segments), specks };
}

// The knife's blade and handle outlines on the floor, with its tip at tip: the spine runs straight, the edge sweeps up to
// the tip, and the handle is a rounded bar behind the heel.
function knifeOutlines(tip) {
  const [du, dv] = KNIFE.dir.map((value) => value / Math.hypot(...KNIFE.dir)), across = [-dv, du];
  const at = (along, side) => [tip[0] + du * along + across[0] * side, tip[1] + dv * along + across[1] * side];
  const sweep = Array.from({ length: 7 }, (_, step) => {
    const t = step / 6, start = [KNIFE.blade * 0.35, KNIFE.half], control = [KNIFE.blade * 0.04, KNIFE.half], end = [0, -KNIFE.half];
    return at(...[0, 1].map((axis) => (1 - t) ** 2 * start[axis] + 2 * (1 - t) * t * control[axis] + t ** 2 * end[axis]));
  });
  const blade = [at(0, -KNIFE.half), at(KNIFE.blade, -KNIFE.half), at(KNIFE.blade, KNIFE.half), ...sweep.slice(0, -1)];
  const corner = (centerAlong, centerSide, from) => Array.from({ length: 4 }, (_, step) => {
    const angle = from + (step * Math.PI) / 6;
    return at(centerAlong + KNIFE.corner * Math.cos(angle), centerSide + KNIFE.corner * Math.sin(angle));
  });
  const start = KNIFE.blade, end = KNIFE.blade + KNIFE.handle, inner = KNIFE.handleHalf - KNIFE.corner;
  const handle = [
    ...corner(start + KNIFE.corner, -inner, Math.PI), ...corner(end - KNIFE.corner, -inner, -Math.PI / 2),
    ...corner(end - KNIFE.corner, inner, 0), ...corner(start + KNIFE.corner, inner, Math.PI / 2),
  ];
  const rivets = KNIFE.rivets.map((share) => at(start + share * KNIFE.handle, 0));
  return { blade, handle, rivets };
}

const facePoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();

const stackText = (blocks) => ({
  blocks, width: Math.ceil(Math.max(...blocks.map((block) => block.width))),
  height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1),
});

export function layoutSalamiSlices({ wholeLabel, total, remainingLabel, totalLabel, segments, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = segments.map((segment) => segment.value);
  const cut = sumAmounts(values), remaining = sumAmounts([total, -cut]);
  const format = amountFormatter([total, cut, remaining, ...values], { prefix, suffix }, localize.language);
  const shares = shareTexts([...values, remaining], localize.language), cutShare = shareTexts([cut, remaining], localize.language)[0];
  const scale = LOG.whole / total, logLength = remaining * scale, thicknesses = values.map((value) => value * scale);

  const sliceTexts = segments.map((segment, index) => stackText([
    wrapLines(segment.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(format(segment.value), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(shares[index], { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
  ]));
  const logText = stackText([
    wrapLines(remainingLabel, { style: style.title, maxWidth: LABEL.logWidth, wordCap: Infinity, measureText }),
    wrapLines(format(remaining), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.logWidth, wordCap: Infinity, measureText }),
    wrapLines(shares.at(-1), { style: TYPE_SCALE.small, maxWidth: LABEL.logWidth, wordCap: Infinity, measureText }),
  ]);
  const bracketText = wrapLines(`${totalLabel}: ${format(cut)} · ${cutShare}`, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.bracketWidth, wordCap: Infinity, measureText });
  const wholeText = wrapLines(localize("{0}: {1} at the start", [wholeLabel, format(total)]), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.boardWidth, measureText });
  const noteText = measureLines([localize("Log and slices to scale · equal gaps show order · shares of the whole, rounded")], { style: TYPE_SCALE.small, measureText });
  if (Math.max(wholeText.height, noteText.height) > BOARD.thickness) throw new TextFitError("The board's front edge holds one line of text");

  const pitch = Math.max(Math.max(...sliceTexts.map((text) => text.width)) + LABEL.spread, Math.max(...thicknesses) + SLICE.minGap);
  const centers = thicknesses.map((_, index) => logLength + SLICE.knifeGap + pitch / 2 + index * pitch);
  const slices = centers.map((center, index) => ({ start: center - thicknesses[index] / 2, length: thicknesses[index] }));
  const rowEnd = centers.at(-1) + pitch / 2;
  const knife = knifeOutlines([logLength + SLICE.knifeGap / 2, LOG.radius + KNIFE.clear]);

  const footprints = [[0, logLength], ...slices.map((slice) => [slice.start, slice.start + slice.length])].map(([from, to]) => [[from, -LOG.radius], [to, -LOG.radius], [to, LOG.radius], [from, LOG.radius]]);
  const project0 = projectAt(0, 0);
  const shadowReach = footprints.flatMap((footprint) => shadowFootprint(project0, footprint, 2 * LOG.radius));
  const floorPoints = [...shadowReach, ...knife.blade, ...knife.handle];
  const frontWidth = wholeText.width + noteText.width + BOARD.textPad * 3;
  const boardFrom = Math.min(...floorPoints.map(([u]) => u)) - BOARD.margin;
  const boardTo = Math.max(rowEnd, ...floorPoints.map(([u]) => u), boardFrom + frontWidth / VIEW.u[0]) + BOARD.margin;
  const boardBack = Math.min(...floorPoints.map(([, v]) => v)) - BOARD.margin, boardFront = Math.max(...floorPoints.map(([, v]) => v)) + BOARD.margin;

  const build = (project) => {
    const board = boxFaces(project, [boardFrom, boardBack, -BOARD.thickness], [boardTo - boardFrom, boardFront - boardBack, BOARD.thickness]);
    const shadows = footprints.flatMap((footprint) => [
      { kind: "cast", points: castShadow(project, footprint, 0, 2 * LOG.radius) },
      { kind: "contact", points: contactShadow(project, footprint, 0, 2) },
    ]);
    const log = lyingFaces(project, 0, logLength);
    const pieces = slices.map((slice) => lyingFaces(project, slice.start, slice.length));
    const faceCenters = [logLength, ...slices.map((slice) => slice.start + slice.length)].map((end) => project([end, 0, LOG.radius]));
    const blade = extrusionFaces(project, [knife.blade], 0, KNIFE.thickness);
    const handle = extrusionFaces(project, [knife.handle], 0, KNIFE.handleHeight);
    const rivets = knife.rivets.map(([u, v]) => Array.from({ length: 12 }, (_, index) => {
      const angle = (index * Math.PI) / 6;
      return project([u + KNIFE.rivet * Math.cos(angle), v + KNIFE.rivet * Math.sin(angle), KNIFE.handleHeight]);
    }));
    const solids = [log, ...pieces];
    const solidTop = Math.min(...solids.flatMap(facePoints).map(([, y]) => y));
    const labelTop = roundCoordinate(solidTop - LABEL.gap - Math.max(logText.height, ...sliceTexts.map((text) => text.height)));
    const sliceLabels = centers.map((center, index) => ({ index, text: sliceTexts[index], x: project([center, 0, LOG.radius])[0], y: labelTop }));
    const logLeft = Math.min(...facePoints(log).map(([x]) => x)), logRight = project([logLength, 0, LOG.radius])[0];
    const logLabel = { text: logText, x: roundCoordinate(Math.min(logLeft, logRight - logText.width)), y: labelTop };
    const spanFrom = Math.min(...sliceLabels.map((label) => label.x - label.text.width / 2)), spanTo = Math.max(...sliceLabels.map((label) => label.x + label.text.width / 2));
    const bracket = measureBracket({ label: bracketText }, { length: roundCoordinate(spanTo - spanFrom), shape: "square", side: "top" });
    const bracketPlace = { x: roundCoordinate(spanFrom), y: roundCoordinate(labelTop - LABEL.bracketGap) };
    const front = {
      transform: uprightFaceTransform(project, [boardFrom, boardFront, 0], [1, 0]),
      width: roundCoordinate((boardTo - boardFrom) * VIEW.u[0]),
    };
    const points = [
      ...facePoints(board), ...shadows.flatMap((shadow) => shadow.points), ...solids.flatMap(facePoints), ...facePoints(blade), ...facePoints(handle),
      [logLabel.x, labelTop], [logLabel.x + logText.width, labelTop],
      ...sliceLabels.flatMap((label) => [[label.x - label.text.width / 2, labelTop], [label.x + label.text.width / 2, labelTop]]),
      [spanFrom, bracketPlace.y - bracket.reach], [spanTo, bracketPlace.y - bracket.reach],
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { board, shadows, log, pieces, faceCenters, blade, handle, rivets, sliceLabels, logLabel, bracket, bracketPlace, front, bounds };
  };
  const draft = build(project0).bounds;
  const scene = build(projectAt(Math.ceil(padding - draft.minX), Math.ceil(padding - draft.minY)));
  return {
    ...scene, cutFace: cutFace(), wholeText, noteText, sliceCount: segments.length,
    width: evenCeil(scene.bounds.maxX + padding), height: evenCeil(scene.bounds.maxY + padding),
  };
}

function TextStack({ text, x, y, anchor, colors }) {
  let top = y;
  return <g>
    {text.blocks.map((block, index) => {
      const at = top;
      top += block.height + LABEL.lineGap;
      return <TextLines key={index} textLines={block} x={x} y={at} anchor={anchor} textColor={colors[index]} />;
    })}
  </g>;
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function SalamiSlicesBody({ layout, options }) {
  const theme = useTheme();
  const meat = STATUS_TONES.negative;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const specks = theme.colors.surface;
  const faceId = (tone) => scopedId("salami-cut", [tone, specks, layout.cutFace.meat.flat()]);
  const pad = BOARD.textPad, frontY = (BOARD.thickness - layout.wholeText.height) / 2;
  const frontLabel = <g transform={layout.front.transform}>
    <TextLines textLines={layout.wholeText} x={pad} y={roundCoordinate(frontY)} />
    <TextLines textLines={layout.noteText} x={layout.front.width - pad} y={roundCoordinate((BOARD.thickness - layout.noteText.height) / 2)} anchor="end" />
  </g>;
  return <g>
    <defs>
      <g id={faceId(meat)}>
        <polygon points={pointList(layout.cutFace.meat)} fill={meat} />
        {layout.cutFace.specks.map((speck, index) => <polygon key={index} points={pointList(speck)} fill={specks} fillOpacity={0.85} />)}
      </g>
    </defs>
    <StyleSolid faces={layout.board} color={theme.colors.edge} treatment={paint} labels={{ left: frontLabel }} />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {[layout.log, ...layout.pieces].map((faces, index) => <g key={index}>
      <StyleSolid faces={faces} color={mixHex(meat, theme.colors.strong, CASING)} treatment={paint} />
      <use href={`#${faceId(meat)}`} transform={`translate(${layout.faceCenters[index].join(" ")})`} />
    </g>)}
    <StyleSolid faces={layout.blade} color={theme.colors.line} treatment={paint} />
    <StyleSolid faces={layout.handle} color={mixHex(theme.colors.strong, theme.colors.surface, 0.25)} treatment={paint} />
    {layout.rivets.map((rivet, index) => <polygon key={index} points={pointList(rivet)} fill={theme.colors.line} />)}
    <TextStack text={layout.logLabel.text} x={layout.logLabel.x} y={layout.logLabel.y} anchor="start" colors={[theme.colors.strong, accentShade(meat, theme), theme.colors.muted]} />
    {layout.sliceLabels.map((label) => <TextStack key={label.index} text={label.text} x={label.x} y={label.y} anchor="middle" colors={[theme.colors.strong, accentShade(meat, theme), theme.colors.muted]} />)}
    <Bracket bracket={layout.bracket} x={layout.bracketPlace.x} y={layout.bracketPlace.y} textColor={theme.colors.strong} />
  </g>;
}
