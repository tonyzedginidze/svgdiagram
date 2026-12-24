import React from "react";
import {
  englishLabels,
  LegendItem,
  SolidShadow,
  StyleSolid,
  Surface,
  TitleBlock,
  amountFormatter,
  boxesOverlap,
  contactShadow,
  cylinderFaces,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  measureLegendItem,
  mixHex,
  placeRadialLabel,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Two ring tiers on a round plinth: the group ring's width and height, the part ring's width and height, the seam
// between neighbouring sectors in degrees, the smallest hole, and how far the rings grow per try when labels touch.
const RINGS = Object.freeze({ groupWidth: 44, groupHeight: 46, partWidth: 50, partHeight: 16, seam: 1.6, minInner: 40, growStep: 8, tries: 12 });
// The plinth's thickness and its margin past the part ring.
const PLINTH = Object.freeze({ height: 12, margin: 10 });
// Wrap width of a part's amount and label, and of the center total.
const LABEL = Object.freeze({ maxWidth: 104, wordCap: 150 });
const CENTER = Object.freeze({ width: 120 });
// How far a part's fill moves from its group's color toward the surface.
const PART = Object.freeze({ toSurface: 0.42 });
// Width of a group key entry before the typography scale.
const KEY = Object.freeze({ maxWidth: 180 });
// Page y times this maps the floor's projected ellipses back to circles, where radial label placement works.
const ROUND = Math.sqrt(3);
const DISC_STEP = 3;
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });

const facesOf = (faces) => (faces ? [faces.top, ...faces.sides.map((side) => side.points)] : []);
const pageBounds = (points) => ({
  left: Math.min(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)),
  bottom: Math.max(...points.map(([, y]) => y)),
});
const sectorOutline = (inner, outer, startAngle, endAngle) => {
  const steps = Math.max(2, Math.ceil((endAngle - startAngle) / 5));
  const arc = (radius) => Array.from({ length: steps + 1 }, (_, index) => floorCirclePoint([0, 0], radius, startAngle + ((endAngle - startAngle) * index) / steps));
  return [...arc(outer), ...arc(inner).reverse()];
};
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
// A sector nearer the front of the floor than the center, by its middle angle (180 is the front).
const inFront = (sector) => -Math.cos((((sector.startAngle + sector.endAngle) / 2) * Math.PI) / 180) > 0;

export function layoutSteppedSunburst({ groups, segments, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const text = styleText(options);
  const pad = geometry.padding;
  const gap = geometry.gap;
  const total = sumAmounts(segments.map((segment) => segment.value));
  const groupTotals = groups.map((group) => sumAmounts(segments.filter((segment) => segment.group === group.name).map((segment) => segment.value)));
  const format = amountFormatter([...segments.map((segment) => segment.value), ...groupTotals, total], { prefix, suffix }, localize.language);
  const labels = segments.map((segment) => wrapTitleBlock({ title: format(segment.value), description: segment.label }, { maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: LABEL.wordCap * geometry.textScale, measureText, style: text }));
  const center = wrapTitleBlock({ title: format(total), ...(totalLabel && { description: totalLabel }) }, { maxWidth: CENTER.width * geometry.textScale, wordCap: Infinity, measureText, style: text });
  const centerRadius = Math.hypot((center.width + gap) / 2, ((center.height + gap) * ROUND) / 2) / Math.SQRT2;
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });

  // Every sector's sweep: parts in supplied order clockwise from the back, a group spanning exactly its parts.
  let turned = 0;
  const partSpans = segments.map((segment) => {
    const start = turned;
    turned += (segment.value / total) * 360;
    return { start, end: turned, group: groups.findIndex((group) => group.name === segment.group) };
  });
  const groupSpans = groups.map((_, index) => {
    const members = partSpans.filter((span) => span.group === index);
    return { start: members[0].start, end: members.at(-1).end, group: index };
  });
  const trimmed = (span) => {
    const seam = Math.min(RINGS.seam, (span.end - span.start) / 4);
    return { startAngle: span.start + seam / 2, endAngle: span.end - seam / 2 };
  };

  function arrange(inner, project) {
    const middle = inner + RINGS.groupWidth;
    const outer = middle + RINGS.partWidth;
    const build = (spans, from, to, height) => spans.map((span, index) => {
      const angles = trimmed(span);
      return { index, group: span.group, ...angles, footprint: sectorOutline(from, to, angles.startAngle, angles.endAngle), faces: ringSectorFaces(project, [0, 0, 0], from, to, angles.startAngle, angles.endAngle, height) };
    });
    const groupSectors = build(groupSpans, inner, middle, RINGS.groupHeight);
    const partSectors = build(partSpans, middle, outer, RINGS.partHeight);
    const plinth = evenCeil(outer + PLINTH.margin);
    const [cx, cy] = project([0, 0, 0]);
    const halfWidth = plinth * Math.SQRT2;
    const discs = [
      ...Array.from({ length: Math.ceil((PLINTH.height * ROUND) / DISC_STEP) + 1 }, (_, index) => ({ x: cx, y: Math.min(cy + PLINTH.height, cy + (index * DISC_STEP) / ROUND) * ROUND, radius: halfWidth + gap / 2 })),
      ...[...groupSectors, ...partSectors].flatMap((sector) => facesOf(sector.faces).flatMap((face) => polygonDiscs(face, gap / 2))),
    ];
    const placed = [];
    for (const sector of partSectors) {
      const label = labels[sector.index];
      const angle = (sector.startAngle + sector.endAngle) / 2;
      const [x, y] = project([...floorCirclePoint([0, 0], plinth, angle), 0]);
      const box = placeRadialLabel({ x, y: y * ROUND, angle, offset: 0, width: label.width, height: label.height * ROUND, discs });
      // Compact labels normally clear their neighbours as the ring grows. At the final radius,
      // move any remaining translated label outward instead of enlarging the empty centre.
      const bounds = { anchor: box.anchor, textX: box.textX, left: box.left, right: box.right, top: roundCoordinate(box.top / ROUND), bottom: roundCoordinate(box.top / ROUND + label.height) };
      if (localize.language && inner >= startInner + RINGS.tries * RINGS.growStep) {
        while (placed.some(other => boxesOverlap(bounds, other, gap / 2))) {
          if (box.anchor === "middle") {
            const dy = y < cy ? -2 : 2;
            bounds.top += dy;
            bounds.bottom += dy;
          } else {
            const dx = box.anchor === "start" ? 2 : -2;
            bounds.left += dx;
            bounds.right += dx;
            bounds.textX += dx;
          }
        }
      }
      placed.push(bounds);
    }
    const touching = placed.some((box, index) => placed.slice(index + 1).some((other) => boxesOverlap(box, other, gap / 2)));
    return { inner, plinth, groupSectors, partSectors, labels: placed, touching, center: [cx, cy] };
  }

  const startInner = Math.max(RINGS.minInner, Math.ceil(centerRadius));
  let sketch = arrange(startInner, draft);
  for (let attempt = 1; sketch.touching && attempt <= RINGS.tries; attempt += 1) sketch = arrange(startInner + attempt * RINGS.growStep, draft);

  const extent = (scene, project) => pageBounds([
    ...facesOf(cylinderFaces(project, [0, 0, -PLINTH.height], scene.plinth, PLINTH.height)).flat(),
    ...[...scene.groupSectors, ...scene.partSectors].flatMap((sector) => facesOf(sector.faces).flat()),
    ...scene.labels.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]),
  ]);
  const bounds = extent(sketch, draft);
  const keys = groups.map((group, index) => measureLegendItem({ label: group.name, value: format(groupTotals[index]) }, { size: "sm", maxWidth: KEY.maxWidth * geometry.textScale, wordCap: 320, measureText }));
  const keyWidth = keys.reduce((sum, key) => sum + key.width + gap * 1.5, -gap * 1.5);
  const width = evenCeil(Math.max(bounds.right - bounds.left, keyWidth) + pad * 2);
  const project = isometricProjection({ x: Math.ceil((width - (bounds.right - bounds.left)) / 2 - bounds.left), y: Math.ceil(pad - bounds.top), ...UNIT });
  const scene = arrange(sketch.inner, project);
  const bottom = extent(scene, project).bottom;
  const keyTop = roundCoordinate(bottom + gap);
  let keyX = roundCoordinate((width - keyWidth) / 2);
  const placedKeys = keys.map((key, index) => {
    const entry = { key, x: keyX, group: index };
    keyX = roundCoordinate(keyX + key.width + gap * 1.5);
    return entry;
  });
  const back = scene.partSectors.filter((sector) => !inFront(sector));
  const front = scene.partSectors.filter(inFront);
  return {
    width,
    height: evenCeil(keyTop + Math.max(...keys.map((key) => key.height)) + pad),
    plinth: cylinderFaces(project, [0, 0, -PLINTH.height], scene.plinth, PLINTH.height),
    shadows: [...scene.groupSectors, ...scene.partSectors].map((sector) => contactShadow(project, sector.footprint, 0, 2)),
    solids: [
      ...ringSectorPaintOrder(back).map((sector) => ({ ...sector, tier: "part" })),
      ...ringSectorPaintOrder(scene.groupSectors).map((sector) => ({ ...sector, tier: "group" })),
      ...ringSectorPaintOrder(front).map((sector) => ({ ...sector, tier: "part" })),
    ].filter((sector) => sector.faces),
    labels: scene.labels.map((box, index) => ({ ...box, titleBlock: labels[index] })),
    center: { titleBlock: center, x: roundCoordinate(scene.center[0]), top: roundCoordinate(scene.center[1] - center.height / 2) },
    keys: placedKeys,
    keyTop,
    groupCount: groups.length,
  };
}

export function SteppedSunburstBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.groupCount, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const center = <TitleBlock titleBlock={layout.center.titleBlock} x={layout.center.x} y={layout.center.top} anchor="middle" />;
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} labels={{ top: center }} />
      {layout.shadows.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
      {layout.solids.map((sector) => (
        <StyleSolid
          key={`${sector.tier}-${sector.index}`}
          faces={sector.faces}
          color={sector.tier === "group" ? colors[sector.group] : mixHex(colors[sector.group], theme.colors.surface, PART.toSurface)}
          treatment={paint}
        />
      ))}
      {layout.labels.map((label, index) => <TitleBlock key={index} titleBlock={label.titleBlock} x={label.textX} y={label.top} anchor={label.anchor} />)}
      {layout.keys.map(({ key, x, group }) => <LegendItem key={group} legendItem={key} x={x} y={layout.keyTop} color={colors[group]} />)}
    </g>
  );
}
