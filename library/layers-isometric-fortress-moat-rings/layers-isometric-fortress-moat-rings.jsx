import React from "react";
import {
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, contactShadow, cylinderFaces, evenCeil, insidePolygon,
  isometricProjection, mixHex, prismFaces, roundCoordinate, spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A raised view: floor depth recedes unitY per unit, heights rise unitZ per unit, so the channels stay open to the eye.
const VIEW = Object.freeze({ unitX: 0.62, unitY: 0.45, unitZ: 0.55 });
// Floor half-sizes and heights in grid units: the island's half-size and the tops of land and water; each band's width
// and top by kind (land is the outer bank).
const GROUND = Object.freeze({ island: 60, land: 10, water: 5 });
const BAND = Object.freeze({ wall: { width: 12, height: 18 }, water: { width: 30, height: GROUND.water }, land: { width: 9, height: GROUND.land } });
// The keep: a body of half-size body and height bodyHeight on the island, a turret at each roof corner (inset from the
// edge) and a taller central tower, each with a cone roof flaring past it.
const KEEP = Object.freeze({
  body: 38, bodyHeight: 42,
  turret: { radius: 8, inset: 9, height: 22, roof: 18, flare: 2.5 },
  tower: { radius: 15, height: 34, roof: 26, flare: 3.5 },
  roofTip: 0.6,
});
// Ripples on a moat: strokes this long along each arm at these fractions of it, swaying sway across the arm, set off
// to alternate sides by shift of the band's width.
const RIPPLE = Object.freeze({ length: 14, at: [0.3, 0.72], sway: 1.4, shift: 0.18, samples: 8, width: 1.25, opacity: 0.8 });
// Labels stand gap px beyond the fortress, text columns between minText and maxText wide, spread at least spread apart;
// the hub's label sits hubGap px above its tower; a ring's anchor needs clearance px of visible top around it.
const LABEL = Object.freeze({ gap: 40, maxText: 210, hubText: 260, titleGap: 3, spread: 16, hubGap: 22, dot: 3, clearance: 3 });
// Material mixes: land and walls are stone from the theme's rule role, water and the keep take the accent.
const TONE = Object.freeze({ land: 0.45, wall: 0.22, water: 0.5, keep: 0.06 });

// How finely a ring's centerline is searched for a visible leader start.
const ANCHOR_STEPS = 60;

const kindOf = (index, count) => ((count - 1 - index) % 2 === 0 ? "water" : "wall");

// The two halves of a square band between half-sizes inner and outer, split along the page's vertical through its left
// and right corners: the back half paints before everything inside it, the front half after. Each half's visible sides
// stand apart on the page, so prismFaces needs no order among them; the back half's cut faces, which the front half
// covers, are dropped so no lit rim runs along the seam.
function bandHalves(inner, outer) {
  return {
    back: [[outer, -outer], [-outer, -outer], [-outer, outer], [-inner, inner], [-inner, -inner], [inner, -inner]],
    front: [[-outer, outer], [outer, outer], [outer, -outer], [inner, -inner], [inner, inner], [-inner, inner]],
  };
}

// The arms of a band half as runs along its centerline: the back half's arms meet at the far corner, the front's at the
// near one.
function halfArms(half, middle) {
  return half === "back"
    ? [[[middle, -middle], [-middle, -middle]], [[-middle, -middle], [-middle, middle]]]
    : [[[-middle, middle], [middle, middle]], [[middle, middle], [middle, -middle]]];
}

function ripples(project, half, inner, outer) {
  const middle = (inner + outer) / 2, offset = (outer - inner) * RIPPLE.shift;
  return halfArms(half, middle).flatMap(([[u0, v0], [u1, v1]]) => {
    const along = [(u1 - u0) / (2 * middle), (v1 - v0) / (2 * middle)], across = [along[1], -along[0]];
    return RIPPLE.at.map((at, index) => {
      const side = index % 2 ? 1 : -1, start = at * 2 * middle - RIPPLE.length / 2;
      return Array.from({ length: RIPPLE.samples + 1 }, (_, step) => {
        const distance = start + (step / RIPPLE.samples) * RIPPLE.length;
        const sway = side * offset + RIPPLE.sway * Math.sin((step / RIPPLE.samples) * 2 * Math.PI);
        return project([u0 + along[0] * distance + across[0] * sway, v0 + along[1] * distance + across[1] * sway, GROUND.water]);
      });
    });
  });
}

// Everything the fortress paints, back to front: back halves from the outermost band in, the island and its keep, then
// front halves from the innermost band out. Each entry names its material and, for a ring, the ring it belongs to.
function fortressPieces(project, bands) {
  const solid = (material, faces, ring) => ({ material, faces, ring });
  const halves = (half) => bands.map((band) => {
    const polygon = bandHalves(band.inner, band.outer)[half], faces = prismFaces(project, polygon, 0, BAND[band.kind].height);
    const cuts = [[-band.outer, band.outer], [-band.inner, band.inner], [band.inner, -band.inner], [band.outer, -band.outer]].map(([u, v]) => project([u, v, 0]).join(","));
    const onCut = (side) => side.points.slice(0, 2).every((point) => cuts.includes(point.join(",")));
    return {
      ...solid(band.kind, { ...faces, sides: faces.sides.filter((side) => !onCut(side)) }, band.ring),
      ripples: band.kind === "water" ? ripples(project, half, band.inner, band.outer) : [],
    };
  });
  const back = halves("back").reverse(), front = halves("front");
  const island = GROUND.island, body = KEEP.body, base = GROUND.land + KEEP.bodyHeight, corner = body - KEEP.turret.inset;
  const square = (half) => [[-half, -half], [half, -half], [half, half], [-half, half]];
  const tower = ([u, v], { radius, height, roof, flare }) => [
    solid("keep", cylinderFaces(project, [u, v, base], radius, height)),
    solid("keep", cylinderFaces(project, [u, v, base + height], radius + flare, roof, KEEP.roofTip)),
  ];
  const towers = [
    [[-corner, -corner], KEEP.turret], [[-corner, corner], KEEP.turret], [[corner, -corner], KEEP.turret], [[0, 0], KEEP.tower], [[corner, corner], KEEP.turret],
  ];
  return [
    ...back,
    solid("land", prismFaces(project, square(island), 0, GROUND.land)),
    solid("keep", prismFaces(project, square(body), GROUND.land, KEEP.bodyHeight)),
    ...towers.flatMap(([at, size]) => tower(at, size)),
    ...front,
  ];
}

const facePolygons = (faces) => [...faces.sides.map((side) => side.points), faces.top];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// Where a ring's leader starts: the first point along its top's centerline, from its corner on the label's side toward
// the front corner, that the ring's own top holds and nothing painted after it covers, with clearance to spare.
function ringAnchor(project, pieces, band, side) {
  const middle = (band.inner + band.outer) / 2, height = BAND[band.kind].height;
  const index = pieces.findLastIndex((piece) => piece.ring === band.ring), top = pieces[index].faces.top;
  const covers = pieces.slice(index + 1).flatMap((later) => facePolygons(later.faces));
  const offsets = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * LABEL.clearance, y * LABEL.clearance]);
  for (let step = 0; step <= ANCHOR_STEPS; step++) {
    const along = -middle + (2 * middle * step) / ANCHOR_STEPS;
    const [x, y] = project(side < 0 ? [along, middle, height] : [middle, along, height]);
    const probes = offsets.map(([dx, dy]) => [x + dx, y + dy]);
    if (probes.every((probe) => insidePolygon(probe, [top]) && !covers.some((cover) => insidePolygon(probe, [cover])))) return [roundCoordinate(x), roundCoordinate(y)];
  }
  throw new Error(`Ring ${band.ring} shows no top for its leader`);
}

export function layoutFortressMoat({ hub, rings }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const block = (item, maxWidth) => {
    const title = wrapLines(item.title, { style: style.title, maxWidth, wordCap: Infinity, measureText });
    const description = wrapLines(item.description, { style: TYPE_SCALE.small, maxWidth, wordCap: Infinity, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LABEL.titleGap + description.height };
  };
  const hubText = block(hub, LABEL.hubText), ringTexts = rings.map((ring) => block(ring, LABEL.maxText));
  const sideOf = (index) => (index % 2 === 0 ? -1 : 1);
  const columnWidth = (side) => Math.max(0, ...ringTexts.filter((_, index) => sideOf(index) === side).map((text) => text.width));

  let reach = GROUND.island;
  const bands = rings.map((_, ring) => {
    const kind = kindOf(ring, rings.length), inner = reach;
    reach += BAND[kind].width;
    return { ring, kind, inner, outer: reach };
  });
  bands.push({ kind: "land", inner: reach, outer: reach + BAND.land.width });
  const outer = reach + BAND.land.width;

  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const drawn = extentOf(fortressPieces(draft, bands).flatMap((piece) => facePolygons(piece.faces)).flat());
  const leftWidth = columnWidth(-1), rightWidth = columnWidth(1);
  const originX = padding + Math.max(leftWidth + LABEL.gap, (hubText.width - (drawn.maxX - drawn.minX)) / 2) - drawn.minX;
  const originY = padding + hubText.height + LABEL.hubGap - drawn.minY;
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const pieces = fortressPieces(project, bands);
  const fortress = { left: originX + drawn.minX, right: originX + drawn.maxX, top: originY + drawn.minY, bottom: originY + drawn.maxY };
  const tall = fortress.bottom + padding;
  const anchors = rings.map((_, ring) => ringAnchor(project, pieces, bands[ring], sideOf(ring)));
  const labels = [-1, 1].flatMap((side) => {
    const members = rings.map((_, ring) => ring).filter((ring) => sideOf(ring) === side);
    const middle = members.reduce((sum, ring) => sum + anchors[ring][1], 0) / members.length;
    const tops = spreadLabels(members.map((ring, order) => ({ center: middle + order, height: ringTexts[ring].height })), { top: padding, gap: LABEL.spread });
    return members.map((ring, order) => {
      const text = ringTexts[ring], top = tops[order];
      const x = side < 0 ? fortress.left - LABEL.gap : fortress.right + LABEL.gap;
      return {
        ring, text, anchor: side < 0 ? "end" : "start", x: roundCoordinate(x), titleY: top, descriptionY: top + text.title.height + LABEL.titleGap, bottom: top + text.height,
        leader: { from: anchors[ring], to: [roundCoordinate(x + (side < 0 ? 6 : -6)), roundCoordinate(top + text.title.height / 2)] },
      };
    });
  });
  const hubTip = project([0, 0, GROUND.land + KEEP.bodyHeight + KEEP.tower.height + KEEP.tower.roof]);
  const hubLabel = {
    text: hubText, x: roundCoordinate(hubTip[0]), titleY: padding, descriptionY: padding + hubText.title.height + LABEL.titleGap,
    leader: { from: [roundCoordinate(hubTip[0]), roundCoordinate(hubTip[1] - 4)], to: [roundCoordinate(hubTip[0]), roundCoordinate(padding + hubText.height + 6)] },
  };
  const right = Math.max(fortress.right + LABEL.gap + rightWidth, hubTip[0] + hubText.width / 2);
  return {
    width: evenCeil(right + padding),
    height: evenCeil(Math.max(tall, ...labels.map((label) => label.bottom + padding))),
    shadow: contactShadow(project, [[-outer, -outer], [outer, -outer], [outer, outer], [-outer, outer]], 0, 2),
    pieces, labels, hubLabel,
  };
}

export function FortressMoatBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const materials = {
    land: mixHex(colors.rule, colors.surface, TONE.land),
    wall: mixHex(colors.rule, colors.muted, TONE.wall),
    water: mixHex(accent, colors.surface, TONE.water),
    keep: mixHex(accent, colors.surface, TONE.keep),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const anchorFill = (ring) => textOn(mixHex(materials[layout.pieces.find((piece) => piece.ring === ring).material], colors.surface, 0.35));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow points={layout.shadow} kind="contact" />
    {layout.pieces.map((piece, index) => <g key={index}>
      <StyleSolid faces={piece.faces} color={materials[piece.material]} treatment={paint} />
      {piece.ripples?.map((points, at) => (
        <polyline key={at} points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={RIPPLE.opacity} strokeWidth={RIPPLE.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>)}
    <Connector x1={layout.hubLabel.leader.from[0]} y1={layout.hubLabel.leader.from[1]} x2={layout.hubLabel.leader.to[0]} y2={layout.hubLabel.leader.to[1]} color={colors.muted} lineWidth={1} />
    {layout.labels.map((label) => <g key={label.ring}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={anchorFill(label.ring)} />
    </g>)}
    <TextLines textLines={layout.hubLabel.text.title} x={layout.hubLabel.x} y={layout.hubLabel.titleY} anchor="middle" textColor={accentShade(accent, theme)} />
    <TextLines textLines={layout.hubLabel.text.description} x={layout.hubLabel.x} y={layout.hubLabel.descriptionY} anchor="middle" textColor={colors.muted} />
    {layout.labels.map((label) => <g key={label.ring}>
      <TextLines textLines={label.text.title} x={label.x} y={label.titleY} anchor={label.anchor} textColor={colors.strong} />
      <TextLines textLines={label.text.description} x={label.x} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
  </g>;
}
