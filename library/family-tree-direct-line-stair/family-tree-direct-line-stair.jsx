import React from "react";
import {
  englishLabels,
  TitleBlock, descendantTree, flattenTree, foundingUnion, lifespanText, mixHex, prismFaceFills, readableInk, styleText, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const EDGE_STROKE_WIDTH = 3;

export function measure(family, measureText, options, limits, localize = englishLabels) {
  const entries = flattenTree(descendantTree(family, foundingUnion(family)));
  const blocks = entries.map(({ people: [person], depth }) => wrapTitleBlock({
    eyebrow: localize("Generation {0}", [depth + 1]), title: person.name, description: lifespanText(person, limits, localize),
  }, { measureText, style: styleText(options), maxWidth: 200, wordCap: 600 }));
  const face = Math.max(...blocks.map(block => block.height)) + 20;
  const span = Math.max(172, ...blocks.map(block => block.width + 58));
  const run = 49, rise = 18, lip = 7;
  return { blocks, face, span, run, rise, lip, width: span + run * blocks.length + lip, height: (face + rise) * blocks.length + lip };
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { blocks, face, span, run, rise, lip } = layout;
  return <g>{blocks.map((block, index) => {
    const x = run * index, y = (face + rise) * index;
    const fill = mixHex(colors.accent, colors.surface, 0.80 - 0.38 * index / (blocks.length - 1));
    const paint = prismFaceFills(fill, theme);
    const ink = textOn(fill);
    const treadEdge = readableInk(colors.accent, textOn(paint.top), paint.top, 3);
    const riserEdge = readableInk(colors.accent, ink, fill, 3);
    const front = x + run, upper = y + rise, base = upper + face;
    return <g key={index}>
      <path d={`M${x} ${y} h${span} l${run} ${rise} h-${span} Z`} fill={paint.top} />
      <path d={`M${x + span} ${y} h${lip} l${run} ${rise} v${face} l-${lip} ${lip} V${upper} Z`} fill={paint.right} />
      <path d={`M${front} ${upper} h${span} v${face} h-${span} Z`} fill={fill} />
      <path d={`M${x + 12} ${y} l${run} ${rise} v${face}`} stroke={riserEdge} strokeWidth={EDGE_STROKE_WIDTH} fill="none" />
      <path d={`M${x + 12} ${y} l${run} ${rise}`} stroke={treadEdge} strokeWidth={EDGE_STROKE_WIDTH} fill="none" />
      <TitleBlock titleBlock={block} x={front + 28} y={upper + (face - block.height) / 2} eyebrowColor={ink} textColor={ink} mutedColor={ink} />
      {index === blocks.length - 1 && <path d={`M${front} ${base} h${span} l${lip} -${lip} v${lip} l-${lip} ${lip} h-${span} Z`} fill={paint.right} />}
    </g>;
  })}</g>;
}
