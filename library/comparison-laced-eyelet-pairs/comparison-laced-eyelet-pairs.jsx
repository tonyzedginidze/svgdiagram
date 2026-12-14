import React from "react";
import {
  SolidShadow, StyleShape, StyleSolid, TitleBlock, TextLines, contactShadow, evenCeil, extrusionFaces, intersectParts, mixHex, prismFaceFills, roundCoordinate, styleGeometry,
  scopedId, styleText, unionParts, useTheme, visibleParts, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The board lies in the page (u right, v down); height z rises toward the viewer and shows as this page offset per
// unit, up and to the left, so raised parts show their lower right walls.
const VIEW = Object.freeze({ x: -0.2, y: -0.5 });
// Each eyelet ring is outer in radius around a hole of hole radius, standing height above its stay, sampled samples
// times around, its contact shadow spreading contact.
const RING = Object.freeze({ outer: 22, hole: 11, height: 6, samples: 48, contact: 2 });
// Eyelet centers on the two sides stand span apart; each stay is margin wider than its rings on both sides, reaches end
// past the first and last ring, is height thick, with corners rounded to radius (sampled cornerSamples times).
const STAY = Object.freeze({ span: 150, margin: 10, end: 16, height: 6, radius: 18, cornerSamples: 6 });
// The lace is width wide and thickness thick, its round ends sampled capSamples times; a strand over another casts its
// outline shadow down onto it. Its free ends rise rise of a row pitch above the top row and reach reach of the half span
// past the center, ending in a tip tip long and tipInset narrower on each side, in the neutral tip color.
const LACE = Object.freeze({ width: 16, thickness: 5, capSamples: 10, shadow: 3, rise: 0.9, reach: 0.55, tip: 22, tipInset: 1.5, holeShade: 0.35 });
// Rows stand at least minPitch apart and keep gap between their tallest text blocks.
const ROW = Object.freeze({ minPitch: 76, gap: 22 });
// Each side's text column is at most width wide, gap outside its stay, with its heading headingGap above the first row.
const TEXT = Object.freeze({ width: 220, gap: 18, headingGap: 12 });

const circle = ([u, v], radius) => Array.from({ length: RING.samples }, (_, index) => {
  const angle = (index * 2 * Math.PI) / RING.samples;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});

// A [u, v] rectangle with corners rounded to radius.
function roundedRect(left, top, right, bottom, radius) {
  const corners = [[right - radius, top + radius, -90], [right - radius, bottom - radius, 0], [left + radius, bottom - radius, 90], [left + radius, top + radius, 180]];
  return corners.flatMap(([cu, cv, start]) => Array.from({ length: STAY.cornerSamples + 1 }, (_, step) => {
    const angle = ((start + (step * 90) / STAY.cornerSamples) * Math.PI) / 180;
    return [cu + radius * Math.cos(angle), cv + radius * Math.sin(angle)];
  }));
}

// A straight [u, v] band from a to b, half wide either side, each end rounded or cut square.
function band(a, b, half, { roundStart = true, roundEnd = true } = {}) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], n = [-d[1], d[0]];
  const at = (center, angle) => [center[0] + half * (Math.cos(angle) * d[0] + Math.sin(angle) * n[0]), center[1] + half * (Math.cos(angle) * d[1] + Math.sin(angle) * n[1])];
  const arc = (center, from, round) => (round
    ? Array.from({ length: LACE.capSamples + 1 }, (_, step) => at(center, from - (step * Math.PI) / LACE.capSamples))
    : [at(center, from), at(center, from - Math.PI)]);
  return [...arc(b, Math.PI / 2, roundEnd), ...arc(a, -Math.PI / 2, roundStart)];
}

const silhouette = (faces) => unionParts([faces.top, ...faces.sides.map((side) => side.points)])[0][0];

const shift = (points, [x, y]) => points.map(([px, py]) => [roundCoordinate(px + x), roundCoordinate(py + y)]);
const facePolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];

// Prototypes are drawn around a local origin and placed by page offsets, so identical rings and crossings repeat as
// instances: page offsets are whole u, v steps, since every instance stands at the same height.
const local = ([u, v, z]) => [roundCoordinate(u + z * VIEW.x), roundCoordinate(v + z * VIEW.y)];
const flat = (points, z) => points.map(([u, v]) => local([u, v, z]));

export function layoutLacedEyeletPairs({ leftLabel, rightLabel, rows }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const block = (item) => wrapTitleBlock(item, { maxWidth: TEXT.width, wordCap: Infinity, measureText, style: { title: style.title } });
  const texts = rows.map((row) => ({ left: block(row.left), right: block(row.right) }));
  const headings = [leftLabel, rightLabel].map((label) => wrapEyebrow(label, { maxWidth: TEXT.width, wordCap: Infinity, measureText }));
  const pitch = evenCeil(Math.max(ROW.minPitch, ...texts.map((text) => Math.max(text.left.height, text.right.height) + ROW.gap)));
  const last = rows.length - 1, halfSpan = STAY.span / 2, half = LACE.width / 2;
  const stayTop = STAY.height, ringTop = STAY.height + RING.height, laceTop = ringTop + LACE.thickness;
  const eyelet = (side, row) => [(side === "left" ? -1 : 1) * halfSpan, row * pitch];

  // One eyelet ring around the origin: its contact shadow on the stay, its solid, the opening at its top and the inner
  // wall that opening shows.
  const topHole = flat(circle([0, 0], RING.hole), ringTop);
  const ring = {
    shadow: contactShadow(local, circle([0, 0], RING.outer), stayTop, RING.contact),
    faces: extrusionFaces(local, [circle([0, 0], RING.outer), circle([0, 0], RING.hole)], stayTop, RING.height),
    wall: visibleParts(topHole, [flat(circle([0, 0], RING.hole), stayTop)]),
  };
  const strand = (from, to, ends) => {
    const footprint = band(from, to, half, ends);
    return { footprint, faces: extrusionFaces(local, [footprint], ringTop, LACE.thickness) };
  };
  // The over strand's outline shadow falling down onto the under strand's top.
  const crossing = (under, over) => ({
    under, over, shadows: intersectParts(flat(over.footprint.map(([u, v]) => [u, v + LACE.shadow]), laceTop), under.faces.top).map((rings) => rings[0]),
  });
  // One gap between a row (at the origin) and the next: the strand from the lower left eyelet and the strand from the
  // lower right one cross; the one from the left lies on top across even gaps, the one from the right across odd ones.
  const fromLeft = strand([-halfSpan, pitch], [halfSpan, 0]), fromRight = strand([halfSpan, pitch], [-halfSpan, 0]);
  const gapCrossings = [crossing(fromRight, fromLeft), crossing(fromLeft, fromRight)];
  // Both free ends leave the top row and cross once more, ending in tips.
  const freeEnd = (side) => {
    const [u, v] = eyelet(side, 0), end = [(side === "left" ? 1 : -1) * halfSpan * LACE.reach, v - pitch * LACE.rise];
    const length = Math.hypot(end[0] - u, end[1] - v), tipStart = [end[0] - ((end[0] - u) / length) * LACE.tip, end[1] - ((end[1] - v) / length) * LACE.tip];
    return {
      side, ...strand([u, v], tipStart, { roundEnd: false }),
      tip: extrusionFaces(local, [band(tipStart, end, half - LACE.tipInset, { roundStart: false })], ringTop + LACE.tipInset / 2, LACE.thickness - LACE.tipInset),
    };
  };
  const ends = last % 2 === 0 ? crossing(freeEnd("left"), freeEnd("right")) : crossing(freeEnd("right"), freeEnd("left"));
  const bar = strand(eyelet("left", last), eyelet("right", last));

  const sceneAt = (origin) => {
    const at = ([u, v]) => [roundCoordinate(origin.x + u), roundCoordinate(origin.y + v)];
    const stays = ["left", "right"].map((side) => {
      const [u] = eyelet(side, 0), reach = RING.outer + STAY.margin;
      return extrusionFaces(([pu, pv, z]) => at(local([pu, pv, z])), [roundedRect(u - reach, -RING.outer - STAY.end, u + reach, last * pitch + RING.outer + STAY.end, STAY.radius)], 0, STAY.height);
    });
    const eyelets = rows.flatMap((_, row) => ["left", "right"].map((side) => ({ side, row, at: at(eyelet(side, row)) })));
    const gaps = Array.from({ length: last }, (_, index) => last - 1 - index).map((row) => ({ row, variant: row % 2, at: at([0, row * pitch]) }));
    const placed = (part, offset) => ({ silhouette: shift(silhouette(part.faces), offset), polygons: [...facePolygons(part.faces), ...(part.tip ? facePolygons(part.tip) : [])].map((polygon) => shift(polygon, offset)) });
    const origin0 = at([0, 0]);
    const parts = [
      { ...placed(bar, origin0), touches: [`left-${last}`, `right-${last}`] },
      ...gaps.flatMap(({ row, at: offset }) => [[fromLeft, `left-${row + 1}`, `right-${row}`], [fromRight, `right-${row + 1}`, `left-${row}`]]
        .map(([part, ...touches]) => ({ ...placed(part, offset), touches }))),
      ...[ends.under, ends.over].map((part) => ({ ...placed(part, origin0), touches: [`${part.side}-0`] })),
    ];
    // Where the lace drops into a hole it darkens inside the opening, and the opening's inner wall is drawn over it again.
    const shades = eyelets.flatMap((spot) => {
      const opening = shift(topHole, spot.at);
      return parts.filter((part) => part.touches.includes(`${spot.side}-${spot.row}`)).flatMap((part) => intersectParts(part.silhouette, opening).map((rings) => rings[0]));
    });

    const extentX = (faces) => faces.flatMap((polygon) => polygon.map(([x]) => x));
    const leftEdge = Math.min(...extentX(facePolygons(stays[0]))), rightEdge = Math.max(...extentX(facePolygons(stays[1])));
    const labels = rows.flatMap((_, row) => ["left", "right"].map((side) => {
      const text = texts[row][side], [, y] = at(local([0, row * pitch, ringTop]));
      return { side, text, x: roundCoordinate(side === "left" ? leftEdge - TEXT.gap : rightEdge + TEXT.gap), y: roundCoordinate(y - text.height / 2) };
    }));
    const firstTop = Math.min(labels[0].y, labels[1].y);
    const headingBlocks = headings.map((text, index) => ({ text, anchor: index ? "start" : "end", x: labels[index].x, y: roundCoordinate(firstTop - TEXT.headingGap - text.height) }));
    const rect = (x, y, width, height, anchor) => {
      const left = anchor === "end" ? x - width : x;
      return [[left, y], [left + width, y], [left + width, y + height], [left, y + height]];
    };
    const polygons = [
      ...stays.flatMap(facePolygons),
      ...eyelets.flatMap((spot) => [ring.shadow, ...facePolygons(ring.faces)].map((polygon) => shift(polygon, spot.at))),
      ...parts.flatMap((part) => part.polygons),
      ...labels.map((label) => rect(label.x, label.y, label.text.width, label.text.height, label.side === "left" ? "end" : "start")),
      ...headingBlocks.map((heading) => rect(heading.x, heading.y, heading.text.width, heading.text.height, heading.anchor)),
    ];
    const xs = polygons.flat().map(([x]) => x), ys = polygons.flat().map(([, y]) => y);
    return {
      origin: origin0, stays, eyelets, gaps, shades, labels, headings: headingBlocks,
      bounds: { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) },
    };
  };

  const draft = sceneAt({ x: 0, y: 0 });
  const scene = sceneAt({ x: padding - draft.bounds.left, y: padding - draft.bounds.top });
  return { ...scene, ring, bar, ends, gapCrossings, pitch, width: evenCeil(scene.bounds.right + padding), height: evenCeil(scene.bounds.bottom + padding) };
}

export function LacedEyeletPairsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const laceFills = prismFaceFills(accent, theme), ringFills = prismFaceFills(theme.colors.faint, theme);
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const ringId = scopedId("laced-eyelet-ring", [theme.colors.faint, RING.outer, RING.hole, RING.height]);
  const wallId = scopedId("laced-eyelet-wall", [theme.colors.faint, RING.hole, RING.height]);
  const gapIds = layout.gapCrossings.map((_, variant) => scopedId("laced-eyelet-crossing", [accent, variant, layout.pitch, STAY.span]));
  const strand = (part) => <g>
    <StyleSolid faces={part.faces} color={accent} treatment={treatment} />
    {part.tip && <StyleSolid faces={part.tip} color={theme.colors.muted} treatment={treatment} />}
  </g>;
  const crossing = (cross) => <g>
    {strand(cross.under)}
    {cross.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {strand(cross.over)}
  </g>;
  const [ox, oy] = layout.origin;
  return <g>
    <defs>
      <g id={ringId}>
        <SolidShadow points={layout.ring.shadow} kind="contact" />
        <StyleSolid faces={layout.ring.faces} color={theme.colors.faint} treatment={treatment} />
      </g>
      <g id={wallId}>
        {layout.ring.wall.map((rings, part) => <StyleShape key={part} points={rings[0]} holes={rings.slice(1)} color={ringFills.right} treatment={treatment} radius={0} light="upright" />)}
      </g>
      {layout.gapCrossings.map((cross, variant) => <g key={variant} id={gapIds[variant]}>{crossing(cross)}</g>)}
    </defs>
    {layout.stays.map((faces, index) => <StyleSolid key={index} faces={faces} color={theme.colors.rule} treatment={treatment} />)}
    {layout.eyelets.map((spot) => <use key={`${spot.side}-${spot.row}`} href={`#${ringId}`} x={spot.at[0]} y={spot.at[1]} />)}
    <g transform={`translate(${ox} ${oy})`}>{strand(layout.bar)}</g>
    {layout.gaps.map((gap, index) => <use key={index} href={`#${gapIds[gap.variant]}`} x={gap.at[0]} y={gap.at[1]} />)}
    <g transform={`translate(${ox} ${oy})`}>{crossing(layout.ends)}</g>
    {layout.shades.map((points, index) => <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} fill={mixHex(laceFills.right, theme.colors.strong, LACE.holeShade)} />)}
    {layout.eyelets.map((spot) => <use key={`${spot.side}-${spot.row}`} href={`#${wallId}`} x={spot.at[0]} y={spot.at[1]} />)}
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading.text} x={heading.x} y={heading.y} anchor={heading.anchor} textColor={theme.colors.muted} />)}
    {layout.labels.map((label, index) => <TitleBlock key={index} titleBlock={label.text} x={label.x} y={label.y} anchor={label.side === "left" ? "end" : "start"} />)}
  </g>;
}
