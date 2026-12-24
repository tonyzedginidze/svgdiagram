import React from "react";
import {
  englishLabels,
  Connector, SOLID_FACE_RADIUS, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces,
  contrastRatio, evenCeil, isometricProjection, mixHex, prismFaceFills, readableInk, roundedPolygonPath,
  styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const STAIR = Object.freeze({ height: 152, depth: 0.44, frontSlope: 16, footing: 9, inset: 12 });
const LABEL = Object.freeze({ width: 132, maximum: 175, gap: 4, drop: 24, stop: 10 });

export function layoutDebtRunoff({ periods, unit }, measureText, options, localize = englishLabels) {
  const amounts = periods.map(({ maturity }) => maturity);
  const principal = sumAmounts(amounts);
  const format = amountFormatter([principal, ...amounts], undefined, localize.language);
  const line = (text, style) => wrapLines(text, { measureText, style, maxWidth: LABEL.width, wordCap: LABEL.maximum });
  const summary = wrapTitleBlock({
    eyebrow: localize("Opening principal"),
    title: format(principal),
    description: unit,
  }, { measureText, style: styleText(options), maxWidth: LABEL.width, wordCap: LABEL.maximum });
  const labels = periods.map(({ label, maturity }) => ({
    name: line(label, TYPE_SCALE.small),
    amount: line(format(maturity), TYPE_SCALE.bodyStrong),
  }));
  const key = [localize("Maturing in period"), localize("Remaining after period")].map((text) =>
    wrapLines(text, { measureText, style: TYPE_SCALE.small, maxWidth: 205, maxLines: 1 }));
  const pitch = evenCeil(Math.max(106, ...labels.flatMap(({ name, amount }) => [name.width, amount.width]).map((width) => width + 18)));
  const start = Math.max(summary.width, ...key.map(({ width }) => width + 17)) + STAIR.depth * pitch + 21;
  const project = isometricProjection({
    x: start, y: STAIR.height + 25, unitX: pitch, unitY: STAIR.frontSlope, unitZ: STAIR.height,
  });
  const footing = boxFaces(project, [0, 0, -STAIR.footing / STAIR.height], [periods.length, STAIR.depth, STAIR.footing / STAIR.height]);
  const steps = labels.map((label, index) => {
    const remaining = sumAmounts([0, ...amounts.slice(index + 1)]);
    const stepBase = remaining / principal;
    const cap = amounts[index] / principal;
    const amountFaces = cap ? boxFaces(project, [index, 0, stepBase], [1, STAIR.depth, cap]) : null;
    const remainingFaces = stepBase ? boxFaces(project, [index, 0, 0], [1, STAIR.depth, stepBase]) : null;
    const center = project([index + 0.5, STAIR.depth, -STAIR.footing / STAIR.height]);
    return { ...label, center, amountFaces, remainingFaces };
  });
  const captionY = project([periods.length, STAIR.depth, 0])[1] + LABEL.drop;
  const captionHeight = Math.max(...labels.map(({ name, amount }) => name.height + amount.height + LABEL.gap));
  const width = evenCeil(start + periods.length * pitch + STAIR.inset);
  const height = evenCeil(captionY + captionHeight + 20);
  return { footing, steps, key, summary, captionY, width, height };
}

export function DebtRunoffBody({ layout }) {
  const theme = useTheme();
  const { colors, options } = theme;
  const paint = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const { footing, steps, key, summary, captionY } = layout;
  const remaining = mixHex(colors.accent, colors.surface, 0.78);
  const background = theme.grounds[0].background;
  const remainingColors = prismFaceFills(remaining, theme);
  const maturityColors = prismFaceFills(colors.accent, theme);
  const weakestBackdrop = [remainingColors.left, remainingColors.top, maturityColors.left, maturityColors.right]
    .reduce((weakest, fill) => contrastRatio(colors.contrast, fill) < contrastRatio(colors.contrast, weakest) ? fill : weakest, background);
  const remainingOutline = readableInk(colors.muted, colors.contrast, weakestBackdrop, 3.2);
  return <g>
    <StyleSolid treatment={paint} faces={footing} color={colors.line} />
    {steps.map(({ amountFaces, remainingFaces }, index) => <g key={index}>
      {remainingFaces && <StyleSolid treatment={paint} faces={remainingFaces} color={remaining} />}
      {amountFaces && <StyleSolid treatment={paint} faces={amountFaces} color={colors.accent} />}
    </g>)}
    {steps.map(({ remainingFaces }, index) => remainingFaces && (
      <path key={index} d={roundedPolygonPath(remainingFaces.left, SOLID_FACE_RADIUS)}
        fill="none" stroke={remainingOutline} strokeWidth={1.6} />
    ))}
    <TitleBlock x={0} y={30} titleBlock={summary} />
    {key.map((text, index) => {
      const y = 30 + summary.height + 24 + index * (text.height + 6);
      return <g key={index}>
        <rect x={0} y={y + 3} width={10} height={10} rx={2} fill={index ? remaining : colors.accent} stroke={index ? remainingOutline : undefined} strokeWidth={index ? 1.6 : undefined} />
        <TextLines x={17} y={y} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {steps.map(({ center: [x, baseline], name, amount }, index) => <g key={index}>
      <Connector x1={x} y1={baseline + 2} x2={x} y2={captionY - LABEL.stop} lineWidth={1} />
      <TextLines x={x} y={captionY} textLines={name} anchor="middle" textColor={colors.muted} />
      <TextLines x={x} y={captionY + name.height + LABEL.gap} textLines={amount} anchor="middle" textColor={colors.strong} />
    </g>)}
  </g>;
}
