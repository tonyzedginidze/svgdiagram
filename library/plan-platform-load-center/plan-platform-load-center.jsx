import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil, flowRows,
  isometricPaintOrder, isometricProjection, mixHex, roundCoordinate, seriesColors, styleGeometry, styleText,
  sumAmountProducts, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ scene: 398, plot: 266, depth: 218, pad: 10, gutter: 55, badgeRadius: 8 });
const codes = "ABCDE";

export function layoutPlatformLoadCenter({ platformLength, platformDepth, positionUnit, unit, appliedLoads }, measureText, options, localize = englishLabels) {
  const loads = appliedLoads.map((item) => ({ ...item, u: item.x + item.width / 2, v: item.y + item.depth / 2 }));
  const total = sumAmounts(loads.map(({ loadAmount }) => loadAmount));
  const u = sumAmountProducts(loads.map(({ u, loadAmount }) => [u, loadAmount])) / total;
  const v = sumAmountProducts(loads.map(({ v, loadAmount }) => [v, loadAmount])) / total;
  const format = amountFormatter([platformLength, platformDepth, total], undefined, localize.language);
  const show = (value) => format(Number(value.toFixed(1)));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 175) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 34 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Footprint-weighted load center"),
    title: show(u) + " × " + show(v) + " " + positionUnit,
    description: localize("{0} {1} total · coordinates from the same origin, rounded to one decimal", [format(total), unit]),
  }, { measureText, style: styleText(options), maxWidth: 490, wordCap: 522 });
  const titles = [localize("Loaded platform"), localize("Top view · same placement")].map((text) => fit(text, TYPE_SCALE.smallStrong));
  const maxHeight = Math.max(...loads.map(({ height }) => height));
  const isoUnit = Math.min(VIEW.scene / (platformLength + platformDepth), VIEW.depth * Math.sqrt(3) / (platformLength + platformDepth + maxHeight * 2));
  const unitZ = 2 * isoUnit / Math.sqrt(3);
  const top = summary.height + 61;
  const project = isometricProjection({ x: VIEW.pad + isoUnit * platformDepth, y: top + maxHeight * unitZ + 19, unitX: isoUnit, unitZ });
  const deck = boxFaces(project, [0, 0, -7 / unitZ], [platformLength, platformDepth, 7 / unitZ]);
  const boxes = isometricPaintOrder(loads.map((load, index) => ({
    ...load, index, at: [load.x, load.y, 0], size: [load.width, load.depth, load.height], code: fit(codes[index], TYPE_SCALE.smallStrong),
  }))).map((box) => ({
    ...box, faces: boxFaces(project, box.at, box.size), center: project([box.u, box.v, box.height]),
    hasRoofLabel: Math.min(box.width, box.depth) * isoUnit / 2 >= VIEW.badgeRadius + 2,
  }));
  const planLeft = VIEW.pad + isoUnit * (platformLength + platformDepth) + VIEW.gutter;
  const planScale = Math.min(VIEW.plot / platformLength, (VIEW.depth - 19) / platformDepth);
  const planTop = top + 12;
  const planWidth = platformLength * planScale, planDepth = platformDepth * planScale;
  const px = (value) => roundCoordinate(planLeft + value * planScale), py = (value) => roundCoordinate(planTop + value * planScale);
  const face = boxes.map(({ x, y, width, depth, index, code, u, v }) => ({
    x: px(x), y: py(y), width: width * planScale, height: depth * planScale, index, code, center: [px(u), py(v)],
  }));
  const location = [px(u), py(v)];
  const corner = [px(0), py(0)];
  const edge = [px(platformLength), py(platformDepth)];
  const axisX = fit("X · " + format(platformLength) + " " + positionUnit);
  const axisY = fit("Y · " + format(platformDepth) + " " + positionUnit);
  const metric = fit(localize("Center · {0}, {1} {2}", [show(u), show(v), positionUnit]), TYPE_SCALE.smallStrong);
  const legend = fit(localize("Box geometry follows dimensions · the marker uses each box’s supplied weight"), TYPE_SCALE.small, 562);
  const metricY = edge[1] + Math.max(31, 9 + axisX.height + 8);
  const ledger = Math.max(...deck.left.map(([, y]) => y + 14), metricY + metric.height + 14, top + VIEW.depth + 24);
  const keys = loads.map(({ label, loadAmount }, index) => {
    const name = fit(codes[index] + " · " + label, TYPE_SCALE.smallStrong);
    const weight = fit(format(loadAmount) + " " + unit);
    return { name, weight, index, width: Math.max(name.width, weight.width, 97) + 19 };
  });
  const bodyWidth = Math.max(planLeft + planWidth + Math.max(axisY.width + 15, 57), planLeft + metric.width + VIEW.pad,
    Math.max(summary.width, legend.width) + 2 * VIEW.pad);
  const keyRows = flowRows(keys, {
    maxWidth: bodyWidth - 2 * VIEW.pad,
    gap: 12,
    rowHeight: Math.max(...keys.map(({ name, weight }) => name.height + weight.height + 2)),
  });
  return {
    width: evenCeil(Math.max(bodyWidth, keyRows.width + 2 * VIEW.pad)), height: evenCeil(ledger + 48 + keyRows.height + legend.height),
    top, summary, titles, deck, boxes, planLeft, planTop, planWidth, planDepth, face, corner, edge, location, axisX, axisY,
    metric, metricY, legend, ledger, keyRows, u, v, total,
  };
}

export function PlatformLoadCenterBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    top, summary, titles, deck, boxes, planLeft, planTop, planWidth, planDepth, face, corner, edge, location, axisX, axisY,
    metric, metricY, legend, ledger, keyRows,
  } = layout;
  const inks = seriesColors(boxes.length, { palette: colors.palette, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const [cx, cy] = location;
  return <g>
    <TitleBlock titleBlock={summary} x={VIEW.pad} y={0} />
    <TextLines x={VIEW.pad} y={top - 31} textLines={titles[0]} textColor={colors.strong} />
    <TextLines x={planLeft} y={top - 31} textLines={titles[1]} textColor={colors.strong} />
    <StyleSolid faces={deck} color={mixHex(colors.muted, colors.surface, 0.65)} treatment={paint} />
    {boxes.map(({ index, faces, center, code, hasRoofLabel }) => <g key={index}>
      <StyleSolid faces={faces} color={mixHex(inks[index], colors.surface, 0.27)} treatment={paint} />
      {hasRoofLabel && <>
        <circle cx={center[0]} cy={center[1]} r={VIEW.badgeRadius} fill={colors.surface} fillOpacity={0.87} />
        <TextLines x={center[0]} y={center[1] - code.height / 2} textLines={code} textColor={colors.strong} anchor="middle" />
      </>}
    </g>)}
    <rect x={planLeft} y={planTop} width={planWidth} height={planDepth} rx={2} fill={mixHex(colors.line, colors.surface, 0.7)} stroke={colors.line} strokeWidth={1} />
    {[0.25, 0.5, 0.75].map((part) => <g key={part}>
      <Connector x1={corner[0]} x2={edge[0]} y1={planTop + planDepth * part} y2={planTop + planDepth * part} lineWidth={1} lineOpacity={0.62} />
      <Connector x1={planLeft + planWidth * part} x2={planLeft + planWidth * part} y1={corner[1]} y2={edge[1]} lineWidth={1} lineOpacity={0.62} />
    </g>)}
    {face.map(({ x, y, width, height, index, code, center }) => <g key={index}>
      <rect x={x} y={y} width={width} height={height} fill={inks[index]} fillOpacity={0.23} stroke={inks[index]} strokeWidth={1.1} />
      {width > code.width + 7 && height > code.height + 4 && <TextLines x={center[0]} y={center[1] - code.height / 2} textLines={code} textColor={colors.strong} anchor="middle" />}
    </g>)}
    <circle cx={corner[0]} cy={corner[1]} r={2.4} fill={colors.muted} />
    <Connector x1={corner[0]} x2={edge[0]} y1={cy} y2={cy} color={colors.strong} lineWidth={1} dash="dotted" />
    <Connector x1={cx} x2={cx} y1={corner[1]} y2={edge[1]} color={colors.strong} lineWidth={1} dash="dotted" />
    <Marker x={cx} y={cy} size="sm" color={colors.strong} />
    <TextLines x={edge[0]} y={edge[1] + 9} textLines={axisX} anchor="end" textColor={colors.muted} />
    <TextLines x={edge[0] + 9} y={edge[1] - axisY.height} textLines={axisY} textColor={colors.muted} />
    <TextLines x={planLeft} y={metricY} textLines={metric} textColor={colors.strong} />
    <Connector x1={VIEW.pad} x2={layout.width - VIEW.pad} y1={ledger} y2={ledger} lineWidth={1} />
    {keyRows.lines.flatMap(({ y, items }) => items.map(({ x, item: { index, name, weight } }) => {
      const left = VIEW.pad + x, top = ledger + 11 + y;
      return <g key={index}>
        <circle cx={left + 4} cy={top + 7} r={3.6} fill={inks[index]} />
        <TextLines x={left + 13} y={top} textLines={name} textColor={colors.strong} />
        <TextLines x={left + 13} y={top + 1 + name.height} textLines={weight} textColor={colors.muted} />
      </g>;
    }))}
    <TextLines x={VIEW.pad} y={ledger + keyRows.height + 27} textLines={legend} textColor={colors.muted} />
  </g>;
}
