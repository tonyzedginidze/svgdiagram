import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  SolidShadow,
  StyleSolid,
  Surface,
  TITLE_BLOCK_STYLE,
  TitleBlock,
  amountFormatter,
  boxesOverlap,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  mixHex,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  scopedId,
  seriesColors,
  shadowFootprint,
  shareTexts,
  sharesOf,
  spreadLabels,
  styleGeometry,
  styleText,
  sumAmounts,
  unionParts,
  useTheme,
  visibleParts,
  wrapTitleBlock,
  TYPE_SCALE,
} from "svgdiagram-ai/kit";

// One core and its components as one solid: a ring with real height split by thin seams into a sector block per
// component, the first at the back and the rest clockwise, and a cone rising from the ring's hole above every sector.
// Each arc is the component's exact share of the supplied total, or equal (and noted as schematic) without values.
// The cone stands on the plinth inside the hole and is narrow enough (base radius at most the hole's radius over the
// square root of two) that every point of the ring's back half lies behind it and every point of its front half in front
// of it, so the ring paints back to front and the cone over it, clipped to what the front half leaves in view.

// True isometric floor, one page pixel across per grid unit.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// The ring: hole radius, band width and height in grid units, the even seam between sectors in degrees, and how far
// each sector's palette color moves toward the theme's surface for the shared pastel material.
const RING = Object.freeze({ inner: 78, thickness: 50, height: 60, seam: 3, pastel: 0.42 });
// The cone: base and tip radius and height in grid units, its color's move toward the surface, and the contact band.
const CONE = Object.freeze({ baseRadius: 54, tipRadius: 4, height: 188, pastel: 0.18 });
// The round plinth: its thickness and the floor kept clear past every cast shadow.
const PLINTH = Object.freeze({ height: 14, margin: 8 });
const CONTACT_SPREAD = 2;
// A sector's marker: how far in from the outer rim it sits on the top, the half size of the square around it that the
// cone must leave fully in view, the angular step it slides by toward its sector's nearer end when the cone hides it,
// and the angle it keeps from either end.
const ANCHOR = Object.freeze({ inset: 20, clearance: 7, step: 1, endMargin: 3 });
// Satellite labels: wrap width, gap between stacked labels on one side, room between the plinth and a label's leader
// end, and the shortest leader run.
const LABEL = Object.freeze({ maxWidth: 176, rowGap: 14, clearance: 14, leaderRun: 16 });
// The hub's title block over the cone's tip, and the caption under the plinth.
const HUB = Object.freeze({ maxWidth: 230, gap: 12 });
const CAPTION = Object.freeze({ maxWidth: 380 });
const EQUAL_NOTE = "Equal arcs are schematic";
const SHARE_NOTE = "Arc length is each exact share; percentages rounded";
const FRONT = Object.freeze({ start: 90, end: 270 });
const CIRCLE_POINTS = 48;

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0), 0);
const facesOf = (faces) => (faces ? [faces.top, ...faces.sides.map((side) => side.points)] : []);
const floorCircle = (radius) => Array.from({ length: CIRCLE_POINTS }, (_, index) => floorCirclePoint([0, 0], radius, (index * 360) / CIRCLE_POINTS));
const outline = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

// Each sector's floor angles clockwise from the back: equal seams, and every arc its exact share of the turn they leave.
function sectorAngles(shares) {
  const sweep = 360 - shares.length * RING.seam;
  let passed = 0;
  return shares.map((share, index) => {
    const startAngle = RING.seam / 2 + index * RING.seam + passed * sweep;
    passed += share;
    return { startAngle, endAngle: RING.seam / 2 + index * RING.seam + passed * sweep };
  });
}

// A satellite label: the exact value and rounded share as a small eyebrow over the title and description, measured as
// a Callout's text so its leader meets the first line.
function measureLabel({ eyebrow, title, description }, { maxWidth, measureText, style }) {
  const text = wrapTitleBlock({ eyebrow, title, description }, { maxWidth, wordCap: Infinity, measureText, style });
  const first = text.eyebrow ?? text.title;
  return { text, width: text.width + CALLOUT.gap, height: text.height, lineY: first.style.lineSpacing / 2 };
}

export function layoutConeRing({ hub, satellites, measurement }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options), scale = geometry.textScale;
  const style = { ...TITLE_BLOCK_STYLE, title: text.title, description: text.description };
  const values = satellites[0].value === undefined ? null : satellites.map((satellite) => satellite.value);
  const format = values && amountFormatter([...values, sumAmounts(values)], { suffix: measurement.unit }, localize.language);
  const rounded = values && shareTexts(values, localize.language);
  const labels = satellites.map((satellite, index) => measureLabel(
    { eyebrow: values ? `${format(values[index])} · ${rounded[index]}` : undefined, title: satellite.title, description: satellite.description },
    { maxWidth: LABEL.maxWidth * scale, measureText, style },
  ));
  const hubBlock = wrapTitleBlock(hub, { maxWidth: HUB.maxWidth * scale, wordCap: Infinity, measureText, style });
  const caption = values
    ? wrapTitleBlock({ title: `${measurement.label} · ${format(sumAmounts(values))}`, description: localize(SHARE_NOTE) }, { maxWidth: CAPTION.maxWidth * scale, wordCap: CAPTION.maxWidth * scale, measureText, style: { ...style, title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small } })
    : wrapTitleBlock({ title: localize(EQUAL_NOTE) }, { maxWidth: CAPTION.maxWidth * scale, wordCap: CAPTION.maxWidth * scale, measureText, style: { ...style, title: TYPE_SCALE.small } });
  const angles = sectorAngles(values ? sharesOf(values) : satellites.map(() => 1 / satellites.length));
  const inner = RING.inner, outer = RING.inner + RING.thickness;
  const rim = floorCircle(outer);
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const plinth = evenCeil(Math.max(...shadowFootprint(draft, rim, RING.height).map(([u, v]) => Math.hypot(u, v))) + PLINTH.margin);
  const coneFoot = floorCircle(CONE.baseRadius);

  function place(project) {
    const [cx] = project([0, 0, 0]);
    const cone = cylinderFaces(project, [0, 0, 0], CONE.baseRadius, CONE.height, CONE.tipRadius);
    const coneCover = facesOf(cone);
    const clearOfCone = ([x, y]) => {
      const square = [[x - ANCHOR.clearance, y - ANCHOR.clearance], [x + ANCHOR.clearance, y - ANCHOR.clearance], [x + ANCHOR.clearance, y + ANCHOR.clearance], [x - ANCHOR.clearance, y + ANCHOR.clearance]];
      return partsArea(visibleParts(square, coneCover)) >= ringArea(square) * 0.999;
    };
    const sectors = angles.map((sweep, index) => {
      const middle = (sweep.startAngle + sweep.endAngle) / 2;
      const reach = Math.max(0, (sweep.endAngle - sweep.startAngle) / 2 - ANCHOR.endMargin);
      const tries = [0, ...Array.from({ length: Math.floor(reach / ANCHOR.step) }, (_, step) => (step + 1) * ANCHOR.step).flatMap((offset) => [-offset, offset])];
      const anchor = tries.map((offset) => project([...floorCirclePoint([0, 0], outer - ANCHOR.inset, middle + offset), RING.height])).find(clearOfCone);
      if (!anchor) throw new Error(`The cone hides every point of satellite ${index + 1}'s top`);
      const front = { startAngle: Math.max(sweep.startAngle, FRONT.start), endAngle: Math.min(sweep.endAngle, FRONT.end) };
      return {
        ...sweep,
        index,
        faces: ringSectorFaces(project, [0, 0, 0], inner, outer, sweep.startAngle, sweep.endAngle, RING.height),
        frontFaces: front.endAngle > front.startAngle ? ringSectorFaces(project, [0, 0, 0], inner, outer, front.startAngle, front.endAngle, RING.height) : null,
        anchorX: anchor[0],
        anchorY: anchor[1],
        side: anchor[0] >= cx ? "right" : "left",
      };
    });
    const base = cylinderFaces(project, [0, 0, -PLINTH.height], plinth, PLINTH.height);
    const edge = plinth * Math.SQRT2 * UNIT.unitX + LABEL.clearance;
    const placed = [];
    for (const side of ["left", "right"]) {
      const members = sectors.filter((sector) => sector.side === side);
      const tops = spreadLabels(members.map((sector) => ({ center: sector.anchorY - labels[sector.index].lineY + labels[sector.index].height / 2, height: labels[sector.index].height })), { top: -Infinity, gap: LABEL.rowGap });
      members.forEach((sector, order) => {
        const x = side === "right" ? roundCoordinate(Math.max(cx + edge, sector.anchorX + LABEL.leaderRun)) : roundCoordinate(Math.min(cx - edge, sector.anchorX - LABEL.leaderRun));
        const label = labels[sector.index];
        placed[sector.index] = { side, x, y: tops[order], anchorX: sector.anchorX, anchorY: sector.anchorY, callout: label, box: side === "right" ? { left: x, right: x + label.width } : { left: x - label.width, right: x } };
        Object.assign(placed[sector.index].box, { top: tops[order], bottom: tops[order] + label.height });
      });
    }
    const tipY = Math.min(...cone.top.map(([, y]) => y));
    const hubLabel = { x: cx, y: roundCoordinate(tipY - HUB.gap - hubBlock.height) };
    const hubBox = { left: cx - hubBlock.width / 2, right: cx + hubBlock.width / 2, top: hubLabel.y, bottom: hubLabel.y + hubBlock.height };
    if ([hubBox, ...placed.map((label) => label.box)].some((box, index, boxes) => boxes.slice(index + 1).some((other) => boxesOverlap(box, other, LABEL.rowGap / 2)))) {
      throw new Error("Satellite labels and the hub label overlap");
    }
    const solids = [...facesOf(base), ...sectors.flatMap((sector) => facesOf(sector.faces)), ...coneCover];
    const bottom = Math.max(...solids.flat().map(([, y]) => y), ...placed.map((label) => label.box.bottom));
    const captionAt = { x: cx, y: roundCoordinate(bottom + geometry.gap) };
    const fronts = sectors.flatMap((sector) => facesOf(sector.frontFaces));
    return {
      plinth: base,
      shadows: sectors.filter((sector) => sector.faces).flatMap((sector) => {
        const foot = [...Array.from({ length: 13 }, (_, step) => floorCirclePoint([0, 0], outer, sector.startAngle + ((sector.endAngle - sector.startAngle) * step) / 12)), ...Array.from({ length: 13 }, (_, step) => floorCirclePoint([0, 0], inner, sector.endAngle - ((sector.endAngle - sector.startAngle) * step) / 12))];
        return [
          { kind: "cast", points: castShadow(project, foot, 0, RING.height) },
          { kind: "contact", points: contactShadow(project, foot, 0, CONTACT_SPREAD) },
        ];
      }),
      coneShadows: [
        { kind: "cast", points: castShadow(project, coneFoot, 0, CONE.height) },
        { kind: "contact", points: contactShadow(project, coneFoot, 0, CONTACT_SPREAD) },
      ],
      hole: floorCircle(inner).map(([u, v]) => project([u, v, 0])),
      sectors: ringSectorPaintOrder(sectors).filter((sector) => sector.faces).map((sector) => ({ index: sector.index, faces: sector.faces })),
      cone,
      frontCover: fronts.length ? unionParts(fronts) : [],
      labels: placed,
      hub: { block: hubBlock, ...hubLabel },
      caption: { block: caption, ...captionAt },
      extent: [...solids.flat(), ...[hubBox, ...placed.map((label) => label.box)].flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]), [cx - caption.width / 2, captionAt.y], [cx + caption.width / 2, captionAt.y + caption.height]],
    };
  }

  const sketch = place(draft);
  const [minX, minY] = [0, 1].map((axis) => Math.min(...sketch.extent.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...sketch.extent.map((point) => point[axis])));
  const pad = geometry.padding;
  const width = evenCeil(maxX - minX + pad * 2), height = evenCeil(maxY - minY + pad * 2);
  // Whole-pixel offsets move every projected point exactly, so the arrangement checked in the sketch holds in place.
  const { extent, ...scene } = place(isometricProjection({ x: Math.round(pad - minX + (width - pad * 2 - (maxX - minX)) / 2), y: Math.round(pad - minY), ...UNIT }));
  return { width, height, count: satellites.length, geometry, ...scene };
}

export function ConeRingBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.count + 1, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const page = `M0 0H${layout.width}V${layout.height}H0Z`;
  const coneClip = page + layout.frontCover.flatMap((rings) => rings.map(outline)).join("");
  const coneClipId = scopedId("cone-in-view", [coneClip]);
  const holeClip = outline(layout.hole);
  const holeClipId = scopedId("cone-shadow", [holeClip]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <defs>
      <clipPath id={coneClipId}><path d={coneClip} clipRule="evenodd" /></clipPath>
      <clipPath id={holeClipId}><path d={holeClip} /></clipPath>
    </defs>
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    <g clipPath={`url(#${holeClipId})`}>
      {layout.coneShadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    </g>
    {layout.sectors.map((sector) => <StyleSolid key={sector.index} faces={sector.faces} color={mixHex(colors[sector.index + 1], theme.colors.surface, RING.pastel)} treatment={paint} />)}
    <g clipPath={`url(#${coneClipId})`}>
      <StyleSolid faces={layout.cone} color={mixHex(colors[0], theme.colors.surface, CONE.pastel)} treatment={paint} />
    </g>
    {layout.labels.map((label, index) => <Callout key={index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={label.anchorX} anchorY={label.anchorY} marker color={colors[index + 1]} />)}
    <TitleBlock titleBlock={layout.hub.block} x={layout.hub.x} y={layout.hub.y} anchor="middle" />
    <TitleBlock titleBlock={layout.caption.block} x={layout.caption.x} y={layout.caption.y} anchor="middle" />
  </g>;
}
