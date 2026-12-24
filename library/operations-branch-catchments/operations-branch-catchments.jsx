import React from "react";
import {
  englishLabels,
  Badge, Connector, Marker, TextLines, TYPE_SCALE, amountFormatter, badgeDimensions, evenCeil, markerExtent, measureBadgeLabel,
  measureLines, mixHex, placePointLabels, roundCoordinate, seriesColors, styleText, useTheme, valuePosition, voronoiCells,
} from "svgdiagram-ai/kit";
import { assignBranchIndexes } from "./branch-assignments.js";

const VIEW = { left: 13, top: 11, size: 239, ledger: 278 };
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const REACH = BADGE_SIZE / 2;
const OVERLAP_REACH = markerExtent("sm", "double");

export function layoutBranchCatchments({ width: extent, nodes, locations }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const axis = { start: 0, end: extent };
  const { cells } = voronoiCells({ nodes: nodes.map(({ id, x, y }) => ({ id, x, y })), xAxis: axis, yAxis: axis });
  const x = (value) => roundCoordinate(VIEW.left + VIEW.size * valuePosition(value, 0, extent));
  const y = (value) => roundCoordinate(VIEW.top + VIEW.size * (1 - valuePosition(value, 0, extent)));
  const totals = nodes.map(() => 0);
  const indexes = assignBranchIndexes(nodes, locations);
  const scale = amountFormatter([extent, ...locations.map(({ count }) => count)], undefined, localize.language);
  const byPosition = new Map();
  locations.forEach(({ label, x: px, y: py, count }, index) => {
    totals[indexes[index]] += count;
    const point = { x: x(px), y: y(py) };
    const key = point.x + "," + point.y;
    const tooltip = localize("{0} · {1} weekly stops", [label, scale(count)]);
    const existing = byPosition.get(key);
    if (existing) existing.tooltips.push(tooltip);
    else byPosition.set(key, { ...point, key, tooltips: [tooltip] });
  });
  const points = [...byPosition.values()].map((point) => ({ ...point, reach: point.tooltips.length > 1 ? OVERLAP_REACH : 3.8 }));
  const barsMax = Math.max(...totals);
  const canvasBottom = VIEW.top + VIEW.size;
  const names = line(localize("Weekly workload"), styleText(options).title);
  const rows = nodes.map(({ id, label }, index) => ({
    id, name: line(label), volume: line(localize("{0} stops", [scale(totals[index])])), count: totals[index],
    fraction: valuePosition(totals[index], 0, barsMax),
    badge: measureBadgeLabel(String.fromCharCode(65 + index), { size: "xs", measureText }),
    y: 18 + names.height + index * 38,
  }));
  const sites = nodes.map(({ id, x: px, y: py }, index) => ({ id, index, x: x(px), y: y(py), badge: rows[index].badge }));
  const markers = sites.map((site, index) => {
    const dense = sites.some((other, i) => i !== index && Math.hypot(other.x - site.x, other.y - site.y) < BADGE_SIZE + 4)
      || points.some((point) => Math.hypot(point.x - site.x, point.y - site.y) < REACH + point.reach + 1.2);
    return { ...site, key: site.id, dense, reach: dense ? 2.4 : REACH + 1,
      ...(dense && { text: { width: BADGE_SIZE, height: BADGE_SIZE } }) };
  });
  const offsets = placePointLabels([...markers, ...points], {
    bounds: { x: 2, y: 2, width: VIEW.ledger - 14, height: canvasBottom + 10 },
    gap: 4, leader: 19, round: true, acceptLayout: () => true,
  });
  const offsetById = new Map(offsets.map(({ id, x, y, label, reach }) => {
    const center = [label.x + REACH, label.y + REACH];
    const length = Math.hypot(center[0] - x, center[1] - y);
    const dx = (center[0] - x) / length, dy = (center[1] - y) / length;
    return [id, { label, leader: { first: [x + dx * reach, y + dy * reach], last: [center[0] - dx * REACH, center[1] - dy * REACH] } }];
  }));
  const plotted = markers.map((site) => ({ ...site, offset: offsetById.get(site.id) }));
  const stopKey = line(localize("Service location"), TYPE_SCALE.small);
  const overlapKey = points.some(({ tooltips }) => tooltips.length > 1) && line(localize("Locations sharing one marker"), TYPE_SCALE.small);
  const distance = line(localize("{0} km", [scale(extent / 4)]), TYPE_SCALE.small);
  const stops = totals.reduce((sum, count) => sum + count, 0);
  const summary = line(localize(locations.length === 1 ? "{0} stops across {1} location" : "{0} stops across {1} locations", [scale(stops), locations.length]), TYPE_SCALE.small);
  const nameX = VIEW.ledger + BADGE_SIZE + 9;
  const valueX = Math.max(
    nameX + Math.max(...rows.map(({ name }) => name.width)) + Math.max(...rows.map(({ volume }) => volume.width)) + 18,
    VIEW.ledger + names.width, VIEW.ledger + summary.width,
  );
  const balance = rows.at(-1).y + 44;
  const scaleTextX = Math.max(VIEW.left + VIEW.size / 8, distance.width / 2 + 3);
  const stopX = Math.max(135, scaleTextX + distance.width / 2 + 20);
  const stopY = canvasBottom + 7 + (overlapKey ? OVERLAP_REACH : 0);
  const overlapY = stopY + Math.max(stopKey.height + 4, OVERLAP_REACH * 2 + 2);
  return {
    rows, cells, points, plotted, names, summary, nameX, valueX, balance, x, y, canvasBottom, stopX, stopY, distance, scaleTextX, stopKey, overlapKey, overlapY,
    width: evenCeil(Math.max(valueX + 8, stopX + 17 + Math.max(stopKey.width, overlapKey ? overlapKey.width : 0))),
    height: evenCeil(Math.max(balance + summary.height + 12, canvasBottom + 28 + distance.height, overlapKey ? overlapY + overlapKey.height + 5 : 0)),
  };
}

export function BranchCatchmentsBody({ layout, localize = englishLabels }) {
  const theme = useTheme(), { colors } = theme;
  const { rows, cells, points, plotted, names, summary, nameX, valueX, balance, x, y, canvasBottom, stopX, stopY, distance, scaleTextX, stopKey, overlapKey, overlapY } = layout;
  const inks = seriesColors(rows.length, { theme, palette: colors.palette });
  const swatches = new Map(rows.map(({ id }, i) => [id, inks[i]]));
  return <g>
    {cells.map(({ id, polygon }) => <polygon key={id}
      points={polygon.map((point) => `${x(point.x)},${y(point.y)}`).join(" ")}
      fill={mixHex(swatches.get(id), colors.surface, 0.81)} stroke={colors.surface} strokeWidth={0.85} />)}
    <rect x={VIEW.left} y={VIEW.top} width={VIEW.size} height={VIEW.size} fill="none" stroke={colors.edge} />
    {points.map(({ key, x, y, tooltips }) => tooltips.length > 1
      ? <g key={key}>
        <title>{localize("{0} locations\n{1}", [tooltips.length, tooltips.join("\n")])}</title>
        <Marker x={x} y={y} size="sm" kind="double" color={colors.strong} finish="flat" depth="flat" />
      </g>
      : <circle key={key} cx={x} cy={y} r={3.3} fill={colors.surface} stroke={colors.strong} strokeWidth={1.1}>
        <title>{tooltips[0]}</title>
      </circle>)}
    {plotted.map(({ id, x, y, badge, offset, index }) => <g key={id}>
      {offset && <circle cx={x} cy={y} r={2.4} fill={inks[index]} />}
      {offset?.leader && <Connector x1={offset.leader.first[0]} y1={offset.leader.first[1]} x2={offset.leader.last[0]} y2={offset.leader.last[1]}
        color={inks[index]} lineWidth={0.8} />}
      <Badge label={badge} x={offset?.label.x ?? x - REACH} y={offset?.label.y ?? y - REACH} size="xs" radius="full" variant="solid" color={inks[index]} />
    </g>)}
    <path d={`M${VIEW.left} ${canvasBottom + 8}v5h${VIEW.size / 4}v-5`} stroke={colors.strong} fill="none" />
    <TextLines x={scaleTextX} y={canvasBottom + 17} anchor="middle" textLines={distance} />
    <circle cx={stopX + 3} cy={stopY + 7} r={3.3} stroke={colors.strong} fill={colors.surface} />
    <TextLines x={stopX + 13} y={stopY} textLines={stopKey} />
    {overlapKey && <g>
      <Marker x={stopX + 3} y={overlapY + 7} size="sm" kind="double" color={colors.strong} finish="flat" depth="flat" />
      <TextLines x={stopX + 15} y={overlapY} textLines={overlapKey} />
    </g>}
    <TextLines x={VIEW.ledger} y={9} textLines={names} />
    {rows.map(({ id, name, volume, badge, y, count, fraction }, index) => <g key={id}>
      <Badge label={badge} x={VIEW.ledger} y={y} size="xs" radius="full" variant="solid" color={inks[index]} />
      <TextLines x={nameX} y={y + 2} textLines={name} />
      <TextLines x={valueX} y={y + 2} anchor="end" textLines={volume} />
      <Connector x1={nameX} x2={valueX} y1={y + 24} y2={y + 24} lineWidth={0.75} />
      {count > 0 && <Connector x1={nameX} x2={nameX + (valueX - nameX) * fraction} y1={y + 24} y2={y + 24}
        color={inks[index]} lineWidth={2.5} cap="butt" />}
    </g>)}
    <TextLines x={VIEW.ledger} y={balance} textLines={summary} />
  </g>;
}
