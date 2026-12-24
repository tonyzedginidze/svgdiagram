import React from "react";
import {
  englishLabels,
  amountFormatter,
  castShadow,
  contactShadow,
  cylinderFaces,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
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

// The most a value may reach as a multiple of its target: the excess rises above the full cylinder to scale.
export const MAX_ATTAINMENT = 2;
// Cylinders stand along the floor's diagonal, a pitch apart in floor units, each a radius wide, so neighbours never
// touch. The tallest cylinder stands plotHeight pixels; every full target height is the same, so only the fill level
// differs. The footprint is sampled at footprintSides points for the floor and shadows.
const CYLINDER = Object.freeze({ pitch: 2, radius: 0.5, minUnit: 34, textGap: 14, plotHeight: 136, footprintSides: 24, contactSpread: 0.05 });
// How far the filled part moves its accent toward the card surface (a pastel), and how far the part above target does
// (deeper, so the target seam shows).
const FILL = Object.freeze({ pastel: 0.4, excess: 0.08, rest: 0.5 });
// The percentage and actual value stack above each cylinder's top, valueGap above it, lineGap apart.
const VALUE = Object.freeze({ valueGap: 8, lineGap: 2 });
// The floor's room behind the cast shadows, in front of and beside the cylinders (floor units), and the padding of the
// metric labels and targets on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.35, front: 1, side: 0.45 }, labelPadding: 8, lineGap: 2 });
// How long a metric label may run before wrapping, and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 108 });

// The share of the target reached, in whole percent, never shown as met when short of it or as nothing when above zero.
function percentText(share, localize) {
  const percent = Math.round(share * 100);
  if (share > 0 && percent === 0) return localize.decimal("<1%");
  if (share < 1 && percent >= 100) return localize.decimal(">99%");
  if (share > 1 && percent <= 100) return localize.decimal(">100%");
  return localize.decimal(`${percent}%`);
}

function circleFootprint([u, v], radius) {
  return Array.from({ length: CYLINDER.footprintSides }, (_, index) => {
    const angle = (index * 2 * Math.PI) / CYLINDER.footprintSides;
    return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
  });
}

// The stacked parts of one cylinder from the floor up: the reached share, the unreached rest, and any excess.
function cylinderParts(share, targetHeight) {
  const filled = roundCoordinate(Math.min(share, 1) * targetHeight);
  return [
    { kind: "filled", z: 0, height: filled },
    { kind: "rest", z: filled, height: roundCoordinate(targetHeight - filled) },
    { kind: "excess", z: targetHeight, height: roundCoordinate(Math.max(share - 1, 0) * targetHeight) },
  ].filter((part) => part.height > 0);
}

export function layoutFillCylinders({ targetLabel, metrics }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const measure = (text, textStyle) => measureLines([text], { style: textStyle, measureText });
  const items = metrics.map((metric) => {
    const format = amountFormatter([metric.value, metric.target], { prefix: metric.prefix, suffix: metric.suffix }, localize.language);
    const share = metric.value / metric.target;
    return {
      share,
      percent: measure(percentText(share, localize), style.title),
      actual: measure(format(metric.value), TYPE_SCALE.small),
      label: wrapLines(metric.label, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText }),
      target: measure(`${targetLabel} ${format(metric.target)}`, TYPE_SCALE.small),
    };
  });
  const widest = Math.max(...items.flatMap((item) => [item.percent.width, item.actual.width, item.label.width, item.target.width]));
  const unitX = evenCeil(Math.max(CYLINDER.minUnit, (widest + CYLINDER.textGap) / CYLINDER.pitch));
  const unit = { unitX, unitY: unitX / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const targetHeight = roundCoordinate(CYLINDER.plotHeight / Math.max(1, ...items.map((item) => item.share)));
  const stands = items.map((item, index) => {
    const center = diagonalFloorPoint([index * CYLINDER.pitch, 0]);
    const footprint = circleFootprint(center, CYLINDER.radius);
    const parts = cylinderParts(item.share, targetHeight);
    const height = parts.at(-1).z + parts.at(-1).height;
    return { center, footprint, parts, height, shadow: shadowFootprint(floorProjection, footprint, height) };
  });
  const floorOutline = diagonalFloor(stands.flatMap((stand) => stand.footprint), stands.flatMap((stand) => stand.shadow), FLOOR.margin);
  const blockHeight = Math.max(...items.map((item) => item.label.height + FLOOR.lineGap + item.target.height));
  const bandHeight = evenCeil(blockHeight + FLOOR.labelPadding * 2);

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const labelY = roundCoordinate(frontY + (bandHeight - blockHeight) / 2);
    return {
      floor,
      cylinders: stands.map((stand, index) => {
        const item = items[index], [u, v] = stand.center;
        const parts = stand.parts.map((part) => ({ kind: part.kind, faces: cylinderFaces(project, [u, v, part.z], CYLINDER.radius, part.height) }));
        const x = project([u, v, 0])[0];
        const topY = Math.min(...parts.at(-1).faces.top.map(([, y]) => y));
        const actualY = roundCoordinate(topY - VALUE.valueGap - item.actual.height);
        return {
          parts,
          shadows: { cast: castShadow(project, stand.footprint, 0, stand.height), contact: contactShadow(project, stand.footprint, 0, CYLINDER.contactSpread) },
          x,
          percent: item.percent,
          percentY: roundCoordinate(actualY - VALUE.lineGap - item.percent.height),
          actual: item.actual,
          actualY,
          label: item.label,
          labelY,
          target: item.target,
          targetY: roundCoordinate(labelY + item.label.height + FLOOR.lineGap),
        };
      }),
    };
  };

  const draft = place(floorProjection);
  const textBox = (x, y, text) => [[x - text.width / 2, y], [x + text.width / 2, y + text.height]];
  const points = [
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.floor.top,
    ...draft.cylinders.flatMap((cylinder) => [...textBox(cylinder.x, cylinder.percentY, cylinder.percent), ...cylinder.shadows.cast]),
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

// A metric's label and target on the plinth's front face, in that face's own text colors.
function FrontLabel({ cylinder }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={cylinder.label} x={cylinder.x} y={cylinder.labelY} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={cylinder.target} x={cylinder.x} y={cylinder.targetY} anchor="middle" textColor={colors.muted} />
  </g>;
}

export function FillCylindersBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const colors = {
    filled: mixHex(accent, theme.colors.surface, FILL.pastel),
    rest: mixHex(theme.colors.rule, theme.colors.surface, FILL.rest),
    excess: mixHex(accent, theme.colors.surface, FILL.excess),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const frontLabels = <g>{layout.cylinders.map((cylinder, index) => <FrontLabel key={index} cylinder={cylinder} />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: frontLabels }} />
    {layout.cylinders.map((cylinder, index) => <SolidShadow key={index} kind="cast" points={cylinder.shadows.cast} />)}
    {layout.cylinders.map((cylinder, index) => <SolidShadow key={index} kind="contact" points={cylinder.shadows.contact} />)}
    {layout.cylinders.map((cylinder, index) => <g key={index}>
      {cylinder.parts.map((part, partIndex) => <StyleSolid key={partIndex} faces={part.faces} color={colors[part.kind]} treatment={paint} />)}
      <TextLines textLines={cylinder.percent} x={cylinder.x} y={cylinder.percentY} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={cylinder.actual} x={cylinder.x} y={cylinder.actualY} anchor="middle" />
    </g>)}
  </g>;
}
