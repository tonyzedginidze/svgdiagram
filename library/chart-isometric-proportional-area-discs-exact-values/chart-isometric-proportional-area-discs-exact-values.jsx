import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  plotAnnotationCorners,
  amountFormatter,
  castShadow,
  contactShadow,
  cylinderFaces,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Discs stand side by side along the floor's diagonal with their front edges on one line, so each top's area, and
// nothing else, carries its amount. The largest disc spans up to maxHalfWidth pixels from center to side, less (down to
// minHalfWidth) when the row would otherwise run wider than rowWidth; every disc is height pixels tall, and a disc's
// footprint is sampled every footprintStep degrees for its shadows and the plinth. Neighbours keep gap pixels apart,
// more when their texts are wider than the discs.
const DISC = Object.freeze({ maxHalfWidth: 92, minHalfWidth: 56, rowWidth: 700, height: 14, gap: 16, valueGap: 6, footprintStep: 15, contactSpread: 0.03, pastel: 0.4 });
// How many halvings the search for the largest disc size that fits the row takes: well below a pixel.
const FIT_STEPS = 12;
// The plinth's room behind the shadows, in front of and beside the discs (in floor units, the largest disc's radius),
// and the padding of the names on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.16, front: 0.3, side: 0.16 }, labelPadding: 7 });
// How long a name may run before wrapping, and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 104 });
// The scale note under the plinth: its gap below the plinth and between the measure's name and the note.
const NOTE = Object.freeze({ gap: 10, separator: 6, text: "Areas to scale · height carries no data" });

// A disc's floor outline: a circle of radius floor units around center.
function circleFootprint(center, radius) {
  return Array.from({ length: 360 / DISC.footprintStep }, (_, index) => floorCirclePoint(center, radius, index * DISC.footprintStep));
}

export function layoutProportionalDiscs({ valueLabel, prefix, suffix, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(nodes.map((node) => node.value), { prefix, suffix }, localize.language);
  const values = nodes.map((node) => measureLines([format(node.value)], { style: style.title, measureText }));
  const labels = nodes.map((node) => wrapLines(node.label, { style: style.description, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const largest = Math.max(...nodes.map((node) => node.value));
  const radii = nodes.map((node) => Math.sqrt(node.value / largest));
  const slotsFor = (halfWidth) => radii.map((radius, index) => Math.max(radius * halfWidth, values[index].width / 2, labels[index].width / 2) + DISC.gap / 2);
  const rowWidth = (halfWidth) => 2 * slotsFor(halfWidth).reduce((sum, slot) => sum + slot, 0);
  let fits = DISC.minHalfWidth, wide = DISC.maxHalfWidth;
  if (rowWidth(wide) <= DISC.rowWidth) fits = wide;
  else for (let step = 0; step < FIT_STEPS; step += 1) {
    const middle = (fits + wide) / 2;
    if (rowWidth(middle) <= DISC.rowWidth) fits = middle;
    else wide = middle;
  }
  const halfWidth = roundCoordinate(fits);
  // One floor unit along the row is unitX pixels; a radius of r floor units spans r·√2 of them, so the largest disc
  // (radius 1) is halfWidth pixels from center to side.
  const unitX = halfWidth / Math.SQRT2;
  const unit = { unitX, unitY: unitX / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const halfSlots = slotsFor(halfWidth);
  const along = halfSlots.map((half, index) => (2 * halfSlots.slice(0, index).reduce((sum, slot) => sum + slot, 0) + half) / unitX);
  const discs = radii.map((radius, index) => {
    const center = diagonalFloorPoint([along[index], -radius * Math.SQRT2]);
    const footprint = circleFootprint(center, radius);
    return { center, radius, footprint, shadow: shadowFootprint(floorProjection, footprint, DISC.height) };
  });
  // Each slot's ends stand on the front line too, so the plinth's front face holds every name below its disc.
  const slotEnds = along.flatMap((center, index) => [-1, 1].map((side) => diagonalFloorPoint([center + (side * halfSlots[index]) / unitX, 0])));
  const floorOutline = diagonalFloor([...discs.flatMap((disc) => disc.footprint), ...slotEnds], discs.flatMap((disc) => disc.shadow), FLOOR.margin);
  const labelHeight = Math.max(...labels.map((label) => label.height));
  const bandHeight = evenCeil(labelHeight + FLOOR.labelPadding * 2);
  const name = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const note = measureLines([localize(NOTE.text)], { style: TYPE_SCALE.small, measureText });

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const floorXs = floor.top.map(([x]) => x);
    const noteX = roundCoordinate((Math.min(...floorXs) + Math.max(...floorXs) - name.width - NOTE.separator - note.width) / 2);
    const layout = {
      floor,
      labelY: roundCoordinate(frontY + (bandHeight - labelHeight) / 2),
      note: { name, text: note, x: noteX, textX: roundCoordinate(noteX + name.width + NOTE.separator), y: roundCoordinate(frontY + bandHeight + NOTE.gap) },
      discs: discs.map((disc, index) => {
        const [u, v] = disc.center;
        const faces = cylinderFaces(project, [u, v, 0], disc.radius, DISC.height);
        const topY = Math.min(...faces.top.map(([, y]) => y));
        return {
          faces,
          shadows: { cast: castShadow(project, disc.footprint, 0, DISC.height), contact: contactShadow(project, disc.footprint, 0, DISC.contactSpread * disc.radius) },
          x: project([u, v, 0])[0],
          value: values[index],
          valueY: roundCoordinate(topY - DISC.valueGap - values[index].height),
          label: labels[index],
        };
      }),
    };
    for (const disc of layout.discs) disc.annotation = { x: disc.x - disc.value.width / 2, y: disc.valueY, width: disc.value.width, height: disc.value.height };
    layout.annotations = layout.discs.map((disc) => disc.annotation);
    return layout;
  };

  const draft = place(floorProjection);
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.floor.top,
    [draft.note.x, draft.note.y + Math.max(name.height, note.height)],
    [draft.note.textX + note.width, draft.note.y],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit })),
  };
}

export function ProportionalDiscsBody({ layout, options }) {
  const theme = useTheme();
  const color = mixHex(options.accent ?? theme.colors.accent, theme.colors.surface, DISC.pastel);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.discs.map((disc, index) => <TextLines key={index} textLines={disc.label} x={disc.x} y={layout.labelY} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    <TextLines textLines={layout.note.name} x={layout.note.x} y={layout.note.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.textX} y={layout.note.y} textColor={theme.colors.muted} />
    {layout.discs.map((disc, index) => <SolidShadow key={index} kind="cast" points={disc.shadows.cast} />)}
    {layout.discs.map((disc, index) => <SolidShadow key={index} kind="contact" points={disc.shadows.contact} />)}
    {layout.discs.map((disc, index) => <g key={index}>
      <StyleSolid faces={disc.faces} color={color} treatment={paint} />
      <PlotAnnotation {...disc.annotation}>
        <TextLines textLines={disc.value} x={disc.x} y={disc.valueY} anchor="middle" />
      </PlotAnnotation>
    </g>)}
  </g>;
}
