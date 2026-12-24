import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, readableInk, seriesColors, styleText,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ left: 39, size: 267, gap: 83, distribution: 327, lane: 78, pad: 18, dotRadius: 3, dotGap: 2 });
const points = (list) => list.map((point) => point.join(",")).join(" ");

export function layoutClassificationThresholdTradeoff({ threshold, positiveLabel, negativeLabel, observations }, measureText, options, localize = englishLabels) {
  const read = (key, list) => list.reduce((sum, item) => sum + item[key], 0);
  const selectedRows = observations.filter(({ value }) => value >= threshold);
  const totalPositive = read("positiveCount", observations), totalNegative = read("negativeCount", observations);
  const tp = read("positiveCount", selectedRows), fp = read("negativeCount", selectedRows);
  const result = [tp, totalPositive - tp, fp, totalNegative - fp];
  const format = amountFormatter(result, undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 224) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 345) });
  const summary = wrapTitleBlock({
    eyebrow: localize("Outcome at the selected cutoff"), title: localize("{0} flagged positives · {1} flagged negatives", [format(tp), format(fp)]),
    description: localize("Score at least {0} · {1} observed cases", [threshold, format(totalPositive + totalNegative)]),
  }, { measureText, style: styleText(options), maxWidth: 425, wordCap: 460 });
  const label = (text) => fit(text, TYPE_SCALE.smallStrong);
  const titles = [localize("Observed threshold tradeoff"), localize("Scores by known outcome"), localize("False flag rate"), localize("True flag rate"), localize("Score"),
    localize("Positive · {0}", [positiveLabel]), localize("Negative · {0}", [negativeLabel])].map(label);
  const headingY = summary.height + 25;
  const rateTitleY = headingY + Math.max(titles[0].height, titles[1].height) + 5;
  const top = rateTitleY + titles[3].height + 7;
  const base = top + VIEW.size;
  const limits = [fit(localize.decimal("0%")), fit(localize.decimal("50%")), fit(localize.decimal("100%"))];
  const left = Math.max(VIEW.left, ...limits.map(({ width }) => width + VIEW.pad));
  const right = left + VIEW.size + VIEW.gap;
  const rocPoint = (neg, pos) => [left + VIEW.size * neg / totalNegative, base - VIEW.size * pos / totalPositive];
  let seenPos = 0, seenNeg = 0;
  const ranked = observations.toSorted((a, b) => b.value - a.value);
  const roc = [rocPoint(0, 0), ...ranked.map(({ positiveCount, negativeCount }) => {
    seenPos += positiveCount;
    seenNeg += negativeCount;
    return rocPoint(seenNeg, seenPos);
  })];
  const selected = rocPoint(fp, tp);
  const minimumScoreGap = Math.min(...ranked.slice(1).map(({ value }, i) => ranked[i].value - value));
  const distributionWidth = evenCeil(Math.max(VIEW.distribution, 100 * (VIEW.dotRadius * 2 + VIEW.dotGap) / minimumScoreGap));
  const dx = (value) => right + value / 100 * distributionWidth;
  const maxCount = Math.max(...observations.flatMap(({ positiveCount, negativeCount }) => [positiveCount, negativeCount]));
  const height = (count) => count / maxCount * VIEW.lane;
  const distribution = observations.map(({ value, positiveCount, negativeCount }) => ({ x: dx(value), pos: height(positiveCount), neg: height(negativeCount) }));
  const axis = [0,25,50,75,100].map((value) => ({ x: dx(value), label: fit(String(value)) }));
  const countCap = fit(localize(maxCount === 1 ? "{0} case" : "{0} cases", [format(maxCount)]));
  const cut = fit(localize("Cutoff {0}", [threshold]), TYPE_SCALE.smallStrong);
  const detail = [[localize("Positive flagged"), tp], [localize("Positive unflagged"), result[1]], [localize("Negative flagged"), fp], [localize("Negative unflagged"), result[3]]]
    .map(([name, amount]) => ({ title: label(name), value: fit(format(amount), TYPE_SCALE.bodyStrong) }));
  const foot = fit(localize("Curve dots are attainable cutoffs after including all cases at each score · diagonal shows equal true and false flag rates"), TYPE_SCALE.small, 644);
  const cutoffTextY = top + 7;
  const positiveTextY = cutoffTextY + cut.height + 12;
  const mid = positiveTextY + Math.max(titles[5].height, countCap.height) + 6 + VIEW.lane;
  const negativeTextY = mid + VIEW.lane + 7;
  const scoreY = negativeTextY + Math.max(titles[6].height, countCap.height) + 11;
  const scoreTitleY = scoreY + 8 + Math.max(...axis.map(({ label }) => label.height)) + 7;
  const summaryRuleY = Math.max(base + 27 + titles[2].height, scoreTitleY + titles[4].height) + 15;
  const tallyLabelY = summaryRuleY + 10;
  const tallyY = tallyLabelY + Math.max(...detail.map(({ title }) => title.height)) + 4;
  const footY = tallyY + Math.max(...detail.map(({ value }) => value.height)) + 11;
  return {
    width: evenCeil(Math.max(dx(100), left + summary.width, left + foot.width) + VIEW.pad),
    height: evenCeil(footY + foot.height + VIEW.pad),
    left, right, top, base, mid, roc, selected, cutoff: dx(threshold), distribution, distributionWidth,
    summary, axis, titles, limits, cut, detail, foot, countCap, headingY, rateTitleY, cutoffTextY, positiveTextY, negativeTextY,
    scoreY, scoreTitleY, summaryRuleY, tallyLabelY, tallyY, footY,
  };
}

export function ClassificationThresholdTradeoffBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    left, right, top, base, mid, roc, selected, cutoff, distribution, distributionWidth, summary, axis, titles, limits, cut, detail, foot, countCap,
    headingY, rateTitleY, cutoffTextY, positiveTextY, negativeTextY, scoreY, scoreTitleY, summaryRuleY, tallyLabelY, tallyY, footY,
  } = layout;
  const [positive, negative] = seriesColors(2, { palette: colors.palette, theme });
  const [positiveText, negativeText] = [positive, negative].map((color) => readableInk(color, colors.contrast, theme.grounds[0].background));
  const positiveLaneTop = mid - VIEW.lane;
  const negativeLaneBottom = mid + VIEW.lane;
  const [activeX, activeY] = selected;
  const end = left + VIEW.size, dxRight = right + distributionWidth;
  const ticks = [0, 0.5, 1];
  const statWidth = (dxRight - left) / detail.length;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    <TextLines x={left} y={headingY} textLines={titles[0]} textColor={colors.strong} />
    <TextLines x={right} y={headingY} textLines={titles[1]} textColor={colors.strong} />
    <TextLines x={left} y={rateTitleY} textLines={titles[3]} textColor={colors.muted} />
    {ticks.map((tick, index) => {
      const x = left + tick * VIEW.size, y = base - tick * VIEW.size;
      return <g key={index}>
        <Connector x1={x} x2={x} y1={top} y2={base} lineWidth={1} lineOpacity={0.51} />
        <Connector x1={left} x2={end} y1={y} y2={y} lineWidth={1} lineOpacity={0.51} />
        <TextLines x={x} y={base + 7} textLines={limits[index]} anchor="middle" textColor={colors.muted} />
        <TextLines x={left - 8} y={y - limits[index].height / 2} textLines={limits[index]} anchor="end" textColor={colors.muted} />
      </g>;
    })}
    <polygon points={points([...roc, [end, base]])} fill={positive} fillOpacity={0.10} />
    <Connector x1={left} x2={end} y1={base} y2={top} lineWidth={1} color={colors.muted} dash="dotted" />
    <Connector x1={activeX} x2={activeX} y1={activeY} y2={base} color={positive} lineWidth={1.35} dash="dotted" />
    <Connector x1={left} x2={activeX} y1={activeY} y2={activeY} color={positive} lineWidth={1.35} dash="dotted" />
    <polyline points={points(roc)} fill="none" stroke={positive} strokeWidth={2.4} strokeLinejoin="round" />
    {roc.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2} fill={colors.surface} stroke={positive} strokeWidth={1} />)}
    <Marker x={activeX} y={activeY} size="sm" color={positive} />
    <TextLines x={(left + end) / 2} y={base + 27} textLines={titles[2]} anchor="middle" textColor={colors.strong} />
    <rect x={cutoff} y={positiveLaneTop} width={dxRight - cutoff} height={negativeLaneBottom - positiveLaneTop} fill={positive} fillOpacity={0.065} />
    <Connector x1={right} x2={dxRight} y1={mid} y2={mid} lineWidth={1} />
    <Connector x1={cutoff} x2={cutoff} y1={positiveLaneTop} y2={negativeLaneBottom} color={positive} lineWidth={1.4} dash="dotted" />
    <TextLines x={Math.max(right, Math.min(cutoff - cut.width / 2, dxRight - cut.width))} y={cutoffTextY} textLines={cut} textColor={positiveText} />
    <TextLines x={right + 2} y={positiveTextY} textLines={titles[5]} textColor={positiveText} />
    <TextLines x={right + 2} y={negativeTextY} textLines={titles[6]} textColor={negativeText} />
    {[-1, 1].map((side) => {
      const y = mid + VIEW.lane * side;
      return <g key={side}>
        <Connector x1={right} x2={dxRight} y1={y} y2={y} lineWidth={1} lineOpacity={0.56} dash="dotted" />
        <TextLines x={dxRight} y={side < 0 ? positiveTextY : negativeTextY} textLines={countCap}
          anchor="end" textColor={colors.muted} />
      </g>;
    })}
    {distribution.map(({ x, pos, neg }, i) => <g key={i}>
      {[[-pos, positive], [neg, negative]].map(([offset, ink], side) => offset !== 0 && <g key={side}>
        <Connector x1={x} x2={x} y1={mid} y2={mid + offset} color={ink} lineWidth={2} cap="butt" />
        {Math.abs(offset) > VIEW.dotRadius && <circle cx={x} cy={mid + offset} r={VIEW.dotRadius} fill={ink} />}
      </g>)}
    </g>)}
    <Connector x1={right} x2={dxRight} y1={scoreY} y2={scoreY} lineWidth={1} />
    {axis.map(({ x, label }, index) => <g key={index}>
      <Connector x1={x} x2={x} y1={scoreY - 3} y2={scoreY + 4} lineWidth={1} />
      <TextLines x={x} y={scoreY + 8} textLines={label} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines x={(right + dxRight) / 2} y={scoreTitleY} textLines={titles[4]} anchor="middle" textColor={colors.strong} />
    <Connector x1={left} x2={dxRight} y1={summaryRuleY} y2={summaryRuleY} lineWidth={1} />
    {detail.map(({ title, value }, i) => <g key={i}>
      <TextLines x={left + i * statWidth} y={tallyLabelY} textLines={title} textColor={i < 2 ? positiveText : negativeText} />
      <TextLines x={left + i * statWidth} y={tallyY} textLines={value} textColor={colors.strong} />
    </g>)}
    <TextLines x={left} y={footY} textLines={foot} textColor={colors.muted} />
  </g>;
}
