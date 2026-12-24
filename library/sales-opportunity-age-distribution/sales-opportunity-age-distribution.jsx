import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, layoutBeeswarm, mixHex, readableInk, seriesColors,
  styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

const CHART = Object.freeze({ span: 265, inset: 13, gap: 28, minRow: 42, dotRadius: 4, dotStroke: 0.9 });

export function layoutOpportunityAge({ stages, rows }, measureText, options, localize = englishLabels) {
  const scale = valueScale([0, ...rows.map(({ days }) => days), ...stages.map(({ target }) => target)], { ticks: 5 });
  const format = amountFormatter([...scale.ticks, ...rows.map(({ days }) => days), ...stages.map(({ target }) => target)], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 176) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 370) });
  const thresholdKey = fit(localize("Beyond stage target"));
  const oldestKey = fit(localize("Oldest opportunity"), styleText(options).title);
  const names = stages.map(({ label }) => fit(label, TYPE_SCALE.smallStrong));
  const targets = stages.map(({ target }) => fit(localize("Target {0} days", [format(target)])));
  const tickText = scale.ticks.map((value) => fit(format(value)));
  const span = evenCeil(Math.max(CHART.span, scale.minimumLength(tickText.map(({ width }) => width), 14), thresholdKey.width + 25));
  const left = Math.max(...[...names, ...targets].map(({ width }) => width + CHART.inset + 10), tickText[0].width / 2 + CHART.inset);
  const right = left + span;
  const detailX = right + Math.max(CHART.gap, tickText.at(-1).width / 2 + 12);
  const x = (value) => left + span * scale.position(value);
  let next = Math.max(thresholdKey.height, oldestKey.height) + 23;
  const reach = CHART.dotRadius + CHART.dotStroke / 2;
  const bands = stages.map(({ label, target }, index) => {
    const deals = rows.filter((row) => row.stage === label);
    const oldest = Math.max(0, ...deals.map(({ days }) => days));
    const oldestDeals = deals.filter(({ days }) => days === oldest);
    const head = oldestDeals[0];
    const late = deals.filter(({ days }) => days > target).length;
    const details = head ? [
      fit(localize("{0} · {1} days", [head.label + (oldestDeals.length > 1 ? localize(" +{0} tied", [oldestDeals.length - 1]) : ""), format(oldest)]), TYPE_SCALE.smallStrong, 205),
      fit(localize("{0} of {1} over target", [format(late), format(deals.length)])),
    ] : [fit(localize("No open opportunities"), TYPE_SCALE.smallStrong)];
    const targetText = targets[index];
    const swarm = deals.length ? layoutBeeswarm({ points: deals.map(({ label, days }) => ({ id: label, position: x(days), radius: reach })), gap: 1 }) : null;
    const detailHeight = details.reduce((sum, { height }) => sum + height, 0);
    const nameHeight = names[index].height + targetText.height;
    const upper = Math.max(CHART.minRow / 2, detailHeight / 2 + 5, nameHeight / 2 + 5, (swarm?.above ?? 0) + 6);
    const lower = Math.max(CHART.minRow / 2, detailHeight / 2 + 5, nameHeight / 2 + 5, (swarm?.below ?? 0) + 6);
    const center = next + upper;
    const band = {
      top: next, bottom: center + lower, center, targetX: x(target), detailHeight, nameHeight, name: names[index], targetText, details,
      deals: deals.map((deal, i) => ({ ...deal, over: deal.days > target, x: swarm.points[i].position, y: center + swarm.points[i].offset })),
    };
    next = band.bottom + 8;
    return band;
  });
  const axisTitle = fit(localize("Age in current stage (days)"), TYPE_SCALE.smallStrong);
  const tickY = next + 5;
  const axisY = tickY + Math.max(...tickText.map(({ height }) => height)) + 7;
  const detailWidth = Math.max(oldestKey.width, ...bands.flatMap(({ details }) => details.map(({ width }) => width)));
  return {
    width: evenCeil(detailX + detailWidth + CHART.inset), height: evenCeil(axisY + axisTitle.height + CHART.inset),
    bands, left, right, detailX, detailWidth, thresholdKey, oldestKey, tickY, axisY, axisTitle,
    ticks: scale.ticks.map((tick, index) => ({ x: x(tick), text: tickText[index] })),
  };
}

export function OpportunityAgeBody({ layout, localize = englishLabels }) {
  const theme = useTheme();
  const { colors } = theme;
  const { bands, left, right, detailX, detailWidth, thresholdKey, oldestKey, tickY, axisY, axisTitle, ticks } = layout;
  const [current, beyond] = seriesColors(2, { palette: colors.palette, theme });
  const tinted = mixHex(beyond, colors.surface, 0.85);
  const [currentInk, beyondInk] = [current, beyond].map((color) =>
    [theme.grounds[0].background, colors.soft, colors.surface, tinted].reduce(
      (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), color,
    ));
  return <g>
    <rect x={left} y={5} width={12} height={12} fill={tinted} stroke={beyondInk} strokeWidth={1} />
    <TextLines x={left + 18} y={3} textLines={thresholdKey} textColor={colors.muted} />
    <TextLines x={detailX} y={3} textLines={oldestKey} textColor={colors.strong} />
    {bands.map(({ top, bottom, center, targetX, nameHeight, name, targetText, detailHeight, details, deals }, index) => {
      let detailY = center - detailHeight / 2;
      const labelY = center - nameHeight / 2;
      return <g key={index}>
        <rect x={left} y={top} width={right - left} height={bottom - top} fill={colors.soft} />
        <rect x={targetX} y={top} width={right - targetX} height={bottom - top} fill={tinted} />
        <Connector x1={targetX} x2={targetX} y1={top} y2={bottom} color={beyondInk} lineWidth={1} dash="dotted" />
        <TextLines x={left - 9} y={labelY} textLines={name} anchor="end" textColor={colors.strong} />
        <TextLines x={left - 9} y={labelY + name.height} textLines={targetText} anchor="end" textColor={colors.muted} />
        {deals.map(({ label, days, over, x, y }) => <circle key={label} cx={x} cy={y} r={CHART.dotRadius} fill={over ? beyondInk : currentInk} stroke={colors.surface} strokeWidth={CHART.dotStroke}>
          <title>{localize("{0} · {1} days", [label, days])}</title>
        </circle>)}
        {details.map((text, i) => {
          const y = detailY;
          detailY += text.height;
          return <TextLines key={i} x={detailX} y={y} textLines={text} textColor={i ? colors.muted : colors.strong} />;
        })}
        <Connector x1={detailX} x2={detailX + detailWidth} y1={bottom + 3} y2={bottom + 3} lineWidth={1} />
      </g>;
    })}
    {ticks.map(({ x, text }) => <TextLines key={x} x={x} y={tickY} textLines={text} textColor={colors.muted} anchor="middle" />)}
    <TextLines x={(left + right) / 2} y={axisY} textLines={axisTitle} textColor={colors.strong} anchor="middle" />
  </g>;
}
