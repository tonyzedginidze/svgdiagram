import React from "react";
import {
  englishLabels,
  Connector, Pill, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, boxFaces, contactShadow, evenCeil, measureLines, measurePill, mixHex,
  roundCoordinate, scopedId, styleGeometry, sumAmounts, textOn, useTheme,
} from "svgdiagram-ai/kit";

// A front-on oblique view: hours run straight across, headcount straight up, and depth recedes up and right by these
// shares of itself, so every front face stays square on and each column's right side and top show their thickness.
const VIEW = Object.freeze({ depthX: 0.45, depthY: 0.35 });
// One person on duty: a slab this wide, deep and tall, its front face carrying a head-and-shoulders figure sized from
// the slab's height. The figure's head sits headY down the face, its shoulders rise from shoulderY to the face's bottom
// less footInset, and span shoulderWidth.
const TOKEN = Object.freeze({ width: 28, depth: 16, height: 17, headRadius: 2.8, headY: 5.4, shoulderY: 9.6, shoulderWidth: 11, footInset: 2.2, inkShare: 0.78 });
// The glass box around each hour's stack: it stands margin grid units clear of the tokens on every side, as tall as the
// hour's required headcount. Its faces take the surface color at these opacities; the lid's front edge is the datum.
const GLASS = Object.freeze({ margin: 4, rear: 0.3, front: 0.2, side: 0.32, lid: 0.5, rimWidth: 1, lidWidth: 1.5, shortfall: 0.16, highlight: 0.85 });
// The clear space between neighboring glass boxes, wide enough for each box's receding right side.
const COLUMN = Object.freeze({ gap: 14 });
// The groove where one token sits on the next: a line this wide, the token color shaded this far toward the theme's ink.
const SEAM = Object.freeze({ width: 1, shade: 0.3 });
// A missing person: the token's front face as a dashed outline around an outlined figure, in the shortfall tone.
const GHOST = Object.freeze({ dash: "3 2", width: 1, inset: 1 });
// The shared plinth: this tall, reaching margin grid units past the outer columns, back behind the glass and front
// before it. Hour labels sit centered on its front face.
const PLINTH = Object.freeze({ height: 24, side: 10, back: 6, front: 12, shadowSpread: 3 });
// The headcount scale left of the plinth: a tick every step persons, tick marks tickLength long, labels gap from them.
const SCALE = Object.freeze({ step: 2, tickLength: 5, gap: 4, clearance: 8 });
// The signed difference above each column that misses its requirement stands gap above the column's highest point.
const DIFFERENCE = Object.freeze({ gap: 8 });
// The key below the plinth: rows of glyph-and-text entries, the glyph drawn at scale, gaps between parts and rows.
const KEY = Object.freeze({ gap: 20, scale: 0.8, glyphGap: 8, entryGap: 24, rowGap: 10 });

const columnPitch = () => TOKEN.width + 2 * GLASS.margin + COLUMN.gap;
const glassDepth = () => TOKEN.depth + 2 * GLASS.margin;

// The scene's projection: u across, v from the back (0) to the glass front (glassDepth), z up from the plinth top.
const sceneProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (glassDepth() - v) * VIEW.depthX), roundCoordinate(y - (glassDepth() - v) * VIEW.depthY - z)];
// One token's projection: its front bottom left corner on the origin.
const tokenProjection = ([u, v, z]) => [roundCoordinate(u + (TOKEN.depth - v) * VIEW.depthX), roundCoordinate(-(TOKEN.depth - v) * VIEW.depthY - z)];

const polygon = (points) => points.map((point) => point.join(",")).join(" ");
const plural = (count, word, localize) => localize(word === "person-hour" ? (count === 1 ? "{0} person-hour" : "{0} person-hours") : (count === 1 ? "{0} hour" : "{0} hours"), [count]);

// A head-and-shoulders figure on a token's front face, whose top left corner is the origin.
function figurePath() {
  const center = TOKEN.width / 2, half = TOKEN.shoulderWidth / 2, base = TOKEN.height - TOKEN.footInset, r = TOKEN.headRadius;
  const head = `M${center - r} ${TOKEN.headY}A${r} ${r} 0 1 1 ${center + r} ${TOKEN.headY}A${r} ${r} 0 1 1 ${center - r} ${TOKEN.headY}Z`;
  const shoulders = `M${center - half} ${base}C${center - half} ${TOKEN.shoulderY} ${center + half} ${TOKEN.shoulderY} ${center + half} ${base}Z`;
  return head + shoulders;
}

// One token: its faces, the groove along its bottom edges, its figure and its height on the page.
function tokenPrototype() {
  const faces = boxFaces(tokenProjection, [0, 0, 0], [TOKEN.width, TOKEN.depth, TOKEN.height]);
  return {
    faces,
    seam: [[0, TOKEN.depth, 0], [TOKEN.width, TOKEN.depth, 0], [TOKEN.width, 0, 0]].map(tokenProjection),
    figure: figurePath(),
    top: Math.min(...faces.top.map(([, y]) => y)),
    right: Math.max(...faces.right.map(([x]) => x)),
  };
}

// The faces of one glass box and the edges hidden behind its front, which show through the glass.
function glassGeometry(project, u, height) {
  const width = TOKEN.width + 2 * GLASS.margin, depth = glassDepth();
  const faces = boxFaces(project, [u, 0, 0], [width, depth, height]);
  const rear = [
    [[u, 0, 0], [u + width, 0, 0], [u + width, 0, height], [u, 0, height]],
    [[u, 0, 0], [u, depth, 0], [u, depth, height], [u, 0, height]],
  ].map((face) => face.map(project));
  const hidden = [[[u, 0, 0], [u, 0, height]], [[u, 0, 0], [u + width, 0, 0]], [[u, 0, 0], [u, depth, 0]]].map((edge) => edge.map(project));
  const lidEdge = [[u, depth, height], [u + width, depth, height], [u + width, 0, height]].map(project);
  return { faces, rear, hidden, lidEdge, footprint: [[u, 0], [u + width, 0], [u + width, depth], [u, depth]] };
}

// The shortfall band of a glass box between the staffed and required levels: its front and right faces.
function shortfallGeometry(project, u, from, to) {
  const width = TOKEN.width + 2 * GLASS.margin, depth = glassDepth();
  const { left, right } = boxFaces(project, [u, 0, from], [width, depth, to - from]);
  return { front: left, right };
}

export function layoutHeadcountGlass({ periods, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const token = tokenPrototype();
  const pitch = columnPitch(), depth = glassDepth();
  const peak = Math.max(...periods.map((period) => Math.max(period.count, period.required)));
  const scaleTop = Math.ceil(peak / SCALE.step) * SCALE.step;
  const ticks = Array.from({ length: scaleTop / SCALE.step + 1 }, (_, index) => {
    const value = index * SCALE.step;
    return { value, text: measureLines([String(value)], { style: TYPE_SCALE.small, measureText }) };
  });
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));

  const columns = periods.map((period, index) => {
    const difference = period.count - period.required;
    const pill = difference === 0 ? null : measurePill(difference > 0 ? `+${difference}` : `-${-difference}`, { size: "sm", measureText });
    return { index, period, difference, pill, hour: measureLines([period.label], { style: TYPE_SCALE.smallStrong, measureText }) };
  });
  const hourWidth = Math.max(...columns.map((column) => column.hour.width));
  if (hourWidth > pitch - SCALE.gap) {
    throw new TextFitError(`An hour label is ${Math.ceil(hourWidth)}px wide; the column pitch holds ${pitch - SCALE.gap}px`);
  }

  // Columns sit on u from 0; the plinth reaches PLINTH.side past them, front PLINTH.front before the glass.
  const plinthU = [-PLINTH.side, (periods.length - 1) * pitch + TOKEN.width + 2 * GLASS.margin + PLINTH.side];
  const plinthV = [-PLINTH.back, depth + PLINTH.front];
  const probe = sceneProjection(0, 0);
  const plinthFrontLeft = probe([plinthU[0], plinthV[1], 0]);
  const scaleRight = tickWidth + SCALE.gap + SCALE.tickLength;
  const originX = padding + scaleRight + SCALE.clearance - plinthFrontLeft[0];

  // The highest point drawn above the plinth top in each column, so the floor sits below every column's difference pill.
  const stackHeight = (column) => Math.max(column.period.count, column.period.required) * TOKEN.height;
  const columnTop = (column) => -stackHeight(column) + Math.min(token.top + TOKEN.height, -depth * VIEW.depthY);
  const reach = Math.max(...columns.map((column) => -columnTop(column) + (column.pill ? DIFFERENCE.gap + column.pill.height : 0)), scaleTop * TOKEN.height + TYPE_SCALE.small.lineSpacing / 2);
  const floor = padding + reach;
  const project = sceneProjection(originX, floor);

  const placed = columns.map((column) => {
    const u = column.index * pitch;
    const tokenAt = (level) => project([u + GLASS.margin, depth - GLASS.margin, level * TOKEN.height]);
    const glass = glassGeometry(project, u, column.period.required * TOKEN.height);
    const shortfall = column.difference < 0 ? shortfallGeometry(project, u, column.period.count * TOKEN.height, column.period.required * TOKEN.height) : null;
    const center = project([u + GLASS.margin + TOKEN.width / 2, depth, 0])[0];
    const topY = floor + columnTop(column);
    const hourAt = project([u + GLASS.margin + TOKEN.width / 2, plinthV[1], -PLINTH.height / 2]);
    return {
      ...column,
      tokens: Array.from({ length: column.period.count }, (_, level) => ({ level, at: tokenAt(level), surplus: level >= column.period.required })),
      ghosts: Array.from({ length: Math.max(0, -column.difference) }, (_, index) => tokenAt(column.period.count + index)),
      glass, shortfall,
      shadow: contactShadow(project, glass.footprint, 0, PLINTH.shadowSpread),
      pillAt: column.pill && { x: roundCoordinate(center - column.pill.width / 2), y: roundCoordinate(topY - DIFFERENCE.gap - column.pill.height) },
      hourAt: { x: hourAt[0], y: roundCoordinate(hourAt[1] - column.hour.height / 2) },
    };
  });

  const plinth = boxFaces(project, [plinthU[0], plinthV[0], -PLINTH.height], [plinthU[1] - plinthU[0], plinthV[1] - plinthV[0], PLINTH.height]);
  const scaleX = padding + tickWidth;
  const scaleTicks = ticks.map((tick) => {
    const y = project([plinthU[0], depth, tick.value * TOKEN.height])[1];
    return { ...tick, y, textY: roundCoordinate(y - tick.text.height / 2) };
  });

  // Derived totals: person-hours short of and above the requirement, and how many hours each covers.
  const short = columns.filter((column) => column.difference < 0), surplus = columns.filter((column) => column.difference > 0);
  const shortHours = short.length ? sumAmounts(short.map((column) => -column.difference)) : 0;
  const surplusHours = surplus.length ? sumAmounts(surplus.map((column) => column.difference)) : 0;
  const keyTexts = [
    { kind: "token", text: unit, strong: false },
    { kind: "glass", text: localize("Glass level: required staff"), strong: false },
    { kind: "ghost", text: localize("Short: {0} in {1}", [plural(shortHours, "person-hour", localize), plural(short.length, "hour", localize)]), strong: true },
    { kind: "surplus", text: localize("Above required: {0} in {1}", [plural(surplusHours, "person-hour", localize), plural(surplus.length, "hour", localize)]), strong: true },
  ];
  const glyph = { width: roundCoordinate((TOKEN.width + 2 * GLASS.margin + depth * VIEW.depthX) * KEY.scale), height: roundCoordinate((TOKEN.height + depth * VIEW.depthY) * KEY.scale) };
  const plinthBottom = Math.max(...plinth.left.map(([, y]) => y), ...plinth.right.map(([, y]) => y));
  const contentRight = Math.max(...plinth.right.map(([x]) => x));
  const keyLeft = scaleX - tickWidth, keyRight = Math.max(contentRight, keyLeft + 1);
  let x = keyLeft, y = plinthBottom + KEY.gap;
  const rowHeight = Math.max(glyph.height, TYPE_SCALE.small.lineSpacing);
  const key = keyTexts.map((entry) => {
    const text = measureLines([entry.text], { style: entry.strong ? TYPE_SCALE.smallStrong : TYPE_SCALE.small, measureText });
    const width = glyph.width + KEY.glyphGap + text.width;
    if (x > keyLeft && x + width > keyRight) { x = keyLeft; y += rowHeight + KEY.rowGap; }
    const placedEntry = { ...entry, textLines: text, x, glyphY: roundCoordinate(y + (rowHeight + glyph.height) / 2), textX: roundCoordinate(x + glyph.width + KEY.glyphGap), textY: roundCoordinate(y + (rowHeight - text.height) / 2) };
    x += width + KEY.entryGap;
    return placedEntry;
  });
  const keyBottom = y + rowHeight;
  const right = Math.max(contentRight, ...key.map((entry) => entry.textX + entry.textLines.width));
  return {
    width: evenCeil(right + padding), height: evenCeil(keyBottom + padding),
    token, columns: placed, plinth, key,
    scale: { x: scaleX, ticks: scaleTicks, tickX: [padding + tickWidth + SCALE.gap, padding + tickWidth + SCALE.gap + SCALE.tickLength] },
  };
}

// The glass box's back walls and hidden edges, painted before the tokens it holds.
function GlassRear({ glass }) {
  const { colors } = useTheme();
  return <g>
    {glass.rear.map((face, index) => <polygon key={index} points={polygon(face)} fill={colors.surface} fillOpacity={GLASS.rear} />)}
    {glass.hidden.map(([[x1, y1], [x2, y2]], index) => <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.line} strokeWidth={GLASS.rimWidth} strokeLinecap="round" />)}
  </g>;
}

// The glass box's front, side and lid over the tokens, with the shortfall band tinted in the negative tone and the
// lid's front edge drawn firmly as the required level.
function GlassFront({ glass, shortfall }) {
  const { colors } = useTheme();
  const negative = STATUS_TONES.negative;
  const [lidFrontLeft, lidFrontRight, lidBackRight] = glass.lidEdge;
  return <g>
    <polygon points={polygon(glass.faces.left)} fill={colors.surface} fillOpacity={GLASS.front} stroke={colors.line} strokeWidth={GLASS.rimWidth} strokeLinejoin="round" />
    <polygon points={polygon(glass.faces.right)} fill={colors.surface} fillOpacity={GLASS.side} stroke={colors.line} strokeWidth={GLASS.rimWidth} strokeLinejoin="round" />
    {shortfall && <g>
      <polygon points={polygon(shortfall.front)} fill={negative} fillOpacity={GLASS.shortfall} />
      <polygon points={polygon(shortfall.right)} fill={negative} fillOpacity={GLASS.shortfall * 1.4} />
    </g>}
    <polygon points={polygon(glass.faces.top)} fill={colors.surface} fillOpacity={GLASS.lid} stroke={colors.line} strokeWidth={GLASS.rimWidth} strokeLinejoin="round" />
    <polyline points={polygon([lidFrontLeft, lidFrontRight, lidBackRight])} fill="none" stroke={colors.muted} strokeWidth={GLASS.lidWidth} strokeLinecap="round" strokeLinejoin="round" />
    <line x1={lidFrontLeft[0] + 1} y1={lidFrontLeft[1] + 1.5} x2={lidFrontRight[0] - 1} y2={lidFrontRight[1] + 1.5} stroke={colors.surface} strokeOpacity={GLASS.highlight} strokeWidth={GLASS.rimWidth} />
  </g>;
}

// Token and ghost prototypes for one color, defined once and placed by their front bottom left corner.
function TokenDefs({ token, ids, colors: { accent, surplus }, treatment }) {
  const theme = useTheme(), negative = STATUS_TONES.negative;
  const figureInk = (color) => mixHex(color, textOn(color), TOKEN.inkShare);
  const prototype = (id, color) => <g id={id}>
    <StyleSolid faces={token.faces} color={color} treatment={treatment} />
    <path d={token.figure} transform={`translate(0 ${-TOKEN.height})`} fill={figureInk(color)} />
  </g>;
  return <defs>
    {prototype(ids.accent, accent)}
    {prototype(ids.surplus, surplus)}
    <g id={ids.ghost}>
      <rect x={GHOST.inset} y={-TOKEN.height + GHOST.inset} width={TOKEN.width - 2 * GHOST.inset} height={TOKEN.height - 2 * GHOST.inset} rx={2} fill={theme.colors.surface} fillOpacity={0.5} stroke={negative} strokeWidth={GHOST.width} strokeDasharray={GHOST.dash} />
      <path d={token.figure} transform={`translate(0 ${-TOKEN.height})`} fill="none" stroke={negative} strokeWidth={GHOST.width} strokeLinejoin="round" />
    </g>
  </defs>;
}

function TokenStack({ tokens, token, ids, colors: { accent, surplus } }) {
  const { colors } = useTheme();
  return <g>
    {tokens.map((item) => <use key={item.level} href={`#${item.surplus ? ids.surplus : ids.accent}`} x={item.at[0]} y={item.at[1]} />)}
    {tokens.slice(1).map((item) => {
      const color = mixHex(item.surplus ? surplus : accent, colors.strong, SEAM.shade);
      const d = `M${token.seam.map(([x, y]) => `${roundCoordinate(item.at[0] + x)} ${roundCoordinate(item.at[1] + y)}`).join("L")}`;
      return <path key={item.level} d={d} fill="none" stroke={color} strokeWidth={SEAM.width} strokeLinecap="round" strokeLinejoin="round" />;
    })}
  </g>;
}

// A key glyph: a token, a glass box, a ghost or a surplus token, scaled about its bottom left corner.
function KeyGlyph({ entry, ids }) {
  const project = sceneProjection(0, 0);
  const inner = [GLASS.margin, -GLASS.margin * VIEW.depthY];
  let content;
  if (entry.kind === "glass") {
    const glass = glassGeometry(project, 0, TOKEN.height);
    content = <g><GlassRear glass={glass} /><GlassFront glass={glass} /></g>;
  } else {
    content = <use href={`#${entry.kind === "ghost" ? ids.ghost : entry.kind === "surplus" ? ids.surplus : ids.accent}`} x={inner[0]} y={roundCoordinate(inner[1])} />;
  }
  return <g transform={`translate(${entry.x} ${entry.glyphY}) scale(${KEY.scale})`}>{content}</g>;
}

export function HeadcountGlassBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const tokenColors = { accent: options.accent ?? colors.accent, surplus: STATUS_TONES.warning };
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ids = {
    accent: scopedId("headcount-token", [tokenColors.accent, TOKEN.width, TOKEN.depth, TOKEN.height]),
    surplus: scopedId("headcount-token", [tokenColors.surplus, TOKEN.width, TOKEN.depth, TOKEN.height]),
    ghost: scopedId("headcount-ghost", [STATUS_TONES.negative, TOKEN.width, TOKEN.height]),
  };
  const plinthInk = textOn(colors.soft);
  return <g>
    <TokenDefs token={layout.token} ids={ids} colors={tokenColors} treatment={treatment} />
    {layout.scale.ticks.map((tick) => <g key={tick.value}>
      <TextLines textLines={tick.text} x={layout.scale.x} y={tick.textY} anchor="end" textColor={colors.muted} />
      <Connector x1={layout.scale.tickX[0]} y1={tick.y} x2={layout.scale.tickX[1]} y2={tick.y} />
    </g>)}
    <StyleSolid faces={layout.plinth} color={colors.soft} treatment={treatment} />
    {layout.columns.map((column) => <g key={column.index}>
      <SolidShadow kind="contact" points={column.shadow} />
      <GlassRear glass={column.glass} />
      <TokenStack tokens={column.tokens.filter((item) => !item.surplus)} token={layout.token} ids={ids} colors={tokenColors} />
      {column.ghosts.map((at, index) => <use key={index} href={`#${ids.ghost}`} x={at[0]} y={at[1]} />)}
      <GlassFront glass={column.glass} shortfall={column.shortfall} />
      <TokenStack tokens={column.tokens.filter((item) => item.surplus)} token={layout.token} ids={ids} colors={tokenColors} />
      {column.pill && <Pill pill={column.pill} x={column.pillAt.x} y={column.pillAt.y} variant="tint" color={column.difference < 0 ? STATUS_TONES.negative : STATUS_TONES.warning} />}
      <TextLines textLines={column.hour} x={column.hourAt.x} y={column.hourAt.y} anchor="middle" textColor={plinthInk} />
    </g>)}
    {layout.key.map((entry) => <g key={entry.kind}>
      <KeyGlyph entry={entry} ids={ids} />
      <TextLines textLines={entry.textLines} x={entry.textX} y={entry.textY} textColor={entry.kind === "ghost" || entry.kind === "surplus" ? colors.strong : colors.body} />
    </g>)}
  </g>;
}
