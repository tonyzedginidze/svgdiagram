import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  TextLines,
  TYPE_SCALE,
  wrapLines,
  amountFormatter,
  sumAmounts,
  valuePosition,
  roundCoordinate,
  sectorPath,
  arcPath,
  rampColors,
  useTheme,
} from "svgdiagram-ai/kit";

// The trunk: the radius drawn for the last total, and the quarter cut away, in degrees clockwise from 12 o'clock.
const TRUNK = Object.freeze({ radius: 230, cutStart: 90, cutEnd: 180 });
// The one-hue ramp from the first ring to the last, as the surface share mixed into the accent.
const RAMP = Object.freeze({ faintest: 0.84, deepest: 0.2 });
// The surface-colored seam along every ring boundary.
const SEAM = Object.freeze({ width: 1 });
// The stepped ledger in the cut: the drop under the cut edge, the pitch of its rows, the space between a guide and its
// row, and between a row's parts.
const LEDGER = Object.freeze({ top: 14, pitch: 26, guideGap: 8, partGap: 8, maxWidth: 260 });
// The key beside the trunk: its widest line and the space under each entry.
const KEY = Object.freeze({ maxWidth: 200, gap: 4 });
// The panel's padding around everything drawn.
const PANEL = Object.freeze({ padding: 24 });

export function layoutGrowthRings({ valueLabel, changeLabel, periods, prefix, suffix }, measureText, localize = englishLabels) {
  const totals = periods.map((period) => period.value);
  const added = totals.map((total, index) => (index ? sumAmounts([total, -totals[index - 1]]) : undefined));
  const format = amountFormatter([...totals, ...added.slice(1)], { prefix, suffix }, localize.language);
  const line = (text, style) => wrapLines(text, { style, maxWidth: LEDGER.maxWidth, measureText });
  const cx = PANEL.padding + TRUNK.radius;
  const cy = PANEL.padding + TRUNK.radius;
  const largest = totals.at(-1);
  const radii = totals.map((total) => roundCoordinate(TRUNK.radius * valuePosition(total, 0, largest)));

  const rows = periods.map((period, index) => {
    const label = line(period.label, TYPE_SCALE.smallStrong);
    const total = line(format(totals[index]), TYPE_SCALE.small);
    const change = index ? line(`+${format(added[index])}`, TYPE_SCALE.small) : undefined;
    const guideX = roundCoordinate(cx + radii[index]);
    const top = cy + LEDGER.top + (periods.length - 1 - index) * LEDGER.pitch;
    const labelX = guideX + LEDGER.guideGap;
    const totalX = labelX + label.width + LEDGER.partGap;
    const changeX = totalX + total.width + LEDGER.partGap;
    return {
      label, total, change, guideX, top, labelX, totalX, changeX,
      bottom: top + label.height,
      right: change ? changeX + change.width : totalX + total.width,
    };
  });

  const keyX = cx + TRUNK.radius + LEDGER.guideGap;
  const keyLine = (text, style) => wrapLines(text, { style, maxWidth: KEY.maxWidth, measureText });
  let keyTop = PANEL.padding;
  const key = [
    { block: keyLine(localize("Radius = {0}", [valueLabel]), TYPE_SCALE.smallStrong), role: "strong" },
    { block: keyLine(localize("Ring thickness = {0}", [changeLabel]), TYPE_SCALE.small), role: "body" },
    { block: keyLine(localize("Areas are not to scale"), TYPE_SCALE.small), role: "muted" },
  ].map((entry) => {
    const top = keyTop;
    keyTop += entry.block.height + KEY.gap;
    return { ...entry, top };
  });

  const right = Math.max(cx + TRUNK.radius, ...rows.map((row) => row.right), ...key.map((entry) => keyX + entry.block.width));
  const bottom = Math.max(cy + TRUNK.radius, ...rows.map((row) => row.bottom));
  return {
    width: Math.ceil(right + PANEL.padding),
    height: Math.ceil(bottom + PANEL.padding),
    cx, cy, radii, rows, key, keyX,
  };
}

export function GrowthRingsBody({ layout: l, options }) {
  const theme = useTheme();
  const paints = rampColors(options.accent ?? theme.colors.accent, l.radii.length, { ...RAMP, theme });
  const start = TRUNK.cutEnd;
  const end = TRUNK.cutStart + 360;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      {l.radii.map((outer, index) => {
        const inner = index ? l.radii[index - 1] : 0;
        return outer > inner ? <path key={index} d={sectorPath({ cx: l.cx, cy: l.cy, inner, outer, start, end })} fill={paints[index]} /> : null;
      })}
      {l.radii.slice(0, -1).map((radius, index) => (radius > 0 ? (
        <path key={index} d={arcPath({ cx: l.cx, cy: l.cy, radius, start, end })} fill="none" stroke={theme.colors.surface} strokeWidth={SEAM.width} />
      ) : null))}
      <Connector x1={l.cx} y1={l.cy} x2={l.cx + TRUNK.radius} y2={l.cy} lineWidth={1} />
      {l.rows.map((row, index) => (
        <g key={index}>
          <Connector x1={row.guideX} y1={l.cy} x2={row.guideX} y2={row.bottom} lineWidth={1} />
          <TextLines textLines={row.label} x={row.labelX} y={row.top} textColor={theme.colors.strong} />
          <TextLines textLines={row.total} x={row.totalX} y={row.top} textColor={theme.colors.body} />
          {row.change ? <TextLines textLines={row.change} x={row.changeX} y={row.top} textColor={theme.colors.muted} /> : null}
        </g>
      ))}
      {l.key.map((entry, index) => (
        <TextLines key={index} textLines={entry.block} x={l.keyX} y={entry.top} textColor={theme.colors[entry.role]} />
      ))}
    </g>
  );
}
