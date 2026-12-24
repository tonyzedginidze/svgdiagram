import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil,
  mixHex, roundCoordinate, seriesColors, styleGeometry, styleText, sumAmountProducts, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const BEAM = Object.freeze({ span: 612, maxSpan: 900, depth: 25, deck: 12, loadHeight: 111, loadWidth: 51, pad: 18, reaction: 62 });

export function layoutSupportReactions({ platformLength, leftSupport, rightSupport, positionUnit, unit, appliedLoads }, measureText, options, localize = englishLabels) {
  const net = sumAmounts(appliedLoads.map(({ loadAmount }) => loadAmount));
  const resultant = sumAmountProducts(appliedLoads.map(({ loadAmount, loadPosition }) => [loadAmount, loadPosition])) / net;
  const supportSpan = rightSupport - leftSupport;
  const rightForce = sumAmountProducts(appliedLoads.map(({ loadAmount, loadPosition }) => [loadAmount, loadPosition - leftSupport])) / supportSpan;
  const leftForce = sumAmountProducts(appliedLoads.map(({ loadAmount, loadPosition }) => [loadAmount, rightSupport - loadPosition])) / supportSpan;
  const fmt = amountFormatter([net, platformLength, leftSupport, rightSupport], undefined, localize.language);
  const approximate = (value) => value > 0 && value < 0.1 ? localize("under 0.1") : fmt(Number(value.toFixed(1)));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 154) => wrapLines(text, { style, measureText, maxWidth, wordCap: maxWidth + 34 });
  const top = wrapTitleBlock({
    eyebrow: localize("Same total applied and supported load"), title: fmt(net) + " " + unit,
    description: localize("Center of load · {0} {1} from left", [approximate(resultant), positionUnit]),
  }, { measureText, style: styleText(options), maxWidth: 250, wordCap: 307 });
  const prepared = appliedLoads.map(({ label, loadAmount, loadPosition }, index) => ({
    index, amount: loadAmount, loadPosition, name: fit(label, TYPE_SCALE.smallStrong), text: fit(fmt(loadAmount) + " " + unit, TYPE_SCALE.small),
  })).sort((first, second) => first.loadPosition - second.loadPosition);
  const readingWidth = ({ name, text }) => Math.max(name.width, text.width);
  const minimum = Math.max(...prepared.slice(1).map((load, i) =>
    (Math.max(readingWidth(load) / 2 + readingWidth(prepared[i]) / 2 + 13, BEAM.loadWidth + BEAM.depth + 5) * platformLength) /
    (load.loadPosition - prepared[i].loadPosition)));
  const span = evenCeil(Math.max(BEAM.span, minimum, 160 * platformLength / supportSpan));
  if (span > BEAM.maxSpan) throw new TextFitError("The supplied positions are too close to label on the same scale");
  const start = Math.max(BEAM.pad + BEAM.depth + 40, ...prepared.map((load) => readingWidth(load) / 2 + BEAM.pad));
  const base = top.height + BEAM.loadHeight + Math.max(...prepared.map(({ name, text }) => name.height + text.height)) + 44;
  const x = (value) => roundCoordinate(start + span * value / platformLength);
  const project = ([u, v, z]) => [roundCoordinate(u - v), roundCoordinate(base - z - (BEAM.depth - v) * 0.46)];
  const deck = boxFaces(project, [x(0) + BEAM.depth, 0, -BEAM.deck], [span, BEAM.depth, BEAM.deck]);
  const max = Math.max(...prepared.map(({ amount }) => amount));
  const boxes = prepared.map(({ index, amount, loadPosition, name, text }) => {
    const length = BEAM.loadHeight * amount / max;
    const center = x(loadPosition);
    return {
      i: index, center, y: base - length - BEAM.depth * 0.46, name, text,
      faces: boxFaces(project, [center + BEAM.depth - BEAM.loadWidth / 2, 0, 0], [BEAM.loadWidth, BEAM.depth, length]),
    };
  });
  const notes = [
    fit(localize("Reactions and load center rounded to one decimal · block widths are schematic"), TYPE_SCALE.small, span),
    fit(localize("Positions from platform left ({0})", [positionUnit]), TYPE_SCALE.smallStrong, span),
  ];
  const arrowMax = Math.max(leftForce, rightForce);
  const supports = [leftSupport, rightSupport].map((loadPosition, i) => ({
    center: x(loadPosition), force: fit(approximate(i ? rightForce : leftForce) + " " + unit, TYPE_SCALE.bodyStrong),
    label: fit(localize(i ? "Right support at {0} {1}" : "Left support at {0} {1}", [fmt(loadPosition), positionUnit])),
    amount: (i ? rightForce : leftForce) / arrowMax * BEAM.reaction,
    status: fit(fmt(loadPosition), TYPE_SCALE.small),
  }));
  const left = x(0), right = x(platformLength);
  const endpoints = [0, platformLength].map((position) => ({ x: x(position), text: fit(fmt(position)) }));
  const supportTicks = supports.filter(({ center }) => center !== left && center !== right).map(({ center, status }) => {
    const clear = endpoints.every(({ x, text }) => Math.abs(center - x) >= (status.width + text.width) / 2 + 7);
    return { x: center, text: clear ? status : null };
  });
  const foot = base + BEAM.deck + Math.max(BEAM.reaction + 55, ...supports.map(({ force, label }) => force.height + label.height + 55));
  return {
    width: evenCeil(Math.max(x(platformLength) + BEAM.depth + BEAM.pad + 11,
      ...supports.map(({ center, label, force }) => center + 14 + Math.max(label.width, force.width) + BEAM.pad))),
    height: evenCeil(foot + notes[0].height + 41), top, boxes, deck, base, foot, supports, notes, left, right,
    resultant: x(resultant), ticks: [...endpoints, ...supportTicks],
  };
}

export function SupportReactionsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { top, boxes, deck, base, foot, supports, notes, left, right, resultant, ticks } = layout;
  const palette = seriesColors(boxes.length, { palette: colors.palette, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <TitleBlock titleBlock={top} x={left} y={0} />
    <StyleSolid faces={deck} color={mixHex(colors.muted, colors.surface, 0.52)} treatment={paint} />
    {boxes.map(({ i, center, y, name, text, faces }) => <g key={i}>
      <StyleSolid faces={faces} color={mixHex(palette[i], colors.surface, 0.24)} treatment={paint} />
      <TextLines x={center + BEAM.depth / 2} y={y - name.height - text.height - 8} anchor="middle" textLines={name} textColor={colors.strong} />
      <TextLines x={center + BEAM.depth / 2} y={y - text.height - 6} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    <Connector x1={resultant} x2={resultant} y1={base + BEAM.deck - 1} y2={base + BEAM.deck + 18} color={colors.strong} lineWidth={1.5} dash="dotted" />
    {supports.map(({ center, force, label, amount }, i) => {
      const bottom = base + BEAM.deck;
      return <g key={i}>
        <path d={`M${center} ${bottom} L${center + 10} ${bottom + 14}H${center - 10}Z`} fill={colors.line} />
        {amount > 0 && <Connector x1={center} x2={center} y1={bottom + 17 + amount} y2={bottom + 17}
          color={colors.accent} lineWidth={2} head={amount >= 8 ? { length: 5, halfWidth: 3 } : false} />}
        <TextLines x={center + 14} y={bottom + 26} textLines={force} textColor={colors.strong} />
        <TextLines x={center + 14} y={bottom + 26 + force.height + 2} textLines={label} textColor={colors.muted} />
      </g>;
    })}
    <Connector x1={left} x2={right} y1={foot - 23} y2={foot - 23} lineWidth={1} />
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={foot - 27} y2={foot - 18} lineWidth={1} />
      {text && <TextLines x={x} y={foot - 15} textLines={text} anchor="middle" textColor={colors.muted} />}
    </g>)}
    <TextLines x={(left + right) / 2} y={foot + 6} anchor="middle" textLines={notes[1]} textColor={colors.strong} />
    <TextLines x={left} y={foot + 28} textLines={notes[0]} textColor={colors.muted} />
  </g>;
}
