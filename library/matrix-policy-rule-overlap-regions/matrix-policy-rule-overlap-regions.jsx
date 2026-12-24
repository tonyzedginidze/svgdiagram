import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, scopedId,
  seriesColors, styleText, useTheme, valuePosition, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ minWidth: 483, height: 273, side: 218, gap: 37 });
const codes = "ABC";

function intervals(values) {
  const bounds = [...new Set(values)].sort((a, b) => a - b);
  return bounds.slice(1).map((to, i) => [bounds[i], to]);
}

export function layoutPolicyRuleOverlapRegions({ xAxis, yAxis, ruleRegions }, measureText, options, localize = englishLabels) {
  const xs = intervals([xAxis.minimum, xAxis.maximum, ...ruleRegions.flatMap(({ xLower, xUpper }) => [xLower, xUpper])]);
  const ys = intervals([yAxis.minimum, yAxis.maximum, ...ruleRegions.flatMap(({ yLower, yUpper }) => [yLower, yUpper])]);
  const space = (xAxis.maximum - xAxis.minimum) * (yAxis.maximum - yAxis.minimum);
  const areas = [0, 0, 0];
  const tiles = xs.flatMap(([left, right]) => ys.map(([bottom, top]) => {
    const matches = ruleRegions.flatMap(({ xLower, xUpper, yLower, yUpper }, i) =>
      left >= xLower && left < xUpper && bottom >= yLower && bottom < yUpper ? [i] : []);
    const bucket = Math.min(2, matches.length);
    areas[bucket] += (right - left) * (top - bottom);
    return { left, right, bottom, top, matches, bucket };
  }));
  const share = (area) => {
    const value = Number((100 * area / space).toFixed(1));
    return !area || area === space ? localize.decimal(value + "%") : !value ? localize.decimal("<0.1%") : value === 100 ? localize.decimal(">99.9%") : localize.decimal(value + "%");
  };
  const format = amountFormatter([xAxis.minimum, xAxis.maximum, yAxis.minimum, yAxis.maximum], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 194) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 27 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Input space covered by multiple rules"), title: share(areas[2]),
    description: localize("{0} matches no rule · shares describe geometric area", [share(areas[0])]),
  }, { measureText, style: styleText(options), maxWidth: 431, wordCap: 465 });
  const makeTicks = (axis) => [...new Set(Array.from({ length: 6 }, (_, i) => Math.round(axis.minimum + (axis.maximum - axis.minimum) * i / 5)))]
    .map((value) => ({ value, note: fit(format(value)) }));
  const axes = [makeTicks(xAxis), makeTicks(yAxis)];
  const left = Math.max(...axes[1].map(({ note }) => note.width)) + 24;
  const width = evenCeil(Math.max(VIEW.minWidth, ...axes[0].slice(1).map(({ value, note }, i) =>
    ((note.width + axes[0][i].note.width) / 2 + 11) * (xAxis.maximum - xAxis.minimum) / (value - axes[0][i].value))));
  const top = summary.height + 57, bottom = top + VIEW.height;
  const x = (value) => left + width * valuePosition(value, xAxis.minimum, xAxis.maximum);
  const y = (value) => bottom - VIEW.height * valuePosition(value, yAxis.minimum, yAxis.maximum);
  const body = tiles.map(({ left, right, bottom, top, ...tile }) => ({ ...tile, x: x(left), y: y(top), width: x(right) - x(left), height: y(bottom) - y(top) }));
  const overlapLabels = new Map();
  for (const tile of body.filter(({ bucket }) => bucket === 2)) {
    const key = tile.matches.map((i) => codes[i]).join(" + ");
    const text = fit(key, TYPE_SCALE.smallStrong);
    if (tile.width < text.width + 13 || tile.height < text.height + 9) continue;
    const previous = overlapLabels.get(key);
    const area = tile.width * tile.height;
    if (!previous || area > previous.area) {
      overlapLabels.set(key, { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2, text, area });
    }
  }
  const titles = [fit(xAxis.label, TYPE_SCALE.smallStrong), fit(yAxis.label, TYPE_SCALE.smallStrong), fit(localize("Supplied rules"), TYPE_SCALE.smallStrong)];
  let rowY = top + 21;
  const rules = ruleRegions.map(({ label, xLower, xUpper, yLower, yUpper }, i) => {
    const details = [
      fit(codes[i] + "  " + label, TYPE_SCALE.smallStrong),
      fit(localize("X · {0} to {1}", [format(xLower), format(xUpper)])),
      fit(localize("Y · {0} to {1}", [format(yLower), format(yUpper)])),
    ];
    const row = rowY;
    rowY += details.reduce((sum, entry) => sum + entry.height, 0) + 17;
    return { x: x(xLower), y: y(yUpper), width: x(xUpper) - x(xLower), height: y(yLower) - y(yUpper), row, details };
  });
  const note = fit(localize("Intervals include the lower bound and exclude the upper bound · no rule priority is assumed"), TYPE_SCALE.small, 660);
  const key = [localize("No rule"), localize("One rule"), localize("Multiple rules")].map((label) => fit(label));
  const right = left + width, side = right + VIEW.gap;
  return {
    width: evenCeil(side + VIEW.side), height: evenCeil(Math.max(bottom + 125 + note.height, rowY + 21)),
    top, bottom, left, right, side, summary, body, rules, titles, note, key, areas, overlapLabels: [...overlapLabels.values()],
    xTicks: axes[0].map(({ value, note }) => ({ at: x(value), note })),
    yTicks: axes[1].map(({ value, note }) => ({ at: y(value), note })),
  };
}

export function PolicyRuleOverlapRegionsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { top, bottom, left, right, side, summary, body, rules, titles, note, key, xTicks, yTicks, overlapLabels } = layout;
  const palette = seriesColors(rules.length + 1, { palette: colors.palette, theme });
  const hatchColor = palette.at(-1);
  const hatchBase = mixHex(hatchColor, colors.surface, 0.78);
  const hatchInk = readableInk(mixHex(hatchColor, hatchBase, 0.27), colors.contrast, hatchBase, 3.15);
  const neutral = mixHex(colors.line, colors.surface, 0.68);
  const singles = palette.slice(0, -1).map((color) => mixHex(color, colors.surface, 0.74));
  const background = theme.grounds[0].background;
  const ruleInks = palette.slice(0, -1).map((color) =>
    [background, neutral, ...singles, hatchBase, mixHex(color, background, 0.56)].reduce(
      (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), color,
    ));
  const hatch = scopedId("policy-overlap", [hatchColor]);
  let keyX = left;
  return <g>
    <defs>
      <pattern id={hatch} width={7} height={7} patternUnits="userSpaceOnUse">
        <rect width={7} height={7} fill={hatchBase} />
        <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" fill="none" stroke={hatchInk} strokeWidth={0.9} />
      </pattern>
    </defs>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    <TextLines x={left} y={top - 25} textLines={titles[1]} textColor={colors.strong} />
    <TextLines x={side} y={top - 3} textLines={titles[2]} textColor={colors.strong} />
    {body.map(({ x, y, width, height, matches, bucket }, i) => <rect key={i} x={x} y={y} width={width} height={height}
      fill={bucket === 2 ? `url(#${hatch})` : bucket === 1 ? singles[matches[0]] : neutral} />)}
    {xTicks.map(({ at, note }, i) => <g key={i}>
      <Connector x1={at} x2={at} y1={top} y2={bottom + 3} lineWidth={1} lineOpacity={0.48} />
      <TextLines x={at} y={bottom + 9} textLines={note} anchor="middle" textColor={colors.muted} />
    </g>)}
    {yTicks.map(({ at, note }, i) => <g key={i}>
      <Connector x1={left} x2={right} y1={at} y2={at} lineWidth={1} lineOpacity={0.48} />
      <TextLines x={left - 9} y={at - note.height / 2} textLines={note} anchor="end" textColor={colors.muted} />
    </g>)}
    {rules.map(({ x, y, width, height, row, details }, i) => <g key={i}>
      <rect x={x} y={y} width={width} height={height} fill="none" stroke={hatchBase} strokeWidth={3} strokeDasharray="4 3" />
      <rect x={x} y={y} width={width} height={height} fill="none" stroke={ruleInks[i]} strokeWidth={1.4} strokeDasharray="4 3" />
      <rect x={side} y={row + 2} width={10} height={10} fill={palette[i]} fillOpacity={0.44} stroke={ruleInks[i]} strokeWidth={0.75} />
      {details.map((text, j) => <TextLines key={j} x={side + 17} y={row + details.slice(0, j).reduce((sum, item) => sum + item.height, 0)}
        textLines={text} textColor={j ? colors.muted : colors.strong} />)}
    </g>)}
    {overlapLabels.map(({ x, y, text }, i) => <g key={i}>
      <rect x={x - text.width / 2 - 4} y={y - text.height / 2 - 2}
        width={text.width + 8} height={text.height + 4} rx={2} fill={colors.surface} fillOpacity={0.91} />
      <TextLines x={x} y={y - text.height / 2} textLines={text} anchor="middle" textColor={colors.strong} />
    </g>)}
    <TextLines x={(left + right) / 2} y={bottom + 32} textLines={titles[0]} anchor="middle" textColor={colors.strong} />
    {key.map((text, i) => {
      const x = keyX;
      keyX += text.width + 32;
      return <g key={i}>
        <rect x={x} y={bottom + 65} width={12} height={10} fill={i === 2 ? `url(#${hatch})` : i ? singles[0] : neutral} stroke={colors.line} strokeWidth={0.7} />
        <TextLines x={x + 17} y={bottom + 63} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={left} y={bottom + 90} textLines={note} textColor={colors.muted} />
  </g>;
}
