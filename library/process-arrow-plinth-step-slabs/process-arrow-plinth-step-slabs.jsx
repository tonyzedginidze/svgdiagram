import React from "react";
import {
  BADGE_SIZES,
  Badge,
  Bracket,
  SolidShadow,
  StyleSolid,
  TYPE_SCALE,
  TextLines,
  castShadow,
  contactShadow,
  diagonalFloorPoint,
  evenCeil,
  frontFacingFootprint,
  intersectParts,
  isometricProjection,
  itemColors,
  measureBadgeLabel,
  measureBracket,
  prismFaces,
  rampColors,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Upright step monolith geometry: front face width bounds, horizontal text padding, vertical clearances around the top
// number badge and bottom icon badge, extruded slab depth, and spacing between adjacent slabs.
const SLAB = Object.freeze({
  minWidth: 88,
  padX: 9,
  topClear: 12,
  middleGap: 14,
  bottomPad: 16,
  minHeight: 148,
  depth: 14,
  gap: 18,
  contactSpread: 2.5,
});

// Top numbered badge straddling the front ridge, and bottom icon badge seated inside the front face.
const NUM_BADGE = Object.freeze({ size: "sm" });
const ICON_BADGE = Object.freeze({ size: "sm" });

// Extruded horizontal arrow plinth running under the row of slabs: left tail, right tip reach past the final slab,
// vertical thickness, shaft front/back deck margins, and arrowhead wing flare.
const ARROW = Object.freeze({
  tail: 26,
  tipReach: 88,
  thickness: 22,
  shaftFront: 40,
  shaftBack: 88,
  wingFront: 112,
  wingBack: 172,
  shoulderShare: 0.72,
  contactSpread: 3.5,
});

// Phase brackets aligned beneath the arrow plinth when consecutive steps carry a group name.
const PHASE = Object.freeze({ gap: 12 });
const MARGIN = styleGeometry({ spacing: "compact" }).padding;

// Color ramp from first step to last step in the default single-accent mode: builds tonal weight toward the arrowhead.
const RAMP = Object.freeze({ faintest: 0.72, deepest: 0.18 });

// Consecutive steps sharing a group name, in supplied order.
function groupRuns(steps) {
  if (steps[0].group === undefined) return [];
  return steps.reduce((runs, step, index) => {
    const last = runs.at(-1);
    if (last && last.name === step.group) last.indices.push(index);
    else runs.push({ name: step.group, indices: [index] });
    return runs;
  }, []);
}

function arrowFootprint(rowEnd) {
  const tail = -ARROW.tail;
  const shoulder = roundCoordinate(rowEnd * ARROW.shoulderShare);
  const tip = rowEnd + ARROW.tipReach;
  const tipDepth = roundCoordinate((ARROW.shaftFront - ARROW.shaftBack) / 2);
  return [
    [tail, ARROW.shaftFront],
    [shoulder, ARROW.shaftFront],
    [shoulder, ARROW.wingFront],
    [tip, tipDepth],
    [shoulder, -ARROW.wingBack],
    [shoulder, -ARROW.shaftBack],
    [tail, -ARROW.shaftBack],
  ].map(diagonalFloorPoint);
}

function arrange(project, { steps, titles, numbers, runs, slabWidth, slabHeight, numSize, iconSize, measureText }) {
  const pitch = slabWidth + SLAB.gap;
  const rowEnd = steps.length * slabWidth + (steps.length - 1) * SLAB.gap;
  const arrowOutline = arrowFootprint(rowEnd);
  const arrowFaces = prismFaces(project, arrowOutline, -ARROW.thickness, ARROW.thickness);
  const arrowContact = contactShadow(project, arrowOutline, -ARROW.thickness, ARROW.contactSpread);
  const arrowBottom = Math.max(...arrowFaces.sides.flatMap((side) => side.points.map(([, y]) => y)), ...arrowContact.map(([, y]) => y));

  const slabs = steps.map((step, index) => {
    const left = index * pitch;
    const right = left + slabWidth;
    const footprint = frontFacingFootprint(left, right, SLAB.depth);
    const faces = prismFaces(project, footprint, 0, slabHeight);
    const [frontLeftX, frontTopY] = project([left / 2, -left / 2, slabHeight]);
    const centerX = roundCoordinate(frontLeftX + slabWidth / 2);
    const numHalf = numSize / 2;
    const rawCast = castShadow(project, footprint, 0, slabHeight);
    const clippedCast = intersectParts(rawCast, arrowFaces.top).map((rings) => rings[0]).filter((ring) => ring.length >= 3);
    const rawContact = contactShadow(project, footprint, 0, SLAB.contactSpread);
    const clippedContact = intersectParts(rawContact, arrowFaces.top).map((rings) => rings[0]).filter((ring) => ring.length >= 3);
    const titleAreaTop = frontTopY + numHalf + SLAB.topClear;
    const iconY = roundCoordinate(frontTopY + slabHeight - SLAB.bottomPad - iconSize);
    const titleAreaHeight = iconY - SLAB.middleGap - titleAreaTop;
    const titleY = roundCoordinate(titleAreaTop + (titleAreaHeight - titles[index].height) / 2);
    return {
      index,
      faces,
      frontLeftX,
      frontRightX: roundCoordinate(frontLeftX + slabWidth),
      centerX,
      numX: roundCoordinate(centerX - numHalf),
      numY: roundCoordinate(frontTopY - numHalf),
      number: numbers[index],
      title: titles[index],
      titleY,
      icon: step.icon,
      iconX: roundCoordinate(centerX - iconSize / 2),
      iconY,
      castShadows: clippedCast,
      contactShadows: clippedContact,
    };
  });

  const bracketY = roundCoordinate(arrowBottom + PHASE.gap);
  const phases = runs.map((run) => {
    const first = slabs[run.indices[0]];
    const last = slabs[run.indices.at(-1)];
    const span = roundCoordinate(last.frontRightX - first.frontLeftX);
    const label = wrapEyebrow(run.name, { maxWidth: span, wordCap: Infinity, measureText });
    const bracket = measureBracket({ label }, { length: span, shape: "square", side: "bottom", labelPosition: "outside" });
    return { x: first.frontLeftX, y: bracketY, bracket, labelWidth: label.width, center: roundCoordinate(first.frontLeftX + span / 2) };
  });

  return { arrowFaces, arrowContact, slabs, phases, runs };
}

function measureBounds({ arrowFaces, arrowContact, slabs, phases, numSize }) {
  const points = [
    ...arrowFaces.top,
    ...arrowFaces.sides.flatMap((side) => side.points),
    ...arrowContact,
    ...slabs.flatMap((slab) => [
      ...slab.faces.top,
      ...slab.faces.sides.flatMap((side) => side.points),
      [slab.numX, slab.numY],
      [slab.numX + numSize, slab.numY + numSize],
    ]),
    ...phases.flatMap((phase) => [
      [Math.min(phase.x, phase.center - phase.labelWidth / 2), phase.y],
      [Math.max(phase.x + phase.bracket.length, phase.center + phase.labelWidth / 2), phase.y + phase.bracket.reach],
    ]),
  ];
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function layoutArrowPlinthSteps(parameters, measureText, options) {
  const textScale = Math.max(1, styleText(options).title.size / TYPE_SCALE.title.size);
  const titleStyle = {
    size: roundCoordinate(TYPE_SCALE.smallStrong.size * textScale),
    weight: TYPE_SCALE.smallStrong.weight,
    lineSpacing: roundCoordinate(TYPE_SCALE.smallStrong.lineSpacing * textScale),
  };
  const maxTextWidth = SLAB.minWidth - SLAB.padX * 2;
  const titles = parameters.steps.map((step) => wrapLines(step.title, { style: titleStyle, maxWidth: maxTextWidth, wordCap: Infinity, measureText }));
  const slabWidth = evenCeil(Math.max(SLAB.minWidth, ...titles.map((title) => title.width + SLAB.padX * 2)));
  const maxTitleHeight = Math.max(...titles.map((title) => title.height));
  const numSize = BADGE_SIZES[NUM_BADGE.size].badgeSize;
  const iconSize = BADGE_SIZES[ICON_BADGE.size].badgeSize;
  const slabHeight = evenCeil(Math.max(SLAB.minHeight, numSize / 2 + SLAB.topClear + maxTitleHeight + SLAB.middleGap + iconSize + SLAB.bottomPad));
  const numbers = parameters.steps.map((_, index) => measureBadgeLabel(String(index + 1), { size: NUM_BADGE.size, measureText }));
  const runs = groupRuns(parameters.steps);

  const shared = { steps: parameters.steps, titles, numbers, runs, slabWidth, slabHeight, numSize, iconSize, measureText };
  const draft = arrange(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }), shared);
  const box = measureBounds({ ...draft, numSize });
  const project = isometricProjection({ x: Math.ceil(MARGIN - box.minX), y: Math.ceil(MARGIN - box.minY), unitX: 1, unitZ: 1 });
  const final = arrange(project, shared);
  const finalBox = measureBounds({ ...final, numSize });
  return {
    ...final,
    width: evenCeil(finalBox.maxX - finalBox.minX + MARGIN * 2),
    height: evenCeil(finalBox.maxY - finalBox.minY + MARGIN * 2),
  };
}

function SlabFront({ slab, badgeAccent }) {
  const { colors } = useTheme();
  return (
    <g>
      <TextLines textLines={slab.title} x={slab.centerX} y={slab.titleY} anchor="middle" textColor={colors.strong} />
      <Badge icon={slab.icon} size={ICON_BADGE.size} x={slab.iconX} y={slab.iconY} color={badgeAccent} />
    </g>
  );
}

export function ArrowPlinthStepsBody({ layout, options, accent }) {
  const theme = useTheme();
  const solidTreatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  const count = layout.slabs.length;
  const usePalette = options.colors === "palette";
  const paletteFills = usePalette
    ? itemColors(count, { ...options, accent, palette: options.palette || theme.colors.palette })
    : rampColors(accent, count, { ...RAMP, theme });
  const badgeColors = usePalette
    ? paletteFills
    : layout.slabs.map(() => accent);

  return (
    <g>
      <SolidShadow kind="contact" points={layout.arrowContact} />
      <StyleSolid faces={layout.arrowFaces} color={theme.colors.edge} treatment={solidTreatment} />
      {layout.slabs.map((slab) => (
        <g key={`shadow-${slab.index}`}>
          {slab.castShadows.map((points, part) => <SolidShadow key={`c-${part}`} kind="cast" points={points} />)}
          {slab.contactShadows.map((points, part) => <SolidShadow key={`k-${part}`} kind="contact" points={points} />)}
        </g>
      ))}
      {layout.slabs.map((slab) => (
        <g key={slab.index}>
          <StyleSolid
            faces={slab.faces}
            color={paletteFills[slab.index]}
            treatment={solidTreatment}
            labels={{ left: <SlabFront slab={slab} badgeAccent={badgeColors[slab.index]} /> }}
          />
          <Badge
            label={slab.number}
            size={NUM_BADGE.size}
            radius="full"
            variant="solid"
            x={slab.numX}
            y={slab.numY}
            color={badgeColors[slab.index]}
          />
        </g>
      ))}
      {layout.phases.map((phase, index) => (
        <Bracket key={index} bracket={phase.bracket} x={phase.x} y={phase.y} />
      ))}
    </g>
  );
}
