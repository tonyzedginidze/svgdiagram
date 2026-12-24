import React from "react";
import {
  englishLabels,
  SolidShadow,
  StyleSolid,
  Surface,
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
  placeRadialLabel,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  visibleParts,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// One continuous crown on a round plinth: every category is an equal-angle annular sector, the first at the back and the
// rest clockwise in supplied order, each standing exactly its value tall from the plinth's shared zero, so the cycle's
// peaks and troughs read as one skyline. Sectors paint back to front, so nearer ones cover farther ones as solids do.
// Each sector's exact value and category stand upright just outside the crown beside it, and a caption names the
// measure and the height encoding, in the hole when it stays clear of every sector and below the plinth otherwise.
const CROWN = Object.freeze({
  // The band's width from inner to outer radius, in grid units (one page pixel along each floor axis).
  thickness: 46,
  // The hole when the caption sits below, the widest hole tried for the caption, and the step between tries.
  emptyInner: 40,
  maxInner: 150,
  innerStep: 4,
  // The even angular seam between neighbouring sectors, in degrees.
  seam: 3,
  // How tall the highest value stands, in page pixels.
  plotHeight: 104,
  // How far a contact shadow spreads past a sector's foot.
  contactSpread: 2,
  // How far the accent moves toward the theme's surface for the lowest and the highest value.
  pastelLow: 0.72,
  pastelHigh: 0.08,
});
// The plinth's thickness and its margin past the crown and every cast shadow.
const PLINTH = Object.freeze({ height: 14, margin: 8 });
// Wrap width of a sector's value and category, how far one long word may widen it, and of the caption.
const LABEL = Object.freeze({ maxWidth: 96, wordCap: 140 });
const CAPTION = Object.freeze({ width: 150, belowWidth: 360 });
const HEIGHT_NOTE = "Height is proportional to value";
// The share of a box that must stay clear of every sector (the rest is rounding at shared edges), and of each sector's
// top (or a zero sector's foot) that nearer sectors must leave in view, so every height stays readable.
const CLEAR_SHARE = 0.995;
const TOP_SHARE = 0.4;
// Page y times this maps the floor's projected ellipses back to circles, where radial label placement works.
const ROUND = Math.sqrt(3);
// Spacing of the discs that stand in for the plinth's and sectors' silhouettes in that circular space.
const DISC_STEP = 3;
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0), 0);
const boxPolygon = (box) => [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
// Whether a page box stays clear (but for rounding) of the cover polygons.
const inView = (polygon, covers, share) => !covers.length || partsArea(visibleParts(polygon, covers)) >= ringArea(polygon) * share;
const boxClear = (box, covers) => inView(boxPolygon(box), covers, CLEAR_SHARE);
const facesOf = (faces) => (faces ? [faces.top, ...faces.sides.map((side) => side.points)] : []);
const pageBounds = (points) => ({
  left: Math.min(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)),
  bottom: Math.max(...points.map(([, y]) => y)),
});
// The floor outline of a sector's foot, sampled finely enough that its convex hull keeps to the band.
const sectorOutline = (inner, outer, startAngle, endAngle) => {
  const steps = Math.max(2, Math.ceil((endAngle - startAngle) / 5));
  const arc = (radius) => Array.from({ length: steps + 1 }, (_, index) => floorCirclePoint([0, 0], radius, startAngle + ((endAngle - startAngle) * index) / steps));
  return [...arc(outer), ...arc(inner).reverse()];
};
// Discs, in circular space, covering a page polygon's columns: the stand-in placeRadialLabel keeps labels clear of.
const polygonDiscs = (polygon, gap) => {
  const box = pageBounds(polygon);
  const radius = Math.min(box.right - box.left, (box.bottom - box.top) * ROUND) / 2 + gap;
  const columns = Math.max(1, Math.ceil((box.right - box.left) / radius));
  const rows = Math.max(1, Math.ceil(((box.bottom - box.top) * ROUND) / DISC_STEP));
  return Array.from({ length: columns * (rows + 1) }, (_, index) => ({
    x: box.left + ((index % columns) + 0.5) * ((box.right - box.left) / columns),
    y: (box.top + (Math.floor(index / columns) * (box.bottom - box.top)) / rows) * ROUND,
    radius,
  }));
};

export function layoutRingCrown({ segments, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options),
    text = styleText(options),
    pad = geometry.padding,
    gap = geometry.gap,
    format = amountFormatter(segments.map((segment) => segment.value), { prefix, suffix }, localize.language),
    highest = Math.max(...segments.map((segment) => segment.value)),
    heights = segments.map((segment) => roundCoordinate(valuePosition(segment.value, 0, highest) * CROWN.plotHeight)),
    labels = segments.map((segment) => wrapTitleBlock({ title: format(segment.value), description: segment.label }, { maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: LABEL.wordCap * geometry.textScale, measureText, style: text })),
    wrapCaption = (width) => wrapTitleBlock({ title: valueLabel, description: localize(HEIGHT_NOTE) }, { maxWidth: width * geometry.textScale, wordCap: Infinity, measureText, style: text }),
    middleCaption = wrapCaption(CAPTION.width),
    span = 360 / segments.length,
    draft = isometricProjection({ x: 0, y: 0, ...UNIT });

  // Every part with this hole, or null when nearer sectors hide too much of a farther top, two labels touch or, for a
  // caption in the hole, a sector reaches its box.
  function arrange(inner, captionInHole, project) {
    const outer = inner + CROWN.thickness;
    const sectors = segments.map((segment, index) => {
      const startAngle = index * span + CROWN.seam / 2, endAngle = (index + 1) * span - CROWN.seam / 2;
      const footprint = sectorOutline(inner, outer, startAngle, endAngle);
      return {
        index,
        startAngle,
        endAngle,
        height: heights[index],
        footprint,
        faces: heights[index] > 0 ? ringSectorFaces(project, [0, 0, 0], inner, outer, startAngle, endAngle, heights[index]) : null,
        foot: footprint.map(([u, v]) => project([u, v, 0])),
      };
    });
    const solids = sectors.flatMap((sector) => facesOf(sector.faces));
    const ordered = ringSectorPaintOrder(sectors);
    const hidden = ordered.some((sector, order) => !inView(sector.faces ? sector.faces.top : sector.foot, ordered.slice(order + 1).flatMap((nearer) => facesOf(nearer.faces)), TOP_SHARE));
    if (hidden) return null;
    const [cx, cy] = project([0, 0, 0]);
    let caption = null;
    if (captionInHole) {
      const left = roundCoordinate(cx - middleCaption.width / 2), top = roundCoordinate(cy - middleCaption.height / 2);
      const box = { left: left - gap / 2, top: top - gap / 2, right: left + middleCaption.width + gap / 2, bottom: top + middleCaption.height + gap / 2 };
      const hole = { left: cx - inner * Math.SQRT2, right: cx + inner * Math.SQRT2, top: cy - (inner * Math.SQRT2) / ROUND, bottom: cy + (inner * Math.SQRT2) / ROUND };
      const inside = ((box.left - cx) / (hole.right - cx)) ** 2 + ((box.top - cy) / (hole.bottom - cy)) ** 2 <= 1 && ((box.right - cx) / (hole.right - cx)) ** 2 + ((box.bottom - cy) / (hole.bottom - cy)) ** 2 <= 1;
      if (!inside || !boxClear(box, solids)) return null;
      caption = { x: roundCoordinate(cx), top };
    }
    const plinth = evenCeil(Math.max(...sectors.flatMap((sector) => [...sector.footprint, ...shadowFootprint(project, sector.footprint, sector.height)]).map(([u, v]) => Math.hypot(u, v))) + PLINTH.margin);
    const placed = placeLabels(sectors, plinth, project, [cx, cy]);
    if (placed.some((box, index) => placed.slice(index + 1).some((other) => boxesOverlap(box, other, gap / 2)))) return null;
    return { inner, outer, sectors, plinth, labels: placed, caption };
  }

  // Labels pushed out from the crown's outer rim at each sector's middle until they clear the plinth and every sector,
  // placed where the floor's ellipses are circles (page y times ROUND) and mapped back to the page.
  function placeLabels(sectors, plinth, project, [cx, cy]) {
    const halfWidth = plinth * Math.SQRT2,
      plinthDiscs = Array.from({ length: Math.ceil((PLINTH.height * ROUND) / DISC_STEP) + 1 }, (_, index) => ({
        x: cx,
        y: Math.min(cy + PLINTH.height, cy + (index * DISC_STEP) / ROUND) * ROUND,
        radius: halfWidth + gap / 2,
      })),
      discs = [...plinthDiscs, ...sectors.flatMap((sector) => facesOf(sector.faces).flatMap((face) => polygonDiscs(face, gap / 2)))];
    return sectors.map((sector) => {
      const label = labels[sector.index],
        middle = (sector.startAngle + sector.endAngle) / 2,
        [x, y] = project([...floorCirclePoint([0, 0], plinth, middle), 0]),
        box = placeRadialLabel({ x, y: y * ROUND, angle: middle, offset: 0, width: label.width, height: label.height * ROUND, discs });
      return { anchor: box.anchor, textX: box.textX, left: box.left, right: box.right, top: roundCoordinate(box.top / ROUND), bottom: roundCoordinate(box.top / ROUND + label.height) };
    });
  }

  // The smallest hole that holds the caption clear of every sector, or the empty hole with the caption below.
  function fit(project) {
    const captionRadius = Math.hypot((middleCaption.width + gap) / 2, (middleCaption.height + gap) * ROUND / 2) / Math.SQRT2;
    const captionStart = CROWN.emptyInner + Math.max(0, Math.ceil((captionRadius - CROWN.emptyInner) / CROWN.innerStep)) * CROWN.innerStep;
    for (let inner = captionStart; inner <= CROWN.maxInner; inner += CROWN.innerStep) {
      const scene = arrange(inner, true, project);
      if (scene) return scene;
    }
    for (let inner = CROWN.emptyInner; ; inner += CROWN.innerStep) {
      const scene = arrange(inner, false, project);
      if (scene) return scene;
    }
  }

  const frame = (scene, project) => ({
    plinth: cylinderFaces(project, [0, 0, -PLINTH.height], scene.plinth, PLINTH.height),
    shadows: scene.sectors.filter((sector) => sector.height > 0).flatMap((sector) => [
      { kind: "cast", points: castShadow(project, sector.footprint, 0, sector.height) },
      { kind: "contact", points: contactShadow(project, sector.footprint, 0, CROWN.contactSpread) },
    ]),
  });
  const extent = (scene, project) => pageBounds([
    ...facesOf(frame(scene, project).plinth).flat(),
    ...scene.sectors.flatMap((sector) => facesOf(sector.faces).flat()),
    ...scene.labels.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]),
  ]);

  const sketch = fit(draft),
    bounds = extent(sketch, draft),
    belowCaption = sketch.caption ? null : wrapCaption(CAPTION.belowWidth),
    contentWidth = Math.max(bounds.right - bounds.left, belowCaption ? belowCaption.width : 0),
    width = evenCeil(contentWidth + pad * 2),
    // Whole-pixel offsets move every projected point exactly, so the arrangement found in draft holds in place.
    project = isometricProjection({ x: Math.ceil((width - (bounds.right - bounds.left)) / 2 - bounds.left), y: Math.ceil(pad - bounds.top), ...UNIT }),
    scene = arrange(sketch.inner, Boolean(sketch.caption), project);
  if (!scene) throw new Error("The crown arrangement changed when moved into place");
  const bottom = extent(scene, project).bottom,
    caption = scene.caption
      ? { titleBlock: middleCaption, x: scene.caption.x, top: scene.caption.top }
      : { titleBlock: belowCaption, x: roundCoordinate(width / 2), top: roundCoordinate(bottom + gap) };
  return {
    width,
    height: evenCeil((scene.caption ? bottom : caption.top + belowCaption.height) + pad),
    ...frame(scene, project),
    sectors: ringSectorPaintOrder(scene.sectors).map((sector) => ({
      index: sector.index,
      faces: sector.faces,
      foot: sector.foot,
      share: valuePosition(segments[sector.index].value, 0, highest),
    })),
    labels: scene.labels.map((box, index) => ({ ...box, titleBlock: labels[index] })),
    caption: { ...caption, onPlinth: Boolean(scene.caption) },
  };
}

export function RingCrownBody({ layout, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    sectorColor = (share) => mixHex(accent, theme.colors.surface, CROWN.pastelLow + (CROWN.pastelHigh - CROWN.pastelLow) * share),
    caption = <TitleBlock titleBlock={layout.caption.titleBlock} x={layout.caption.x} y={layout.caption.top} anchor="middle" />;
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} labels={layout.caption.onPlinth ? { top: caption } : {}} />
      {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
      {layout.sectors.map((sector) => sector.faces
        ? <StyleSolid key={sector.index} faces={sector.faces} color={sectorColor(sector.share)} treatment={paint} />
        : <polygon key={sector.index} points={sector.foot.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />)}
      {layout.labels.map((label, index) => <TitleBlock key={index} titleBlock={label.titleBlock} x={label.textX} y={label.top} anchor={label.anchor} />)}
      {!layout.caption.onPlinth && caption}
    </g>
  );
}
