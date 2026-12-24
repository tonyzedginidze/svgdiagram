import React from "react";
import {
  englishLabels,
  BULLET,
  BULLET_GEOMETRY,
  Bracket,
  Bullet,
  CONNECTOR_HEAD,
  Connector,
  StyleSolid,
  TextFitError,
  TextLines,
  accentShade,
  boxFaces,
  evenCeil,
  isometricPaintOrder,
  itemColors,
  measureBracket,
  mixHex,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The four Johari panes in reading order, each with its fixed name and grid cell: column 0 is known to self, row 0 known
// to others (Luft and Ingham), so Open sits top-left, Blind top-right, Hidden bottom-left and Unknown bottom-right.
export const QUADRANTS = Object.freeze(["open", "blind", "hidden", "unknown"]);
const PANE_NAMES = Object.freeze({ open: "Open", blind: "Blind", hidden: "Hidden", unknown: "Unknown" });
const PANE_CELLS = Object.freeze({ open: [0, 0], blind: [1, 0], hidden: [0, 1], unknown: [1, 1] });
const AXIS_NAMES = Object.freeze({ columns: ["Known to self", "Not known to self"], rows: ["Known to others", "Not known to others"] });

// The window is seen from the front, slightly above and to the right: its front plane is drawn true, and every unit of
// depth behind it moves dx right and dy up the page. The frame is `frame` deep; the glass sits `glass` in from the back.
const DEPTH = Object.freeze({ frame: 28, glass: 12, dx: 0.62, dy: 0.42 });
// Face widths of the jambs and head, the bottom rail, and the mullion and transom that split the glass.
const FRAME = Object.freeze({ member: 18, rail: 18, mullion: 10 });
// The sill under the frame: its height, how far it stands proud of the frame's front, and its horns past each jamb.
const SILL = Object.freeze({ height: 12, overhang: 14, horn: 12 });
// Room kept inside each pane's visible glass, the gap under its header and between its traits, and the glass tint: how
// far the pane's color moves toward the surface, how much lighter its top is, and how opaque the glass is.
const PANE = Object.freeze({ pad: 12, headerGap: 8, traitGap: 4, tint: 0.8, sheen: 0.5, opacity: 0.88 });
// How wide a trait may run before wrapping.
const TRAIT = Object.freeze({ maxWidth: 170 });
// Two reflection bands across each pane, as shares of its width: where the wide band starts at the top, its width, how
// far it leans per unit of height, the thin band's gap and width, and their opacities.
const REFLECTION = Object.freeze({ start: 0.16, width: 0.15, lean: 0.5, gap: 0.05, thin: 0.04, opacity: 0.38, thinOpacity: 0.28 });
// Gaps between the frame and its column brackets above and row brackets to the left, how far a bracket stops short of
// the mullion, and how wide a row label may run.
const AXIS = Object.freeze({ topGap: 8, leftGap: 10, split: 3, rowLabelWidth: 160 });
// The earlier-split marks on the frame: a triangle's half-width and depth, the arrow's line width, and the least travel
// that still draws an arrow.
const MARK = Object.freeze({ half: 5, depth: 7, lineWidth: 1.5, minTravel: CONNECTOR_HEAD.length + 14 });
// The key under the sill: its gap from the sill, the gap from glyph to text, between its two entries, and its arrow length.
const KEY = Object.freeze({ gap: 16, glyphGap: 8, itemGap: 20, arrow: 26 });
// The largest window the panes may demand before the shares are too uneven to draw on one slide.
const MAX = Object.freeze({ width: 960, height: 720 });

const project = ([u, v, z]) => [roundCoordinate(u + (DEPTH.frame - v) * DEPTH.dx), roundCoordinate(-z - (DEPTH.frame - v) * DEPTH.dy)];
const INSET = Object.freeze({ x: DEPTH.frame * DEPTH.dx, y: DEPTH.frame * DEPTH.dy });

function shares(traits, key) {
  const count = (quadrants) => traits.filter((trait) => quadrants.includes(trait[key])).length;
  return { self: count(["open", "hidden"]), others: count(["open", "blind"]), total: traits.length };
}

export function layoutJohariWindow({ traits, beforeLabel, afterLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const panes = QUADRANTS.map((quadrant, index) => {
    const members = traits.filter((trait) => trait.quadrant === quadrant);
    const name = wrapEyebrow(localize(PANE_NAMES[quadrant]), { maxWidth: TRAIT.maxWidth, wordCap: Infinity, measureText });
    const count = wrapLines(String(members.length), { style: style.title, maxWidth: TRAIT.maxWidth, wordCap: Infinity, measureText });
    const lines = members.map((trait) => wrapLines(trait.label, { style: style.description, maxWidth: TRAIT.maxWidth * geometry.textScale, wordCap: Infinity, measureText }));
    const header = Math.max(name.height, count.height);
    const list = lines.reduce((sum, line) => sum + line.height, 0) + Math.max(0, lines.length - 1) * PANE.traitGap;
    return {
      quadrant, index, cell: PANE_CELLS[quadrant], name, count, lines, header,
      width: Math.max(name.width + PANE.headerGap * 2 + count.width, ...lines.map((line) => indent + line.width)),
      height: header + (lines.length ? PANE.headerGap + list : 0),
    };
  });

  const now = shares(traits, "quadrant");
  const selfShare = now.self / now.total, othersShare = now.others / now.total;
  const need = (axis, slot) => Math.max(...panes.filter((pane) => pane.cell[axis] === slot).map((pane) => (axis === 0 ? pane.width + INSET.x : pane.height + INSET.y) + PANE.pad * 2));
  const span = (axis, share) => evenCeil(Math.max(need(axis, 0) / share, need(axis, 1) / (1 - share)));
  const glassWidth = span(0, selfShare), glassHeight = span(1, othersShare);
  const columns = [roundCoordinate(glassWidth * selfShare)];
  columns.push(glassWidth - columns[0]);
  const rows = [roundCoordinate(glassHeight * othersShare)];
  rows.push(glassHeight - rows[0]);

  const F = FRAME.member, M = FRAME.mullion, D = DEPTH.frame, G = DEPTH.glass;
  const outerWidth = F * 2 + glassWidth + M;
  const z = { rail: SILL.height, glass: SILL.height + FRAME.rail };
  z.transom = z.glass + rows[1];
  z.upper = z.transom + M;
  z.head = z.upper + rows[0];
  z.top = z.head + F;
  if (outerWidth > MAX.width || z.top > MAX.height) {
    throw new TextFitError(`The window needs ${outerWidth}px by ${z.top}px to hold every pane at its share; the shares known to self (${now.self} of ${now.total}) and to others (${now.others} of ${now.total}) are too uneven, so use fewer or shorter traits`);
  }
  const u = { glass: F, mullion: F + columns[0], right: F + glassWidth + M };

  const members = [
    { at: [0, 0, z.rail], size: [F, 0, z.top - z.rail] },
    { at: [u.right, 0, z.rail], size: [F, 0, z.top - z.rail] },
    { at: [F, 0, z.rail], size: [glassWidth + M, 0, FRAME.rail] },
    { at: [F, 0, z.head], size: [glassWidth + M, 0, F] },
    { at: [F, 0, z.transom], size: [glassWidth + M, 0, M] },
    { at: [u.mullion, 0, z.glass], size: [M, 0, rows[1]] },
    { at: [u.mullion, 0, z.upper], size: [M, 0, rows[0]] },
  ];
  const part = (from, depth) => members.map((member) => ({ at: [member.at[0], from, member.at[2]], size: [member.size[0], depth, member.size[2]] }));
  const solids = (boxes) => isometricPaintOrder(boxes).map((box) => boxFaces(project, box.at, box.size));
  const sill = boxFaces(project, [-SILL.horn, 0, 0], [outerWidth + SILL.horn * 2, D + SILL.overhang, SILL.height]);
  const back = solids(part(0, G)), front = solids(part(G, D - G));

  const placedPanes = panes.map((pane) => {
    const [column, row] = pane.cell;
    const u0 = column === 0 ? u.glass : u.mullion + M, u1 = u0 + columns[column];
    const z0 = row === 0 ? z.upper : z.glass, z1 = z0 + rows[row];
    const glass = [[u0, G, z1], [u1, G, z1], [u1, G, z0], [u0, G, z0]].map(project);
    const x = roundCoordinate(u0 + INSET.x + PANE.pad), y = roundCoordinate(-z1 + PANE.pad);
    let traitY = y + pane.header + PANE.headerGap;
    const traitsAt = pane.lines.map((line) => {
      const at = roundCoordinate(traitY);
      traitY += line.height + PANE.traitGap;
      return { line, y: at };
    });
    return { ...pane, glass, x, y, right: roundCoordinate(u1 - PANE.pad), traitsAt };
  });

  const middle = u.mullion + M / 2;
  const columnSpans = [[u.glass, middle - AXIS.split], [middle + AXIS.split, u.right]];
  const headBack = -z.top - D * DEPTH.dy;
  const columnBrackets = columnSpans.map(([start, end], index) => {
    const length = roundCoordinate(end - start);
    const label = wrapLines(`${localize(AXIS_NAMES.columns[index])} · ${index === 0 ? now.self : now.total - now.self}`, { style: style.description, maxWidth: Math.max(length - 8, TRAIT.maxWidth / 2), wordCap: Infinity, measureText });
    return { x: roundCoordinate(start), y: roundCoordinate(headBack - AXIS.topGap), bracket: measureBracket({ label }, { length, shape: "square", side: "top" }) };
  });
  const transomMiddle = z.transom + M / 2;
  const rowSpans = [[-z.head, -transomMiddle - AXIS.split], [-transomMiddle + AXIS.split, -z.glass]];
  const rowBrackets = rowSpans.map(([start, end], index) => {
    const label = wrapLines(`${localize(AXIS_NAMES.rows[index])} · ${index === 0 ? now.others : now.total - now.others}`, { style: style.description, maxWidth: AXIS.rowLabelWidth, wordCap: Infinity, measureText });
    return { x: -AXIS.leftGap, y: roundCoordinate(start), bracket: measureBracket({ label }, { length: roundCoordinate(end - start), shape: "square", side: "left" }) };
  });

  const earlier = traits[0].before === undefined ? null : layoutEarlier({ traits, beforeLabel, afterLabel, glassWidth, glassHeight, middle, transomMiddle, z }, measureText, style);

  const points = [
    ...Object.values(sill).flat(),
    ...[...back, ...front].flatMap((faces) => Object.values(faces).flat()),
    ...columnBrackets.flatMap(({ x, y, bracket }) => {
      const half = Math.max(bracket.length, bracket.label.width) / 2, center = x + bracket.length / 2;
      return [[center - half, y - bracket.reach], [center + half, y]];
    }),
    ...rowBrackets.flatMap(({ x, y, bracket }) => [[x - bracket.reach, y + bracket.length / 2 - bracket.label.height / 2], [x, y + bracket.length / 2 + bracket.label.height / 2]]),
    ...(earlier ? earlier.bounds : []),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    offset: [roundCoordinate(pad - minX), roundCoordinate(pad - minY)],
    sill, back, front, panes: placedPanes, columnBrackets, rowBrackets, earlier,
  };
}

// Where the mullion and transom stood at the earlier review, on the current glass: a triangle on the head and on the left
// jamb at each earlier split, an arrow along the frame to where the split stands now, and a key under the sill.
function layoutEarlier({ traits, beforeLabel, afterLabel, glassWidth, glassHeight, middle, transomMiddle, z }, measureText, style) {
  const then = shares(traits, "before");
  const F = FRAME.member, M = FRAME.mullion;
  const column = { from: roundCoordinate(F + glassWidth * (then.self / then.total) + M / 2), to: middle, at: roundCoordinate(-(z.head + F / 2)) };
  const row = { from: roundCoordinate(-(z.glass + glassHeight * (1 - then.others / then.total) + M / 2)), to: -transomMiddle, at: roundCoordinate(F / 2) };
  const keyTop = roundCoordinate(SILL.overhang * DEPTH.dy + KEY.gap);
  const before = wrapLines(beforeLabel, { style: style.description, maxWidth: TRAIT.maxWidth * 2, wordCap: Infinity, measureText });
  const after = wrapLines(afterLabel, { style: style.description, maxWidth: TRAIT.maxWidth * 2, wordCap: Infinity, measureText });
  const glyphY = roundCoordinate(keyTop + style.description.lineSpacing / 2);
  const beforeX = MARK.half * 2 + KEY.glyphGap;
  const arrowX = roundCoordinate(beforeX + before.width + KEY.itemGap);
  const afterX = roundCoordinate(arrowX + KEY.arrow + KEY.glyphGap);
  return {
    column, row,
    key: { top: keyTop, glyphY, before, after, beforeX, arrowX, afterX },
    bounds: [[0, keyTop], [afterX + after.width, keyTop + Math.max(before.height, after.height)]],
  };
}

const travels = ({ from, to }) => Math.abs(to - from) >= MARK.minTravel;
const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

function EarlierMarks({ earlier, color }) {
  const { column, row, key } = earlier;
  const { half, depth } = MARK;
  const towardColumn = Math.sign(column.to - column.from), towardRow = Math.sign(row.to - row.from);
  return <g>
    <polygon points={pointsText([[column.from - half, column.at - depth / 2], [column.from + half, column.at - depth / 2], [column.from, column.at + depth / 2]])} fill={color} />
    {travels(column) && <Connector x1={column.from + towardColumn * (half + 2)} y1={column.at} x2={column.to} y2={column.at} color={color} lineWidth={MARK.lineWidth} head />}
    <polygon points={pointsText([[row.at - depth / 2, row.from - half], [row.at - depth / 2, row.from + half], [row.at + depth / 2, row.from]])} fill={color} />
    {travels(row) && <Connector x1={row.at} y1={row.from + towardRow * (half + 2)} x2={row.at} y2={row.to} color={color} lineWidth={MARK.lineWidth} head />}
    <polygon points={pointsText([[0, key.glyphY - depth / 2], [half * 2, key.glyphY - depth / 2], [half, key.glyphY + depth / 2]])} fill={color} />
    <TextLines textLines={key.before} x={key.beforeX} y={key.top} />
    <Connector x1={key.arrowX} y1={key.glyphY} x2={key.arrowX + KEY.arrow} y2={key.glyphY} color={color} lineWidth={MARK.lineWidth} head />
    <TextLines textLines={key.after} x={key.afterX} y={key.top} />
  </g>;
}

function Pane({ pane, color, theme }) {
  const fill = mixHex(color, theme.colors.surface, PANE.tint);
  const xs = pane.glass.map((point) => point[0]), ys = pane.glass.map((point) => point[1]);
  const [left, top, width, height] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const clip = scopedId("johari-pane", [pane.index, left, top, width, height]);
  const sheen = scopedId("johari-glass", [fill.replace("#", ""), theme.colors.surface.replace("#", "")]);
  const band = (start, share, opacity, key) => {
    const x0 = left + width * start, x1 = x0 + width * share, lean = height * REFLECTION.lean;
    return <polygon key={key} points={pointsText([[x0, top], [x1, top], [x1 - lean, top + height], [x0 - lean, top + height]].map((point) => point.map(roundCoordinate)))} fill={theme.colors.surface} fillOpacity={opacity} />;
  };
  return <g>
    <defs>
      <clipPath id={clip}><polygon points={pointsText(pane.glass)} /></clipPath>
      <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mixHex(fill, theme.colors.surface, PANE.sheen)} />
        <stop offset="1" stopColor={fill} />
      </linearGradient>
    </defs>
    <polygon points={pointsText(pane.glass)} fill={`url(#${sheen})`} fillOpacity={PANE.opacity} />
    {theme.mode !== "dark" && <g clipPath={`url(#${clip})`}>
      {band(REFLECTION.start, REFLECTION.width, REFLECTION.opacity, "wide")}
      {band(REFLECTION.start + REFLECTION.width + REFLECTION.gap, REFLECTION.thin, REFLECTION.thinOpacity, "thin")}
    </g>}
  </g>;
}

function PaneText({ pane, color, theme }) {
  return <g>
    <TextLines textLines={pane.name} x={pane.x} y={pane.y + (pane.header - pane.name.height) / 2} textColor={accentShade(color, theme)} />
    <TextLines textLines={pane.count} x={pane.right} y={pane.y + (pane.header - pane.count.height) / 2} anchor="end" textColor={theme.colors.strong} />
    {pane.traitsAt.map(({ line, y }, index) => <g key={index}>
      <Bullet x={pane.x} y={y} lineSpacing={line.style.lineSpacing} color={accentShade(color, theme)} />
      <TextLines textLines={line} x={pane.x + BULLET_GEOMETRY.dot.width + BULLET.gap} y={y} textColor={theme.colors.strong} />
    </g>)}
  </g>;
}

export function JohariWindowBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(QUADRANTS.length, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const frame = theme.colors.edge;
  return <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
    <StyleSolid faces={layout.sill} color={frame} treatment={paint} />
    {layout.back.map((faces, index) => <StyleSolid key={index} faces={faces} color={frame} treatment={paint} />)}
    {layout.panes.map((pane) => <Pane key={pane.quadrant} pane={pane} color={colors[pane.index]} theme={theme} />)}
    {layout.front.map((faces, index) => <StyleSolid key={index} faces={faces} color={frame} treatment={paint} />)}
    {layout.panes.map((pane) => <PaneText key={pane.quadrant} pane={pane} color={colors[pane.index]} theme={theme} />)}
    {[...layout.columnBrackets, ...layout.rowBrackets].map(({ x, y, bracket }, index) => <Bracket key={index} bracket={bracket} x={x} y={y} textColor={theme.colors.body} />)}
    {layout.earlier && <EarlierMarks earlier={layout.earlier} color={theme.colors.body} />}
  </g>;
}
