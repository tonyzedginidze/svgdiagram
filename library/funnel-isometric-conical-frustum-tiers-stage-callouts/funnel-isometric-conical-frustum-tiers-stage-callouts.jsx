import React from "react";
import {
  Callout, DESIGN_STYLE_OPTIONS, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines,
  castShadow, cylinderFaces, evenAngles, evenCeil, isometricProjection, measureCallout, pointOnCircle, rampColors,
  roundCoordinate, styleGeometry, useTheme, wordFitWidth, wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// Touching circular frusta share one linear profile; only the tier's order determines its radius.
const CONE = Object.freeze({ minimumRadius: 52, radiusStep: 24, minimumHeight: 76, inset: 10, valueGap: 4, baseHeight: 12 });
// Owned text fits the actual curved front; callouts remain beyond the widest circular silhouette.
const LABEL = Object.freeze({ titleWidth: 120, noteWidth: 190, gap: 34, footerGap: 18 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).map(([key, specification]) => [key, specification.default])));
const ellipseHeight = radius => radius * Math.sqrt(2 / 3);
const facesPoints = faces => [...faces.top, ...faces.sides.flatMap(side => side.points)];

export function layoutConicalFunnel({ stages }, measureText, options, label) {
  const textStyle = styleText(options);
  const wrap = (text, style, maxWidth) => wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
  const measured = stages.map(stage => {
    const title = wrap(stage.title, textStyle.title, LABEL.titleWidth);
    const value = stage.value === undefined ? null : wrap(stage.value, TYPE_SCALE.bodyStrong, LABEL.titleWidth);
    const callout = stage.description === undefined ? null : measureCallout(
      { title: stage.description },
      {
        maxWidth: wordFitWidth(stage.description, TYPE_SCALE.body, { maxWidth: LABEL.noteWidth, wordCap: Infinity, measureText }),
        measureText,
        style: { title: TYPE_SCALE.body, description: TYPE_SCALE.small, gap: 0 },
      },
    );
    return { title, value, callout, textWidth: Math.max(title.width, value?.width ?? 0), textHeight: title.height + (value ? CONE.valueGap + value.height : 0) };
  });
  const baseRadius = evenCeil(Math.max(CONE.minimumRadius, ...measured.map(stage => (stage.textWidth / 2 + CONE.inset * 2) / Math.sqrt(2))));
  const height = evenCeil(Math.max(CONE.minimumHeight, ...measured.map((stage, index) => {
    const bottomRadius = baseRadius + (stages.length - 1 - index) * CONE.radiusStep;
    const topRadius = bottomRadius + CONE.radiusStep;
    const halfText = stage.textWidth / 2 + CONE.inset;
    const lowerCurve = Math.sqrt(2 * bottomRadius ** 2 - halfText ** 2) / Math.sqrt(3);
    const textNeed = stage.textHeight + CONE.inset * 2 + ellipseHeight(topRadius) - lowerCurve;
    const noteNeed = (stage.callout?.height ?? 0) + CONE.inset * 2 + CONE.radiusStep * Math.sqrt(2 / 3);
    return Math.max(textNeed, noteNeed);
  })));
  const topRadius = baseRadius + stages.length * CONE.radiusStep;
  const calloutX = topRadius * Math.sqrt(2) + LABEL.gap;
  const note = wrap(label("Schematic shape"), TYPE_SCALE.small, 190);
  const circle = evenAngles(48).map(angle => pointOnCircle({ cx: 0, cy: 0, radius: topRadius, angle }));
  const place = offset => {
    const project = isometricProjection({ ...offset, ...UNIT });
    const tiers = measured.map((stage, index) => {
      const bottomRadius = baseRadius + (stages.length - 1 - index) * CONE.radiusStep;
      const radius = bottomRadius + CONE.radiusStep;
      const z = CONE.baseHeight + (stages.length - 1 - index) * height;
      const upperEdge = ellipseHeight(radius) - (z + height);
      const lowerEdge = Math.sqrt(2 * bottomRadius ** 2 - (stage.textWidth / 2 + CONE.inset) ** 2) / Math.sqrt(3) - z;
      const textY = (upperEdge + lowerEdge - stage.textHeight) / 2 + offset.y;
      const middleRadius = (bottomRadius + radius) / 2;
      const anchorAcross = middleRadius * Math.sqrt(2) * 0.82;
      const anchorDepth = Math.sqrt(2 * middleRadius ** 2 - anchorAcross ** 2);
      const anchor = project([(anchorAcross + anchorDepth) / 2, (anchorDepth - anchorAcross) / 2, z + height / 2]);
      return {
        ...stage,
        index,
        faces: cylinderFaces(project, [0, 0, z], bottomRadius, height, radius),
        textX: offset.x,
        textY,
        owner: { upper: upperEdge + offset.y, lower: lowerEdge + offset.y },
        calloutPosition: stage.callout && { x: calloutX + offset.x, y: anchor[1] - stage.callout.lineY, anchorX: anchor[0], anchorY: anchor[1] },
      };
    });
    return {
      tiers,
      base: cylinderFaces(project, [0, 0, 0], baseRadius + 10, CONE.baseHeight),
      shadow: castShadow(project, circle, 0, CONE.baseHeight + stages.length * height),
    };
  };
  const initial = place({ x: 0, y: 0 });
  const points = [
    ...facesPoints(initial.base), ...initial.shadow,
    ...initial.tiers.flatMap(tier => facesPoints(tier.faces)),
    ...initial.tiers.filter(tier => tier.callout).flatMap(tier => [[tier.calloutPosition.x, tier.calloutPosition.y], [tier.calloutPosition.x + tier.callout.width, tier.calloutPosition.y + tier.callout.height]]),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  const width = evenCeil(Math.max(maxX - minX, note.width) + 24);
  const noteY = evenCeil(maxY - minY + 12 + LABEL.footerGap);
  return { ...place({ x: roundCoordinate(12 - minX), y: roundCoordinate(12 - minY) }), width, height: noteY + note.height + 12, note, noteY };
}

function StageText({ tier }) {
  return <g>
    <TextLines textLines={tier.title} x={tier.textX} y={tier.textY} anchor="middle" />
    {tier.value && <TextLines textLines={tier.value} x={tier.textX} y={tier.textY + tier.title.height + CONE.valueGap} anchor="middle" />}
  </g>;
}

export function ConicalFunnelBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const colors = rampColors(accent, layout.tiers.length, { faintest: 0.68, deepest: 0.25, theme });
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="cast" points={layout.shadow} />
    <StyleSolid faces={layout.base} color={theme.colors.edge} treatment={treatment} />
    {[...layout.tiers].reverse().map(tier => <StyleSolid key={tier.index} faces={tier.faces} color={colors[tier.index]} treatment={treatment} labels={{ round: <StageText tier={tier} /> }} />)}
    {layout.tiers.filter(tier => tier.callout).map(tier => <Callout key={tier.index} callout={tier.callout} side="right" route="straight" marker={false} {...tier.calloutPosition} />)}
    <TextLines textLines={layout.note} x={layout.width / 2} y={layout.noteY} anchor="middle" />
  </g>;
}
