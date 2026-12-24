import React from "react";
import { englishLabels, Connector, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, measureLines, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Padding and gaps grow by SPACING_STEP per spacing step beyond compact.
const PAIRS = Object.freeze({ padding: 18, fieldInner: 272, principleInner: 128, seam: 44, rowGap: 14, minimumRow: 72, headerGap: 14, notch: 10, notchHalf: 14, linkGap: 6, wordCap: 300 });
const SPACING_STEP = 4;
const PRINCIPLE_HEADING = "Principle";

export function layoutPairedExamples({ subject, doLabel, dontLabel, rows }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry({ ...options, cardFill: "tinted" });
  const text = styleText(options);
  const step = geometry.spacing * SPACING_STEP;
  const padding = PAIRS.padding + step, rowGap = PAIRS.rowGap + step, shadow = cardShadowReach(options);
  const subjectBlock = wrapTitleBlock(subject, { maxWidth: PAIRS.fieldInner * 2, wordCap: PAIRS.wordCap * geometry.textScale, measureText, style: { title: text.title, description: TYPE_SCALE.small, gap: 5 } });
  const headings = [doLabel, localize(PRINCIPLE_HEADING), dontLabel].map(label => wrapEyebrow(label, { maxWidth: PAIRS.fieldInner, measureText }));
  const pairs = rows.map(row => ({ ...row, leftBlock: measureLines(row.left.text.split("\n"), { style: text.description, measureText }), rightBlock: measureLines(row.right.text.split("\n"), { style: text.description, measureText }), principle: wrapLines(row.label, { maxWidth: PAIRS.principleInner * geometry.textScale, wordCap: PAIRS.wordCap * geometry.textScale, style: text.title, measureText }) }));
  const leftX = padding;
  const leftWidth = evenCeil(Math.max(PAIRS.fieldInner, headings[0].width, ...pairs.map(pair => pair.leftBlock.width)) + padding * 2);
  const rightWidth = evenCeil(Math.max(PAIRS.fieldInner, headings[2].width, ...pairs.map(pair => pair.rightBlock.width)) + padding * 2);
  const principleWidth = evenCeil(Math.max(PAIRS.principleInner, headings[1].width, ...pairs.map(pair => pair.principle.width)));
  const leftEdgeX = leftX + leftWidth;
  const rightX = leftEdgeX + principleWidth + PAIRS.seam;
  const width = evenCeil(Math.max(rightX + rightWidth + shadow, subjectBlock.width + padding * 2) + padding);
  const fieldTop = padding + subjectBlock.height + PAIRS.headerGap;
  const headerHeight = Math.max(...headings.map(heading => heading.height)) + padding * 2;
  let cursor = fieldTop + headerHeight;
  pairs.forEach(pair => { pair.height = evenCeil(Math.max(PAIRS.minimumRow, pair.leftBlock.height + padding * 2, pair.rightBlock.height + padding * 2, pair.principle.height + padding * 2)); pair.y = cursor; pair.center = cursor + pair.height / 2; cursor += pair.height + rowGap; });
  const bottom = cursor - rowGap;
  const leftEdge = pairs.flatMap(pair => [[leftEdgeX, pair.center - PAIRS.notchHalf], [leftEdgeX + PAIRS.notch, pair.center], [leftEdgeX, pair.center + PAIRS.notchHalf]]);
  const rightEdge = pairs.flatMap(pair => [[rightX, pair.center - PAIRS.notchHalf], [rightX - PAIRS.notch, pair.center], [rightX, pair.center + PAIRS.notchHalf]]).reverse();
  return {
    width, height: evenCeil(bottom + shadow + padding), padding, geometry, subjectBlock, headings, fieldTop, leftX, leftEdgeX, leftWidth, rightWidth, principleWidth, rightX, pairs,
    leftShape: [[leftX, fieldTop], [leftEdgeX, fieldTop], ...leftEdge, [leftEdgeX, bottom], [leftX, bottom]],
    rightShape: [[rightX, fieldTop], [rightX + rightWidth, fieldTop], [rightX + rightWidth, bottom], [rightX, bottom], ...rightEdge],
  };
}

// Reads the field's own theme, so the heading stays readable on a solid field.
function FieldHeading({ heading, x, y }) {
  return <TextLines textLines={heading} x={x} y={y} textColor={useTheme().colors.muted} />;
}

export function PairedExampleBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const { padding, geometry } = layout;
  const avoided = { ...geometry, options: { ...geometry.options, cardFill: "solid" } };
  const principleX = layout.leftEdgeX + PAIRS.seam / 2;
  const headingY = layout.fieldTop + padding;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <TitleBlock titleBlock={layout.subjectBlock} x={padding} y={padding} />
    <StyleShape points={layout.leftShape} color={accent} treatment={geometry}>
      <FieldHeading heading={layout.headings[0]} x={layout.leftX + padding} y={headingY} />
      {layout.pairs.map(pair => <g key={pair.id} data-principle-id={pair.id} data-example-side="preferred" data-example-text={pair.left.text}><TextLines textLines={pair.leftBlock} x={layout.leftX + padding} y={pair.center - pair.leftBlock.height / 2} /></g>)}
    </StyleShape>
    <StyleShape points={layout.rightShape} color={theme.colors.soft} treatment={avoided}>
      <FieldHeading heading={layout.headings[2]} x={layout.rightX + padding} y={headingY} />
      {layout.pairs.map(pair => <g key={pair.id} data-principle-id={pair.id} data-example-side="avoid" data-example-text={pair.right.text}><TextLines textLines={pair.rightBlock} x={layout.rightX + padding} y={pair.center - pair.rightBlock.height / 2} /></g>)}
    </StyleShape>
    <FieldHeading heading={layout.headings[1]} x={principleX} y={headingY} />
    {layout.pairs.map(pair => <g key={pair.id} data-principle-id={pair.id}>
      <Connector x1={layout.leftEdgeX + PAIRS.notch} y1={pair.center} x2={principleX - PAIRS.linkGap} y2={pair.center} lineWidth={1} />
      <TextLines textLines={pair.principle} x={principleX} y={pair.center - pair.principle.height / 2} textColor={theme.colors.strong} />
      <Connector x1={principleX + pair.principle.width + PAIRS.linkGap} y1={pair.center} x2={layout.rightX - PAIRS.notch} y2={pair.center} lineWidth={1} />
    </g>)}
  </g>;
}
