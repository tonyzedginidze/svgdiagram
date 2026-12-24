import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk, roundCoordinate, scopedId,
  seriesColors, styleText, sumAmountProducts, textOn, useTheme,
} from "svgdiagram-ai/kit";

const SEAT = { step: 10, aisle: 13, width: 7.2, centerHeight: 6, radius: 1.5, back: "M-4 -2v3q0 2 2 2h4q2 0 2-2v-3" };
const ROW_PITCH = 17;
const FIRST_ROW = 51;
const PAD = 8;

export function layoutTicketedAuditorium({ unit, classes, rows }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const format = amountFormatter(classes.map(({ price }) => price), undefined, localize.language);
  const classIndexes = new Map(classes.map(({ label }, i) => [label, i]));
  const seatCounts = classes.map(() => 0);
  const seatRows = rows.map(({ label, group, sideSeats, centerSeats }, index) => {
    const classIndex = classIndexes.get(group);
    seatCounts[classIndex] += 2 * sideSeats + centerSeats;
    const block = centerSeats * SEAT.step / 2;
    const edge = block + SEAT.aisle;
    const offsets = [
      ...Array.from({ length: sideSeats }, (_, i) => -edge - (sideSeats - i - 0.5) * SEAT.step),
      ...Array.from({ length: centerSeats }, (_, i) => (i - (centerSeats - 1) / 2) * SEAT.step),
      ...Array.from({ length: sideSeats }, (_, i) => edge + (i + 0.5) * SEAT.step),
    ];
    return {
      label, classIndex, offsets, y: FIRST_ROW + index * ROW_PITCH,
      name: line(`${label} · ${classIndex + 1}`, TYPE_SCALE.small),
    };
  });
  const half = Math.max(41, ...seatRows.flatMap(({ offsets }) => offsets.map((offset) => Math.abs(offset) + 6)));
  const rowGutter = Math.max(...seatRows.map(({ name }) => name.width)) + 9;
  const cx = Math.ceil(PAD + rowGutter + half);
  const note = line(localize("Seat positions are schematic"), TYPE_SCALE.small);
  const register = Math.max(cx + half + 25, PAD + note.width + 24);
  const stage = line(localize("Stage"));
  const stageHalf = Math.max(stage.width / 2 + 9, half * 0.48);
  const gross = line(localize("Gross sellout value"), TYPE_SCALE.small);
  const terms = classes.map(({ price }, i) => [price, seatCounts[i]]);
  const total = line(`${format(sumAmountProducts(terms))} ${unit}`, styleText(options).title);
  const count = seatCounts.reduce((sum, seats) => sum + seats, 0);
  const inventory = line(localize(count === 1 ? "{0} seat at face value" : "{0} seats at face value", [count]), TYPE_SCALE.small);
  const entries = classes.map(({ label, price }, i) => {
    const value = line(`${format(sumAmountProducts([terms[i]]))} ${unit}`);
    const count = seatCounts[i];
    return {
      name: line(`${i + 1} · ${label}`),
      detail: line(`${count} × ${format(price)} ${unit}`, TYPE_SCALE.small),
      value,
    };
  });
  const rowStart = gross.height + total.height + inventory.height + 19;
  const entryPitch = 58;
  const noteY = seatRows.at(-1).y + 18;
  const legendWidth = Math.max(155, ...[gross, total, inventory].map(({ width }) => width + 8),
    ...entries.map(({ name, detail, value }) => Math.max(name.width, detail.width + value.width + 16) + 13));
  const right = register + legendWidth;
  return {
    seatRows, entries, rowStart, entryPitch, half, cx, register, stage, stageHalf, gross, total, inventory, note, noteY, right,
    width: evenCeil(Math.max(right + PAD, PAD + note.width)),
    height: evenCeil(Math.max(rowStart + entries.length * entryPitch, noteY + note.height) + PAD),
  };
}

export function TicketedAuditoriumBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {
    seatRows, entries, rowStart, entryPitch, half, cx, register, stage, stageHalf, gross, total, inventory, note, noteY, right, height,
  } = layout;
  const background = theme.grounds[0].background;
  const palette = seriesColors(entries.length, { theme, palette: colors.palette });
  const seatInks = palette.map((color) => readableInk(color, colors.contrast, background, 4.5));
  const seatFills = palette.map((color) => readableInk(mixHex(color, background, 0.35), colors.contrast, background, 3.2));
  const prototype = scopedId("auditorium-seat", [SEAT.width, SEAT.centerHeight, SEAT.radius, SEAT.back]);
  return <g>
    <defs>
      <g id={prototype}>
        <rect x={-SEAT.width / 2} y={-3.8} width={SEAT.width} height={SEAT.centerHeight} rx={SEAT.radius} />
        <path d={SEAT.back} stroke="currentColor" strokeWidth={1.35} fill="none" />
      </g>
    </defs>
    <path d={`M${cx - stageHalf} 13q${stageHalf} -12 ${stageHalf * 2} 0v14q-${stageHalf} -7 -${stageHalf * 2} 0Z`} fill={colors.strong} />
    <TextLines x={cx} y={8} textLines={stage} anchor="middle" textColor={textOn(colors.strong)} />
    {seatRows.map(({ label, name, classIndex, offsets, y }) => <g key={label}>
      <TextLines x={PAD} y={y - name.height / 2} textLines={name} />
      {offsets.map((offset) => {
        const rise = 9 * (offset / half) ** 2;
        const tilt = -offset / half * 10;
        return <use key={offset} href={`#${prototype}`} color={seatInks[classIndex]} fill={seatFills[classIndex]}
          transform={`translate(${roundCoordinate(cx + offset)} ${roundCoordinate(y - rise)}) rotate(${roundCoordinate(tilt)})`} />;
      })}
    </g>)}
    <TextLines x={PAD} y={noteY} textLines={note} textColor={colors.muted} />
    <Connector x1={register - 12} x2={register - 12} y1={2} y2={height - 6} lineWidth={0.8} />
    <TextLines x={register} y={2} textLines={gross} />
    <TextLines x={register} y={gross.height + 3} textLines={total} />
    <TextLines x={register} y={gross.height + total.height + 5} textLines={inventory} textColor={colors.muted} />
    {entries.map(({ name, detail, value }, index) => {
      const y = rowStart + index * entryPitch;
      return <g key={index}>
        <Connector x1={register} x2={register} y1={y} y2={y + 37} color={seatInks[index]} lineWidth={3} />
        <TextLines x={register + 10} y={y} textLines={name} />
        <TextLines x={register + 10} y={y + 19} textLines={detail} />
        <TextLines x={right} y={y + 19} textLines={value} anchor="end" />
        <Connector x1={register} x2={right} y1={y + 44} y2={y + 44} lineWidth={0.7} />
      </g>;
    })}
  </g>;
}
