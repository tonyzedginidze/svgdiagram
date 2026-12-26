import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk, styleText, sumAmounts,
  useTheme, valuePosition,
} from "svgdiagram-ai/kit";

export function layoutRecoveryObjectives({ checkpoints, steps, recoveryPointTarget, recoveryTimeTarget }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const old = checkpoints.at(-1).time, full = steps.at(-1).time;
  const lo = Math.min(checkpoints[0].time, -recoveryPointTarget);
  const hi = Math.max(full, recoveryTimeTarget);
  const format = amountFormatter([lo, hi, old, full, recoveryPointTarget, recoveryTimeTarget], undefined, localize.language);
  const metricStyle = styleText(options).title;
  const metrics = [line(localize("Data gap {0} h", [format(-old)]), metricStyle), line(localize("Recovery {0} h", [format(full)]), metricStyle)];
  const targets = [[-old, recoveryPointTarget, "RPO"], [full, recoveryTimeTarget, "RTO"]].map(([actual, limit, name]) => {
    const excess = sumAmounts([actual, -limit]);
    const result = excess > 0 ? localize("Missed by {0} h", [format(excess)]) : localize("Within target");
    return line(name + " " + format(limit) + " h · " + result, TYPE_SCALE.small);
  });
  const caption = line(localize("Service available"), TYPE_SCALE.small);
  const note = line(localize("Pre-incident line shows the 100% reference"), TYPE_SCALE.small);
  const event = line(localize("Incident"));
  const left = 13;
  const column = Math.max(165, ...metrics.map(({ width }) => width + 14), ...targets.map(({ width }) => width + 14));
  const right = left + Math.max(322, column * 2 - 8, note.width);
  const x = (time) => left + valuePosition(time, lo, hi) * (right - left);
  const base = 118;
  const y = (percent) => base - percent * 0.55;
  const marks = [
    ...checkpoints.map((point) => ({ ...point, phase: "checkpoint" })),
    ...steps.map((point) => ({ ...point, phase: "restore" })),
  ].map(({ time, label, phase, value }) => ({
    x: x(time), y: y(value ?? 100), phase, label,
    name: line(label), at: line((time > 0 ? "+" : "") + format(time) + " h", TYPE_SCALE.small),
    level: value === undefined ? null : line(localize.percent(format(value)), TYPE_SCALE.small),
  }));
  const chart = `M${x(0)} ${base}` + steps.map(({ time, value }) => "H" + x(time) + "V" + y(value)).join("") + "H" + right;
  const panel = right + 35;
  const amountWidth = Math.max(24, ...marks.map(({ at }) => at.width));
  const serviceWidth = Math.max(42, ...marks.map(({ level }) => level?.width ?? 0));
  const amountX = panel + 15 + Math.max(...marks.map(({ name }) => name.width)) + amountWidth + 15;
  const history = line(localize("Recovery log"));
  const serviceHeading = line(localize("Service"), TYPE_SCALE.small);
  const width = evenCeil(Math.max(amountX + serviceWidth + 20, panel + history.width + 12 + serviceHeading.width + 3));
  const captionY = 205 + Math.max(22, ...metrics.map(({ height }) => height + 5));
  return {
    width, height: evenCeil(Math.max(259, captionY + note.height + 16, 57 + marks.length * 25)),
    left, right, base, chart, column, caption, note, event, metrics, targets, marks, panel, amountX, history, serviceHeading, captionY,
    incident: x(0), old: x(old), full: x(full), referenceY: y(100),
  };
}

export function RecoveryObjectivesBody({ layout }) {
  const { colors, grounds } = useTheme();
  const restoreArea = mixHex(colors.accent, colors.surface, 0.86);
  const restoreInk = [grounds[0].background, colors.surface, restoreArea]
    .reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent);
  const {
    width, height, left, right, base, chart, column, caption, note, event, metrics, targets, marks, panel, amountX, history,
    serviceHeading, captionY, incident, old, full, referenceY,
  } = layout;
  const incidentLabelX = Math.max(left + event.width / 2, Math.min(right - event.width / 2, incident));
  return <g>
    <TextLines x={left} y={4} textLines={caption} />
    <TextLines x={incidentLabelX} y={27} textLines={event} anchor="middle" />
    <Connector x1={left} x2={incident} y1={referenceY} y2={referenceY} color={colors.muted} lineWidth={1} dash="dotted" />
    <path d={chart + `V${base}H${incident}Z`} fill={restoreArea} />
    <path d={chart} stroke={restoreInk} strokeWidth={2.6} fill="none" />
    <Connector x1={incident} x2={incident} y1={44} y2={175} color={colors.strong} lineWidth={1} dash="dashed" />
    {marks.map(({ x, y, label, phase }, i) => phase === "checkpoint"
      ? <path key={i} d={`M${x} ${y - 4}l4 4-4 4-4-4Z`} fill={colors.strong} />
      : <circle key={i} cx={x} cy={y} r={3.8} fill={colors.surface} stroke={restoreInk} strokeWidth={1.6} />)}
    {[[old, incident, 140], [incident, full, 164]].map(([from, to, y], i) =>
      <path key={i} d={`M${from} ${y - 5}v5H${to}v-5`} fill="none" stroke={i ? restoreInk : colors.strong} strokeWidth={1.5} />)}
    {metrics.map((textLines, i) => {
      const x = left + i * column;
      return <g key={i}>
        <TextLines x={x} y={183} textLines={textLines} />
        <TextLines x={x} y={183 + textLines.height + 5} textLines={targets[i]} />
      </g>;
    })}
    <TextLines x={left} y={captionY} textLines={note} textColor={colors.muted} />
    <Connector x1={panel - 14} x2={panel - 14} y1={2} y2={height - 6} lineWidth={1} />
    <TextLines x={panel} y={4} textLines={history} />
    <TextLines x={width - 3} y={4} textLines={serviceHeading} anchor="end" textColor={colors.muted} />
    {marks.map(({ name, at, phase, level, label }, i) => {
      const y = 35 + i * 25;
      return <g key={phase + "-" + label}>
        {phase === "checkpoint"
          ? <path d={`M${panel + 5} ${y + 1}l4 4-4 4-4-4Z`} fill={colors.strong} />
          : <circle cx={panel + 5} cy={y + 5} r={3.5} stroke={restoreInk} fill={colors.surface} />}
        <TextLines x={panel + 16} y={y} textLines={name} />
        <TextLines x={amountX} y={y} textLines={at} anchor="end" />
        {level && <TextLines x={width - 3} y={y} textLines={level} anchor="end" />}
        <Connector x1={panel} x2={width - 1} y1={y + 18} y2={y + 18} lineWidth={1} />
      </g>;
    })}
  </g>;
}
