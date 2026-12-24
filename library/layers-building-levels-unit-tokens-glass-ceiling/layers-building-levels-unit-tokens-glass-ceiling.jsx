import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, countShareText, cylinderFaces, evenCeil,
  isometricPaintOrder, isometricProjection, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across and down the floor: a slightly lower eye than isometric, so a storey shows its back row
// under less headroom; a unit of height spans as many page px as an isometric floor edge.
const VIEW = Object.freeze({ unitX: 16, unitY: 8 });
const UNIT_Z = (VIEW.unitX * 2) / Math.sqrt(3);
// Tokens stand pitch apart along a row, with groupGap more after every groupOf tokens so a row counts in fives; the
// other group's tokens are cubes of edge cube, the tracked group's cylinders of radius, both height tall.
const TOKEN = Object.freeze({ pitch: 1, groupGap: 0.4, groupOf: 5, cube: 0.56, radius: 0.3, height: 0.7 });
// Row centers across the floor: the other group's row at the back, the tracked group's at the front.
const ROW = Object.freeze({ other: 0.6, tracked: 1.6 });
// The floor is depth deep and its rows start endMargin in from each end; back walls are wall thick, slabs slab thick,
// and each storey leaves clearance above what the slab over it would otherwise hide, its height rounded up to a whole
// number of steps so slab and wall heights add up exactly.
const HALL = Object.freeze({ depth: 2.2, endMargin: 0.5, wall: 0.2, slab: 0.375, clearance: 0.2, step: 1 / 8 });
// The ground slab's contact shadow spreads this many grid units around its footprint.
const SHADOW = Object.freeze({ contact: 0.12 });
// Ledger columns sit reach px right of the building, columnGap apart; leaders stop leaderGap short of the ledger and
// start in a dot; rows keep spread px apart and wrap level names at labelWidth (wordCap for one long word).
const LEDGER = Object.freeze({ reach: 30, columnGap: 18, leaderGap: 8, spread: 6, labelWidth: 150, wordCap: 220, headerGap: 8, dot: 3, calloutWidth: 230 });
// The key sits gap px below the building, each swatch swatchGap before its text and entries itemGap apart.
const KEY = Object.freeze({ gap: 16, swatchGap: 6, itemGap: 18 });
// Glass faces let what lies behind show through: sides and top at these opacities, with a light rim.
const GLASS = Object.freeze({ top: 0.2, side: 0.38, rim: 1.2, edge: 0.9 });

const projectionAt = (x, y) => isometricProjection({ x, y, ...VIEW, unitZ: UNIT_Z });

// Where the nth token of a row stands along the floor, measured from the page-left end.
const tokenOffset = (index) => HALL.endMargin + index * TOKEN.pitch + Math.floor(index / TOKEN.groupOf) * TOKEN.groupGap;

// The share's exact fall from the level below to the level above as a fraction, so ties and the largest compare exactly.
function shareFall(below, above) {
  const belowTotal = BigInt(below.trackedCount + below.otherCount), aboveTotal = BigInt(above.trackedCount + above.otherCount);
  return { numerator: BigInt(below.trackedCount) * aboveTotal - BigInt(above.trackedCount) * belowTotal, denominator: belowTotal * aboveTotal };
}

// The levels whose floor is glass: every boundary where the tracked share falls by the largest amount.
export function glassBoundaries(levels) {
  const falls = levels.slice(1).map((level, index) => ({ level: index + 1, ...shareFall(levels[index], level) }));
  const largest = falls.reduce((best, fall) => (fall.numerator * best.denominator > best.numerator * fall.denominator ? fall : best));
  return largest.numerator > 0n ? falls.filter((fall) => fall.numerator * largest.denominator === largest.numerator * fall.denominator) : [];
}

// A positive fall in share points, rounded half up to a tenth.
const fallText = ({ numerator, denominator }) => (Number((2000n * numerator + denominator) / (2n * denominator)) / 10).toFixed(1);

function buildHall(levels, markValue) {
  const longest = Math.max(1, ...levels.flatMap((level) => [level.trackedCount, level.otherCount].map((count) => count / markValue)));
  const length = tokenOffset(longest - 1) + TOKEN.pitch + HALL.endMargin;
  const headroom = TOKEN.height + (2 * (HALL.depth - (ROW.other - TOKEN.cube / 2)) * VIEW.unitY) / UNIT_Z + HALL.clearance;
  const storey = Math.ceil((HALL.slab + headroom) / HALL.step) * HALL.step;
  const glass = new Set(glassBoundaries(levels).map((fall) => fall.level));
  const slabAt = (index) => ({ kind: index > 0 && index < levels.length && glass.has(index) ? "glass" : "slab", at: [-HALL.wall, -HALL.wall, index * storey], size: [HALL.depth + HALL.wall, length + HALL.wall, HALL.slab] });
  const parts = [];
  levels.forEach((level, index) => {
    const floor = index * storey + HALL.slab, height = storey - HALL.slab;
    parts.push(slabAt(index));
    parts.push({ kind: "wall", at: [-HALL.wall, 0, floor], size: [HALL.wall, length, height] });
    parts.push({ kind: "wall", at: [-HALL.wall, -HALL.wall, floor], size: [HALL.depth + HALL.wall, HALL.wall, height] });
    const row = (count, center, kind, edge) => Array.from({ length: count / markValue }, (_, token) => ({
      kind, at: [center - edge / 2, length - tokenOffset(token) - TOKEN.pitch / 2 - edge / 2, floor], size: [edge, edge, TOKEN.height],
    }));
    parts.push(...row(level.otherCount, ROW.other, "other", TOKEN.cube), ...row(level.trackedCount, ROW.tracked, "tracked", TOKEN.radius * 2));
  });
  parts.push(slabAt(levels.length));
  return {
    parts: isometricPaintOrder(parts), length, storey, glass,
    footprint: [[-HALL.wall, -HALL.wall], [HALL.depth, -HALL.wall], [HALL.depth, length], [-HALL.wall, length]],
    rowAnchors: levels.map((_, index) => [HALL.depth, 0, index * storey + HALL.slab + TOKEN.height / 2]),
    glassAnchors: [...glass].map((level) => ({ level, point: [HALL.depth, -HALL.wall, level * storey + HALL.slab / 2] })),
  };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function projectHall(hall, project) {
  const parts = hall.parts.map((part) => ({ ...part, origin: project(part.at), faces: boxFaces(project, part.at, part.size) }));
  const contact = contactShadow(project, hall.footprint, 0, SHADOW.contact);
  const extent = extentOf([...parts.flatMap((part) => [part.faces.top, part.faces.left, part.faces.right].flat()), ...contact]);
  return { parts, contact, extent, rowAnchors: hall.rowAnchors.map(project), glassAnchors: hall.glassAnchors.map((anchor) => ({ level: anchor.level, point: project(anchor.point) })) };
}

// The token prototypes at the projection's origin, instanced at each token's projected corner.
function tokenFaces() {
  const project = projectionAt(0, 0), radius = TOKEN.radius;
  return {
    tracked: cylinderFaces(project, [radius, radius, 0], radius, TOKEN.height),
    other: boxFaces(project, [0, 0, 0], [TOKEN.cube, TOKEN.cube, TOKEN.height]),
  };
}

export function layoutGlassCeilingBuilding(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { levels, markValue, unit, trackedLabel, otherLabel } = parameters;
  const format = amountFormatter([markValue, ...levels.flatMap((level) => [level.trackedCount, level.otherCount])], undefined, localize.language);
  const hall = buildHall(levels, markValue);
  const wrap = (text, textStyle, maxWidth = LEDGER.labelWidth) => wrapLines(text, { style: textStyle, maxWidth, wordCap: Infinity, measureText });
  const shares = levels.map((level) => countShareText(level.trackedCount, level.trackedCount + level.otherCount, localize.language));

  const rows = levels.map((level, index) => ({
    label: wrap(level.label, style.title), tracked: wrap(format(level.trackedCount), style.title), other: wrap(format(level.otherCount), style.title), share: wrap(shares[index], style.title),
  }));
  const headers = {
    label: wrapEyebrow(localize("Level"), { maxWidth: LEDGER.labelWidth, wordCap: LEDGER.wordCap, measureText }),
    tracked: wrap(trackedLabel, TYPE_SCALE.smallStrong, LEDGER.wordCap), other: wrap(otherLabel, TYPE_SCALE.smallStrong, LEDGER.wordCap),
    share: wrap(localize("{0} share", [trackedLabel]), TYPE_SCALE.smallStrong, LEDGER.wordCap),
  };
  const columnWidth = (part) => Math.ceil(Math.max(headers[part].width, ...rows.map((row) => row[part].width)));
  const widths = { label: columnWidth("label"), tracked: columnWidth("tracked"), other: columnWidth("other"), share: columnWidth("share") };
  const headerHeight = Math.max(...Object.values(headers).map((lines) => lines.height));

  const falls = glassBoundaries(levels).map((fall) => ({
    level: fall.level,
    eyebrow: wrapEyebrow(localize("Glass ceiling"), { maxWidth: LEDGER.calloutWidth, wordCap: LEDGER.wordCap, measureText }),
    text: wrap(localize("{0} share falls from {1} to {2}, down {3} points", [trackedLabel, shares[fall.level - 1], shares[fall.level], localize.decimal(fallText(fall))]), TYPE_SCALE.small, LEDGER.calloutWidth),
  }));

  const draft = projectHall(hall, projectionAt(0, 0));
  const project = projectionAt(padding - draft.extent.minX, padding + headerHeight + LEDGER.headerGap - draft.extent.minY);
  const solids = projectHall(hall, project);
  const labelLeft = Math.ceil(solids.extent.maxX + LEDGER.reach);
  const trackedRight = labelLeft + widths.label + LEDGER.columnGap + widths.tracked;
  const otherRight = trackedRight + LEDGER.columnGap + widths.other;
  const shareRight = otherRight + LEDGER.columnGap + widths.share;

  const rowHeight = (row) => Math.max(row.label.height, row.tracked.height);
  const blocks = [
    ...rows.map((row, index) => ({ center: solids.rowAnchors[index][1], height: rowHeight(row) })),
    ...falls.map((fall) => ({ center: solids.glassAnchors.find((anchor) => anchor.level === fall.level).point[1], height: fall.eyebrow.height + fall.text.height })),
  ];
  const tops = spreadLabels(blocks, { top: padding + headerHeight + LEDGER.headerGap, gap: LEDGER.spread });
  const titleMiddle = style.title.lineSpacing / 2;
  const ledgerRows = rows.map((row, index) => ({
    ...row, top: roundCoordinate(tops[index]), anchor: solids.rowAnchors[index], leaderY: roundCoordinate(tops[index] + titleMiddle),
  }));
  const callouts = falls.map((fall, index) => {
    const top = tops[rows.length + index];
    return { ...fall, top: roundCoordinate(top), textTop: roundCoordinate(top + fall.eyebrow.height), anchor: solids.glassAnchors.find((anchor) => anchor.level === fall.level).point, leaderY: roundCoordinate(top + fall.eyebrow.height / 2) };
  });
  const headerTop = roundCoordinate(Math.min(...tops) - LEDGER.headerGap - headerHeight);

  const swatches = tokenFaces(), swatchExtents = { tracked: extentOf([swatches.tracked.top, ...swatches.tracked.sides.map((side) => side.points)].flat()), other: extentOf([swatches.other.top, swatches.other.left, swatches.other.right].flat()) };
  const keyTop = solids.extent.maxY + KEY.gap, keyStyle = TYPE_SCALE.small;
  const keyRow = Math.max(keyStyle.lineSpacing, ...Object.values(swatchExtents).map((extent) => extent.maxY - extent.minY));
  let keyX = solids.extent.minX;
  const keyEntries = [["tracked", trackedLabel], ["other", otherLabel], [null, localize("Each token = {0} {1}; shares and fall rounded to 0.1", [format(markValue), unit])]].map(([kind, text]) => {
    const lines = wrapLines(text, { style: keyStyle, maxWidth: LEDGER.wordCap * 2, wordCap: Infinity, measureText });
    let swatch = null;
    if (kind) {
      const extent = swatchExtents[kind];
      swatch = { kind, at: [roundCoordinate(keyX - extent.minX), roundCoordinate(keyTop + (keyRow - (extent.maxY - extent.minY)) / 2 - extent.minY)] };
      keyX += extent.maxX - extent.minX + KEY.swatchGap;
    }
    const entry = { swatch, lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyRow - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });

  const right = Math.max(shareRight, keyX - KEY.itemGap, ...callouts.map((callout) => labelLeft + Math.max(callout.eyebrow.width, callout.text.width)));
  const bottom = Math.max(keyTop + keyRow, ...ledgerRows.map((row) => row.top + rowHeight(row)), ...callouts.map((callout) => callout.textTop + callout.text.height));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    solids, swatches, ledgerRows, callouts, headers, headerTop, keyEntries,
    columns: { labelLeft, trackedRight, otherRight, shareRight },
  };
}

function GlassSlab({ faces, accent }) {
  const { colors } = useTheme();
  const points = (polygon) => polygon.map((point) => point.join(",")).join(" ");
  const [, right, front, left] = faces.top;
  return <g>
    {[faces.left, faces.right].map((side, index) => <polygon key={index} points={points(side)} fill={accent} fillOpacity={GLASS.side} stroke={colors.surface} strokeWidth={GLASS.rim} strokeLinejoin="round" />)}
    <polygon points={points(faces.top)} fill={accent} fillOpacity={GLASS.top} stroke={colors.surface} strokeWidth={GLASS.rim} strokeLinejoin="round" />
    <polyline points={points([left, front, right])} fill="none" stroke={accent} strokeOpacity={GLASS.edge} strokeWidth={GLASS.rim} strokeLinejoin="round" />
  </g>;
}

export function GlassCeilingBuildingBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, swatches, columns, headers } = layout;
  const tokenId = (kind) => scopedId("glass-ceiling-token", [kind, kind === "tracked" ? accent : colors.muted, TOKEN.radius, TOKEN.cube, TOKEN.height, VIEW.unitX]);
  const shareInk = accentShade(accent, theme);
  return <g>
    <defs>
      <g id={tokenId("tracked")}><StyleSolid faces={swatches.tracked} color={accent} treatment={paint} /></g>
      <g id={tokenId("other")}><StyleSolid faces={swatches.other} color={colors.muted} treatment={paint} /></g>
    </defs>
    <SolidShadow points={solids.contact} kind="contact" />
    {solids.parts.map((part, index) => {
      if (part.kind === "tracked" || part.kind === "other") return <use key={index} href={`#${tokenId(part.kind)}`} x={part.origin[0]} y={part.origin[1]} />;
      if (part.kind === "glass") return <GlassSlab key={index} faces={part.faces} accent={accent} />;
      return <StyleSolid key={index} faces={part.faces} color={part.kind === "wall" ? colors.soft : colors.edge} treatment={paint} />;
    })}
    <TextLines textLines={headers.label} x={columns.labelLeft} y={layout.headerTop} textColor={colors.muted} />
    <TextLines textLines={headers.tracked} x={columns.trackedRight} y={layout.headerTop} anchor="end" textColor={colors.muted} />
    <TextLines textLines={headers.other} x={columns.otherRight} y={layout.headerTop} anchor="end" textColor={colors.muted} />
    <TextLines textLines={headers.share} x={columns.shareRight} y={layout.headerTop} anchor="end" textColor={colors.muted} />
    {layout.ledgerRows.map((row, index) => <g key={index}>
      <Connector x1={row.anchor[0] + LEDGER.dot} y1={row.anchor[1]} x2={columns.labelLeft - LEDGER.leaderGap} y2={row.leaderY} color={colors.muted} lineWidth={1} />
      <circle cx={row.anchor[0]} cy={row.anchor[1]} r={LEDGER.dot} fill={colors.strong} />
      <TextLines textLines={row.label} x={columns.labelLeft} y={row.top} textColor={colors.strong} />
      <TextLines textLines={row.tracked} x={columns.trackedRight} y={row.top} anchor="end" textColor={colors.body} />
      <TextLines textLines={row.other} x={columns.otherRight} y={row.top} anchor="end" textColor={colors.body} />
      <TextLines textLines={row.share} x={columns.shareRight} y={row.top} anchor="end" textColor={shareInk} />
    </g>)}
    {layout.callouts.map((callout, index) => <g key={index}>
      <Connector x1={callout.anchor[0] + LEDGER.dot} y1={callout.anchor[1]} x2={columns.labelLeft - LEDGER.leaderGap} y2={callout.leaderY} color={accent} lineWidth={1} />
      <circle cx={callout.anchor[0]} cy={callout.anchor[1]} r={LEDGER.dot} fill={accent} />
      <TextLines textLines={callout.eyebrow} x={columns.labelLeft} y={callout.top} textColor={shareInk} />
      <TextLines textLines={callout.text} x={columns.labelLeft} y={callout.textTop} textColor={colors.body} />
    </g>)}
    {layout.keyEntries.map((entry, index) => <g key={index}>
      {entry.swatch && <use href={`#${tokenId(entry.swatch.kind)}`} x={entry.swatch.at[0]} y={entry.swatch.at[1]} />}
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
