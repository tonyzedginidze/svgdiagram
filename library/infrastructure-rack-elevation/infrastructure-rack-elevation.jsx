import React from "react";
import {
  englishLabels,
  Badge, Connector, STATUS_TONES, TextLines, TYPE_SCALE, amountFormatter, badgeDimensions, evenCeil,
  measureBadgeLabel, measureLines, mixHex, readableInk, seriesColors, styleText, sumAmounts, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

const RACK_WIDTH = 161;
const RACK_TOP = 18;
const BORDER = 6;
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const ROW_HEIGHT = BADGE_SIZE + 5;
const LEGEND_GAP = 14;
const FACES = {
  server: { count: 5, slotWidth: 11 },
  storage: { count: 8, slotWidth: 8 },
  switch: { count: 16, slotWidth: 4 },
};

export function layoutRackElevation({ capacity, powerBudget, devices }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const format = amountFormatter([powerBudget, ...devices.map(({ watts }) => watts)], undefined, localize.language);
  const formatWatts = (value) => `${format(value)} W`;
  const rows = [...devices].sort((a, b) => b.start - a.start).map((device, index) => {
    const end = device.start + device.quantity - 1;
    const id = String.fromCharCode(65 + index);
    return {
      ...device, end,
      badge: measureBadgeLabel(id, { size: "xs", measureText }),
      name: line(device.label),
      span: line(`U${device.start}${device.quantity > 1 ? `–${end}` : ""}`, TYPE_SCALE.small),
      load: line(formatWatts(device.watts), TYPE_SCALE.small),
    };
  });
  const slots = Array.from({ length: capacity }, (_, i) => rows.some(({ start, end }) => i + 1 >= start && i + 1 <= end));
  let contiguous = 0, longest = 0;
  for (const occupied of slots) {
    contiguous = occupied ? 0 : contiguous + 1;
    longest = Math.max(longest, contiguous);
  }
  const loads = rows.map(({ watts }) => watts);
  const loadWatts = sumAmounts([0, ...loads]);
  const headroomWatts = sumAmounts([powerBudget, ...loads.map((watts) => -watts)]);
  const maxWatts = Math.max(loadWatts, powerBudget);
  const overBudget = headroomWatts < 0;
  const space = line(localize("{0} U available", [slots.filter((used) => !used).length]), styleText(options).title);
  const largest = line(localize("{0} U contiguous", [longest]));
  const headroom = line(overBudget ? localize("{0} over budget", [formatWatts(-headroomWatts)]) : localize("{0} headroom", [formatWatts(headroomWatts)]));
  const power = line(localize("{0} planned · {1} budget", [formatWatts(loadWatts), formatWatts(powerBudget)]), TYPE_SCALE.small);
  const empty = line(localize("No installed devices"), TYPE_SCALE.small);
  const upperSlot = line(`U${capacity}`, TYPE_SCALE.small);
  const lowerSlot = line("U1", TYPE_SCALE.small);
  const rackX = evenCeil(Math.max(upperSlot.width, lowerSlot.width) + 12);
  const unit = Math.max(8, Math.min(14, 230 / capacity));
  const rackHeight = capacity * unit;
  const legendX = rackX + RACK_WIDTH + 23;
  const nameX = legendX + BADGE_SIZE + 9;
  const spanX = nameX + Math.max(0, ...rows.map(({ name }) => name.width)) + LEGEND_GAP;
  const loadX = spanX + Math.max(0, ...rows.map(({ span }) => span.width)) + LEGEND_GAP;
  const legendWidth = evenCeil(Math.max(
    220, space.width, largest.width, headroom.width, power.width, rows.length ? 0 : empty.width,
    loadX - legendX + Math.max(0, ...rows.map(({ load }) => load.width)),
  ));
  const noteX = rackX - BORDER;
  const note = wrapLines(localize("Equipment faces are schematic · the power tick marks the budget"), {
    measureText, style: TYPE_SCALE.small, maxWidth: legendX + legendWidth - noteX,
  });
  const listY = 10 + space.height + largest.height + 12;
  const powerY = listY + Math.max(1, rows.length) * ROW_HEIGHT + 12;
  const noteY = Math.max(RACK_TOP + rackHeight + BORDER + 10, powerY + headroom.height + power.height + 32);
  return {
    rows, slots, unit, rackX, rackHeight, upperSlot, lowerSlot, legendX, nameX, spanX, loadX, legendWidth, listY,
    space, largest, headroom, power, powerY, overBudget,
    loadFraction: valuePosition(loadWatts, 0, maxWatts),
    budgetFraction: valuePosition(powerBudget, 0, maxWatts),
    note, noteX, noteY, empty,
    width: evenCeil(legendX + legendWidth + 4),
    height: evenCeil(noteY + note.height + 2),
  };
}

export function RackElevationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    rows, slots, unit, rackX, rackHeight, upperSlot, lowerSlot, legendX, nameX, spanX, loadX, legendWidth, listY,
    space, largest, headroom, power, powerY, overBudget, loadFraction, budgetFraction, note, noteX, noteY, empty,
  } = layout;
  const inks = seriesColors(rows.length, { palette: colors.palette, theme });
  const rackBottom = RACK_TOP + rackHeight;
  const legendRight = legendX + legendWidth;
  const barY = powerY + headroom.height + 13;
  const budgetX = legendX + budgetFraction * legendWidth;
  const powerColor = overBudget ? STATUS_TONES.negative : colors.accent;
  const headroomColor = overBudget ? readableInk(powerColor, colors.contrast, theme.grounds[0].background) : colors.strong;
  return <g>
    <rect x={rackX - BORDER} y={RACK_TOP - BORDER} width={RACK_WIDTH + 2 * BORDER} height={rackHeight + 2 * BORDER} fill={colors.strong} />
    <rect x={rackX} y={RACK_TOP} width={RACK_WIDTH} height={rackHeight} fill={colors.soft} />
    {slots.map((occupied, i) => {
      const center = rackBottom - (i + 0.5) * unit;
      return <g key={i}>
        <circle cx={rackX - 3} cy={center} r={1.1} fill={colors.surface} />
        <circle cx={rackX + RACK_WIDTH + 3} cy={center} r={1.1} fill={colors.surface} />
        {!occupied && i > 0 && <Connector x1={rackX} x2={rackX + RACK_WIDTH} y1={center + unit / 2} y2={center + unit / 2} lineWidth={0.8} dash="dotted" />}
      </g>;
    })}
    {rows.map(({ end, quantity, kind, label, badge }, index) => {
      const y = rackBottom - end * unit;
      const height = quantity * unit;
      const ink = inks[index];
      const { count, slotWidth } = FACES[kind];
      const markHeight = Math.min(9, height * 0.55);
      const badgeX = rackX + RACK_WIDTH - BADGE_SIZE - 5;
      return <g key={label}>
        <rect x={rackX + 0.5} y={y + 0.5} width={RACK_WIDTH - 1} height={height - 1} fill={mixHex(ink, colors.surface, 0.70)} stroke={colors.edge} strokeWidth={0.65} />
        {Array.from({ length: count }, (_, i) => {
          const portX = rackX + 13 + i * (RACK_WIDTH - 55) / count;
          return <g key={i}>
            <rect x={portX} y={y + (height - markHeight) / 2} width={slotWidth} height={markHeight} rx={1} fill={mixHex(ink, colors.strong, 0.28)} />
            {kind !== "switch" && <Connector x1={portX + 2} x2={portX + slotWidth - 2} y1={y + height / 2} y2={y + height / 2} color={colors.surface} lineWidth={0.7} />}
          </g>;
        })}
        {height >= BADGE_SIZE + 2
          ? <Badge label={badge} x={badgeX} y={y + (height - BADGE_SIZE) / 2} size="xs" radius="full" variant="solid" color={ink} />
          : <rect x={badgeX + 5} y={y + 1} width={10} height={height - 2} fill={ink} />}
      </g>;
    })}
    <TextLines x={rackX - 9} y={RACK_TOP} textLines={upperSlot} anchor="end" />
    <TextLines x={rackX - 9} y={rackBottom - lowerSlot.height} textLines={lowerSlot} anchor="end" />
    <TextLines x={legendX} y={6} textLines={space} />
    <TextLines x={legendX} y={10 + space.height} textLines={largest} textColor={colors.muted} />
    {rows.length === 0 && <TextLines x={legendX} y={listY} textLines={empty} textColor={colors.muted} />}
    {rows.map(({ label, badge, name, span, load }, index) => {
      const y = listY + index * ROW_HEIGHT;
      const center = y + ROW_HEIGHT / 2;
      return <g key={label}>
        <Badge label={badge} x={legendX} y={center - BADGE_SIZE / 2} size="xs" radius="full" variant="solid" color={inks[index]} />
        <TextLines x={nameX} y={center - name.height / 2} textLines={name} />
        <TextLines x={spanX} y={center - span.height / 2} textLines={span} textColor={colors.muted} />
        <TextLines x={loadX} y={center - load.height / 2} textLines={load} textColor={colors.muted} />
      </g>;
    })}
    <Connector x1={legendX} x2={legendRight} y1={powerY - 6} y2={powerY - 6} lineWidth={0.8} />
    <TextLines x={legendX} y={powerY} textLines={headroom} textColor={headroomColor} />
    <rect x={legendX} y={barY} width={legendWidth} height={4} fill={colors.edge} />
    <rect x={legendX} y={barY} width={loadFraction * legendWidth} height={4} fill={powerColor} />
    <Connector x1={budgetX} x2={budgetX} y1={barY - 3} y2={barY + 7} color={colors.strong} lineWidth={1} />
    <TextLines x={legendX} y={barY + 9} textLines={power} textColor={colors.muted} />
    <TextLines x={noteX} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}
