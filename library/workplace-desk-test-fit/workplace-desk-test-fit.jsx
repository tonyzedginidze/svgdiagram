import React from "react";
import {
  englishLabels,
  Badge, Connector, TextLines, TYPE_SCALE, amountFormatter, badgeDimensions, boxesOverlap, evenCeil,
  measureBadgeLabel, measureLines, roundCoordinate, scopedId, seriesColors, styleText, useTheme,
} from "svgdiagram-ai/kit";

export const DESK_BANK = { bayWidth: 1.4, depth: 2.4 };
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const BADGE_GAP = 4;
const PLAN_TOP = 27;
const PAD = 8;
const ROW_PITCH = 36;

function findBankLabel(bank, room, occupied) {
  const cx = (bank.left + bank.right) / 2;
  const cy = (bank.top + bank.bottom) / 2;
  const half = BADGE_SIZE / 2;
  const candidates = [
    [cx - half, bank.top - BADGE_GAP - BADGE_SIZE, [cx, bank.top], [cx, bank.top - BADGE_GAP]],
    [cx - half, bank.bottom + BADGE_GAP, [cx, bank.bottom], [cx, bank.bottom + BADGE_GAP]],
    [bank.right + BADGE_GAP, cy - half, [bank.right, cy], [bank.right + BADGE_GAP, cy]],
    [bank.left - BADGE_GAP - BADGE_SIZE, cy - half, [bank.left, cy], [bank.left - BADGE_GAP, cy]],
  ];
  for (const [left, top, start, end] of candidates) {
    const right = left + BADGE_SIZE, bottom = top + BADGE_SIZE;
    const paint = { left, top, right, bottom };
    const corridor = {
      left: Math.min(left, start[0]), top: Math.min(top, start[1]),
      right: Math.max(right, start[0]), bottom: Math.max(bottom, start[1]),
    };
    if (left < room.left + PAD / 2 || right > room.right - PAD / 2 || top < room.top + PAD / 2 || bottom > room.bottom - PAD / 2) continue;
    if (occupied.some((box) => box !== bank && boxesOverlap(corridor, box, 1))) continue;
    occupied.push(corridor);
    return { ...paint, start, end };
  }
  return null;
}

export function layoutWorkplaceDeskFit({ width, height, groups }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const format = amountFormatter([width, height, ...groups.flatMap(({ x, y }) => [x, y])], undefined, localize.language);
  const wide = line(`${format(width)} m`, TYPE_SCALE.small);
  const deep = line(localize("{0} m deep", [format(height)]), TYPE_SCALE.small);
  const scale = Math.min(310 / width, 220 / height);
  const roomWidth = width * scale, roomHeight = height * scale;
  const planX = evenCeil(Math.max(PAD, PAD + (wide.width + 8 - roomWidth) / 2));
  const planRight = planX + roomWidth, planBottom = PLAN_TOP + roomHeight;
  const room = { left: planX, right: planRight, top: PLAN_TOP, bottom: planBottom };
  const bayWidth = DESK_BANK.bayWidth * scale, depth = DESK_BANK.depth * scale;
  const banks = groups.map(({ label, x, y, bays, assignedSeats, orientation }, index) => {
    const left = roundCoordinate(planX + x * scale), top = roundCoordinate(PLAN_TOP + y * scale);
    const span = bays * bayWidth;
    const vertical = orientation === "vertical";
    return {
      left, top, right: left + (vertical ? depth : span), bottom: top + (vertical ? span : depth),
      vertical, bays, assignedSeats,
      badge: measureBadgeLabel(String.fromCharCode(65 + index), { size: "xs", measureText }),
      name: line(label),
      count: line(localize("{0} / {1} assigned", [assignedSeats, bays * 2]), TYPE_SCALE.small),
      coordinate: line(localize("{0} m right · {1} m down · {2}", [format(x), format(y), localize(orientation)]), TYPE_SCALE.small),
    };
  });
  const occupied = [...banks];
  const rows = banks.map((bank) => ({ ...bank, pinned: findBankLabel(bank, room, occupied) }));
  const used = groups.reduce((sum, { assignedSeats }) => sum + assignedSeats, 0);
  const capacity = groups.reduce((sum, { bays }) => sum + 2 * bays, 0);
  const spare = line(localize(capacity - used === 1 ? "{0} spare desk" : "{0} spare desks", [capacity - used]), styleText(options).title);
  const assigned = line(localize("{0} assigned / {1} desks", [used, capacity]), TYPE_SCALE.small);
  const foot = line(localize("Filled chairs show assigned capacity"), TYPE_SCALE.small);
  const empty = rows.length ? null : line(localize("No desk banks"), TYPE_SCALE.small);
  const ledgerX = Math.ceil(Math.max(planRight + 25, planX + deep.width + 24, planX + foot.width + 24));
  const nameX = ledgerX + BADGE_SIZE + 8;
  const countX = nameX + Math.max(0, ...rows.map(({ name }) => name.width)) + 13;
  const right = Math.max(ledgerX + 160, ledgerX + spare.width, ledgerX + assigned.width,
    ...(empty ? [ledgerX + empty.width] : []),
    ...rows.flatMap(({ count, coordinate }) => [countX + count.width, nameX + coordinate.width]));
  const rowY = spare.height + assigned.height + 18;
  const footY = planBottom + 10 + deep.height + 2;
  return {
    rows, room, bayWidth, depth, wide, deep, spare, assigned, rowY, foot, footY, empty, ledgerX, nameX, countX, right,
    width: evenCeil(right + PAD), height: evenCeil(Math.max(footY + foot.height, rowY + Math.max(rows.length, 1) * ROW_PITCH) + PAD),
  };
}

export function WorkplaceDeskFitBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {
    rows, room, bayWidth, depth, wide, deep, spare, assigned, rowY, foot, footY, empty, ledgerX, nameX, countX, right,
  } = layout;
  const inks = seriesColors(rows.length, { theme, palette: colors.palette });
  const lineWidth = Math.min(0.8, bayWidth * 0.09, depth * 0.04);
  const deskId = scopedId("workplace-desk", [bayWidth, depth, lineWidth, colors.surface, colors.edge, colors.muted]);
  const desk = (occupied) => <g id={`${deskId}-${occupied ? "assigned" : "spare"}`}>
    <rect x={bayWidth * 0.06} y={depth * 0.2} width={bayWidth * 0.88} height={depth * 0.3}
      rx={Math.min(1, bayWidth * 0.05)} fill={occupied ? "currentColor" : colors.surface}
      fillOpacity={occupied ? 0.27 : 1} stroke={colors.edge} strokeWidth={lineWidth} />
    <rect x={bayWidth * 0.31} y={depth * 0.035} width={bayWidth * 0.38} height={depth * 0.13}
      rx={Math.min(2, bayWidth * 0.08)} fill={occupied ? "currentColor" : colors.surface}
      stroke={occupied ? "currentColor" : colors.muted} strokeWidth={lineWidth} />
    <path d={`M${bayWidth * 0.36} ${depth * 0.42}h${bayWidth * 0.28}`}
      stroke={colors.muted} strokeWidth={lineWidth} />
  </g>;
  const mid = (room.left + room.right) / 2;
  return <g>
    {rows.length > 0 && <defs>{desk(true)}{desk(false)}</defs>}
    <path d={`M${room.left} 15v-4h${room.right - room.left}v4`} stroke={colors.edge} fill="none" />
    <rect x={mid - wide.width / 2 - 4} y={3} width={wide.width + 8} height={15} fill={colors.surface} />
    <TextLines x={mid} y={3} textLines={wide} anchor="middle" />
    <rect x={room.left} y={room.top} width={room.right - room.left} height={room.bottom - room.top}
      fill={colors.soft} stroke={colors.strong} strokeWidth={2.6} />
    {rows.map(({ left, top, vertical, bays, assignedSeats }, index) => <g key={index}
      transform={`translate(${left + (vertical ? depth : 0)} ${top}) rotate(${vertical ? 90 : 0})`}>
      {Array.from({ length: 2 * bays }, (_, seat) => {
        const x = Math.floor(seat / 2) * bayWidth;
        const rotation = seat % 2 ? ` rotate(180 ${bayWidth / 2} ${depth / 2})` : "";
        return <use key={seat} color={inks[index]} href={`#${deskId}-${seat < assignedSeats ? "assigned" : "spare"}`}
          transform={`translate(${roundCoordinate(x)} 0)${rotation}`} />;
      })}
    </g>)}
    {rows.map(({ pinned, badge }, index) => pinned && <g key={index}>
      <Connector x1={pinned.start[0]} y1={pinned.start[1]} x2={pinned.end[0]} y2={pinned.end[1]} lineWidth={0.8} color={inks[index]} />
      <Badge label={badge} x={pinned.left} y={pinned.top} size="xs" radius="full" variant="solid" color={inks[index]} />
    </g>)}
    <TextLines x={room.left} y={room.bottom + 10} textLines={deep} />
    <TextLines x={room.left} y={footY} textLines={foot} textColor={colors.muted} />
    <TextLines x={ledgerX} y={6} textLines={spare} />
    <TextLines x={ledgerX} y={spare.height + 8} textLines={assigned} />
    {empty && <TextLines x={ledgerX} y={rowY} textLines={empty} />}
    {rows.map(({ badge, name, count, coordinate }, index) => {
      const y = rowY + index * ROW_PITCH;
      return <g key={index}>
        <Badge label={badge} x={ledgerX} y={y} size="xs" radius="full" variant="solid" color={inks[index]} />
        <TextLines x={nameX} y={y} textLines={name} />
        <TextLines x={countX} y={y} textLines={count} />
        <TextLines x={nameX} y={y + name.height + 1} textLines={coordinate} textColor={colors.muted} />
        <Connector x1={ledgerX} x2={right} y1={y + ROW_PITCH - 1} y2={y + ROW_PITCH - 1} lineWidth={0.7} />
      </g>;
    })}
  </g>;
}
