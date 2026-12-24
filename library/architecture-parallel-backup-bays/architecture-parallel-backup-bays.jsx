import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter,
  decimalIntegerGrid, evenCeil, markerExtent, mixHex, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const BAY = Object.freeze({ inner: 111, branch: 37, gap: 22, end: 16, pad: 8, rise: 69, depth: 12, thickness: 5 });

function displayProbability(numerator, denominator, localize) {
  if (numerator === denominator) return localize.decimal("100%");
  if (numerator === 0n) return localize.decimal("0%");
  const thousandths = (numerator * 200000n + denominator) / (2n * denominator);
  if (thousandths === 100000n) return localize.decimal(">99.999%");
  if (thousandths === 0n) return localize.decimal("<0.001%");
  return localize.decimal(`${Number(thousandths) / 1000}%`);
}

export function layoutBackupBays({ stages, routes }, measureText, options, localize = englishLabels) {
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 156) =>
    wrapLines(value, { measureText, style, maxWidth, wordCap: Math.max(maxWidth + 38, Math.ceil(measureText(value, style))) });
  const format = amountFormatter(routes.map(({ probability }) => probability), { suffix: "%" }, localize.language);
  const draft = stages.map(({ label }) => {
    const paths = routes.filter(({ stage }) => stage === label);
    const { values: [whole, ...probabilities] } = decimalIntegerGrid([100, ...paths.map(({ probability }) => probability)]);
    const denominator = whole ** BigInt(paths.length);
    const failure = probabilities.reduce((product, probability) => product * (whole - probability), 1n);
    const numerator = denominator - failure;
    return {
      numerator, denominator,
      name: fit(label, TYPE_SCALE.title),
      availability: fit(displayProbability(numerator, denominator, localize), TYPE_SCALE.bodyStrong),
      paths: paths.map(({ label: name, probability }) => ({
        title: fit(name, TYPE_SCALE.smallStrong, BAY.inner),
        percent: fit(format(probability), TYPE_SCALE.small, BAY.inner),
      })),
    };
  });
  const numerator = draft.reduce((product, bay) => product * bay.numerator, 1n);
  const denominator = draft.reduce((product, bay) => product * bay.denominator, 1n);
  const summary = wrapTitleBlock({
    eyebrow: localize("End-to-end availability"),
    title: displayProbability(numerator, denominator, localize),
    description: localize("Estimated under independent failures"),
  }, { measureText, style: styleText(options), maxWidth: 224, wordCap: 266 });
  const model = fit(localize("Any route in a bay · every bay in the chain"), TYPE_SCALE.smallStrong, 284);
  const caption = fit(localize("Availability at bays and chain rounded to 0.001%"), TYPE_SCALE.small, 315);
  const moduleWidth = evenCeil(Math.max(BAY.inner, ...draft.flatMap(({ paths }) => paths.flatMap(({ title, percent }) => [title.width, percent.width]))) + 20);
  const titleHeight = Math.max(...draft.map(({ name, availability }) => name.height + availability.height + 4));
  const routeHeight = Math.max(...draft.flatMap(({ paths }) => paths.map(({ title, percent }) => title.height + percent.height + 13)));
  const pitch = Math.max(BAY.rise, routeHeight + 16);
  const bodyTop = summary.height + 16;
  const branchReach = (Math.max(...draft.map(({ paths }) => paths.length)) - 1) * pitch / 2;
  const centerY = bodyTop + titleHeight + branchReach + routeHeight / 2 + 27;
  const bayWidth = evenCeil(Math.max(
    moduleWidth + BAY.branch * 2 + BAY.depth * 2,
    ...draft.map(({ name, availability }) => Math.max(name.width, availability.width) + 24),
  ));
  const bayPitch = bayWidth + BAY.gap;
  const circuitW = bayPitch * draft.length - BAY.gap + BAY.end * 2;
  const width = evenCeil(Math.max(circuitW, summary.width + model.width + 48));
  const left = (width - circuitW) / 2;
  const modules = draft.map((bay, index) => {
    const start = left + BAY.end + bayPitch * index;
    const end = start + bayWidth;
    const centerX = (start + end) / 2;
    const routeX = centerX - moduleWidth / 2;
    const routes = bay.paths.map(({ title, percent }, i) => {
      const y = roundCoordinate(centerY + (i - (bay.paths.length - 1) / 2) * pitch);
      const top = y - routeHeight / 2;
      const project = ([u, v, z]) => [roundCoordinate(routeX + u + v), roundCoordinate(top + BAY.thickness - v * 0.42 - z)];
      const face = {
        top: [[0, 0, BAY.thickness], [moduleWidth, 0, BAY.thickness], [moduleWidth, BAY.depth, BAY.thickness], [0, BAY.depth, BAY.thickness]].map(project),
        left: [[0, 0, BAY.thickness], [moduleWidth, 0, BAY.thickness], [moduleWidth, 0, BAY.thickness - routeHeight], [0, 0, BAY.thickness - routeHeight]].map(project),
        right: [[moduleWidth, BAY.depth, BAY.thickness], [moduleWidth, 0, BAY.thickness], [moduleWidth, 0, BAY.thickness - routeHeight], [moduleWidth, BAY.depth, BAY.thickness - routeHeight]].map(project),
      };
      return { title, percent, y, top, face, routeX, endX: routeX + moduleWidth + BAY.depth };
    });
    return { ...bay, start, end, centerX, routes };
  });
  const base = evenCeil(centerY + branchReach + routeHeight / 2 + 20);
  const height = base + caption.height + 10;
  return { width, height, centerY, summary, model, caption, modules, bodyTop, base, left };
}

export function BackupBaysBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { width, centerY, summary, model, caption, modules, bodyTop, base, left } = layout;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const carrier = mixHex(colors.accent, colors.surface, 0.6);
  const solid = mixHex(colors.accent, colors.surface, 0.84);
  const reach = markerExtent("sm");
  return <g>
    <TitleBlock x={left + 4} y={0} titleBlock={summary} />
    <TextLines x={width - left - 4} y={summary.height - model.height} anchor="end" textLines={model} textColor={colors.muted} />
    {modules.map(({ start, end, name, availability, centerX, routes }, i) => <g key={i}>
      <Surface x={start + 2} y={bodyTop} width={end - start - 4} height={base - bodyTop - 7} fill={colors.soft} border={false} finish="flat" />
      <TextLines x={centerX} y={bodyTop + BAY.pad} anchor="middle" textLines={name} textColor={colors.strong} />
      <TextLines x={centerX} y={bodyTop + BAY.pad + name.height + 3} anchor="middle" textLines={availability} textColor={colors.muted} />
      {routes.map(({ title, percent, y, top, face, routeX, endX }, j) => <g key={j}>
        <Connector x1={start + reach - 1} x2={routeX} y1={centerY} y2={y} route="curve" color={carrier} lineWidth={2} />
        <Connector x1={endX} x2={end - reach + 1} y1={y} y2={centerY} route="curve" color={carrier} lineWidth={2} />
        <StyleSolid faces={face} color={solid} treatment={paint} />
        <TextLines x={centerX} y={top + 7} anchor="middle" textLines={title} textColor={colors.strong} />
        <TextLines x={centerX} y={top + 7 + title.height} anchor="middle" textLines={percent} textColor={colors.muted} />
      </g>)}
      <Marker x={start} y={centerY} size="sm" color={colors.accent} />
      <Marker x={end} y={centerY} size="sm" color={colors.accent} />
      {i > 0 && <Connector x1={modules[i - 1].end + reach} x2={start - reach} y1={centerY} y2={centerY} color={colors.accent} lineWidth={1.5} />}
    </g>)}
    <TextLines x={left + 4} y={base} textLines={caption} textColor={colors.muted} />
  </g>;
}
