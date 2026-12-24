import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ barHeight: 95, reachLength: 78, minColumn: 35, minRow: 25, inset: 12, dot: 5 });

export function layoutAudienceIntersections(parameters, measureText, options, localize = englishLabels) {
  const format = amountFormatter(parameters.combinations.map(({ count }) => count), undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.smallStrong, maxWidth = 160) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: Math.max(maxWidth, 360),
  });
  const members = new Map(parameters.combinations.map(({ id }) => [id, new Set()]));
  for (const { from, to } of parameters.edges) members.get(from).add(to);
  const combinations = parameters.combinations.toSorted((a, b) => b.count - a.count).map(({ id, count }) => ({
    id, count, text: fit(format(count), TYPE_SCALE.small),
    active: parameters.sets.flatMap((set, index) => members.get(id).has(set.id) ? [index] : []),
  }));
  const largestCombination = combinations[0].count;
  const sets = parameters.sets.map(({ id, label }, index) => {
    const count = combinations.reduce((sum, combination) => sum + (combination.active.includes(index) ? combination.count : 0), 0);
    return { id, count, name: fit(label), total: fit(format(count), TYPE_SCALE.small) };
  });
  const largestReach = Math.max(...sets.map(({ count }) => count));
  const total = combinations.reduce((sum, { count }) => sum + count, 0);
  const summary = wrapTitleBlock({ eyebrow: localize("Unique reach"), title: format(total), description: localize("People across all included combinations") },
    { measureText, style: styleText(options), maxWidth: 245, wordCap: 325 });
  const title = fit(localize("People in each combination"), TYPE_SCALE.smallStrong, 216);
  const reach = fit(localize("Audience reach"));
  const rowPitch = evenCeil(Math.max(PLOT.minRow, ...sets.flatMap(({ name, total }) => [name.height + 9, total.height + 9])));
  const totalX = PLOT.inset + PLOT.reachLength + 10;
  const left = totalX + Math.max(...sets.map(({ total }) => total.width)) + Math.max(...sets.map(({ name }) => name.width)) + 25;
  const step = evenCeil(Math.max(PLOT.minColumn, title.width / combinations.length, ...combinations.map(({ text }) => text.width + 12)));
  const right = left + step * combinations.length;
  const base = title.height + Math.max(...combinations.map(({ text }) => text.height)) + PLOT.barHeight + 27;
  const rowTop = base + reach.height + 7;
  const foot = rowTop + rowPitch * sets.length + 15;
  return {
    width: evenCeil(Math.max(right, totalX + summary.width) + PLOT.inset),
    height: evenCeil(foot + summary.height + PLOT.inset),
    combinations: combinations.map((combination, index) => ({
      ...combination, x: left + (index + 0.5) * step, height: combination.count / largestCombination * PLOT.barHeight,
    })),
    sets: sets.map((set, index) => ({
      ...set, y: rowTop + (index + 0.5) * rowPitch, reachLength: set.count / largestReach * PLOT.reachLength,
    })),
    summary, title, reach, totalX, left, right, base, step, rowPitch, foot,
  };
}

export function AudienceIntersectionsBody({ layout }) {
  const { colors } = useTheme();
  const { sets, combinations, left, right, base, step, rowPitch, summary, title, reach, totalX, foot } = layout;
  const reachEnd = PLOT.inset + PLOT.reachLength;
  return <g>
    <TextLines x={left} y={4} textLines={title} textColor={colors.strong} />
    <TextLines x={PLOT.inset} y={base} textLines={reach} textColor={colors.strong} />
    {sets.map(({ id, y, name, total, reachLength }, index) => <g key={id}>
      <rect x={left} y={y - rowPitch / 2 + 2} width={right - left} height={rowPitch - 4} fill={index % 2 ? colors.surface : colors.soft} />
      {reachLength > 0 && <rect x={reachEnd - reachLength} y={y - 2.5} width={reachLength} height={5} fill={colors.strong} />}
      <TextLines x={totalX} y={y - total.height / 2} textLines={total} textColor={colors.muted} />
      <TextLines x={left - 9} y={y - name.height / 2} textLines={name} anchor="end" textColor={colors.strong} />
    </g>)}
    <Connector x1={left} x2={right} y1={base} y2={base} lineWidth={1} />
    {combinations.map(({ id, x, height, text, active }) => {
      const first = sets[active[0]].y, last = sets[active.at(-1)].y;
      return <g key={id}>
        <rect x={x - step * 0.24} y={base - height} width={step * 0.48} height={height} fill={active.length > 1 ? colors.accent : colors.strong} />
        <TextLines x={x} y={base - height - text.height - 5} textLines={text} anchor="middle" textColor={colors.strong} />
        {active.length > 1 && <Connector x1={x} x2={x} y1={first + PLOT.dot} y2={last - PLOT.dot} color={colors.strong} lineWidth={2} />}
        {sets.map(({ id: setId, y }, index) => {
          const included = active.includes(index);
          return <circle key={setId} cx={x} cy={y} r={included ? PLOT.dot : 2.5} fill={included ? colors.strong : colors.line} />;
        })}
      </g>;
    })}
    <Connector x1={PLOT.inset} x2={right} y1={foot - 8} y2={foot - 8} lineWidth={1} />
    <TitleBlock titleBlock={summary} x={right} y={foot} anchor="end" />
  </g>;
}
