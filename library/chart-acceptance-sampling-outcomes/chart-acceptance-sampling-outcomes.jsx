import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil,
  markerExtent, measureLegendItem, mixHex, roundCoordinate, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ width: 328, maxWidth: 768, height: 245, inset: 13, railGap: 37, bin: 25, lanesGap: 15, lane: 53, laneTop: 45 });
const MARKER_SIZE = "sm";
const LEGEND_GAP = 15;

function masses(size, probability) {
  let coefficient = 1;
  return Array.from({ length: size + 1 }, (_, count) => {
    if (count) coefficient = coefficient * (size + 1 - count) / count;
    return coefficient * probability ** count * (1 - probability) ** (size - count);
  });
}

function percent(probability, localize) {
  const value = Number((100 * probability).toFixed(1));
  if (probability > 0 && value === 0) return localize.decimal("<0.1%");
  if (value === 100) return localize.decimal(">99.9%");
  return localize.decimal(value.toFixed(1) + "%");
}

export function layoutAcceptanceSampling({ sampleSize, acceptanceNumber, defectPercentages }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.small, maxWidth = 142) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 35 });
  const rule = wrapTitleBlock({
    eyebrow: localize("Inspection rule"),
    title: localize("Sample {0} units", [sampleSize]),
    description: acceptanceNumber ? localize(acceptanceNumber === 1 ? "Accept at most {0} defect" : "Accept at most {0} defects", [acceptanceNumber]) : localize("Accept only zero defects"),
  }, { measureText, style: styleText(options), maxWidth: 208, wordCap: 249 });
  const curveHeader = line(localize("Probability the batch passes"), TYPE_SCALE.bodyStrong, 218);
  const binsHeader = line(localize("Defect count in the sample"), TYPE_SCALE.bodyStrong, 240);
  const foot = line(localize("True defect rate"), TYPE_SCALE.smallStrong);
  const keys = [localize("Passes"), localize("Fails")].map((label) => measureLegendItem({ label }, { measureText, size: "sm", maxWidth: 85, style: { title: TYPE_SCALE.small } }));
  const legendWidth = keys.reduce((sum, key) => sum + key.width, 0) + LEGEND_GAP;
  const yTicks = [0, 25, 50, 75, 100].map((value) => ({ text: line(localize.decimal(value + "%")), portion: value / 100 }));
  const xScale = valueScale([0, Math.min(50, defectPercentages.at(-1) * 1.23)], { ticks: 5 });
  const fmt = amountFormatter([...defectPercentages, ...xScale.ticks], { suffix: "%" }, localize.language);
  const xTicks = xScale.ticks.map((value) => line(fmt(value)));
  const markGap = 2 * markerExtent(MARKER_SIZE) + 3;
  const separateMarkers = Math.max(...defectPercentages.slice(1).map((rate, i) =>
    markGap / (xScale.position(rate) - xScale.position(defectPercentages[i]))));
  const width = evenCeil(Math.max(PLOT.width, curveHeader.width + LEGEND_GAP + legendWidth,
    xScale.minimumLength(xTicks.map(({ width }) => width), 12), Math.min(PLOT.maxWidth, separateMarkers)));
  const left = PLOT.inset + Math.max(...yTicks.map(({ text }) => text.width), xTicks[0].width / 2);
  const top = rule.height + PLOT.laneTop + 16;
  const chartBottom = top + PLOT.height;
  const x = (value) => roundCoordinate(left + width * xScale.position(value));
  const y = (prob) => roundCoordinate(chartBottom - PLOT.height * prob);
  const barCeiling = Math.min(sampleSize, Math.max(7, acceptanceNumber + 3));
  const sumTo = (rows, end) => Math.min(1, rows.slice(0, end + 1).reduce((sum, amount) => sum + amount, 0));
  const profiles = defectPercentages.map((rate, index) => {
    const dist = masses(sampleSize, rate / 100);
    const accept = sumTo(dist, acceptanceNumber);
    const others = dist.slice(barCeiling).reduce((total, value) => total + value, 0);
    const bins = [...dist.slice(0, barCeiling), others];
    return {
      index, rate: line(localize("{0} defect rate", [fmt(rate)]), TYPE_SCALE.smallStrong), accept: line(localize("{0} pass", [percent(accept, localize)])),
      x: x(rate), y: y(accept), bins,
    };
  });
  if (profiles.slice(1).some(({ x, y }, i) => Math.hypot(x - profiles[i].x, y - profiles[i].y) < markGap - 0.1)) {
    throw new TextFitError("Adjacent defect rates are too close for the acceptance markers to be drawn distinctly");
  }
  const curve = Array.from({ length: 101 }, (_, i) => {
    const rate = xScale.max * i / 100;
    return [x(rate), y(sumTo(masses(sampleSize, rate / 100), acceptanceNumber))];
  });
  const right = x(xScale.max);
  const binsStart = right + PLOT.railGap;
  const densitySpan = PLOT.bin * (barCeiling + 1);
  const binLabels = Array.from({ length: barCeiling + 1 }, (_, i) => line(String(i) + (i === barCeiling && i < sampleSize ? "+" : "")));
  const laneLabelWidth = Math.max(...profiles.flatMap(({ rate, accept }) => [rate.width, accept.width]));
  const histFooter = line(localize("Same probability scale in every strip"), TYPE_SCALE.small, 218);
  const panelWidth = Math.max(densitySpan + laneLabelWidth + 18, binsHeader.width, histFooter.width);
  const laneContentHeight = Math.max(PLOT.lane, ...profiles.map(({ rate, accept }) => rate.height + accept.height + 14));
  const laneHeight = laneContentHeight + PLOT.lanesGap;
  const profileTop = top - 3;
  const profileBottom = profileTop + profiles.length * laneHeight;
  const xKey = left + width - legendWidth;
  return {
    width: evenCeil(binsStart + panelWidth + PLOT.inset), height: evenCeil(Math.max(chartBottom + 56, profileBottom + histFooter.height + 13)),
    rule, curveHeader, binsHeader, foot, keys, xKey, left, right, top, chartBottom, curve, binsStart, densitySpan,
    profileTop, laneContentHeight, laneHeight, profiles, binLabels, histFooter, profileBottom, acceptanceNumber,
    yTicks: yTicks.map(({ portion, text }) => ({ y: y(portion), text })),
    xTicks: xTicks.map((text, i) => ({ x: x(xScale.ticks[i]), text })),
  };
}

export function AcceptanceSamplingBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    rule, curveHeader, binsHeader, foot, keys, xKey, left, right, top, chartBottom, curve,
    binsStart, densitySpan, profileTop, laneContentHeight, laneHeight, profiles, binLabels, histFooter, profileBottom,
    acceptanceNumber, yTicks, xTicks,
  } = layout;
  const base = colors.accent;
  const fail = mixHex(colors.muted, colors.surface, 0.54);
  const accept = mixHex(base, colors.surface, 0.23);
  const path = curve.map((point, i) => `${i ? "L" : "M"}${point.join(" ")}`).join("");
  const reach = markerExtent(MARKER_SIZE);
  const divider = binsStart + (acceptanceNumber + 1) * PLOT.bin;
  let next = xKey;
  return <g>
    <TitleBlock titleBlock={rule} x={left} y={0} />
    <TextLines x={left} y={top - 29} textLines={curveHeader} textColor={colors.strong} />
    <TextLines x={binsStart} y={top - 29} textLines={binsHeader} textColor={colors.strong} />
    {keys.map((item, i) => {
      const x = next;
      next += item.width + LEGEND_GAP;
      return <LegendItem key={i} x={x} y={top - 29} legendItem={item} color={i ? fail : accept} textColor={colors.muted} />;
    })}
    {xTicks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={chartBottom} lineWidth={1} lineOpacity={0.6} />
      <TextLines x={x} y={chartBottom + 10} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    {yTicks.map(({ y, text }) => <g key={y}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.66} />
      <TextLines x={left - 7} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
    </g>)}
    <path d={path + `V${chartBottom}H${left}Z`} fill={mixHex(base, colors.surface, 0.9)} />
    <path d={path} stroke={base} strokeWidth={2} fill="none" />
    {profiles.map(({ index, x, y }) => {
      return <g key={index}>
        {y + reach + 2 < chartBottom &&
          <Connector x1={x} x2={x} y1={y + reach} y2={chartBottom} lineWidth={1} dash="dotted" />}
        <Marker x={x} y={y} size={MARKER_SIZE} color={base} />
      </g>;
    })}
    <TextLines x={(left + right) / 2} y={chartBottom + 34} anchor="middle" textLines={foot} textColor={colors.strong} />
    {profiles.map(({ index, bins, rate, accept: probability }) => {
      const laneY = profileTop + laneHeight * index;
      const baseline = laneY + laneContentHeight - 5;
      return <g key={index}>
        <rect x={binsStart} y={laneY} width={divider - binsStart} height={laneContentHeight} fill={mixHex(base, colors.surface, 0.92)} />
        <Connector x1={binsStart} x2={binsStart + densitySpan} y1={baseline} y2={baseline} lineWidth={1} />
        {bins.map((share, idx) => {
          const height = share * (laneContentHeight - 7);
          return <rect key={idx} x={binsStart + PLOT.bin * idx + 3} y={baseline - height}
            width={PLOT.bin - 6} height={height} fill={idx <= acceptanceNumber ? accept : fail} />;
        })}
        <TextLines x={binsStart + densitySpan + 13} y={laneY + 6} textLines={rate} textColor={colors.strong} />
        <TextLines x={binsStart + densitySpan + 13} y={laneY + 8 + rate.height} textLines={probability} textColor={colors.muted} />
      </g>;
    })}
    <Connector x1={divider} x2={divider} y1={profileTop - 3} y2={profileBottom - PLOT.lanesGap} lineWidth={1} dash="dotted" color={base} />
    {binLabels.map((text, i) => <TextLines key={i} x={binsStart + PLOT.bin * (i + 0.5)} y={profileBottom - 11} anchor="middle" textLines={text} textColor={colors.muted} />)}
    <TextLines x={binsStart} y={profileBottom + 9} textLines={histFooter} textColor={colors.muted} />
  </g>;
}
