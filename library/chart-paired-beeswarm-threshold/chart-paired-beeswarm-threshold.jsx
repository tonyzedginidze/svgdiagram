import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contrastRatio, countShareText, evenCeil,
  layoutBeeswarm, markerExtent, mixHex, readableInk, roundCoordinate, sampleQuantile, seriesColors, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const GRAPHIC_CONTRAST = 3;
const AXIS = Object.freeze({ span: 518, inset: 16, laneMin: 116, bracket: 22, margin: 13, gap: 16 });

export function layoutPairedBeeswarm({ label, unit, groups, samples, referenceLine }, measureText, options, localize = englishLabels) {
  const valueSet = samples.map(({ value }) => value);
  const scale = valueScale([...valueSet, referenceLine.value], { ticks: 6 });
  const format = amountFormatter([...scale.ticks, ...valueSet, referenceLine.value], undefined, localize.language);
  const line = (text, style = TYPE_SCALE.small, maxWidth = 172) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 360) });
  const table = groups.map(({ label: name }) => {
    const values = samples.filter(({ group }) => group === name).map(({ value }) => value).sort((a, b) => a - b);
    const met = values.filter((value) => value <= referenceLine.value).length;
    const center = sampleQuantile(values, 0.5);
    const median = Number(center.toPrecision(10));
    return {
      values, center, q1: sampleQuantile(values, 0.25), q3: sampleQuantile(values, 0.75),
      title: wrapTitleBlock({
        eyebrow: name, title: localize("{0} met target", [countShareText(met, values.length, localize.language)]),
        description: localize(center === median ? "{0} of {1} · median {2}" : "{0} of {1} · median about {2}", [met, values.length, format(median)]),
      }, { measureText, style: styleText(options), maxWidth: 176, wordCap: 360 }),
    };
  });
  const tickTexts = scale.ticks.map((value) => line(format(value)));
  const mark = markerExtent("sm");
  const middle = line(localize("Middle half · notch marks median"), TYPE_SCALE.small, 230);
  const key = line(localize("Target includes observations on the line"), TYPE_SCALE.small, 250);
  const span = evenCeil(Math.max(AXIS.span, middle.width + key.width + AXIS.gap, scale.minimumLength(tickTexts.map(({ width }) => width), 10)));
  const axisLeft = evenCeil(Math.max(...table.map(({ title }) => title.width)) + AXIS.gap * 2 + tickTexts[0].width / 2);
  const axisRight = axisLeft + span;
  const x = (value) => roundCoordinate(axisLeft + scale.position(value) * span);
  const release = line(referenceLine.label + " · " + localize.withUnit(format(referenceLine.value), unit), TYPE_SCALE.smallStrong, 222);
  const measure = line(label + " (" + unit + ")", TYPE_SCALE.bodyStrong, 242);
  const referenceX = x(referenceLine.value);
  const width = evenCeil(axisRight + Math.max(AXIS.inset, tickTexts.at(-1).width / 2 + 4));
  const referenceLabelX = Math.max(axisLeft, Math.min(referenceX - release.width / 2, width - release.width - 4));
  const top = release.height + AXIS.inset * 2;
  let floor = top;
  const bands = table.map((entry) => {
    const swarm = layoutBeeswarm({ points: entry.values.map((value, id) => ({ id: String(id), position: x(value), radius: mark })), gap: 2 });
    const height = evenCeil(Math.max(AXIS.laneMin, swarm.above + swarm.below + AXIS.bracket + AXIS.margin * 2, entry.title.height + AXIS.margin * 2));
    const datum = floor + AXIS.margin + swarm.above + (height - swarm.above - swarm.below - AXIS.bracket - AXIS.margin * 2) / 2;
    const base = floor + height;
    const markerPositions = swarm.points.map(({ position, offset }) => ({ x: position, y: roundCoordinate(datum + offset) }));
    const band = {
      floor, base, datum: roundCoordinate(datum), title: entry.title, markerPositions,
      low: x(entry.q1), high: x(entry.q3), mid: x(entry.center),
    };
    floor = base;
    return band;
  });
  const measureY = floor + 8 + Math.max(...tickTexts.map(({ height }) => height)) + 8;
  const footerY = measureY + measure.height + 12;
  return {
    width: evenCeil(Math.max(width, measure.width + axisLeft + 9)),
    height: evenCeil(footerY + Math.max(middle.height, key.height, measure.height) + 3),
    bands, ticks: scale.ticks.map((value, i) => ({ x: x(value), text: tickTexts[i] })),
    axisLeft, axisRight, referenceX, referenceLabelX, release, top, floor, measureY, footerY, measure, middle, key,
  };
}

export function PairedBeeswarmBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { bands, ticks, axisLeft, axisRight, referenceX, referenceLabelX, release, top, floor, measureY, footerY, measure, middle, key } = layout;
  const palette = seriesColors(bands.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const targetFill = mixHex(colors.accent, colors.surface, 0.95);
  const markerGround = [colors.surface, targetFill].reduce((weakest, fill) =>
    contrastRatio(colors.contrast, fill) < contrastRatio(colors.contrast, weakest) ? fill : weakest, background);
  return <g>
    {referenceX > axisLeft &&
      <rect x={axisLeft} y={top} width={referenceX - axisLeft} height={floor - top} fill={targetFill} />}
    <TextLines x={referenceLabelX} y={0} textLines={release} textColor={colors.strong} />
    <Connector x1={referenceLabelX + release.width / 2} x2={referenceX} y1={release.height + 4} y2={top} lineWidth={1} />
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={floor} lineWidth={1} lineOpacity={0.65} />
      <TextLines x={x} y={floor + 8} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    <Connector x1={referenceX} x2={referenceX} y1={top} y2={floor} lineWidth={1.5} dash="dashed" color={colors.strong} />
    {bands.map(({ floor: startY, base, datum, title, markerPositions, low, high, mid }, i) => {
      const bracketY = base - AXIS.bracket + 5;
      const bracketFill = mixHex(palette[i], colors.surface, 0.56);
      const baseInk = readableInk(palette[i], colors.contrast, background, GRAPHIC_CONTRAST);
      const markerInk = readableInk(baseInk, colors.contrast, markerGround, GRAPHIC_CONTRAST);
      const bracketInk = readableInk(markerInk, colors.contrast, bracketFill, GRAPHIC_CONTRAST);
      return <g key={i}>
        <Connector x1={axisLeft} x2={axisRight} y1={datum} y2={datum} lineWidth={1} />
        <Connector x1={axisLeft} x2={axisRight} y1={base} y2={base} lineWidth={1} />
        <TitleBlock x={7} y={(startY + base - title.height) / 2} titleBlock={title} />
        {markerPositions.map(({ x, y }, position) => <Marker key={position} x={x} y={y} size="sm" color={markerInk} />)}
        {high > low && <>
          <rect x={low} y={bracketY - 4} width={high - low} height={8} fill={bracketFill} rx={1} />
          <Connector x1={low} x2={high} y1={bracketY} y2={bracketY} color={bracketInk} lineWidth={1} />
        </>}
        <Connector x1={mid} x2={mid} y1={bracketY - 6} y2={bracketY + 6} color={bracketInk} lineWidth={2} />
      </g>;
    })}
    <TextLines x={(axisLeft + axisRight) / 2} y={measureY} anchor="middle" textLines={measure} textColor={colors.strong} />
    <TextLines x={axisLeft} y={footerY} textLines={middle} textColor={colors.muted} />
    <TextLines x={axisRight} y={footerY} anchor="end" textLines={key} textColor={colors.muted} />
  </g>;
}
