import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, Pill, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, evenCeil, markerExtent, measureBracket, measureLines, measurePill, mixHex,
  roundCoordinate, seriesColors, styleGeometry, styleText, textOn, useTheme, valuePosition, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The tree grows left from the leaves: TREE.length is the shortest distance axis, LINK the stroke of group and upper
// links and the radius of their bracket turns, MARK the join and leaf markers.
const TREE = Object.freeze({ length: 300, ticks: 5, labelGap: 10, tickLength: 4, tickGap: 6, nameGap: 6 });
const LINK = Object.freeze({ group: 2, upper: 1.5, radius: 6 });
const MARK = Object.freeze({ size: "sm" });
// Leaf rows share one pitch; groups sit on tinted bands padded around their rows and separated by GROUP.gap.
const ROW = Object.freeze({ gap: 4, nameWidth: 150, wordCap: 340 });
const GROUP = Object.freeze({ padY: 6, padX: 10, gap: 10, labelWidth: 150 });
// Value cells: tiles at least minWidth wide around their measured value; FADE is how far the lowest value in a column
// moves from the strong ink toward the card surface, and DEEPEST how far the highest does.
const CELL = Object.freeze({ minWidth: 58, inset: 10, headInset: 8, insetY: 8, gap: 4, headWidth: 92, headGap: 6, fade: 0.92, deepest: 0.22 });
// The gap band reaches a little above the first row so its range pill sits clear of the bands.
const GAP_BAND = Object.freeze({ overhang: 8, pillGap: 6, inset: 4 });

function leafOrder(merges, rootId) {
  const byId = new Map(merges.map((merge) => [merge.id, merge]));
  const walk = (key) => (byId.has(key) ? byId.get(key).members.flatMap(walk) : [key]);
  return walk(rootId);
}

export function layoutDendrogram({ valueLabel, columns = [], nodes, merges, groups }, measureText, options, localize = englishLabels) {
  const { padding, gap } = styleGeometry(options);
  const text = styleText(options);
  const root = merges.at(-1);
  const byId = new Map(merges.map((merge) => [merge.id, merge]));
  const nodeByName = new Map(nodes.map((node) => [node.name, node]));
  const groupOfLeaf = new Map(groups.flatMap((group, index) => group.members.map((member) => [member, index])));

  // Each join's group: the shared group of both members, or none for a join between groups.
  const groupOf = new Map(nodes.map((node) => [node.name, groupOfLeaf.get(node.name)]));
  merges.forEach((merge) => {
    const [first, second] = merge.members.map((member) => groupOf.get(member));
    groupOf.set(merge.id, first === second ? first : null);
  });
  const valueOf = (key) => byId.get(key)?.value ?? 0;
  const highestInside = Math.max(0, ...merges.filter((merge) => groupOf.get(merge.id) !== null).map((merge) => merge.value));
  const lowestBetween = Math.min(...merges.filter((merge) => groupOf.get(merge.id) === null).map((merge) => merge.value));

  // Distance axis, zero at the leaves and growing left to the root.
  const scale = valueScale([0, root.value], { ticks: TREE.ticks });
  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, label: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const treeLength = Math.ceil(Math.max(TREE.length, scale.minimumLength(ticks.map((tick) => tick.label.width), gap)));
  const axisName = wrapEyebrow(valueLabel, { maxWidth: treeLength, measureText });
  const rangeFormat = amountFormatter([highestInside, lowestBetween], undefined, localize.language);
  const rangePill = measurePill(`${rangeFormat(highestInside)}–${rangeFormat(lowestBetween)}`, { size: "sm", measureText });

  const order = leafOrder(merges, root.id);
  const leafNames = order.map((name) => wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: ROW.nameWidth, wordCap: ROW.wordCap, measureText }));
  const formats = columns.map((_, column) => amountFormatter(nodes.map((node) => node.values[column]), undefined, localize.language));
  const ranges = columns.map((_, column) => {
    const values = nodes.map((node) => node.values[column]);
    return { low: Math.min(...values), high: Math.max(...values) };
  });
  const cells = order.map((name) => columns.map((_, column) => {
    const value = nodeByName.get(name).values[column];
    return { value, label: measureLines([formats[column](value)], { style: TYPE_SCALE.smallStrong, measureText }), intensity: valuePosition(value, ranges[column].low, ranges[column].high) };
  }));
  const heads = columns.map((column) => wrapLines(column, { style: TYPE_SCALE.smallStrong, maxWidth: CELL.headWidth, wordCap: ROW.wordCap, measureText }));
  const columnWidths = columns.map((_, column) => Math.ceil(Math.max(CELL.minWidth, heads[column].width + CELL.headInset * 2, ...cells.map((row) => row[column].label.width + CELL.inset * 2))));
  const cellHeight = cells.length && columns.length ? Math.max(...cells.flat().map((cell) => cell.label.height)) + CELL.insetY * 2 : 0;
  const rowHeight = Math.ceil(Math.max(cellHeight, ...leafNames.map((name) => name.height)) + ROW.gap);
  const headHeight = Math.max(0, ...heads.map((head) => head.height));

  // Horizontal positions, left to right: axis reach, tree, leaf markers, names, cells, group brackets.
  const extent = markerExtent(MARK.size);
  const gapCenterShare = 1 - (valuePosition(lowestBetween, scale.min, scale.max) + valuePosition(highestInside, scale.min, scale.max)) / 2;
  const treeLeft = padding + Math.ceil(Math.max(ticks.at(-1).label.width / 2, rangePill.width / 2 - treeLength * gapCenterShare));
  const treeRight = treeLeft + treeLength;
  const xOf = (value) => roundCoordinate(treeRight - valuePosition(value, scale.min, scale.max) * treeLength);
  const nameLeft = treeRight + extent + TREE.labelGap;
  const nameWidth = Math.ceil(Math.max(...leafNames.map((name) => name.width)));
  const cellsLeft = nameLeft + nameWidth + gap;
  const columnLefts = columnWidths.map((_, column) => cellsLeft + columnWidths.slice(0, column).reduce((sum, width) => sum + width + CELL.gap, 0));
  const cellsRight = columns.length ? columnLefts.at(-1) + columnWidths.at(-1) : nameLeft + nameWidth;
  const bandRight = cellsRight + GROUP.padX;
  // Bands start just left of the highest join inside a group so its marker sits on its band, never past the gap band.
  const bandLeft = Math.max(xOf(lowestBetween) + GAP_BAND.inset, xOf(highestInside) - extent - GAP_BAND.inset);

  // Vertical positions: header row (range pill, column heads), then rows grouped on their bands.
  const headerHeight = Math.max(rangePill.height + GAP_BAND.pillGap, headHeight + CELL.headGap);
  let cursor = padding + headerHeight + GAP_BAND.overhang;
  const rowsTop = cursor;
  const rows = order.map((name, index) => {
    if (index && groupOfLeaf.get(name) !== groupOfLeaf.get(order[index - 1])) cursor += GROUP.padY * 2 + GROUP.gap;
    const top = cursor + GROUP.padY;
    cursor += rowHeight;
    return { name, top, center: roundCoordinate(top + rowHeight / 2) };
  });
  const rowsBottom = rows.at(-1).top + rowHeight + GROUP.padY;
  const centerOf = new Map(rows.map((row) => [row.name, row.center]));
  merges.forEach((merge) => centerOf.set(merge.id, roundCoordinate(merge.members.reduce((sum, member) => sum + centerOf.get(member), 0) / 2)));

  const bands = groups.map((group, index) => {
    const members = rows.filter((row) => groupOfLeaf.get(row.name) === index);
    const top = Math.min(...members.map((row) => row.top)) - GROUP.padY, bottom = Math.max(...members.map((row) => row.top)) + rowHeight + GROUP.padY;
    const label = wrapLines(group.name, { style: text.title, maxWidth: GROUP.labelWidth, wordCap: ROW.wordCap, measureText });
    return { index, top, bottom, bracket: measureBracket({ label }, { length: bottom - top, shape: "square", side: "right" }) };
  });
  const bracketLeft = bandRight + GROUP.padX / 2;

  // Each join draws a half bracket per member: across at the member's height to the join's distance, then along to the
  // join's center. Lines stop at the markers they meet.
  const links = merges.flatMap((merge) => merge.members.map((member) => {
    const joinX = xOf(merge.value), memberX = byId.has(member) ? xOf(valueOf(member)) : treeRight;
    const memberY = centerOf.get(member), joinY = centerOf.get(merge.id);
    const direction = Math.sign(joinY - memberY);
    return {
      group: groupOf.get(merge.id), memberGroup: groupOf.get(member), startX: memberX - extent, joinX, memberY, endY: joinY - direction * extent,
    };
  }));
  const joins = merges.map((merge) => ({ x: xOf(merge.value), y: centerOf.get(merge.id), group: groupOf.get(merge.id) }));
  const leaves = rows.map((row, index) => ({ ...row, group: groupOfLeaf.get(row.name), label: leafNames[index], cells: cells[index] }));

  const axisY = rowsBottom + gap;
  const tickTop = axisY + TREE.tickLength + TREE.tickGap;
  const tickHeight = Math.max(...ticks.map((tick) => tick.label.height));
  const nameTop = tickTop + tickHeight + TREE.nameGap;
  const width = evenCeil(Math.max(bracketLeft + Math.max(...bands.map((band) => band.bracket.reach)), cellsRight) + padding);
  const height = evenCeil(nameTop + axisName.height + padding);
  return {
    padding, width, height, treeLeft, treeRight, treeLength, axisY, tickTop, nameTop, axisName, ticks: ticks.map((tick) => ({ ...tick, x: xOf(tick.value) })), rowsTop, rowsBottom,
    gapBand: { left: xOf(lowestBetween), right: xOf(highestInside), top: rowsTop - GAP_BAND.overhang, pill: rangePill, pillY: padding + headerHeight - GAP_BAND.pillGap - rangePill.height },
    bands, bandLeft, bandRight, bracketLeft, links, joins, leaves, rowHeight, nameLeft, columnLefts, columnWidths, heads, headY: padding + headerHeight - CELL.headGap, cellHeight,
  };
}

export function DendrogramBody({ layout, palette }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.bands.length, { palette, theme });
  const tints = tones.map((tone) => accentTint(tone, theme));
  const cellFill = (intensity) => mixHex(colors.strong, colors.surface, CELL.deepest + (CELL.fade - CELL.deepest) * (1 - intensity));
  const { gapBand } = layout;
  const gapCenter = roundCoordinate((gapBand.left + gapBand.right) / 2);
  const upperLink = (link, fromX) => (Math.abs(fromX - link.joinX) < 1
    ? <Connector x1={link.joinX} y1={link.memberY} x2={link.joinX} y2={link.endY} lineWidth={LINK.upper} color={colors.muted} />
    : <Connector route="orthogonal" points={[[fromX, link.memberY], [link.joinX, link.memberY], [link.joinX, link.endY]]} radius={LINK.radius} lineWidth={LINK.upper} color={colors.muted} />);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.ticks.map((tick, index) => <Connector key={index} x1={tick.x} y1={gapBand.top} x2={tick.x} y2={layout.axisY} lineWidth={1} color={colors.edge} />)}
    <Surface x={gapBand.left} y={gapBand.top} width={Math.max(1, gapBand.right - gapBand.left)} height={layout.axisY - gapBand.top} fill={colors.surface} border={false} radius={Math.min(2, (gapBand.right - gapBand.left) / 2)} finish="flat" lift={false} />
    <Pill pill={gapBand.pill} x={roundCoordinate(gapCenter - gapBand.pill.width / 2)} y={gapBand.pillY} variant="solid" color={colors.strong} />
    {layout.bands.map((band) => <Surface key={band.index} x={layout.bandLeft} y={band.top} width={layout.bandRight - layout.bandLeft} height={band.bottom - band.top} fill={tints[band.index]} border={false} radius={theme.radius / 2} finish="flat" lift={false} />)}
    <Connector x1={gapBand.left} y1={gapBand.top} x2={gapBand.left} y2={layout.axisY} lineWidth={1} dash="dashed" color={colors.muted} />
    <Connector x1={gapBand.right} y1={gapBand.top} x2={gapBand.right} y2={layout.axisY} lineWidth={1} dash="dashed" color={colors.muted} />
    {layout.links.map((link, index) => {
      if (link.group !== null) {
        return <Connector key={index} route="orthogonal" points={[[link.startX, link.memberY], [link.joinX, link.memberY], [link.joinX, link.endY]]} radius={LINK.radius} lineWidth={LINK.group} color={tones[link.group]} />;
      }
      if (link.memberGroup === null || link.startX <= layout.bandLeft) return <g key={index}>{upperLink(link, link.startX)}</g>;
      return <g key={index}>
        <Connector x1={link.startX} y1={link.memberY} x2={layout.bandLeft} y2={link.memberY} lineWidth={LINK.group} color={tones[link.memberGroup]} />
        {upperLink(link, layout.bandLeft)}
      </g>;
    })}
    {layout.joins.map((join, index) => <Marker key={index} x={join.x} y={join.y} size={MARK.size} color={join.group === null ? colors.muted : tones[join.group]} backdrop={join.group === null ? colors.soft : tints[join.group]} />)}
    {layout.leaves.map((leaf, index) => <g key={index}>
      <Marker x={layout.treeRight} y={leaf.center} size={MARK.size} color={tones[leaf.group]} backdrop={tints[leaf.group]} />
      <TextLines textLines={leaf.label} x={layout.nameLeft} y={roundCoordinate(leaf.center - leaf.label.height / 2)} textColor={colors.strong} />
      {leaf.cells.map((cell, column) => {
        const fill = cellFill(cell.intensity);
        const top = roundCoordinate(leaf.center - layout.cellHeight / 2);
        return <g key={column}>
          <Surface x={layout.columnLefts[column]} y={top} width={layout.columnWidths[column]} height={layout.cellHeight} fill={fill} border={false} radius={theme.radius / 3} finish="flat" lift={false} />
          <TextLines textLines={cell.label} x={layout.columnLefts[column] + layout.columnWidths[column] / 2} y={roundCoordinate(leaf.center - cell.label.height / 2)} anchor="middle" textColor={textOn(fill)} />
        </g>;
      })}
    </g>)}
    {layout.heads.map((head, column) => <TextLines key={column} textLines={head} x={layout.columnLefts[column] + layout.columnWidths[column] / 2} y={layout.headY - head.height} anchor="middle" textColor={colors.muted} />)}
    {layout.bands.map((band) => <Bracket key={band.index} bracket={band.bracket} x={layout.bracketLeft} y={band.top} lineColor={tones[band.index]} textColor={accentShade(tones[band.index], theme)} />)}
    <Connector x1={layout.treeLeft} y1={layout.axisY} x2={layout.treeRight} y2={layout.axisY} lineWidth={1.5} />
    {layout.ticks.map((tick, index) => <g key={index}>
      <Connector x1={tick.x} y1={layout.axisY} x2={tick.x} y2={layout.axisY + TREE.tickLength} lineWidth={1} />
      <TextLines textLines={tick.label} x={tick.x} y={layout.tickTop} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.axisName} x={roundCoordinate(layout.treeLeft + layout.treeLength / 2)} y={layout.nameTop} anchor="middle" textColor={colors.muted} />
  </g>;
}
