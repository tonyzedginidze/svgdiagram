import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex,
  readableInk, roundCoordinate, scopedId, seriesColors, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const QUEUE = Object.freeze({ span: 521, lane: 29, parcel: 12, lip: 4, top: 44, inset: 10, waitingStep: 21, gap: 28 });

export function layoutSingleServerQueue({ unit, jobs }, measureText, options, localize = englishLabels) {
  let freeAt = 0;
  const schedule = jobs.map(({ label, arrival, duration }) => {
    const start = Math.max(arrival, freeAt);
    freeAt = start + duration;
    return { label, arrival, start, finish: freeAt, wait: start - arrival };
  });
  const events = [...new Set([0, ...schedule.flatMap(({ arrival, start }) => [arrival, start]), freeAt])].sort((a, b) => a - b);
  const buffer = events.slice(1).map((end, i) => {
    const from = events[i];
    const waiting = schedule.flatMap(({ arrival, start }, index) => arrival <= from && start > from ? [index] : []);
    return { from, end, waiting };
  });
  const maximum = Math.max(...buffer.map(({ waiting }) => waiting.length));
  const maxWait = Math.max(...schedule.map(({ wait }) => wait));
  const text = (value, style = TYPE_SCALE.small, maxWidth = 132) => wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 32 });
  const format = amountFormatter([freeAt, maximum, maxWait], undefined, localize.language);
  const blocks = [
    { eyebrow: localize("Longest wait"), title: format(maxWait) + " " + unit, description: localize("Arrival to service start") },
    { eyebrow: localize("Peak queue"), title: localize(maximum === 1 ? "{0} job" : "{0} jobs", [format(maximum)]), description: localize("Waiting for the server") },
  ].map((summary) => wrapTitleBlock(summary, { measureText, style: styleText(options), maxWidth: 175, wordCap: 220 }));
  const titleHeight = Math.max(...blocks.map(({ height }) => height));
  const scale = valueScale([0, freeAt], { ticks: 6 });
  const tickTexts = scale.ticks.map((value) => text(format(value)));
  const ticksWidth = scale.minimumLength(tickTexts.map(({ width }) => width), 12);
  const laneLabels = schedule.map(({ label }) => text(label, TYPE_SCALE.smallStrong));
  const queueLabel = text(localize("Jobs waiting"), TYPE_SCALE.smallStrong);
  const waitLabel = text(localize("Wait"), TYPE_SCALE.smallStrong);
  const axisLabel = text(localize("Elapsed time ({0})", [unit]), TYPE_SCALE.smallStrong, 208);
  const key = [localize("Waiting"), localize("In service")].map((label) => text(label));
  const tickHeading = text(localize("Single-server timeline"), TYPE_SCALE.smallStrong, 240);
  const left = evenCeil(Math.max(...laneLabels.map(({ width }) => width), queueLabel.width, tickHeading.width) + QUEUE.inset + 19);
  const span = evenCeil(Math.max(QUEUE.span, ticksWidth));
  const right = left + span;
  const waitValues = schedule.map(({ wait }) => text(format(wait) + " " + unit, TYPE_SCALE.small));
  const rightEdge = Math.max(...waitValues.map(({ width }) => width), waitLabel.width);
  const width = evenCeil(right + QUEUE.gap + rightEdge + QUEUE.inset);
  const x = (value) => roundCoordinate(left + span * scale.position(value));
  const lanePadding = 5;
  const lane = Math.max(QUEUE.lane, ...[...laneLabels, ...waitValues].map(({ height }) => height + 2 * lanePadding));
  const top = titleHeight + Math.max(QUEUE.top, tickHeading.height + 4, waitLabel.height + 4, ...key.map(({ height }) => height + 11));
  const tickHeadingY = top - tickHeading.height - 4;
  const waitLabelY = top - waitLabel.height - 4;
  const queueLabelY = top + lane * schedule.length - lanePadding;
  const seam = queueLabelY + queueLabel.height + 1;
  const rows = schedule.map(({ arrival, start, finish }, i) => ({
    x1: x(arrival), x2: x(start), x3: x(finish), y: top + lane * (i + 0.5),
    label: laneLabels[i], wait: waitValues[i],
  }));
  const profile = buffer.map(({ from, end, waiting }) => ({ from: x(from), end: x(end), waiting }));
  const windows = new Map();
  for (const { from, end, waiting } of profile) {
    for (const [place, job] of waiting.entries()) {
      if (!windows.has(job)) windows.set(job, []);
      const history = windows.get(job);
      const latest = history.at(-1);
      if (latest && latest.end === from && latest.place === place) latest.end = end;
      else history.push({ from, end, place });
    }
  }
  const highlights = Array.from(windows, ([index, history]) => {
    const widest = history.reduce((best, current) => current.end - current.from > best.end - best.from ? current : best);
    const text = laneLabels[index];
    return widest.end - widest.from > text.width + 9 ? { ...widest, text } : null;
  }).filter(Boolean);
  const waitingStep = Math.max(QUEUE.waitingStep, ...highlights.map(({ text }) => text.height + 5));
  const bottom = seam + Math.max(43, maximum * waitingStep + 12);
  return {
    blocks, rows, ticks: tickTexts.map((text, i) => ({ text, x: x(scale.ticks[i]) })),
    titleHeight, left, right, top, seam, bottom, queueLabel, waitLabel, key, axisLabel, tickHeading, width,
    height: evenCeil(bottom + tickTexts[0].height + axisLabel.height + 27),
    profile, highlights, waitingStep, tickHeadingY, waitLabelY, queueLabelY,
    levels: Array.from({ length: maximum }, (_, index) => text(String(index + 1))),
  };
}

export function SingleServerQueueBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { blocks, rows, ticks, titleHeight, left, right, top, seam, bottom, queueLabel, waitLabel, key, axisLabel, tickHeading, profile, levels, highlights } = layout;
  const { waitingStep, tickHeadingY, waitLabelY, queueLabelY } = layout;
  const accent = colors.accent;
  const hatch = scopedId("queue-waiting-interval", [accent, colors.surface]);
  const ground = theme.grounds[0].background;
  const waitTint = mixHex(accent, colors.surface, 0.93);
  const loss = readableInk(mixHex(accent, colors.surface, 0.58), colors.contrast, waitTint, 3);
  const serviceInk = [ground, waitTint].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), accent);
  const outline = profile.map(({ end, waiting }) => `V${seam + waiting.length * waitingStep}H${end}`).join("");
  const palette = seriesColors(rows.length, { palette: colors.palette, theme });
  const queueTints = palette.map((hue) => mixHex(hue, colors.surface, 0.68));
  const queueInk = [ground, ...queueTints].reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), accent);
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={5} height={5} patternTransform="rotate(32)">
      <rect width={5} height={5} fill={waitTint} />
      <path d="M0 0V5" stroke={loss} strokeWidth={1.6} />
    </pattern></defs>
    {blocks.map((titleBlock, i) => <TitleBlock key={i} x={left + (i ? Math.max(170, blocks[0].width + 24) : 0)} y={0} titleBlock={titleBlock} />)}
    <TextLines x={left - 13} y={tickHeadingY} textLines={tickHeading} anchor="end" textColor={colors.muted} />
    <TextLines x={right + QUEUE.gap} y={waitLabelY} textLines={waitLabel} textColor={colors.muted} />
    {key.map((text, i) => {
      const x = left + (i ? key[0].width + 30 : 0);
      return <g key={i}>
        <rect x={x} y={titleHeight + 11} width={12} height={9} fill={i ? serviceInk : `url(#${hatch})`} />
        <TextLines x={x + 17} y={titleHeight + 7} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.6} />
      <TextLines x={x} y={bottom + 3} textLines={text} anchor="middle" textColor={colors.muted} />
    </g>)}
    {rows.map(({ label, wait, x1, x2, x3, y }, i) => <g key={i}>
      <TextLines x={left - 25} y={y - label.height / 2} textLines={label} anchor="end" textColor={colors.strong} />
      <rect x={left - 17} y={y - 3.5} width={7} height={7} rx={2} fill={readableInk(palette[i], colors.contrast, ground, 3)} />
      <TextLines x={right + QUEUE.gap} y={y - wait.height / 2} textLines={wait} textColor={colors.muted} />
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.52} />
      {x2 > x1 && <rect x={x1} y={y - QUEUE.parcel / 2} width={x2 - x1} height={QUEUE.parcel} fill={`url(#${hatch})`} />}
      <rect x={x2} y={y - QUEUE.parcel / 2} width={x3 - x2} height={QUEUE.parcel} fill={serviceInk} />
      <rect x={x2} y={y - QUEUE.parcel / 2} width={x3 - x2} height={QUEUE.lip} fill={mixHex(serviceInk, colors.surface, 0.28)} />
      <Connector x1={x1} x2={x1} y1={y - QUEUE.parcel / 2 - 3} y2={y + QUEUE.parcel / 2 + 3} lineWidth={1} color={colors.strong} />
    </g>)}
    <TextLines x={left - 13} y={queueLabelY} textLines={queueLabel} anchor="end" textColor={colors.strong} />
    {levels.map((text, i) => {
      const y = seam + (i + 1) * waitingStep;
      return <g key={i}>
        <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.65} dash="dotted" />
        <TextLines x={left - 7} y={y - text.height / 2} textLines={text} anchor="end" textColor={colors.muted} />
      </g>;
    })}
    {profile.map(({ from, end, waiting }, i) => waiting.map((job, place) =>
      <rect key={i + "-" + job} x={from} y={seam + place * waitingStep} width={end - from} height={waitingStep}
        fill={queueTints[job]} stroke={colors.surface} strokeWidth={0.7} />))}
    {highlights.map(({ from, end, place, text }, i) =>
      <TextLines key={i} x={(from + end) / 2} y={seam + place * waitingStep + (waitingStep - text.height) / 2}
        textLines={text} anchor="middle" textColor={colors.strong} />)}
    <path d={`M${left} ${seam}${outline}`} fill="none" stroke={queueInk} strokeWidth={1.6} />
    <Connector x1={left} x2={right} y1={seam} y2={seam} lineWidth={1} />
    <TextLines x={(left + right) / 2} y={bottom + 22} textLines={axisLabel} anchor="middle" textColor={colors.strong} />
  </g>;
}
