import React from "react";
import {
  englishLabels,
  Bracket,
  Connector,
  DESIGN_STYLE_OPTIONS,
  PlotAnnotation,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  isometricProjection,
  measureBracket,
  measureLines,
  measureNumericAxis,
  plotAnnotationCorners,
  prismFaces,
  rampColors,
  roundCoordinate,
  styleGeometry,
  styleText,
  sumAmountProducts,
  sumAmounts,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Counts are read on the front plane from one zero edge; depth carries no amount.
const PLOT = Object.freeze({ height: 210, minimumBin: 66, depth: 44, tick: 5, axisGap: 12 });
// A gate's square posts and lintel, how far its lintel rises over the top tick, and the pane's glass tint.
const GATE = Object.freeze({ post: 6, rise: 16, glass: 0.16, edge: 0.55 });
// The sign standing on each gate's lintel: its insets, thickness, and the clear gap kept between neighboring signs.
const SIGN = Object.freeze({ padX: 10, padY: 6, thickness: 5, gap: 10 });
// Counts inside their column's front face when it is tall enough, otherwise just above its top face.
const LABEL = Object.freeze({ inset: 8, gap: 8, maximumWidth: 320 });
// The ledger of spans under the axis: brackets clear of each other, captions centered under them.
const LEDGER = Object.freeze({ top: 14, end: 3, inset: 8, gap: 6, lineGap: 2 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const RAMP = Object.freeze({ faintest: 0.55 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));

// Floor footprint across the front plane from x0 to x1, from d0 to d1 behind the front edge.
const footprint = (x0, x1, d0, d1) => [[x0 / 2, -x0 / 2 - d0], [x1 / 2, -x1 / 2 - d0],
  [x1 / 2, -x1 / 2 - d1], [x0 / 2, -x0 / 2 - d1]];
const allPoints = faces => [...faces.top, ...faces.sides.flatMap(side => side.points)];
const box = (x, y, block) => [[x, y], [x + block.width, y + block.height]];

export function layoutTierGates({ bins, tiers, label, prefix, suffix, countLabel, uncapturedLabel }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const edges = [bins[0].start, ...bins.map(bin => bin.end)];
  const gateIndex = tiers.map(tier => bins.findIndex(bin => bin.start === tier.price));
  const spans = [
    ...(gateIndex[0] > 0 ? [{ kind: "uncaptured", from: 0, to: gateIndex[0] }] : []),
    ...tiers.map((tier, index) => ({ kind: "tier", tier: index, from: gateIndex[index],
      to: gateIndex[index + 1] ?? bins.length })),
  ].map(span => ({ ...span, count: sumAmounts(bins.slice(span.from, span.to).map(bin => bin.count)) }));
  spans.forEach(span => {
    if (span.kind === "tier") span.revenue = sumAmountProducts([[span.count, tiers[span.tier].price]]);
    if (!Number.isSafeInteger(span.count)) throw new RangeError("A derived captured count is not a safe integer");
    if (span.revenue !== undefined && !Number.isFinite(span.revenue)) throw new RangeError("A derived revenue is not finite");
  });

  const money = amountFormatter([...edges, ...tiers.map(tier => tier.price),
    ...spans.filter(span => span.kind === "tier").map(span => span.revenue)], { prefix, suffix }, localize.language);
  const formatCount = amountFormatter([...bins.map(bin => bin.count), ...spans.map(span => span.count)], undefined, localize.language);
  const line = (value, style) => measureLines([value], { style, measureText });
  const boundaries = edges.map(value => ({ value, text: line(money(value), TYPE_SCALE.small) }));
  const counts = bins.map(bin => line(formatCount(bin.count), textStyle.title));
  const signs = tiers.map(tier => {
    const name = line(tier.name, TYPE_SCALE.small), price = line(money(tier.price), textStyle.title);
    return { name, price, width: evenCeil(Math.max(name.width, price.width) + SIGN.padX * 2),
      height: evenCeil(name.height + price.height + SIGN.padY * 2) };
  });
  const ledger = spans.map(span => {
    const count = line(formatCount(span.count), textStyle.title);
    const detail = line(span.kind === "tier"
      ? `× ${money(tiers[span.tier].price)} = ${money(span.revenue)}` : uncapturedLabel, TYPE_SCALE.small);
    return { ...span, countText: count, detail, width: Math.max(count.width, detail.width) };
  });
  const countTitle = line(countLabel, TYPE_SCALE.smallStrong);
  const axisTitle = wrapLines([label, [prefix, suffix].filter(Boolean).join("")].filter(Boolean).join(" · "), {
    style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.maximumWidth, wordCap: 440, measureText,
  });

  const numeric = measureNumericAxis(bins.every(bin => bin.count === 0) ? [0, 1] : [0, ...bins.map(bin => bin.count)], { language: localize.language,
    measureText, options: FIXED, length: PLOT.height,
  });
  const plotHeight = evenCeil(Math.max(PLOT.height,
    numeric.scale.minimumLength(numeric.ticks.map(tick => tick.text.height), 14)));
  const level = count => numeric.scale.position(count) * plotHeight;
  bins.forEach((bin, index) => {
    if (bin.count > 0 && roundCoordinate(level(bin.count)) === 0) {
      throw new TextFitError(`Positive count in bin ${index + 1} collapses onto zero on the shared scale`);
    }
    bins.slice(index + 1).forEach(other => {
      if (bin.count !== other.count && roundCoordinate(level(bin.count)) === roundCoordinate(level(other.count))) {
        throw new TextFitError(`Distinct supplied counts ${bin.count} and ${other.count} collapse onto one height`);
      }
    });
  });

  // One bin width holds every count, boundary, sign pair and ledger caption it shares a span with.
  const binWidth = evenCeil(Math.max(PLOT.minimumBin,
    ...counts.map(count => count.width + (GATE.post / 2 + LABEL.inset) * 2),
    ...boundaries.slice(1).map((boundary, index) => (boundary.text.width + boundaries[index].text.width) / 2 + PLOT.axisGap),
    ...signs.slice(1).map((sign, index) => ((signs[index].width + sign.width) / 2 + SIGN.thickness + SIGN.gap)
      / (gateIndex[index + 1] - gateIndex[index])),
    ...ledger.map(span => (span.width + (LEDGER.inset + LEDGER.end) * 2) / (span.to - span.from)),
    axisTitle.width / bins.length));
  const plotWidth = bins.length * binWidth;
  const gateHeight = plotHeight + GATE.rise;
  const ledgerHeight = Math.max(...ledger.map(span => span.countText.height + LEDGER.lineGap + span.detail.height));

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const columns = bins.map((bin, index) => {
      const height = level(bin.count), left = index * binWidth, right = left + binWidth;
      const owner = ledger.find(span => index >= span.from && index < span.to);
      const inside = height >= counts[index].height + LABEL.inset * 2;
      return { index, bin, owner, inside, height,
        faces: bin.count === 0 ? null : prismFaces(project, footprint(left, right, 0, PLOT.depth), 0, height),
        count: { text: counts[index], x: offsetX + (left + right - counts[index].width) / 2,
          y: inside ? offsetY - height + LABEL.inset
            : offsetY - height - (bin.count > 0 ? PLOT.depth * UNIT.unitY : 0) - LABEL.gap - counts[index].height },
      };
    });
    const point = (x, d, z) => project([x / 2, -x / 2 - d, z]);
    const half = GATE.post / 2;
    const gates = tiers.map((tier, index) => {
      const x = gateIndex[index] * binWidth, sign = signs[index];
      const signLeft = x - sign.width / 2;
      const [faceX, faceY] = point(signLeft, -GATE.post, gateHeight + GATE.post + sign.height);
      const signFace = { x: faceX, y: faceY };
      return { index, at: gateIndex[index], x,
        back: prismFaces(project, footprint(x - half, x + half, PLOT.depth, PLOT.depth + GATE.post), 0, gateHeight),
        front: prismFaces(project, footprint(x - half, x + half, -GATE.post, 0), 0, gateHeight),
        lintel: prismFaces(project, footprint(x - half, x + half, -GATE.post, PLOT.depth + GATE.post), gateHeight, GATE.post),
        pane: [point(x, 0, 0), point(x, PLOT.depth, 0), point(x, PLOT.depth, gateHeight), point(x, 0, gateHeight)],
        sign: { ...sign,
          faces: prismFaces(project, footprint(signLeft, signLeft + sign.width, -GATE.post, -GATE.post + SIGN.thickness),
            gateHeight + GATE.post, sign.height),
          cx: faceX + sign.width / 2, nameY: signFace.y + SIGN.padY, priceY: signFace.y + SIGN.padY + sign.name.height,
          left: signFace.x, top: signFace.y },
      };
    });
    const xBoundaries = boundaries.map((boundary, index) => ({ ...boundary,
      x: offsetX + index * binWidth, y: offsetY + PLOT.tick + LABEL.gap }));
    const boundaryBottom = offsetY + PLOT.tick + LABEL.gap + Math.max(...boundaries.map(boundary => boundary.text.height));
    const axisTitleBlock = { text: axisTitle, x: offsetX + (plotWidth - axisTitle.width) / 2, y: boundaryBottom + 10 };
    const bracketY = axisTitleBlock.y + axisTitle.height + LEDGER.top;
    const spansPlaced = ledger.map(span => {
      const length = (span.to - span.from) * binWidth - LEDGER.end * 2;
      const bracket = measureBracket({}, { length, shape: "square", side: "bottom" });
      const cx = offsetX + (span.from + span.to) / 2 * binWidth, top = bracketY + bracket.reach + LEDGER.gap;
      return { ...span, bracket, x: offsetX + span.from * binWidth + LEDGER.end, y: bracketY, cx,
        countY: top, detailY: top + span.countText.height + LEDGER.lineGap };
    });
    const ledgerHeading = { text: countTitle, x: offsetX - PLOT.axisGap - countTitle.width,
      y: spansPlaced[0].countY + (spansPlaced[0].countText.height - countTitle.height) / 2 };
    const yTicks = numeric.ticks.map(tick => ({ ...tick,
      x: offsetX - PLOT.axisGap - tick.text.width,
      y: offsetY - tick.position * plotHeight - tick.text.height / 2 }));
    // The axis heading sits over the ticks unless a sign standing over the first gate reaches across it.
    const headingX = offsetX - PLOT.axisGap - countTitle.width;
    const tickTop = offsetY - plotHeight - countTitle.height - 16;
    const crossing = gates.filter(gate => gate.sign.left < headingX + countTitle.width + SIGN.gap);
    const headingY = crossing.length
      ? Math.min(tickTop, ...crossing.map(gate => gate.sign.top - countTitle.height - SIGN.gap)) : tickTop;
    return {
      columns, gates, xBoundaries, yTicks, offsetX, offsetY, plotHeight, plotWidth, ledgerHeight,
      spans: spansPlaced, ledgerHeading, axisTitle: axisTitleBlock,
      countTitle: { text: countTitle, x: headingX, y: headingY },
    };
  };
  const initial = place(0, 0);
  const points = [
    ...initial.columns.flatMap(column => column.faces ? allPoints(column.faces) : []),
    ...initial.columns.filter(column => !column.inside).flatMap(column => plotAnnotationCorners({ ...column.count,
      width: column.count.text.width, height: column.count.text.height })),
    ...initial.gates.flatMap(gate => [gate.back, gate.front, gate.lintel, gate.sign.faces].flatMap(allPoints)),
    ...initial.xBoundaries.flatMap(boundary => [[boundary.x - boundary.text.width / 2, boundary.y],
      [boundary.x + boundary.text.width / 2, boundary.y + boundary.text.height]]),
    ...[...initial.yTicks, initial.countTitle, initial.axisTitle, initial.ledgerHeading]
      .flatMap(entry => box(entry.x, entry.y, entry.text)),
    ...initial.spans.flatMap(span => [[span.x, span.y], [span.x + span.bracket.length, span.y + span.bracket.reach],
      ...box(span.cx - span.countText.width / 2, span.countY, span.countText),
      ...box(span.cx - span.detail.width / 2, span.detailY, span.detail)]),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(roundCoordinate(16 - minX), roundCoordinate(16 - minY)),
    width: evenCeil(maxX - minX + 32),
    height: evenCeil(maxY - minY + 32),
  };
}

export function TierGatesBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const shades = rampColors(accent, layout.gates.length, { faintest: RAMP.faintest, theme });
  const neutral = theme.colors.line;
  const colorOf = span => span.kind === "tier" ? shades[span.tier] : neutral;
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const gateAt = new Map(layout.gates.map(gate => [gate.at, gate]));
  const countLabel = column => <TextLines textLines={column.count.text} x={column.count.x} y={column.count.y} />;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.yTicks.map(tick => <g key={tick.value}>
      <Connector x1={layout.offsetX} y1={layout.offsetY - tick.position * layout.plotHeight}
        x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY - tick.position * layout.plotHeight}
        lineWidth={1} lineOpacity={0.25} head={false} />
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    {layout.gates.map(gate => <StyleSolid key={`back-${gate.index}`} faces={gate.back}
      color={accentShade(shades[gate.index], theme)} treatment={treatment} />)}
    {layout.columns.map(column => {
      const gate = gateAt.get(column.index);
      return <g key={column.index}>
        {gate ? <polygon points={gate.pane.map(point => point.join(",")).join(" ")}
          fill={shades[gate.index]} fillOpacity={GATE.glass}
          stroke={accentShade(shades[gate.index], theme)} strokeOpacity={GATE.edge} strokeWidth={1}
          strokeLinejoin="round" /> : null}
        {column.faces ? <StyleSolid faces={column.faces} color={colorOf(column.owner)} treatment={treatment}
          labels={column.inside ? { left: countLabel(column) } : {}} /> : null}
      </g>;
    })}
    {layout.gates.map(gate => <g key={`front-${gate.index}`}>
      <StyleSolid faces={gate.front} color={accentShade(shades[gate.index], theme)} treatment={treatment} />
      <StyleSolid faces={gate.lintel} color={accentShade(shades[gate.index], theme)} treatment={treatment} />
      <StyleSolid faces={gate.sign.faces} color={shades[gate.index]} treatment={treatment} labels={{ left: <g>
        <TextLines textLines={gate.sign.name} x={gate.sign.cx} y={gate.sign.nameY} anchor="middle" />
        <TextLines textLines={gate.sign.price} x={gate.sign.cx} y={gate.sign.priceY} anchor="middle" />
      </g> }} />
    </g>)}
    {layout.columns.filter(column => !column.inside).map(column => <PlotAnnotation key={column.index}
      x={column.count.x} y={column.count.y} width={column.count.text.width} height={column.count.text.height}>
      {countLabel(column)}
    </PlotAnnotation>)}
    <Connector x1={layout.offsetX} y1={layout.offsetY}
      x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY} lineWidth={1} head={false} />
    {layout.xBoundaries.map((boundary, index) => <g key={index}>
      <Connector x1={boundary.x} y1={layout.offsetY} x2={boundary.x}
        y2={layout.offsetY + PLOT.tick} lineWidth={1} head={false} />
      <TextLines textLines={boundary.text} x={boundary.x} y={boundary.y}
        anchor="middle" textColor={gateAt.has(index) ? theme.colors.strong : theme.colors.muted} />
    </g>)}
    {layout.spans.map((span, index) => <g key={index}>
      <Bracket bracket={span.bracket} x={span.x} y={span.y} lineWidth={1.5}
        lineColor={span.kind === "tier" ? accentShade(shades[span.tier], theme) : theme.colors.line} />
      <TextLines textLines={span.countText} x={span.cx} y={span.countY} anchor="middle"
        textColor={span.kind === "tier" ? accentShade(shades[span.tier], theme) : theme.colors.muted} />
      <TextLines textLines={span.detail} x={span.cx} y={span.detailY} anchor="middle"
        textColor={span.kind === "tier" ? theme.colors.body : theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.ledgerHeading.text} x={layout.ledgerHeading.x} y={layout.ledgerHeading.y}
      textColor={theme.colors.muted} />
    {[layout.countTitle, layout.axisTitle].map((entry, index) => <TextLines key={index}
      textLines={entry.text} x={entry.x} y={entry.y} />)}
  </g>;
}
