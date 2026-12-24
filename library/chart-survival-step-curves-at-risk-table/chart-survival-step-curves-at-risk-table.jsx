import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  Pill,
  TextLines,
  TextFitError,
  wrapLines,
  wrapEyebrow,
  measureLines,
  measurePill,
  styleGeometry,
  styleText,
  amountFormatter,
  spreadLabels,
  markerExtent,
  seriesColors,
  useTheme,
  evenCeil,
  roundCoordinate,
} from "svgdiagram-ai/kit";

// Plot area: its drawn height and the narrowest and widest time axis the checkpoint labels may ask for.
const PLOT = Object.freeze({ height: 260, minWidth: 520, maxWidth: 980 });
// The fixed survival scale, in percent, gridded at quarters; the median reads off the middle one.
const SURVIVAL_TICKS = Object.freeze([0, 25, 50, 75, 100]);
const MEDIAN_PERCENT = 50;
// Two-sided 95% normal quantile for the Greenwood log-log confidence band.
const CONFIDENCE_Z = 1.959963984540054;
// Key above the plot: swatch size, the gap to its label and between items.
const KEY = Object.freeze({ swatchWidth: 20, swatchHeight: 10, gap: 6, itemGap: 18 });
// At-risk table rows: corner radius, vertical and horizontal padding, gap between rows, the curve swatch, and the gap under the heading.
const TABLE = Object.freeze({ radius: 4, padY: 5, padX: 10, rowGap: 2, swatchWidth: 18, swatchHeight: 8, swatchGap: 8, headerGap: 4 });
// Survival curve stroke, the confidence band's fill opacity, and censoring ticks' half-length and stroke.
const CURVE = Object.freeze({ lineWidth: 2.5 });
const BAND = Object.freeze({ opacity: 0.16 });
const CENSOR = Object.freeze({ reach: 4.5, lineWidth: 1.5 });
// Median marking: the ring on the 50% line, the drop line's stroke, the chip size and the gap between stacked chips.
const MEDIAN = Object.freeze({ marker: "sm", lineWidth: 1.5, chip: "sm", gap: 4 });
// Curve-end labels right of the plot: leader run, gap between stacked labels and under the name, and name width limits.
const END_LABEL = Object.freeze({ leader: 26, gap: 8, valueGap: 1, maxWidth: 140, wordCap: 240 });

const percentText = (fraction, localize) => localize.decimal(`${(Math.round(fraction * 1000) / 10).toFixed(1)}%`);

// Greenwood's variance on the complementary log-log scale; a curve still at 100% has no spread, one at 0% none left.
function confidenceBand(survival, variance) {
  if (survival === 1 || survival === 0 || !Number.isFinite(variance)) return { lower: survival, upper: survival };
  const spread = (CONFIDENCE_Z * Math.sqrt(variance)) / Math.log(survival);
  return { lower: survival ** Math.exp(-spread), upper: survival ** Math.exp(spread) };
}

// The product-limit estimate after each supplied row, with the median as the first time survival is exactly at or below
// one half (compared on whole-number products, so a curve resting on 50% is not missed by rounding).
function survivalCurve(group, rows, atRiskTimes) {
  let atRisk = group.count,
    survival = 1,
    variance = 0,
    numerator = 1n,
    denominator = 1n,
    median;
  const steps = rows.map((row) => {
    if (row.eventCount) {
      survival *= (atRisk - row.eventCount) / atRisk;
      numerator *= BigInt(atRisk - row.eventCount);
      denominator *= BigInt(atRisk);
      variance = atRisk === row.eventCount ? Infinity : variance + row.eventCount / (atRisk * (atRisk - row.eventCount));
      if (median === undefined && 2n * numerator <= denominator) median = row.time;
    }
    atRisk -= row.eventCount + row.censored;
    return { time: row.time, survival, censored: row.censored, ...confidenceBand(survival, variance) };
  });
  const atRiskCounts = atRiskTimes.map((time) =>
    rows.reduce((count, row) => (row.time < time ? count - row.eventCount - row.censored : count), group.count),
  );
  return { name: group.name, steps, median, atRiskCounts, final: steps.at(-1).survival };
}

// Step points of a right-continuous function: flat until each step's time, then straight down to its new level.
function stepPoints(steps, xAt, yAt, level, start) {
  const points = [[xAt(0), yAt(start)]];
  for (const step of steps) {
    points.push([xAt(step.time), points.at(-1)[1]], [xAt(step.time), yAt(level(step))]);
  }
  return points;
}

// Orthogonal routes need non-empty segments: drop repeated points and the middle of any straight run.
function orthogonalPoints(points) {
  const unique = points.filter((point, index) => index === 0 || point[0] !== points[index - 1][0] || point[1] !== points[index - 1][1]);
  return unique.filter((point, index) => {
    if (index === 0 || index === unique.length - 1) return true;
    const [before, after] = [unique[index - 1], unique[index + 1]];
    return !((before[0] === point[0] && point[0] === after[0]) || (before[1] === point[1] && point[1] === after[1]));
  });
}

export function layoutSurvival({ timeUnit, valueLabel, countLabel, atRiskTimes, groups, observations }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const curves = groups.map((group) => survivalCurve(group, observations.filter((row) => row.group === group.name), atRiskTimes));
  const timeFormat = amountFormatter([...atRiskTimes, ...observations.map((row) => row.time)], undefined, localize.language),
    countFormat = amountFormatter(groups.map((group) => group.count), undefined, localize.language);
  const measure = (text) => measureLines([text], { style: style.description, measureText });
  const span = atRiskTimes.at(-1);

  const survivalTicks = SURVIVAL_TICKS.map((percent) => ({ percent, text: measure(localize.decimal(`${percent}%`)) }));
  const timeLabels = atRiskTimes.map((time) => measure(timeFormat(time)));
  const cells = curves.map((curve) => curve.atRiskCounts.map((count) => measure(countFormat(count))));
  const eyebrow = (text) => wrapEyebrow(text, { maxWidth: 200 * textScale, measureText });
  const [unitHeading, countHeading, valueHeading] = [timeUnit, countLabel, valueLabel].map(eyebrow);
  const rowNames = curves.map((curve) => wrapLines(curve.name, { style: style.description, maxWidth: 160 * textScale, wordCap: 240 * textScale, measureText }));
  const keyItems = [localize("95% confidence band"), localize("Censored")].map((label) => measure(label));
  const keyWidth = keyItems.reduce((sum, item) => sum + KEY.swatchWidth + KEY.gap + item.width, 0) + KEY.itemGap * (keyItems.length - 1);

  const columnWidths = atRiskTimes.map((_, index) => Math.max(timeLabels[index].width, ...cells.map((row) => row[index].width)));
  // Row headings clear the first column, which centers on the survival axis; tick labels sit just left of that axis.
  const rowGutter = Math.max(
    unitHeading.width,
    countHeading.width,
    TABLE.swatchWidth + TABLE.swatchGap + Math.max(...rowNames.map((block) => block.width)),
  );
  const left = padding + Math.max(Math.max(...survivalTicks.map((tick) => tick.text.width)) + gap, rowGutter + gap + columnWidths[0] / 2);
  const plotWidth = Math.ceil(Math.max(
    PLOT.minWidth * textScale,
    padding + valueHeading.width + 2 * gap + keyWidth - left,
    ...atRiskTimes.slice(1).map((time, index) =>
      (((columnWidths[index] + columnWidths[index + 1]) / 2 + gap) * span) / (time - atRiskTimes[index])),
  ));
  if (plotWidth > PLOT.maxWidth * textScale) {
    throw new TextFitError("Adjacent atRiskTimes are too close for their at-risk counts to be read apart; space the checkpoint times more evenly");
  }
  const plotRight = left + plotWidth;
  const overhang = Math.max(timeLabels.at(-1).width, ...cells.map((row) => row.at(-1).width)) / 2 + TABLE.padX;
  const panelRight = roundCoordinate(plotRight + overhang);

  const keyHeight = Math.max(valueHeading.height, ...keyItems.map((item) => item.height), KEY.swatchHeight);
  const top = padding + keyHeight + gap,
    plotHeight = PLOT.height * textScale,
    bottom = top + plotHeight;
  const xAt = (time) => roundCoordinate(left + (time / span) * plotWidth);
  const yAt = (fraction) => roundCoordinate(bottom - fraction * plotHeight);

  const timeRowY = bottom + gap / 2;
  const timeRowHeight = Math.max(unitHeading.height, ...timeLabels.map((block) => block.height));
  const tableTop = timeRowY + timeRowHeight + gap;
  const rowsTop = tableTop + countHeading.height + TABLE.headerGap;
  const rowHeight = Math.max(...rowNames.map((block) => block.height), ...cells.flat().map((block) => block.height)) + 2 * TABLE.padY;
  const rows = curves.map((_, index) => ({ top: rowsTop + index * (rowHeight + TABLE.rowGap), name: rowNames[index], cells: cells[index] }));
  const tableBottom = rows.at(-1).top + rowHeight;

  const lines = curves.map((curve) => {
    const level = (step) => step.survival;
    const end = curve.steps.at(-1);
    const curvePoints = [...stepPoints(curve.steps, xAt, yAt, level, 1)];
    const upper = stepPoints(curve.steps, xAt, yAt, (step) => step.upper, 1);
    const lower = stepPoints(curve.steps, xAt, yAt, (step) => step.lower, 1);
    const band = `M${[...upper, ...lower.reverse()].map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
    return {
      points: orthogonalPoints(curvePoints),
      band,
      end: { x: xAt(end.time), y: yAt(end.survival) },
      censors: curve.steps.filter((step) => step.censored).map((step) => ({ x: xAt(step.time), y: yAt(step.survival) })),
    };
  });

  const medianY = yAt(MEDIAN_PERCENT / 100);
  const placedChips = [];
  const medians = curves.flatMap((curve, index) => {
    if (curve.median === undefined) return [];
    const pill = measurePill(localize("Median {0}", [timeFormat(curve.median)]), { size: MEDIAN.chip, measureText });
    const x = xAt(curve.median);
    const chipX = roundCoordinate(Math.min(Math.max(x - pill.width / 2, left + MEDIAN.gap), panelRight - MEDIAN.gap - pill.width));
    let chipY = bottom - MEDIAN.gap - pill.height;
    while (placedChips.some((chip) => chipX < chip.x + chip.width + MEDIAN.gap && chip.x < chipX + pill.width + MEDIAN.gap && chip.y === chipY)) {
      chipY -= pill.height + MEDIAN.gap;
    }
    const chip = { x: chipX, y: roundCoordinate(chipY), width: pill.width };
    placedChips.push(chip);
    return [{ index, pill, x, chip }];
  });

  const endLabels = curves.map((curve) => {
    const name = wrapLines(curve.name, { style: style.title, maxWidth: END_LABEL.maxWidth * textScale, wordCap: END_LABEL.wordCap * textScale, measureText });
    const value = measure(percentText(curve.final, localize));
    return { name, value, width: Math.max(name.width, value.width), height: name.height + END_LABEL.valueGap + value.height };
  });
  const labelX = panelRight + END_LABEL.leader;
  // Spread from the highest curve end down, so labels keep the curves' order.
  const order = lines.map((line, index) => index).sort((a, b) => lines[a].end.y - lines[b].end.y || a - b);
  const placed = spreadLabels(order.map((index) => ({ height: endLabels[index].height, center: lines[index].end.y })), { top: top - keyHeight / 2, gap: END_LABEL.gap });
  const labelTops = [];
  order.forEach((index, position) => (labelTops[index] = placed[position]));

  const contentRight = Math.max(labelX + Math.max(...endLabels.map((label) => label.width)), panelRight);
  const contentBottom = Math.max(tableBottom, ...endLabels.map((label, index) => labelTops[index] + label.height));
  return {
    width: evenCeil(contentRight + padding),
    height: evenCeil(contentBottom + padding),
    treatment,
    left,
    plotRight,
    panelRight,
    top,
    bottom,
    keyHeight,
    valueHeading,
    keyItems,
    keyX: plotRight - keyWidth,
    survivalTicks: survivalTicks.map((tick) => ({ ...tick, y: yAt(tick.percent / 100) })),
    medianY,
    guides: atRiskTimes.map((time) => xAt(time)),
    timeRow: { y: timeRowY, height: timeRowHeight, heading: unitHeading, labels: timeLabels.map((block, index) => ({ block, x: xAt(atRiskTimes[index]) })) },
    countHeading: { block: countHeading, y: tableTop },
    rows: rows.map((row) => ({ ...row, height: rowHeight, cells: row.cells.map((block, index) => ({ block, x: xAt(atRiskTimes[index]) })) })),
    lines,
    medians,
    endLabels: endLabels.map((label, index) => ({ ...label, top: labelTops[index], x: labelX, end: lines[index].end })),
  };
}

function KeySwatch({ kind, x, y, color }) {
  const middle = y + KEY.swatchHeight / 2;
  if (kind === 0) {
    return (
      <g>
        <rect x={x} y={y} width={KEY.swatchWidth} height={KEY.swatchHeight} fill={color} fillOpacity={BAND.opacity * 1.6} />
        <Connector x1={x} y1={middle} x2={x + KEY.swatchWidth} y2={middle} color={color} lineWidth={CURVE.lineWidth} />
      </g>
    );
  }
  return (
    <g>
      <Connector x1={x} y1={middle} x2={x + KEY.swatchWidth} y2={middle} color={color} lineWidth={CURVE.lineWidth} />
      <Connector x1={x + KEY.swatchWidth / 2} y1={middle - CENSOR.reach} x2={x + KEY.swatchWidth / 2} y2={middle + CENSOR.reach} color={color} lineWidth={CENSOR.lineWidth} />
    </g>
  );
}

export function SurvivalBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = seriesColors(l.lines.length, { palette: options.palette || theme.colors.palette, theme });
  const keyTop = l.treatment.padding;
  let keyX = l.keyX;
  const key = l.keyItems.map((item, index) => {
    const x = keyX;
    keyX += KEY.swatchWidth + KEY.gap + item.width + KEY.itemGap;
    return { item, x, index };
  });
  const keyMiddle = keyTop + l.keyHeight / 2;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={l.valueHeading} x={l.treatment.padding} y={keyMiddle - l.valueHeading.height / 2} textColor={theme.colors.muted} />
      {key.map(({ item, x, index }) => (
        <g key={index}>
          <KeySwatch kind={index} x={x} y={roundCoordinate(keyMiddle - KEY.swatchHeight / 2)} color={theme.colors.muted} />
          <TextLines textLines={item} x={x + KEY.swatchWidth + KEY.gap} y={keyMiddle - item.height / 2} textColor={theme.colors.body} />
        </g>
      ))}
      <Surface x={l.left} y={l.top} width={l.panelRight - l.left} height={l.bottom - l.top} fill={theme.colors.surface} border={false} finish="flat" radius={0} />
      {l.guides.slice(1).map((x, index) => (
        <Connector key={index} x1={x} y1={l.top} x2={x} y2={l.bottom} color={theme.colors.edge} lineWidth={1} />
      ))}
      {l.survivalTicks.map((tick) => (
        <g key={tick.percent}>
          {tick.percent !== 0 && tick.percent !== 50 && (
            <Connector x1={l.left} y1={tick.y} x2={l.panelRight} y2={tick.y} color={theme.colors.edge} lineWidth={1} />
          )}
          <TextLines textLines={tick.text} x={l.left - l.treatment.gap} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.lines.map((line, index) => (
        <path key={index} d={line.band} fill={colors[index]} fillOpacity={BAND.opacity} />
      ))}
      <Connector x1={l.left} y1={l.medianY} x2={l.panelRight} y2={l.medianY} color={theme.colors.line} lineWidth={1.5} dash="dashed" />
      {l.medians.map((median) => (
        <Connector
          key={median.index}
          x1={median.x}
          y1={l.medianY + markerExtent(MEDIAN.marker)}
          x2={median.x}
          y2={median.chip.y}
          color={colors[median.index]}
          lineWidth={MEDIAN.lineWidth}
          dash="dashed"
        />
      ))}
      <Connector x1={l.left} y1={l.top} x2={l.left} y2={l.bottom} color={theme.colors.line} lineWidth={1.5} />
      <Connector x1={l.left} y1={l.bottom} x2={l.panelRight} y2={l.bottom} color={theme.colors.line} lineWidth={1.5} />
      {l.lines.map((line, index) => (
        <Connector key={index} route="orthogonal" points={line.points} radius={0} color={colors[index]} lineWidth={CURVE.lineWidth} />
      ))}
      {l.lines.map((line, index) =>
        line.censors.map((censor, j) => (
          <Connector
            key={`${index}-${j}`}
            x1={censor.x}
            y1={censor.y - CENSOR.reach}
            x2={censor.x}
            y2={censor.y + CENSOR.reach}
            color={colors[index]}
            lineWidth={CENSOR.lineWidth}
          />
        )),
      )}
      {l.medians.map((median) => (
        <g key={median.index}>
          <Marker x={median.x} y={l.medianY} size={MEDIAN.marker} kind="ring" color={colors[median.index]} backdrop={theme.colors.surface} />
          <Pill pill={median.pill} x={median.chip.x} y={median.chip.y} color={colors[median.index]} backdrop={theme.colors.surface} />
        </g>
      ))}
      {l.endLabels.map((label, index) => {
        const center = label.top + label.name.height / 2;
        return (
          <g key={index}>
            <Connector x1={label.end.x + 3} y1={label.end.y} x2={label.x - 4} y2={center} color={theme.colors.line} lineWidth={1} />
            <TextLines textLines={label.name} x={label.x} y={label.top} textColor={theme.colors.strong} />
            <TextLines textLines={label.value} x={label.x} y={label.top + label.name.height + END_LABEL.valueGap} textColor={theme.colors.muted} />
          </g>
        );
      })}
      <TextLines textLines={l.timeRow.heading} x={l.treatment.padding} y={l.timeRow.y + (l.timeRow.height - l.timeRow.heading.height) / 2} textColor={theme.colors.muted} />
      {l.timeRow.labels.map((label, index) => (
        <TextLines key={index} textLines={label.block} x={label.x} y={l.timeRow.y} anchor="middle" textColor={theme.colors.muted} />
      ))}
      <TextLines textLines={l.countHeading.block} x={l.treatment.padding} y={l.countHeading.y} textColor={theme.colors.muted} />
      {l.rows.map((row, index) => {
        const middle = row.top + row.height / 2;
        const swatchX = l.treatment.padding;
        return (
          <g key={index}>
            <Surface x={l.treatment.padding - TABLE.padX / 2} y={row.top} width={l.panelRight - l.treatment.padding + TABLE.padX / 2} height={row.height} fill={theme.colors.surface} border={false} finish="flat" radius={TABLE.radius} />
            <rect x={swatchX} y={roundCoordinate(middle - TABLE.swatchHeight / 2)} width={TABLE.swatchWidth} height={TABLE.swatchHeight} fill={colors[index]} fillOpacity={BAND.opacity * 1.6} />
            <Connector x1={swatchX} y1={middle} x2={swatchX + TABLE.swatchWidth} y2={middle} color={colors[index]} lineWidth={CURVE.lineWidth} />
            <TextLines textLines={row.name} x={swatchX + TABLE.swatchWidth + TABLE.swatchGap} y={middle - row.name.height / 2} textColor={theme.colors.strong} />
            {row.cells.map((cell, j) => (
              <TextLines key={j} textLines={cell.block} x={cell.x} y={middle - cell.block.height / 2} anchor="middle" textColor={theme.colors.body} />
            ))}
          </g>
        );
      })}
    </g>
  );
}
