import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, centeredBaseline, countShareText, evenCeil, extrusionFaces,
  measureLines, mixHex, roundCoordinate, scopedId, seededRandom, styleGeometry, sumAmounts, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down at the floor from the front: each unit of depth rises squash px up the page and shifts shear px
// left, so posts show their right walls; heights are page px.
const VIEW = Object.freeze({ squash: 0.42, shear: 0.16 });
// The net: its depth, the height its rope is tied at, how far its middle sags, its margin between a post and the first
// hole's column, its widest span, and the pitch and samples of its diamond mesh.
const NET = Object.freeze({ depth: 240, height: 150, sag: 24, side: 22, maxWidth: 840, mesh: 16, samples: 8 });
// A post's square side and how far it stands above the rope.
const POST = Object.freeze({ size: 12, cap: 14 });
// A torn hole: the largest hole's equivalent radius, its outline points, the strength of its two slow lobes and of the
// ragged jitter between neighbouring points, the shrink step while the holes overflow the net, the margin between the
// row of holes and the front rope, and the clearance a resting ball keeps from a hole's edge.
const HOLE = Object.freeze({ radius: 62, points: 26, lobes: [0.12, 0.08], jitter: 0.07, shrink: 0.96, front: 16, clearance: 4 });
// Each gap owns a column at least width wide, gap apart, and inset wider than its hole.
const COLUMN = Object.freeze({ width: 92, gap: 6, inset: 12 });
// A ball's radius, and a resting ball's margin from the net's rope.
const BALL = Object.freeze({ radius: 7, margin: 6 });
// The floor slab reaches past the posts by side, back and front.
const FLOOR = Object.freeze({ side: 30, back: 18, front: 22 });
// Gap text on the slab's front face: padding above and below, gaps between lines, and the count's ball glyph.
const PLINTH = Object.freeze({ pad: 10, lineGap: 2, glyph: 10, glyphGap: 5 });
// A fall line starts gap below the hole's center and stops gap above its pile.
const FALL = Object.freeze({ gap: 5 });
// The key under the slab: its gap, padding, gaps between entries and rows, and its ball glyph.
const KEY = Object.freeze({ gap: 12, padX: 14, padY: 8, entryGap: 22, rowGap: 4, ball: 11, ballGap: 6 });

const point = ([x, y]) => `${x} ${y}`;
const total = (lengths) => lengths.reduce((sum, length) => sum + length, 0);
const ringPath = (ring) => `M${ring.map(point).join("L")}Z`;
const polygonArea = (ring) => Math.abs(ring.reduce((sum, [u, v], index) => {
  const [nextU, nextV] = ring[(index + 1) % ring.length];
  return sum + u * nextV - nextU * v;
}, 0)) / 2;

// A torn outline of unit equivalent radius (area pi): a lopsided blob with a ragged edge, repeatable for its index.
function tornRing(index) {
  const random = seededRandom(index * 7919 + 11), [twoLobe, threeLobe] = HOLE.lobes;
  const phases = [random() * 2 * Math.PI, random() * 2 * Math.PI];
  const ring = Array.from({ length: HOLE.points }, (_, at) => {
    const angle = (at * 2 * Math.PI) / HOLE.points;
    const reach = 1 + twoLobe * Math.sin(2 * angle + phases[0]) + threeLobe * Math.sin(3 * angle + phases[1]) + HOLE.jitter * (2 * random() - 1);
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  });
  const scale = Math.sqrt(Math.PI / polygonArea(ring));
  const unit = ring.map(([u, v]) => [u * scale, v * scale]);
  return { unit, reach: Math.max(...unit.map(([u, v]) => Math.hypot(u, v))) };
}

// Centers of a hexagonal packing of balls on the floor plane, ordered by distance from [0, 0].
function hexCells(reachU, reachV) {
  const pitch = BALL.radius * 2, row = pitch * (Math.sqrt(3) / 2), cells = [];
  for (let j = -Math.ceil(reachV / row); j <= Math.ceil(reachV / row); j++) {
    for (let i = -Math.ceil(reachU / pitch) - 1; i <= Math.ceil(reachU / pitch); i++) {
      const u = i * pitch + (Math.abs(j) % 2 ? BALL.radius : 0), v = j * row;
      if (Math.abs(u) <= reachU && Math.abs(v) <= reachV) cells.push([u, v]);
    }
  }
  return cells.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[1] - b[1] || a[0] - b[0]);
}

function holeSizes(gaps, minimumColumns) {
  const rings = gaps.map((_, index) => tornRing(index));
  const peak = Math.max(...gaps.map((gap) => gap.value));
  let radius = HOLE.radius;
  for (;;) {
    const holes = gaps.map((gap, index) => {
      const scale = radius * Math.sqrt(gap.value / peak);
      return { ring: rings[index].unit.map(([u, v]) => [u * scale, v * scale]), reach: rings[index].reach * scale };
    });
    const columns = holes.map((hole, index) => Math.max(minimumColumns[index], evenCeil(2 * hole.reach + COLUMN.inset)));
    const width = 2 * NET.side + total(columns) + (gaps.length - 1) * COLUMN.gap;
    if (width <= NET.maxWidth || columns.every((column, index) => column === minimumColumns[index])) return { holes, columns, width };
    radius *= HOLE.shrink;
  }
}

// Where the net hangs at a point of the floor plan: tied level at its rope, lowest in its middle.
const netHeight = (width) => ([u, v]) => NET.height - NET.sag * Math.sin((Math.PI * u) / width) * Math.sin((Math.PI * v) / NET.depth);

// Diamond mesh strands across the net's plan, each sampled so it follows the sag.
function meshStrands(width) {
  const strands = [], depth = NET.depth;
  for (let c = NET.mesh / 2 - depth; c < width; c += NET.mesh) {
    const fromU = Math.max(0, c), toU = Math.min(width, c + depth);
    if (toU > fromU) strands.push((t) => [fromU + (toU - fromU) * t, fromU + (toU - fromU) * t - c]);
  }
  for (let c = NET.mesh / 2; c < width + depth; c += NET.mesh) {
    const fromU = Math.max(0, c - depth), toU = Math.min(width, c);
    if (toU > fromU) strands.push((t) => [fromU + (toU - fromU) * t, c - fromU - (toU - fromU) * t]);
  }
  return strands.map((at) => Array.from({ length: NET.samples + 1 }, (_, step) => at(step / NET.samples)));
}

function gapText(gap, column, format, measureText) {
  const label = wrapLines(gap.label, { style: TYPE_SCALE.smallStrong, maxWidth: column - 4, measureText });
  const value = wrapLines(format(gap.value), { style: TYPE_SCALE.small, maxWidth: column - 4, measureText });
  const count = measureLines([String(gap.count)], { style: TYPE_SCALE.small, measureText });
  return { label, value, count, height: label.height + PLINTH.lineGap + value.height + PLINTH.lineGap + count.height };
}

function keyText({ caught, missed, valueLabel, countLabel, markValue }, measureText, localize) {
  const line = (text, style) => measureLines([text], { style, measureText });
  return {
    entries: [
      { tone: "caught", text: line(localize("Caught by the net: {0}", [caught]), TYPE_SCALE.smallStrong) },
      { tone: "missed", text: line(localize("Got through the gaps: {0}", [missed]), TYPE_SCALE.smallStrong) },
      { tone: null, text: line(localize("Catch rate: {0}", [countShareText(caught, caught + missed, localize.language)]), TYPE_SCALE.smallStrong) },
    ],
    note: localize("Hole area to scale of {0} · {1} per ball: {2}", [valueLabel, countLabel, markValue]),
  };
}

export function layoutSafetyNet({ valueLabel, prefix, suffix, countLabel, markValue, caught, gaps }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const format = amountFormatter(gaps.map((gap) => gap.value), { prefix, suffix }, localize.language);
  const minimumColumns = gaps.map((gap) => Math.max(
    wordFitWidth(gap.label, TYPE_SCALE.smallStrong, { maxWidth: COLUMN.width - 4, wordCap: Infinity, measureText }),
    wordFitWidth(format(gap.value), TYPE_SCALE.small, { maxWidth: COLUMN.width - 4, wordCap: Infinity, measureText }),
  ) + 4);
  const { holes, columns, width } = holeSizes(gaps, minimumColumns);
  const depth = NET.depth, height = netHeight(width);
  // The holes run in a row near the front rope, so the balls the net caught gather behind them, in clear view.
  const holeRow = depth - HOLE.front - Math.max(...holes.map((hole) => hole.reach));
  const centers = columns.map((column, index) => [NET.side + total(columns.slice(0, index)) + index * COLUMN.gap + column / 2, holeRow]);
  const texts = gaps.map((gap, index) => gapText(gap, columns[index], format, measureText));
  const thickness = evenCeil(2 * PLINTH.pad + Math.max(...texts.map((text) => text.height)));
  const missed = sumAmounts(gaps.map((gap) => gap.count));
  const key = keyText({ caught, missed, valueLabel, countLabel, markValue }, measureText, localize);

  // Caught balls gather behind the holes: the free cells nearest the middle of the strip behind them, clear of every hole.
  const gather = [width / 2, Math.max(BALL.radius + BALL.margin, (holeRow - Math.max(...holes.map((hole) => hole.reach))) / 2)];
  const free = hexCells(width, depth)
    .map(([u, v]) => [u + gather[0], v + gather[1]])
    .filter(([u, v]) => u >= BALL.radius + BALL.margin && u <= width - BALL.radius - BALL.margin && v >= BALL.radius + BALL.margin && v <= depth - BALL.radius - BALL.margin)
    .filter(([u, v]) => holes.every((hole, index) => Math.hypot(u - centers[index][0], v - centers[index][1]) >= hole.reach + BALL.radius + HOLE.clearance));
  const caughtCount = caught / markValue;
  if (free.length < caughtCount) throw new Error(`The net holds ${free.length} resting balls, fewer than the ${caughtCount} caught`);
  const resting = free.slice(0, caughtCount);
  const pileCells = hexCells(BALL.radius * 12, BALL.radius * 12);
  const piles = gaps.map((gap, index) => pileCells.slice(0, gap.count / markValue).map(([u, v]) => [u + centers[index][0], v + centers[index][1]]));

  const floor = [[-FLOOR.side, -FLOOR.back], [width + FLOOR.side, -FLOOR.back], [width + FLOOR.side, depth + FLOOR.front], [-FLOOR.side, depth + FLOOR.front]];
  const postRing = ([u, v]) => [[u - POST.size / 2, v - POST.size / 2], [u + POST.size / 2, v - POST.size / 2], [u + POST.size / 2, v + POST.size / 2], [u - POST.size / 2, v + POST.size / 2]];
  const corners = [[0, 0], [width, 0], [width, depth], [0, depth]];
  const strands = meshStrands(width);
  const byDepth = (a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0];

  function build([originX, originY]) {
    const project = ([u, v, z]) => [roundCoordinate(originX + u - v * VIEW.shear), roundCoordinate(originY + v * VIEW.squash - z)];
    const onNet = ([u, v]) => project([u, v, height([u, v])]);
    const ball = (at, z) => {
      const [x, y] = project([at[0], at[1], z]);
      return { at, x, y: roundCoordinate(y - BALL.radius), floorY: y };
    };
    const plinth = extrusionFaces(project, [floor], -thickness, thickness);
    const posts = corners.map((corner) => ({ back: corner[1] === 0, faces: extrusionFaces(project, [postRing(corner)], 0, NET.height + POST.cap) }));
    const net = corners.map((corner) => project([...corner, NET.height]));
    const holeRings = holes.map((hole, index) => hole.ring.map(([u, v]) => onNet([u + centers[index][0], v + centers[index][1]])));
    const footprints = holes.map((hole, index) => hole.ring.map(([u, v]) => project([u + centers[index][0], v + centers[index][1], 0])));
    const missedBalls = piles.flatMap((pile) => pile.map((at) => ball(at, 0))).sort(byDepth);
    const caughtBalls = resting.map((at) => ball(at, height(at))).sort(byDepth);
    const falls = piles.map((pile, index) => {
      const [x, y1] = onNet(centers[index]);
      const top = pile.length ? Math.min(...pile.map((at) => project([at[0], at[1], 0])[1])) - 2 * BALL.radius : project([...centers[index], 0])[1];
      return { x, y1: y1 + FALL.gap, y2: roundCoordinate(top - FALL.gap) };
    });
    const front = project([0, depth + FLOOR.front, 0])[1];
    const labels = texts.map((text, index) => ({ text, x: project([...centers[index], 0])[0], top: front + PLINTH.pad }));
    const faceLeft = project([-FLOOR.side, depth + FLOOR.front, 0])[0], faceRight = project([width + FLOOR.side, depth + FLOOR.front, 0])[0];
    const keyTop = front + thickness + KEY.gap, keyWidth = faceRight - faceLeft;
    const note = wrapLines(key.note, { style: TYPE_SCALE.small, maxWidth: keyWidth - 2 * KEY.padX, measureText });
    const entryWidth = (entry) => (entry.tone ? KEY.ball + KEY.ballGap : 0) + entry.text.width;
    const rowWidth = total(key.entries.map(entryWidth)) + (key.entries.length - 1) * KEY.entryGap;
    if (rowWidth > keyWidth - 2 * KEY.padX) throw new Error("The key's entries are wider than the floor they sit under");
    let cursor = roundCoordinate((faceLeft + faceRight) / 2 - rowWidth / 2);
    const entries = key.entries.map((entry) => {
      const placed = { ...entry, x: cursor, top: keyTop + KEY.padY };
      cursor += entryWidth(entry) + KEY.entryGap;
      return placed;
    });
    const noteTop = keyTop + KEY.padY + TYPE_SCALE.smallStrong.lineSpacing + KEY.rowGap;
    const keyBox = { x: faceLeft, y: keyTop, width: keyWidth, height: noteTop + note.height + KEY.padY - keyTop };
    const pagePoints = [
      ...plinth.top, ...plinth.sides.flatMap((side) => side.points), ...posts.flatMap(({ faces }) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
      ...[...missedBalls, ...caughtBalls].flatMap(({ x, y }) => [[x - BALL.radius, y - BALL.radius], [x + BALL.radius, y + BALL.radius]]),
      [keyBox.x, keyBox.y], [keyBox.x + keyBox.width, keyBox.y + keyBox.height],
    ];
    return {
      plinth, posts, net, holeRings, footprints, missedBalls, caughtBalls, falls, labels, entries, note, noteTop, noteX: roundCoordinate((faceLeft + faceRight) / 2), keyBox,
      strands: strands.map((strand) => strand.map(onNet)), pagePoints,
    };
  }

  const draft = build([0, 0]);
  const minX = Math.min(...draft.pagePoints.map(([x]) => x)), minY = Math.min(...draft.pagePoints.map(([, y]) => y));
  const maxX = Math.max(...draft.pagePoints.map(([x]) => x)), maxY = Math.max(...draft.pagePoints.map(([, y]) => y));
  const layout = build([padding - minX, padding - minY]);
  return { ...layout, width: evenCeil(maxX - minX + 2 * padding), height: evenCeil(maxY - minY + 2 * padding) };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each ball reads as a sphere.
function BallGradient({ id, tone, colors, ink }) {
  const stops = [[0, mixHex(tone, colors.surface, 0.55)], [0.5, tone], [1, mixHex(tone, ink, 0.35)]];
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Ball({ x, y, r, paint, shadow }) {
  return <g>
    {shadow && <ellipse cx={x} cy={roundCoordinate(y + r * 0.82)} rx={roundCoordinate(r * 0.95)} ry={roundCoordinate(r * 0.36)} fill={shadow} fillOpacity={0.16} />}
    <circle cx={x} cy={y} r={r - 0.4} fill={`url(#${paint.gradient})`} stroke={paint.outline} strokeWidth={0.8} />
  </g>;
}

export function SafetyNetBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const accent = options.accent ?? colors.accent;
  const tones = { caught: accent, missed: STATUS_TONES.negative };
  const paints = Object.fromEntries(Object.entries(tones).map(([kind, tone]) => [kind, { tone, gradient: scopedId(`net-ball-${kind}`, [tone, colors.surface, ink]), outline: mixHex(tone, ink, 0.45) }]));
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const shadow = dark ? null : colors.strong;
  const netPath = [ringPath(layout.net), ...layout.holeRings.map(ringPath)].join("");
  const clip = scopedId("net-mesh", [netPath]);
  const rope = accentShade(accent, theme);
  const postColor = mixHex(colors.muted, colors.edge, 0.5);
  const glyphY = (top) => centeredBaseline(top, TYPE_SCALE.small) - TYPE_SCALE.small.size * 0.36;
  const posts = (back) => layout.posts.filter((post) => post.back === back).map((post, index) => <StyleSolid key={index} faces={post.faces} color={postColor} treatment={treatment} />);

  return <g>
    <defs>
      {Object.entries(paints).map(([kind, paint]) => <BallGradient key={kind} id={paint.gradient} tone={paint.tone} colors={colors} ink={ink} />)}
      <clipPath id={clip}><path d={netPath} clipRule="evenodd" /></clipPath>
    </defs>
    <StyleSolid faces={layout.plinth} color={colors.edge} treatment={treatment} />
    {posts(true)}
    {layout.footprints.map((ring, index) => <path key={index} d={ringPath(ring)} fill={accentTint(tones.missed, theme)} fillOpacity={0.7} stroke={tones.missed} strokeOpacity={0.55} strokeWidth={1} strokeDasharray="3 3" />)}
    {layout.missedBalls.map((ball, index) => <Ball key={index} x={ball.x} y={ball.y} r={BALL.radius} paint={paints.missed} shadow={shadow} />)}
    {layout.falls.map((fall, index) => <Connector key={index} x1={fall.x} y1={fall.y1} x2={fall.x} y2={fall.y2} color={tones.missed} lineWidth={1.5} dash="dashed" head />)}
    <path d={netPath} fillRule="evenodd" fill={accentTint(accent, theme)} fillOpacity={0.55} />
    <path d={layout.strands.map((strand) => `M${strand.map(point).join("L")}`).join("")} fill="none" stroke={mixHex(accent, colors.line, 0.6)} strokeWidth={0.8} clipPath={`url(#${clip})`} />
    {layout.holeRings.map((ring, index) => <path key={index} d={ringPath(ring)} fill="none" stroke={rope} strokeOpacity={0.6} strokeWidth={1} strokeLinejoin="round" />)}
    {layout.net.map((corner, index) => {
      const next = layout.net[(index + 1) % layout.net.length];
      return <Connector key={index} x1={corner[0]} y1={corner[1]} x2={next[0]} y2={next[1]} color={rope} lineWidth={2.5} cap="round" />;
    })}
    {layout.caughtBalls.map((ball, index) => <Ball key={index} x={ball.x} y={ball.y} r={BALL.radius} paint={paints.caught} shadow={shadow} />)}
    {posts(false)}
    {layout.labels.map((label, index) => {
      const { text } = label;
      const valueTop = label.top + text.label.height + PLINTH.lineGap, countTop = valueTop + text.value.height + PLINTH.lineGap;
      const countLeft = roundCoordinate(label.x - (PLINTH.glyph + PLINTH.glyphGap + text.count.width) / 2);
      return <g key={index}>
        <TextLines textLines={text.label} x={label.x} y={label.top} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={text.value} x={label.x} y={valueTop} anchor="middle" textColor={colors.body} />
        <Ball x={countLeft + PLINTH.glyph / 2} y={roundCoordinate(glyphY(countTop))} r={PLINTH.glyph / 2} paint={paints.missed} />
        <TextLines textLines={text.count} x={countLeft + PLINTH.glyph + PLINTH.glyphGap} y={countTop} textColor={colors.body} />
      </g>;
    })}
    <Surface x={layout.keyBox.x} y={layout.keyBox.y} width={layout.keyBox.width} height={layout.keyBox.height} />
    {layout.entries.map((entry, index) => <g key={index}>
      {entry.tone && <Ball x={entry.x + KEY.ball / 2} y={roundCoordinate(centeredBaseline(entry.top, TYPE_SCALE.smallStrong) - TYPE_SCALE.smallStrong.size * 0.36)} r={KEY.ball / 2} paint={paints[entry.tone]} />}
      <TextLines textLines={entry.text} x={entry.x + (entry.tone ? KEY.ball + KEY.ballGap : 0)} y={entry.top} textColor={colors.strong} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteTop} anchor="middle" textColor={colors.muted} />
  </g>;
}
