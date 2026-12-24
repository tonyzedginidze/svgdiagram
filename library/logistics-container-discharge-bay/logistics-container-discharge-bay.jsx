import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, evenCeil, measureLines, mixHex, readableInk, seriesColors, styleText, textOn, useTheme,
} from "svgdiagram-ai/kit";

const LEFT = 24;
const CELL_HEIGHT = 22;
const PORT_PITCH = 30;

export function layoutContainerDischargeBay({ stacks, tiersHigh, ports, containers }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const portOrder = new Map(ports.map(({ label }, index) => [label, index]));
  const boxes = containers.map((container) => {
    const port = portOrder.get(container.to);
    const obstructs = containers.some((below) =>
      below.stack === container.stack && below.tier < container.tier && portOrder.get(below.to) < port);
    return { ...container, port, obstructs };
  });
  const portRows = ports.map(({ label }, index) => {
    const cargo = boxes.filter(({ port }) => port === index);
    return {
      name: line(label), rank: line(index + 1),
      count: line(cargo.length, TYPE_SCALE.small),
      obstructing: line(cargo.filter(({ obstructs }) => obstructs).length, TYPE_SCALE.small),
    };
  });
  const cell = Math.max(24, Math.min(42, 250 / stacks));
  const gridWidth = stacks * cell;
  const hull = Math.max(126, gridWidth);
  const key = line(localize("Later port over earlier cargo"), TYPE_SCALE.small);
  const empty = boxes.length ? null : line(localize("No allocated cargo"), TYPE_SCALE.small);
  const register = Math.ceil(LEFT + Math.max(hull + 40, key.width + 34, (empty?.width ?? 0) + 30));
  const nameX = register + 24;
  const totalLabel = line(localize("Boxes"), TYPE_SCALE.small);
  const obstructionLabel = line(localize("Obstructing"), TYPE_SCALE.small);
  const loadedX = nameX + Math.max(...portRows.map(({ name }) => name.width)) + 19;
  const obstructingX = loadedX + Math.max(totalLabel.width, ...portRows.map(({ count }) => count.width)) + 14;
  const base = tiersHigh * CELL_HEIGHT + 39;
  const conflictCount = boxes.filter(({ obstructs }) => obstructs).length;
  const conflict = line(localize(conflictCount === 1 ? "{0} obstructing box" : "{0} obstructing boxes", [conflictCount]));
  const order = line(localize("Discharge order"), styleText(options).title);
  const headerY = 13 + order.height;
  const portY = headerY + 23;
  const summaryY = portY + portRows.length * PORT_PITCH + 4;
  const right = register + Math.max(
    order.width, conflict.width, obstructingX - register + Math.max(obstructionLabel.width, ...portRows.map(({ obstructing }) => obstructing.width)),
  );
  return {
    boxes, portRows, tiersHigh, cell, hull, gridX: LEFT + (hull - gridWidth) / 2, base, register, nameX, loadedX, obstructingX,
    totalLabel, obstructionLabel, key, empty, order, headerY, portY, summaryY, right, conflict,
    stackLabels: Array.from({ length: stacks }, (_, i) => line(i + 1, TYPE_SCALE.small)),
    width: evenCeil(right + 6),
    height: evenCeil(Math.max(base + 40 + key.height, summaryY + conflict.height) + 8),
  };
}

export function ContainerDischargeBayBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {
    boxes, portRows, tiersHigh, cell, hull, gridX, base, register, nameX, loadedX, obstructingX, totalLabel, obstructionLabel,
    stackLabels, key, empty, order, headerY, portY, summaryY, right, conflict, height,
  } = layout;
  const inks = seriesColors(portRows.length, { palette: colors.palette, theme });
  const fills = inks.map((ink) => mixHex(ink, colors.surface, 0.51));
  const ground = theme.grounds[0].background;
  const outlines = inks.map((ink, index) => readableInk(readableInk(ink, colors.contrast, ground, 3), colors.contrast, fills[index], 3));
  return <g>
    <path d={`M${LEFT - 13} ${base - 29}l12 35q${hull * 0.12} 18 ${hull * 0.28} 18h${hull * 0.43}q${hull * 0.17} 0 ${hull * 0.29} -18l12 -35-5 1-12 29H${LEFT + 3}l-12 -29Z`} fill={colors.strong} />
    {stackLabels.map((label, index) => {
      const x = gridX + index * cell;
      return <g key={index}>
        <Connector x1={x} x2={x} y1={base + 1} y2={base - tiersHigh * CELL_HEIGHT} dash="dotted" lineWidth={0.7} />
        <TextLines x={x + cell / 2} y={9} textLines={label} anchor="middle" />
      </g>;
    })}
    {boxes.map(({ id, stack, tier, port, obstructs }) => {
      const x = gridX + (stack - 1) * cell;
      const y = base - tier * CELL_HEIGHT;
      const fill = fills[port], ink = inks[port], rank = portRows[port].rank;
      return <g key={id}>
        <rect x={x + 1} y={y + 1} width={cell - 2} height={20} rx={1} fill={fill} stroke={outlines[port]} strokeWidth={1} />
        {Array.from({ length: Math.floor(cell / 5) - 1 }, (_, i) =>
          <path key={i} d={`M${x + 5 + i * 5} ${y + 3}v16`} stroke={ink} opacity={0.38} strokeWidth={0.7} />)}
        <TextLines x={x + cell / 2} y={y + 11 - rank.height / 2} textLines={rank} anchor="middle" textColor={textOn(fill)} />
        {obstructs && <path d={`M${x + 2} ${y + 2}h9l-9 9Z`} fill={colors.strong} />}
      </g>;
    })}
    {empty && <TextLines x={LEFT + hull / 2} y={base - 20} textLines={empty} anchor="middle" />}
    <path d={`M${LEFT} ${base + 44}h8l-8 8Z`} fill={colors.strong} />
    <TextLines x={LEFT + 16} y={base + 40} textLines={key} />
    <Connector x1={register - 11} x2={register - 11} y1={3} y2={height - 5} lineWidth={0.75} />
    <TextLines x={register} y={9} textLines={order} />
    <TextLines x={loadedX} y={headerY} textLines={totalLabel} />
    <TextLines x={obstructingX} y={headerY} textLines={obstructionLabel} />
    {portRows.map(({ rank, name, count, obstructing }, i) => {
      const y = portY + i * PORT_PITCH;
      return <g key={i}>
        <circle cx={register + 8} cy={y + 7} r={8} fill={fills[i]} />
        <TextLines x={register + 8} y={y + 7 - rank.height / 2} textLines={rank} anchor="middle" textColor={textOn(fills[i])} />
        <TextLines x={nameX} y={y} textLines={name} />
        <TextLines x={loadedX} y={y} textLines={count} />
        <TextLines x={obstructingX} y={y} textLines={obstructing} />
      </g>;
    })}
    <Connector x1={register} x2={right} y1={summaryY - 5} y2={summaryY - 5} lineWidth={0.75} />
    <TextLines x={register} y={summaryY} textLines={conflict} />
  </g>;
}
