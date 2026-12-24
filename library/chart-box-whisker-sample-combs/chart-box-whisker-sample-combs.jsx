import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, layoutBeeswarm, mixHex,
  readableInk, sampleQuantile, seriesColors, styleText, sumAmountProducts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ width: 492, gutter: 34, box: 22, point: 3.3, inset: 12 });
const MARK_CONTRAST = 3;
const BAND_OPACITY = 0.07;

function groupStats(values) {
  const ordered = values.toSorted((a, b) => a - b);
  const half = Math.floor(ordered.length / 2);
  const q1 = sampleQuantile(ordered.slice(0, half), 0.5), q3 = sampleQuantile(ordered.slice(-half), 0.5);
  const lower = sumAmountProducts([[2.5, q1], [-1.5, q3]]);
  const upper = sumAmountProducts([[-1.5, q1], [2.5, q3]]);
  const kept = ordered.filter((value) => value >= lower && value <= upper);
  const outliers = ordered.filter((value) => value < kept[0] || value > kept.at(-1));
  return { ordered, low: kept[0], high: kept.at(-1), q1, q3, median: sampleQuantile(ordered, 0.5), outliers };
}

export function layoutBoxWhiskerSampleCombs({ beforeLabel, afterLabel, unit, samples }, measureText, options, localize = englishLabels) {
  const names = [beforeLabel, afterLabel];
  const groups = names.map((name) => groupStats(samples.filter(({ group }) => group === name).map(({ value }) => value)));
  const values = samples.map(({ value }) => value);
  const scale = valueScale(values, { ticks: 7 });
  const format = amountFormatter([...values, ...scale.ticks, ...groups.map(({ median }) => median)], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 169) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: Math.max(maxWidth, 355),
  });
  const summary = wrapTitleBlock({
    eyebrow: localize("Observations beyond the whiskers"),
    title: localize("{0} to {1}", [groups[0].outliers.length, groups[1].outliers.length]),
    description: localize("Each group uses its own quartile fences on one measurement scale"),
  }, { measureText, style: styleText(options), maxWidth: 437, wordCap: 471 });
  const tickText = scale.ticks.map((value) => fit(format(value)));
  const left = evenCeil(Math.max(27, tickText[0].width / 2 + VIEW.inset));
  const length = evenCeil(Math.max(VIEW.width, scale.minimumLength(tickText.map(({ width }) => width), 12)));
  const right = left + length;
  const x = (value) => left + length * scale.position(value);
  let next = summary.height + 57;
  const runs = groups.map((group, series) => {
    const name = fit(names[series], TYPE_SCALE.bodyStrong);
    const plotTop = next + name.height + 9;
    const swarm = layoutBeeswarm({ points: group.ordered.map((value, i) => ({ id: String(i), position: x(value), radius: VIEW.point })), gap: 1.5 });
    const markBase = plotTop + 5 + swarm.above;
    const box = markBase + swarm.below + 31;
    const start = next;
    const medianText = fit(localize("Median · {0}", [format(group.median)]), TYPE_SCALE.smallStrong);
    const sampleText = fit(localize("{0} supplied observations", [group.ordered.length]));
    const outlierText = fit(group.outliers.length ? localize("Outside whiskers · {0}", [group.outliers.length]) : localize("No points outside whiskers"));
    const detailY = Math.max(start, markBase - 16);
    const sampleY = detailY + medianText.height + 4;
    const outlierY = sampleY + sampleText.height + 4;
    next = Math.max(box + VIEW.box, outlierY + outlierText.height) + 40;
    return {
      ...group, name, series, start, plotTop, markBase, box, points: swarm.points,
      stats: [group.low, group.q1, group.median, group.q3, group.high].map(x),
      medianText, sampleText, outlierText, detailY, sampleY, outlierY,
    };
  });
  const axis = fit(localize("Observed value ({0})", [unit]), TYPE_SCALE.smallStrong);
  const foot = fit(localize("Quartiles use half-sample medians, excluding the middle point for odd counts · whiskers end at observed points within 1.5 × IQR fences"), TYPE_SCALE.small, 625);
  const detailWidth = Math.max(...runs.flatMap(({ medianText, sampleText, outlierText }) => [medianText.width, sampleText.width, outlierText.width + 14]));
  const axisY = next - 10;
  const axisLabelY = axisY + 11 + Math.max(...tickText.map(({ height }) => height)) + 10;
  const footY = axisLabelY + axis.height + 21;
  return {
    width: evenCeil(Math.max(right + VIEW.gutter + detailWidth, right + tickText.at(-1).width / 2, left + summary.width, left + foot.width) + VIEW.inset),
    height: evenCeil(footY + foot.height + VIEW.inset),
    runs, left, right, axisY, axisLabelY, footY, summary, axis, foot,
    ticks: scale.ticks.map((value, i) => ({ x: x(value), label: tickText[i] })),
  };
}

export function BoxWhiskerSampleCombsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { runs, left, right, axisY, axisLabelY, footY, summary, axis, foot, ticks } = layout;
  const palette = seriesColors(3, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const markOn = (color, fill) => readableInk(color, colors.contrast, fill, MARK_CONTRAST);
  const extreme = markOn(markOn(palette[2], background), colors.surface);
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0}/>
    {ticks.map(({x,label},i)=><g key={i}>
      {runs.map(({ series, plotTop, box }) => <Connector key={series} x1={x} x2={x} y1={plotTop}
        y2={series === runs.length - 1 ? axisY + 5 : box + VIEW.box + 9} lineWidth={1} lineOpacity={0.45}/>)}
      <TextLines x={x} y={axisY+11} textLines={label} anchor="middle" textColor={colors.muted}/>
    </g>)}
    {runs.map(({ name, series, start, markBase, box, points, ordered, low, high, stats, medianText, outlierText, sampleText, detailY, sampleY, outlierY }) => {
      const color = palette[series];
      const bandFill = mixHex(color, background, 1 - BAND_OPACITY);
      const boxFill = mixHex(color, colors.surface, 0.77);
      const ink = markOn(markOn(markOn(color, background), bandFill), boxFill);
      const [leftFence,q1,median,q3,rightFence] = stats;
      const mid = box + VIEW.box/2;
      return <g key={series}>
        <TextLines x={left} y={start} textLines={name} textColor={colors.strong}/>
        <Connector x1={left} x2={right} y1={markBase} y2={markBase} lineWidth={1} lineOpacity={0.43}/>
        <path d={`M${q1} ${markBase}H${q3}V${box}H${q1}Z`} fill={color} fillOpacity={BAND_OPACITY}/>
        <Connector x1={median} x2={median} y1={markBase} y2={box+VIEW.box} color={ink} lineWidth={1.2} dash="dotted"/>
        {points.map(({id,position,offset,radius})=>{
          const value=ordered[Number(id)];
          const outside=value<low||value>high;
          return <circle key={id} cx={position} cy={markBase+offset} r={radius}
            fill={outside ? colors.surface : ink}
            stroke={outside?extreme:colors.surface} strokeWidth={outside?1.35:0.8}/>;
        })}
        <Connector x1={leftFence} x2={rightFence} y1={mid} y2={mid} color={ink} lineWidth={1.45}/>
        {[leftFence,rightFence].map((position,i)=><Connector key={i} x1={position} x2={position} y1={mid-5} y2={mid+5} color={ink} lineWidth={1.3}/>)}
        {q3>q1&&<rect x={q1} y={box} width={q3-q1} height={VIEW.box} fill={boxFill} stroke={ink} strokeWidth={1.1}/>}
        <Connector x1={median} x2={median} y1={box} y2={box+VIEW.box} color={ink} lineWidth={2.5}/>
        <TextLines x={right + VIEW.gutter} y={detailY} textLines={medianText} textColor={colors.strong}/>
        <TextLines x={right + VIEW.gutter} y={sampleY} textLines={sampleText} textColor={colors.muted}/>
        <circle cx={right + VIEW.gutter + 3.5} cy={outlierY + outlierText.style.lineSpacing / 2} r={3.5}
          fill={colors.surface} stroke={extreme} strokeWidth={1.1}/>
        <TextLines x={right + VIEW.gutter + 14} y={outlierY} textLines={outlierText} textColor={colors.muted}/>
      </g>;
    })}
    <Connector x1={left} x2={right} y1={axisY} y2={axisY} lineWidth={1}/>
    <TextLines x={(left + right) / 2} y={axisLabelY} textLines={axis} anchor="middle" textColor={colors.strong}/>
    <TextLines x={left} y={footY} textLines={foot} textColor={colors.muted}/>
  </g>;
}
