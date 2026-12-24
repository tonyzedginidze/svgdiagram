import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, amountFormatter, boxFaces, contactShadow, cylinderFaces, evenCeil, floorCirclePoint,
  isometricProjection, prismFaces, ringSectorFaces, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per floor unit across and down the floor and per unit of height: a high three-quarter view, so the floor of
// every compartment shows below the canopy.
const VIEW = Object.freeze({ unitX: 0.75, unitY: 0.42, unitZ: 0.95 });
// Glass walls stand radius from the center, height tall and glass thick on a curb curb tall, framed at each end by a
// mullion; each wall spans its floor angles (clockwise from the back), leaving the entrances open at the front and back.
const DRUM = Object.freeze({ radius: 150, height: 210, glass: 4, curb: 8, mullion: 3, walls: [[30, 150], [210, 330]] });
// The canopy disc on the walls, the round plinth the door stands on (with its contact shadow) and the central post.
const CANOPY = Object.freeze({ radius: 162, thickness: 18 });
const PLINTH = Object.freeze({ radius: 184, height: 10, contact: 3 });
const POST = Object.freeze({ radius: 10 });
// Four wings run from the post to inset short of the wall, glass thick, framed by an outer stile stile long and a bottom
// rail rail wide and tall; the first compartment starts at the back-left wing and the door turns clockwise.
const WING = Object.freeze({ count: 4, first: 270, inset: 6, glass: 3, stile: 6, rail: 6 });
// Tokens stand on one page lattice whose cells are a token's page extent plus gap, so no two tokens overlap on the page.
// A compartment's inflow fills the half beside its first wing and its outflow the half beside its second, each from the
// outer floor inward; a token's footprint keeps wingClear from the wing, splitClear from the compartment's bisector,
// postClear from the center and stays within reach, and its page extent stays above the front curb. Inflow tokens are
// cylinders of radius, outflow tokens cubes of edge cube, both height tall.
const TOKEN = Object.freeze({ gap: 2, wingClear: 5, splitClear: 2, postClear: 14, reach: 146, radius: 5, cube: 7, height: 9 });
// Rotation arrows lie on the plinth around radius, band wide, spanning span degrees of which the head takes head, at
// headWidth wide; arcs are sampled every step degrees.
const ARROW = Object.freeze({ radius: 169, band: 5, span: 40, head: 9, headWidth: 13, step: 3 });
// Period labels stand gap px beyond the door, wrapped at text (wordCap for one long word); the net sits netGap after the
// period, the counts row rowGap below, each swatch swatchGap before its count and countGap after the previous count.
// Leaders stop leaderGap short of the label and start in a dot; labels on one side keep spread apart.
const LABEL = Object.freeze({ gap: 34, text: 140, wordCap: 200, netGap: 10, rowGap: 4, swatchGap: 5, countGap: 14, leaderGap: 8, spread: 18, dot: 3 });
// The canopy's caption wraps at text and keeps inset px inside the canopy's top, its lines gap px apart.
const HUB = Object.freeze({ text: 220, inset: 16, gap: 2 });
// The key sits gap px below the door, each swatch swatchGap before its text and entries itemGap apart.
const KEY = Object.freeze({ gap: 18, swatchGap: 6, itemGap: 18 });
// Glass is the theme's faint ink at these opacities: walls and panels, their thin tops, and their edges.
const GLASS = Object.freeze({ side: 0.1, top: 0.4, edge: 0.55, stroke: 0.8 });

const projectionAt = (x, y) => isometricProjection({ x, y, ...VIEW });
const direction = (angle) => floorCirclePoint([0, 0], 1, angle);
const depthOf = ([u, v]) => u + v;
const circle = (radius) => Array.from({ length: 48 }, (_, index) => floorCirclePoint([0, 0], radius, index * 7.5));

function extentOf(points) {
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
}
const facePoints = (faces) => [faces.top, ...(faces.sides ?? [faces.left, faces.right]).map((side) => side.points ?? side)].flat();

// The token prototypes at the projection's origin, instanced at each token's projected corner.
function tokenFaces() {
  const project = projectionAt(0, 0);
  return {
    in: cylinderFaces(project, [TOKEN.radius, TOKEN.radius, 0], TOKEN.radius, TOKEN.height),
    out: boxFaces(project, [0, 0, 0], [TOKEN.cube, TOKEN.cube, TOKEN.height]),
  };
}

// The page cell every token fits in, and how far below its floor center a token reaches on the page.
function tokenCell(swatchBoxes) {
  const below = Math.max(...Object.entries(swatchBoxes).map(([kind, box]) => box.maxY - (kind === "in" ? TOKEN.radius * 2 : TOKEN.cube) * VIEW.unitY));
  const width = Math.max(swatchBoxes.in.width, swatchBoxes.out.width);
  return { width, below, pitchX: Math.ceil(width + TOKEN.gap), pitchY: Math.ceil(Math.max(swatchBoxes.in.height, swatchBoxes.out.height) + TOKEN.gap) };
}

// Whether a token at page offset [x, y] from the floor's center shows wholly above the curb's inner top edge.
function clearsCurb([x, y], cell) {
  const radius = (DRUM.radius - 2) * Math.SQRT2, reach = Math.abs(x) + cell.width / 2;
  const edge = radius * VIEW.unitY * Math.sqrt(Math.max(0, 1 - (reach / (radius * VIEW.unitX)) ** 2)) - DRUM.curb * VIEW.unitZ;
  return y + cell.below <= edge;
}

// Every lattice slot of the compartment half beside the wing along, the other wing along away, outermost first.
function groupSlots(along, away, cell) {
  const footprint = Math.max(TOKEN.radius, TOKEN.cube / Math.SQRT2);
  const columns = Math.ceil((TOKEN.reach * Math.SQRT2 * VIEW.unitX) / cell.pitchX), rows = Math.ceil((TOKEN.reach * Math.SQRT2 * VIEW.unitY) / cell.pitchY);
  const slots = [];
  for (let column = -columns; column < columns; column += 1) {
    for (let row = -rows; row < rows; row += 1) {
      const page = [(column + 0.5) * cell.pitchX, (row + 0.5) * cell.pitchY];
      const at = [(page[0] / VIEW.unitX + page[1] / VIEW.unitY) / 2, (page[1] / VIEW.unitY - page[0] / VIEW.unitX) / 2];
      const p = at[0] * along[0] + at[1] * along[1], q = at[0] * away[0] + at[1] * away[1], reach = Math.hypot(p, q);
      if (q - footprint >= TOKEN.wingClear && (p - q) / Math.SQRT2 - footprint >= TOKEN.splitClear && reach - footprint >= TOKEN.postClear
        && reach + footprint <= TOKEN.reach && clearsCurb(page, cell)) slots.push({ at, reach });
    }
  }
  return slots.sort((a, b) => b.reach - a.reach).map((slot) => slot.at);
}

// A wing's floor rectangle along direction from radius from to to, half wide each side.
function wingRect(along, from, to, half) {
  const across = [-along[1], along[0]];
  const at = (reach, side) => [along[0] * reach + across[0] * side, along[1] * reach + across[1] * side];
  return [at(from, half), at(to, half), at(to, -half), at(from, -half)];
}

// A flat floor arrow turning clockwise around the center from start degrees through span, its head at the end.
function floorArrow(project, start) {
  const end = start + ARROW.span, neck = end - ARROW.head, half = ARROW.band / 2;
  const angles = [];
  for (let angle = start; angle < neck; angle += ARROW.step) angles.push(angle);
  angles.push(neck);
  const at = (radius, angle) => project([...floorCirclePoint([0, 0], radius, angle), 0]);
  return [
    ...angles.map((angle) => at(ARROW.radius + half, angle)), at(ARROW.radius + ARROW.headWidth / 2, neck), at(ARROW.radius, end),
    at(ARROW.radius - ARROW.headWidth / 2, neck), ...[...angles].reverse().map((angle) => at(ARROW.radius - half, angle)),
  ];
}

// The door's parts under one projection, grouped in the order they paint back to front.
function buildDoor(project, compartments) {
  const height = DRUM.height, reach = DRUM.radius - WING.inset;
  const wallParts = DRUM.walls.flatMap(([start, end]) => {
    const split = start < 180 ? 90 : 270;
    return [[start, split], [split, end]].map(([from, to]) => ({
      back: Math.cos(((from + to) / 2) * (Math.PI / 180)) > 0,
      curb: ringSectorFaces(project, [0, 0, 0], DRUM.radius - 2, DRUM.radius + DRUM.glass + 2, from, to, DRUM.curb),
      glass: ringSectorFaces(project, [0, 0, DRUM.curb], DRUM.radius, DRUM.radius + DRUM.glass, from, to, height - DRUM.curb),
    }));
  });
  const mullions = DRUM.walls.flat().map((angle) => ({
    back: Math.cos(angle * (Math.PI / 180)) > 0,
    faces: cylinderFaces(project, [...floorCirclePoint([0, 0], DRUM.radius + DRUM.glass / 2, angle), 0], DRUM.mullion, height),
  }));
  const wings = Array.from({ length: WING.count }, (_, index) => {
    const angle = (WING.first + index * (360 / WING.count)) % 360, along = direction(angle);
    return {
      depth: Math.round(depthOf(along) * 1e6) / 1e6,
      rail: prismFaces(project, wingRect(along, POST.radius, reach - WING.stile, WING.rail / 2), 0, WING.rail),
      glass: prismFaces(project, wingRect(along, POST.radius, reach - WING.stile, WING.glass / 2), WING.rail, height - WING.rail),
      stile: prismFaces(project, wingRect(along, reach - WING.stile, reach, WING.rail / 2), 0, height),
    };
  });
  const tokens = compartments.flatMap((compartment) => compartment.tokens).map((token) => {
    const size = token.kind === "in" ? TOKEN.radius * 2 : TOKEN.cube;
    return { ...token, origin: project([token.at[0] - size / 2, token.at[1] - size / 2, 0]) };
  }).sort((a, b) => depthOf(a.at) - depthOf(b.at));
  const plinth = cylinderFaces(project, [0, 0, -PLINTH.height], PLINTH.radius, PLINTH.height);
  const canopy = cylinderFaces(project, [0, 0, height], CANOPY.radius, CANOPY.thickness);
  return {
    contact: contactShadow(project, circle(PLINTH.radius), -PLINTH.height, PLINTH.contact),
    plinth, canopy, wallParts, mullions, tokens,
    arrows: compartments.map((compartment) => floorArrow(project, compartment.middle - ARROW.span / 2)),
    wings: { back: wings.filter((wing) => wing.depth < 0), middle: wings.filter((wing) => wing.depth === 0), front: wings.filter((wing) => wing.depth > 0) },
    post: cylinderFaces(project, [0, 0, 0], POST.radius, height),
    anchors: compartments.map((compartment) => project([...floorCirclePoint([0, 0], DRUM.radius + DRUM.glass / 2, compartment.middle), DRUM.curb])),
    hub: project([0, 0, height + CANOPY.thickness]),
    extent: extentOf([...facePoints(plinth), ...facePoints(canopy)]),
  };
}

// Each period's compartment: its floor angles and its tokens, inflow beside the compartment's first wing and outflow
// beside its second, one token per markValue.
function buildCompartments(periods, markValue, cell) {
  const span = 360 / WING.count;
  return periods.map((period, index) => {
    const start = WING.first + index * span, first = direction(start), second = direction(start + span);
    const place = (count, kind, slots) => {
      const tokens = count / markValue;
      if (tokens > slots.length) throw new Error(`A compartment holds ${slots.length} tokens per group, not ${tokens}`);
      return slots.slice(0, tokens).map((at) => ({ kind, at }));
    };
    return { middle: (start + span / 2) % 360, tokens: [...place(period.inCount, "in", groupSlots(first, second, cell)), ...place(period.outCount, "out", groupSlots(second, first, cell))] };
  });
}

export function layoutRevolvingDoor(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { periods, markValue, unit, inLabel, outLabel, totalLabel } = parameters;
  const nets = periods.map((period) => period.inCount - period.outCount);
  const total = nets.reduce((sum, net) => sum + net, 0);
  const format = amountFormatter([markValue, ...periods.flatMap((period) => [period.inCount, period.outCount]), ...nets, total], undefined, localize.language);
  const signed = (value) => (value > 0 ? `+${format(value)}` : format(value));
  const swatches = tokenFaces();
  const swatchBoxes = Object.fromEntries(Object.entries(swatches).map(([kind, faces]) => {
    const extent = extentOf(facePoints(faces));
    return [kind, { ...extent, width: extent.maxX - extent.minX, height: extent.maxY - extent.minY }];
  }));
  const countRow = Math.max(TYPE_SCALE.small.lineSpacing, swatchBoxes.in.height, swatchBoxes.out.height);

  const blocks = periods.map((period, index) => {
    const title = wrapLines(period.label, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const net = wrapLines(signed(nets[index]), { style: style.title, maxWidth: LABEL.wordCap, measureText });
    const counts = [period.inCount, period.outCount].map((count) => wrapLines(format(count), { style: TYPE_SCALE.small, maxWidth: LABEL.wordCap, measureText }));
    const headWidth = Math.ceil(title.width + LABEL.netGap + net.width), headHeight = Math.max(title.height, net.height);
    const countWidth = Math.ceil(swatchBoxes.in.width + LABEL.swatchGap + counts[0].width + LABEL.countGap + swatchBoxes.out.width + LABEL.swatchGap + counts[1].width);
    return { title, net, counts, headWidth, headHeight, countWidth, width: Math.max(headWidth, countWidth), height: headHeight + LABEL.rowGap + countRow };
  });

  const compartments = buildCompartments(periods, markValue, tokenCell(swatchBoxes));
  const draft = buildDoor(projectionAt(0, 0), compartments);
  const draftCenter = (draft.extent.minX + draft.extent.maxX) / 2;
  const sides = draft.anchors.map((anchor) => (anchor[0] < draftCenter ? -1 : 1));
  const sideWidth = (sign) => Math.max(0, ...blocks.filter((_, index) => sides[index] === sign).map((block) => block.width));
  const leftWidth = sideWidth(-1), rightWidth = sideWidth(1);
  const project = projectionAt(padding + (leftWidth && leftWidth + LABEL.gap) - draft.extent.minX, padding - draft.extent.minY);
  const door = buildDoor(project, compartments);
  const leftColumn = door.extent.minX - LABEL.gap, rightColumn = door.extent.maxX + LABEL.gap;

  const labels = [-1, 1].flatMap((sign) => {
    const members = blocks.map((block, index) => ({ block, index, anchor: door.anchors[index] })).filter((member) => sides[member.index] === sign);
    const tops = spreadLabels(members.map((member) => ({ center: member.anchor[1], height: member.block.height })), { top: padding, gap: LABEL.spread });
    return members.map(({ block, index, anchor }, order) => {
      const top = tops[order], edge = sign < 0 ? leftColumn : rightColumn;
      const headX = sign < 0 ? edge - block.headWidth : edge, countX = sign < 0 ? edge - block.countWidth : edge;
      const countTop = top + block.headHeight + LABEL.rowGap;
      const inSwatchX = countX, inTextX = inSwatchX + swatchBoxes.in.width + LABEL.swatchGap;
      const outSwatchX = inTextX + block.counts[0].width + LABEL.countGap, outTextX = outSwatchX + swatchBoxes.out.width + LABEL.swatchGap;
      const swatchAt = (kind, x) => [roundCoordinate(x - swatchBoxes[kind].minX), roundCoordinate(countTop + (countRow - swatchBoxes[kind].height) / 2 - swatchBoxes[kind].minY)];
      const textY = roundCoordinate(countTop + (countRow - TYPE_SCALE.small.lineSpacing) / 2);
      return {
        index, block, anchor, top: roundCoordinate(top), headX: roundCoordinate(headX), netX: roundCoordinate(headX + block.title.width + LABEL.netGap),
        swatches: [{ kind: "in", at: swatchAt("in", inSwatchX) }, { kind: "out", at: swatchAt("out", outSwatchX) }],
        countTexts: [{ lines: block.counts[0], x: roundCoordinate(inTextX), y: textY }, { lines: block.counts[1], x: roundCoordinate(outTextX), y: textY }],
        leaderEnd: [roundCoordinate(sign < 0 ? edge + LABEL.leaderGap : edge - LABEL.leaderGap), roundCoordinate(top + style.title.lineSpacing / 2)],
        bottom: countTop + countRow,
      };
    });
  });

  const hubLines = [
    { lines: wrapLines(totalLabel, { style: TYPE_SCALE.smallStrong, maxWidth: HUB.text, wordCap: HUB.text, measureText }), role: "label" },
    { lines: wrapLines(signed(total), { style: TYPE_SCALE.display, maxWidth: HUB.text, wordCap: HUB.text, measureText }), role: "value" },
    { lines: wrapLines(unit, { style: TYPE_SCALE.small, maxWidth: HUB.text, wordCap: HUB.text, measureText }), role: "unit" },
  ];
  const hubHeight = hubLines.reduce((sum, line) => sum + line.lines.height, 0) + HUB.gap * (hubLines.length - 1);
  const semiX = CANOPY.radius * Math.SQRT2 * VIEW.unitX, semiY = CANOPY.radius * Math.SQRT2 * VIEW.unitY;
  let hubTop = door.hub[1] - hubHeight / 2;
  const hub = hubLines.map((line) => {
    const top = hubTop;
    hubTop += line.lines.height + HUB.gap;
    const farthest = Math.max(Math.abs(top - door.hub[1]), Math.abs(top + line.lines.height - door.hub[1]));
    const room = semiX * Math.sqrt(Math.max(0, 1 - (farthest / semiY) ** 2)) - HUB.inset;
    if (line.lines.width / 2 > room) throw new TextFitError(`The canopy cannot hold "${line.lines.lines.join(" ")}"; shorten it`);
    return { ...line, x: door.hub[0], y: roundCoordinate(top) };
  });

  const keyTop = Math.max(door.extent.maxY, ...labels.map((label) => label.bottom)) + KEY.gap;
  const keyTexts = [["in", inLabel], ["out", outLabel], [null, localize("Per token, {0}: {1}", [unit, format(markValue)])]].map(([kind, text]) => ({
    kind, lines: wrapLines(text, { style: TYPE_SCALE.small, maxWidth: LABEL.wordCap * 2, wordCap: Infinity, measureText }),
  }));
  const keyWidth = keyTexts.reduce((sum, entry) => sum + (entry.kind ? swatchBoxes[entry.kind].width + KEY.swatchGap : 0) + entry.lines.width, 0) + KEY.itemGap * (keyTexts.length - 1);
  let keyX = Math.max(padding, (door.extent.minX + door.extent.maxX) / 2 - keyWidth / 2);
  const keyRow = countRow;
  const keyEntries = keyTexts.map((entry) => {
    let swatch = null;
    if (entry.kind) {
      const box = swatchBoxes[entry.kind];
      swatch = { kind: entry.kind, at: [roundCoordinate(keyX - box.minX), roundCoordinate(keyTop + (keyRow - box.height) / 2 - box.minY)] };
      keyX += box.width + KEY.swatchGap;
    }
    const placed = { swatch, lines: entry.lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyRow - entry.lines.height) / 2) };
    keyX += entry.lines.width + KEY.itemGap;
    return placed;
  });

  const right = Math.max(rightWidth ? rightColumn + rightWidth : door.extent.maxX, keyX - KEY.itemGap);
  return {
    width: evenCeil(right + padding), height: evenCeil(keyTop + keyRow + padding),
    door, swatches, labels, hub, keyEntries,
  };
}

function Glass({ faces }) {
  const { colors } = useTheme();
  const pane = (points, opacity, key) => <polygon key={key} points={points.map((point) => point.join(",")).join(" ")} fill={colors.faint} fillOpacity={opacity} stroke={colors.faint} strokeOpacity={GLASS.edge} strokeWidth={GLASS.stroke} strokeLinejoin="round" />;
  return <g>
    {faces.sides.map((side, index) => pane(side.points, GLASS.side, index))}
    {pane(faces.top, GLASS.top, "top")}
  </g>;
}

function Wing({ wing, paint }) {
  const { colors } = useTheme();
  return <g>
    <StyleSolid faces={wing.rail} color={colors.faint} treatment={paint} />
    <Glass faces={wing.glass} />
    <StyleSolid faces={wing.stile} color={colors.faint} treatment={paint} />
  </g>;
}

function Wall({ part, paint }) {
  const { colors } = useTheme();
  return <g>
    <StyleSolid faces={part.curb} color={colors.faint} treatment={paint} />
    <Glass faces={part.glass} />
  </g>;
}

export function RevolvingDoorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { door, swatches } = layout;
  const tokenId = (kind) => scopedId("revolving-door-token", [kind, kind === "in" ? accent : colors.muted, TOKEN.radius, TOKEN.cube, TOKEN.height, VIEW.unitX, VIEW.unitY]);
  const tokens = (back) => door.tokens.filter((token) => (depthOf(token.at) < 0) === back).map((token, index) => <use key={index} href={`#${tokenId(token.kind)}`} x={token.origin[0]} y={token.origin[1]} />);
  const hubInk = { label: colors.muted, value: colors.strong, unit: colors.muted };
  return <g>
    <defs>
      <g id={tokenId("in")}><StyleSolid faces={swatches.in} color={accent} treatment={paint} /></g>
      <g id={tokenId("out")}><StyleSolid faces={swatches.out} color={colors.muted} treatment={paint} /></g>
    </defs>
    <SolidShadow points={door.contact} kind="contact" />
    <StyleSolid faces={door.plinth} color={colors.edge} treatment={paint} />
    {door.arrows.map((points, index) => <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} fill={colors.faint} strokeLinejoin="round" />)}
    {door.wallParts.filter((part) => part.back).map((part, index) => <Wall key={index} part={part} paint={paint} />)}
    {door.mullions.filter((mullion) => mullion.back).map((mullion, index) => <StyleSolid key={index} faces={mullion.faces} color={colors.faint} treatment={paint} />)}
    {door.wings.back.map((wing, index) => <Wing key={index} wing={wing} paint={paint} />)}
    {tokens(true)}
    {door.wings.middle.map((wing, index) => <Wing key={index} wing={wing} paint={paint} />)}
    <StyleSolid faces={door.post} color={colors.faint} treatment={paint} />
    {door.wings.front.map((wing, index) => <Wing key={index} wing={wing} paint={paint} />)}
    {tokens(false)}
    {door.wallParts.filter((part) => !part.back).map((part, index) => <Wall key={index} part={part} paint={paint} />)}
    {door.mullions.filter((mullion) => !mullion.back).map((mullion, index) => <StyleSolid key={index} faces={mullion.faces} color={colors.faint} treatment={paint} />)}
    <StyleSolid faces={door.canopy} color={colors.rule} treatment={paint} />
    {layout.hub.map((line) => <TextLines key={line.role} textLines={line.lines} x={line.x} y={line.y} anchor="middle" textColor={hubInk[line.role]} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.anchor[0]} y1={label.anchor[1]} x2={label.leaderEnd[0]} y2={label.leaderEnd[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={colors.strong} />
      <TextLines textLines={label.block.title} x={label.headX} y={label.top} textColor={colors.strong} />
      <TextLines textLines={label.block.net} x={label.netX} y={label.top} textColor={colors.strong} />
      {label.swatches.map((swatch) => <use key={swatch.kind} href={`#${tokenId(swatch.kind)}`} x={swatch.at[0]} y={swatch.at[1]} />)}
      {label.countTexts.map((text, index) => <TextLines key={index} textLines={text.lines} x={text.x} y={text.y} textColor={colors.body} />)}
    </g>)}
    {layout.keyEntries.map((entry, index) => <g key={index}>
      {entry.swatch && <use href={`#${tokenId(entry.swatch.kind)}`} x={entry.swatch.at[0]} y={entry.swatch.at[1]} />}
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
