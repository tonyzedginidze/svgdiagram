import React from "react";
import {
  Pill, SOLID_FACE_RADIUS, SolidShadow, StableIcon, StyleShape, StyleSolid, TextFitError, TextLines, contactShadow, cylinderFaces, evenCeil, isometricProjection,
  itemColors, measurePill, prismFaces, rampColors, ringSectorFaces, accentShade, roundCoordinate, styleGeometry, styleText, useTheme, visibleParts, wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// The board seen from the front and above at a fixed tilt: one floor unit is one page pixel across, and a floor length
// running away from the viewer shows TILT of its length, so rows recede up the page and every tile shows its top and
// front.
const TILT = 0.62;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The track: the curved tiles in each U-turn, tile height, the extra height of a flagged tile, the seam cut between
// neighbouring tiles, the tile pitch along the centerline the search starts from and may not pass (widened in step units
// until every label fits), and how much wider than a two-line label the band is, so a label also fits upright on a curved
// tile, whose band runs aslant on the page.
const TRACK = Object.freeze({ turnTiles: 3, height: 18, raised: 10, seam: 8, minPitch: 104, maxPitch: 374, step: 6, curveRoom: 1.66 });
// Tile labels: the clear room around a label inside the visible top face, the narrowest wrap tried, the wrap step, the
// most title lines a tile holds, and the flag glyph beside a flagged tile's number.
const LABEL = Object.freeze({ pad: 7, minWidth: 60, widthStep: 8, maxLines: 2, flagSize: 11, flagGap: 3 });
// Where a label may sit: on a straight tile, moved off its middle in page steps up to reach to clear the token; on a
// curved tile, at shares of its sweep and offsets across its band, nearest the middle first.
const SHIFT = Object.freeze({ step: 6, reach: 48, sweep: [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9], band: [0, -0.05, 0.05, -0.1, 0.1, -0.15, 0.15, -0.2, 0.2] });
// The board plate under the track: its thickness, the margin it keeps round every piece, and how far the key is inset
// from its left edge.
const PLATE = Object.freeze({ height: 10, margin: 26, keyInset: 24 });
// The start and finish pads: their height, least radius, the room kept round the finish label, its wrap width, the
// finish icon and the gap under it, and the start icon.
const PAD = Object.freeze({ height: 30, minRadius: 54, pad: 8, labelWidth: 112, icon: 18, iconGap: 4, startIcon: 28 });
// The "you are here" token: a base disc, a tapering body and a round head standing on its tile, the room kept clear
// round it, and the gap between its head and its pill.
const TOKEN = Object.freeze({ baseRadius: 9, baseHeight: 4, bodyRadius: 6, neckRadius: 3, bodyHeight: 15, headRadius: 7, clearance: 4, pillGap: 4, along: 0.8 });
// The flag key under the board.
const KEY = Object.freeze({ gap: 12 });
// Tile color ramp in one accent: the first tile mixed this far toward the card surface, deepening along the path.
const RAMP = Object.freeze({ faintest: 0.5 });
const CONTACT_SPREAD = 2.5;
const ARC_STEP = 7.5;
const CIRCLE_SAMPLES = 48;

const toUV = ([a, d]) => [(a + d) / Math.SQRT2, (d - a) / Math.SQRT2];
const radians = (angle) => (angle * Math.PI) / 180;
// Floor angles run clockwise from the back of the board (the page's top): 90 is the right, 180 the front.
const floorPoint = ([a, d], radius, angle) => [a + radius * Math.sin(radians(angle)), d - radius * Math.cos(radians(angle))];
const circle = (center, radius) => Array.from({ length: CIRCLE_SAMPLES }, (_, index) => floorPoint(center, radius, (index * 360) / CIRCLE_SAMPLES));

function arcAngles(from, to) {
  const angles = [from];
  for (let index = Math.floor(from / ARC_STEP) + 1; index * ARC_STEP < to; index += 1) angles.push(index * ARC_STEP);
  return [...angles, to];
}

function sectorOutline(center, inner, outer, start, end) {
  const angles = arcAngles(start, end);
  return [...angles.map((angle) => floorPoint(center, outer, angle)), ...[...angles].reverse().map((angle) => floorPoint(center, inner, angle))];
}

// Rows from the step count: two rows up to nine steps, three beyond; each U-turn holds TRACK.turnTiles curved tiles; the
// middle row runs the full width, the first ends at the first turn and the last starts at the last turn.
function rowCounts(count) {
  const rows = count >= 10 ? 3 : 2, straight = count - TRACK.turnTiles * (rows - 1);
  if (rows === 2) return [Math.ceil(straight / 2), Math.floor(straight / 2)];
  const middle = Math.ceil(straight / 3), ends = straight - middle;
  return [Math.ceil(ends / 2), middle, Math.floor(ends / 2)];
}

// Every tile's floor geometry along the path for a pitch: straight tiles in rows, two ring sectors concentric with each
// U-turn, both cut by the same seam at the centerline.
function trackTiles(counts, pitch, width) {
  const turnTiles = TRACK.turnTiles, turnRadius = (turnTiles * pitch) / Math.PI, inner = turnRadius - width / 2, outer = turnRadius + width / 2;
  const full = Math.max(...counts) * pitch, rowGap = 2 * turnRadius, seam = TRACK.seam / 2, angularSeam = (seam / turnRadius) * (180 / Math.PI);
  const last = counts.length - 1, tiles = [];
  counts.forEach((count, row) => {
    const d = row * rowGap, direction = row % 2 ? -1 : 1;
    const [low, high] = row === 0 || (row === last && direction < 0) ? [full - count * pitch, full] : row === last ? [0, count * pitch] : [0, full];
    for (let index = 0; index < count; index += 1) {
      const entry = direction > 0 ? low + index * pitch : high - index * pitch, exit = entry + direction * pitch;
      const left = Math.min(entry, exit) + seam, right = Math.max(entry, exit) - seam;
      tiles.push({ kind: "straight", outline: [[left, d - width / 2], [right, d - width / 2], [right, d + width / 2], [left, d + width / 2]], anchor: [(left + right) / 2, d], along: (t) => [entry + direction * pitch * t, d], front: d + width / 2 });
    }
    if (row < last) {
      const center = [direction > 0 ? full : 0, d + turnRadius];
      const sweep = 180 / turnTiles;
      const sweeps = Array.from({ length: turnTiles }, (_, index) => (direction > 0 ? [index * sweep, (index + 1) * sweep] : [360 - (index + 1) * sweep, 360 - index * sweep]));
      for (const [from, to] of sweeps) {
        const start = from + angularSeam, end = to - angularSeam, outline = sectorOutline(center, inner, outer, start, end);
        const [entryAngle, exitAngle] = direction > 0 ? [from, to] : [to, from];
        tiles.push({
          kind: "sector", center, start, end, outline, anchor: floorPoint(center, turnRadius, (from + to) / 2),
          along: (t) => floorPoint(center, turnRadius, entryAngle + (exitAngle - entryAngle) * t), front: Math.max(...outline.map(([, y]) => y)),
        });
      }
    }
  });
  const rows = counts.map((count, row) => ({ d: row * rowGap, direction: row % 2 ? -1 : 1 }));
  const startLow = full - counts[0] * pitch;
  const end = rows[last], finishEdge = end.direction > 0 ? counts[last] * pitch : full - counts[last] * pitch;
  return { tiles, turnRadius, inner, outer, start: { edge: startLow, d: 0 }, finish: { edge: finishEdge, d: end.d, side: end.direction } };
}

const boxCorners = (box) => [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
const insideFace = (box, face) => visibleParts(boxCorners(box), [face]).length === 0;
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function measureTileLabel(title, flagged, style, maxWidth, measureText) {
  const lead = flagged ? LABEL.flagSize + LABEL.flagGap : 0;
  const lines = wrapLines(title, { style, maxWidth: maxWidth - lead, wordCap: Infinity, measureText });
  return { lines, lead, width: lead + lines.width, height: lines.height };
}

// The widest wrap of a tile's label that fits inside its visible top face at one of its candidate centers, clear of the
// token, or null.
function placeTileLabel({ title, flagged }, { face, centers, obstacles, maxWidth, style, measureText }) {
  for (let width = maxWidth; width >= LABEL.minWidth; width -= LABEL.widthStep) {
    if (wordFitWidth(title, style, { maxWidth: width, wordCap: Infinity, measureText }) > width) break;
    const label = measureTileLabel(title, flagged, style, width, measureText);
    if (label.lines.lines.length > LABEL.maxLines) continue;
    for (const [x, y] of centers) {
      const box = { left: x - label.width / 2 - LABEL.pad, right: x + label.width / 2 + LABEL.pad, top: y - label.height / 2 - LABEL.pad, bottom: y + label.height / 2 + LABEL.pad };
      if (insideFace(box, face) && !obstacles.some((obstacle) => overlaps(box, obstacle))) return { ...label, x: roundCoordinate(x), y: roundCoordinate(y - label.height / 2), box };
    }
    if (label.width < width - LABEL.widthStep) width = label.width + LABEL.widthStep;
  }
  return null;
}

function tokenParts(project, [a, d], z) {
  const uv = toUV([a, d]);
  const base = cylinderFaces(project, [...uv, z], TOKEN.baseRadius, TOKEN.baseHeight);
  const body = cylinderFaces(project, [...uv, z + TOKEN.baseHeight], TOKEN.bodyRadius, TOKEN.bodyHeight, TOKEN.neckRadius);
  const [x, y] = project([...uv, z + TOKEN.baseHeight + TOKEN.bodyHeight + TOKEN.headRadius - 2]);
  const head = Array.from({ length: CIRCLE_SAMPLES }, (_, index) => {
    const angle = (index * 2 * Math.PI) / CIRCLE_SAMPLES;
    return [roundCoordinate(x + TOKEN.headRadius * Math.cos(angle)), roundCoordinate(y + TOKEN.headRadius * Math.sin(angle))];
  });
  const shadow = circle([a, d], TOKEN.baseRadius + 1.5).map((point) => project([...toUV(point), z]));
  const points = [...base.top, ...base.sides.flatMap((side) => side.points), ...head];
  const box = {
    left: Math.min(...points.map(([px]) => px)) - TOKEN.clearance, right: Math.max(...points.map(([px]) => px)) + TOKEN.clearance,
    top: Math.min(...points.map(([, py]) => py)) - TOKEN.clearance, bottom: Math.max(...points.map(([, py]) => py)) + TOKEN.clearance,
  };
  return { base, body, head, shadow, box, headTop: y - TOKEN.headRadius, x };
}

export function layoutBoardGameTrack({ steps, goal, flagLabel, focusLabel, currentLabel }, measureText, options) {
  const geometry = styleGeometry(options), style = styleText(options).title;
  const labelHeight = LABEL.pad * 2 + LABEL.maxLines * style.lineSpacing;
  const widestWord = Math.max(...steps.map(({ title }) => wordFitWidth(title, style, { maxWidth: LABEL.minWidth, wordCap: Infinity, measureText })));
  const width = evenCeil(Math.max(labelHeight / TILT, widestWord + LABEL.pad * 2) * TRACK.curveRoom);
  const counts = rowCounts(steps.length);
  const project = isometricProjection({ x: 0, y: 0, ...UNIT });
  const at = (point, z) => project([...toUV(point), z]);
  const heightOf = (step) => TRACK.height + (step.flagged ? TRACK.raised : 0);
  const top = PLATE.height;

  const goalLines = wrapLines(goal, { style, maxWidth: PAD.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
  const goalHeight = PAD.icon + PAD.iconGap + goalLines.height;
  const padRadius = Math.max(PAD.minRadius, Math.hypot(Math.max(goalLines.width, PAD.icon) / 2 + PAD.pad, (goalHeight / 2 + PAD.pad) / TILT));
  const pill = currentLabel !== undefined ? measurePill(currentLabel, { size: "sm", measureText }) : null;
  const focusIndex = focusLabel !== undefined ? steps.findIndex((step) => step.title === focusLabel) : -1;

  const attempt = (pitch) => {
    const track = trackTiles(counts, pitch, width);
    const tiles = track.tiles.map((tile, index) => {
      const height = heightOf(steps[index]);
      const faces = tile.kind === "straight"
        ? prismFaces(project, tile.outline.map(toUV), top, height)
        : ringSectorFaces(project, [...toUV(tile.center), top], track.inner, track.outer, tile.start, tile.end, height);
      return { ...tile, index, height, faces };
    });
    const token = focusIndex >= 0 ? tokenParts(project, tiles[focusIndex].along(TOKEN.along), top + tiles[focusIndex].height) : null;
    const tokenPill = token && { x: roundCoordinate(token.x - pill.width / 2), y: roundCoordinate(token.headTop - TOKEN.pillGap - pill.height) };
    const pillBox = tokenPill && { left: tokenPill.x, right: tokenPill.x + pill.width, top: tokenPill.y, bottom: tokenPill.y + pill.height };
    const labels = [];
    for (const tile of tiles) {
      const z = top + tile.height, [x, y] = at(tile.anchor, z);
      const centers = tile.kind === "straight"
        ? [0, ...Array.from({ length: Math.floor(Math.max(SHIFT.reach, pitch / 4) / SHIFT.step) }, (_, step) => [-(step + 1) * SHIFT.step, (step + 1) * SHIFT.step]).flat()].map((shift) => [x + shift, y])
        : SHIFT.sweep.flatMap((share) => SHIFT.band.map((offset) => at(floorPoint(tile.center, track.turnRadius + offset * width, tile.start + share * (tile.end - tile.start)), z)));
      const obstacles = [...(token && tile.index === focusIndex ? [token.box] : []), ...(pillBox ? [pillBox] : [])];
      const label = placeTileLabel(
        { number: String(tile.index + 1).padStart(2, "0"), title: steps[tile.index].title, flagged: steps[tile.index].flagged === true },
        { face: tile.faces.top, centers, obstacles, maxWidth: pitch - TRACK.seam - LABEL.pad * 2, style, measureText },
      );
      if (!label) return null;
      labels.push(label);
    }
    return { track, tiles, labels, token, tokenPill };
  };

  const clearTurn = Math.ceil((width / 2 + TRACK.seam) * Math.PI / TRACK.turnTiles);
  let pitch = Math.max(TRACK.minPitch, clearTurn), placed = attempt(pitch);
  while (!placed) {
    pitch += TRACK.step;
    if (pitch > TRACK.maxPitch) throw new TextFitError("Every step title must fit on its tile of the board; shorten the longest step titles");
    placed = attempt(pitch);
  }
  const { track, tiles, labels, token, tokenPill } = placed;

  const pads = [
    { kind: "start", center: [track.start.edge - TRACK.seam / 2 - padRadius, track.start.d] },
    { kind: "finish", center: [track.finish.side > 0 ? track.finish.edge + TRACK.seam / 2 + padRadius : track.finish.edge - TRACK.seam / 2 - padRadius, track.finish.d] },
  ].map((pad) => {
    const faces = cylinderFaces(project, [...toUV(pad.center), top], padRadius, PAD.height);
    const [x, y] = at(pad.center, top + PAD.height);
    return { ...pad, faces, x, y, front: pad.center[1] + padRadius, outline: circle(pad.center, padRadius) };
  });

  const footprint = [...tiles.flatMap((tile) => tile.outline), ...pads.flatMap((pad) => pad.outline)];
  const [left, back] = [0, 1].map((axis) => Math.min(...footprint.map((point) => point[axis])) - PLATE.margin);
  const [right, front] = [0, 1].map((axis) => Math.max(...footprint.map((point) => point[axis])) + PLATE.margin);
  const plateOutline = [[left, back], [right, back], [right, front], [left, front]].map(toUV);
  const plate = prismFaces(project, plateOutline, 0, PLATE.height);

  const grow = (tile) => (tile.kind === "straight"
    ? [[tile.outline[0][0] - CONTACT_SPREAD, tile.outline[0][1] - CONTACT_SPREAD], [tile.outline[1][0] + CONTACT_SPREAD, tile.outline[1][1] - CONTACT_SPREAD], [tile.outline[2][0] + CONTACT_SPREAD, tile.outline[2][1] + CONTACT_SPREAD], [tile.outline[3][0] - CONTACT_SPREAD, tile.outline[3][1] + CONTACT_SPREAD]]
    : sectorOutline(tile.center, track.inner - CONTACT_SPREAD, track.outer + CONTACT_SPREAD, tile.start - (CONTACT_SPREAD / track.outer) * (180 / Math.PI), tile.end + (CONTACT_SPREAD / track.outer) * (180 / Math.PI)));
  const contacts = [
    ...tiles.map((tile) => grow(tile).map((point) => at(point, top))),
    ...pads.map((pad) => circle(pad.center, padRadius + CONTACT_SPREAD).map((point) => at(point, top))),
  ];

  const solids = [...tiles.map((tile) => ({ kind: "tile", front: tile.front, tile })), ...pads.map((pad) => ({ kind: "pad", front: pad.front, pad }))]
    .sort((a, b) => a.front - b.front);

  const plateBottom = Math.max(...plate.sides.flatMap((side) => side.points.map(([, y]) => y)), ...plate.top.map(([, y]) => y));
  const plateLeft = Math.min(...plate.top.map(([x]) => x));
  const flagged = steps.some((step) => step.flagged === true);
  const key = flagged ? { pill: measurePill(flagLabel, { size: "sm", icon: "tabler:flag-filled", measureText }), x: roundCoordinate(plateLeft + PLATE.keyInset), y: roundCoordinate(plateBottom + KEY.gap) } : null;

  const ink = [
    ...plate.top, ...plate.sides.flatMap((side) => side.points),
    ...tiles.flatMap((tile) => [...tile.faces.top, ...tile.faces.sides.flatMap((side) => side.points)]),
    ...pads.flatMap((pad) => [...pad.faces.top, ...pad.faces.sides.flatMap((side) => side.points)]),
    ...(token ? [[token.box.left, token.box.top], [token.box.right, token.box.bottom], [tokenPill.x, tokenPill.y], [tokenPill.x + pill.width, tokenPill.y + pill.height]] : []),
    ...(key ? [[key.x, key.y], [key.x + key.pill.width, key.y + key.pill.height]] : []),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  const pad = geometry.padding, dx = roundCoordinate(pad - minX), dy = roundCoordinate(pad - minY);
  const shift = (points) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
  const shiftFaces = (faces) => ({ top: shift(faces.top), sides: faces.sides.map((side) => ({ ...side, points: shift(side.points) })) });

  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    plate: { faces: shiftFaces(plate), contact: shift(contactShadow(project, plateOutline, 0, CONTACT_SPREAD)) },
    contacts: contacts.map(shift),
    solids: solids.map((solid) => (solid.kind === "tile"
      ? { kind: "tile", index: solid.tile.index, flagged: steps[solid.tile.index].flagged === true, faces: shiftFaces(solid.tile.faces), label: { ...labels[solid.tile.index], x: labels[solid.tile.index].x + dx, y: labels[solid.tile.index].y + dy } }
      : { kind: "pad", pad: solid.pad.kind, faces: shiftFaces(solid.pad.faces), x: roundCoordinate(solid.pad.x + dx), y: roundCoordinate(solid.pad.y + dy) })),
    goal: { lines: goalLines, height: goalHeight },
    token: token && {
      base: shiftFaces(token.base), body: shiftFaces(token.body), head: shift(token.head), shadow: shift(token.shadow),
      pill, x: tokenPill.x + dx, y: tokenPill.y + dy,
    },
    key: key && { ...key, x: key.x + dx, y: key.y + dy },
    count: steps.length,
  };
}

function TileLabel({ label }) {
  const { colors } = useTheme();
  const left = label.x - label.width / 2;
  return <g>
    {label.lead > 0 && <StableIcon icon="tabler:flag-filled" x={roundCoordinate(left)} y={roundCoordinate(label.y + (label.lines.style.lineSpacing - LABEL.flagSize) / 2)} size={LABEL.flagSize} color={colors.strong} />}
    <TextLines textLines={label.lines} x={roundCoordinate(left + label.lead + label.lines.width / 2)} y={label.y} anchor="middle" textColor={colors.strong} />
  </g>;
}

function PadLabel({ pad, goal }) {
  const { colors } = useTheme();
  if (pad.pad === "start") return <StableIcon icon="tabler:player-play-filled" x={roundCoordinate(pad.x - PAD.startIcon / 2)} y={roundCoordinate(pad.y - PAD.startIcon / 2)} size={PAD.startIcon} color={colors.strong} />;
  const topY = roundCoordinate(pad.y - goal.height / 2);
  return <g>
    <StableIcon icon="tabler:trophy-filled" x={roundCoordinate(pad.x - PAD.icon / 2)} y={topY} size={PAD.icon} color={colors.strong} />
    <TextLines textLines={goal.lines} x={pad.x} y={topY + PAD.icon + PAD.iconGap} anchor="middle" textColor={colors.strong} />
  </g>;
}

export function BoardGameTrackBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const bases = options.colors === "palette"
    ? itemColors(layout.count, { accent, colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const padColor = accentShade(accent, theme);
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <SolidShadow kind="contact" points={layout.plate.contact} />
    <StyleSolid faces={layout.plate.faces} color={colors.edge} treatment={paint} />
    {layout.contacts.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
    {layout.solids.map((solid) => (solid.kind === "tile"
      ? <StyleSolid key={`tile-${solid.index}`} faces={solid.faces} color={bases[solid.index]} treatment={paint} labels={{ top: <TileLabel label={solid.label} /> }} />
      : <StyleSolid key={solid.pad} faces={solid.faces} color={padColor} treatment={paint} labels={{ top: <PadLabel pad={solid} goal={layout.goal} /> }} />))}
    {layout.token && <g>
      <SolidShadow kind="contact" points={layout.token.shadow} />
      <StyleSolid faces={layout.token.base} color={colors.strong} treatment={paint} />
      <StyleSolid faces={layout.token.body} color={colors.strong} treatment={paint} />
      <StyleShape points={layout.token.head} color={colors.strong} treatment={paint} radius={SOLID_FACE_RADIUS} light="round" />
      <Pill pill={layout.token.pill} x={layout.token.x} y={layout.token.y} variant="solid" color={colors.strong} />
    </g>}
    {layout.key && <Pill pill={layout.key.pill} x={layout.key.x} y={layout.key.y} variant="tint" color={accent} />}
  </g>;
}
