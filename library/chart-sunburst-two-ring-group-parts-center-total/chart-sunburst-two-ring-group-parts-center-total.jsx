import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, evenCeil, legendColumns,
  measureLegendItem, measureLines, mixHex, roundCoordinate, sectorPath, seriesColors, sharesOf, shareTexts, spreadLabels, styleGeometry,
  styleText, sumAmounts, textOn, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The hole around an empty center, and the widest hole a total may open before it is too wide to draw; the inner
// (group) and outer (segment) rings' thicknesses, the gap between them, and the separator stroke between sectors.
const RING = Object.freeze({ emptyHole: 44, maxHole: 112, groupThickness: 56, segmentThickness: 32, gap: 3, separator: 2, centerWidth: 120, centerWordCap: 160 });
// A group share drawn inside its sector keeps inset from every sector edge, tried at these depths across the ring.
const GROUP_LABEL = Object.freeze({ inset: 4, depths: [0.5, 0.6, 0.7, 0.4] });
// Leaders run radially out from the outer ring by radial, then to the label column, run further out; labels sit gap
// past the leader's end, wrap to width (widening to wordCap for one long word), and stack rowGap apart within slack
// above and below the ring. A segment narrower than minSweep degrees starts as a number keyed in the ledger.
const LEADER = Object.freeze({ radial: 10, run: 22, gap: 5, clearance: 3, dot: 2 });
const LABEL = Object.freeze({ width: 148, wordCap: 190, rowGap: 6, slack: 30, minSweep: 6 });
const LABEL_STYLE = Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 });
// Segment shades step from near to far of the way toward the card surface, in each group's supplied order.
const SHADE = Object.freeze({ near: 0.22, far: 0.6, single: 0.35 });
// The side ledger: group totals, then keyed and zero segments, with one aligned amount column.
const LEDGER = Object.freeze({ labelWidth: 150, rowGap: 6, sectionGap: 14 });

const toRadians = (angle) => (angle * Math.PI) / 180;
const pointAt = (radius, angle) => ({ x: radius * Math.sin(toRadians(angle)), y: -radius * Math.cos(toRadians(angle)) });
const angleOf = (x, y) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;

function boxFitsSector(box, { inner, outer, start, end }) {
  const corners = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]];
  return corners.every(([x, y]) => {
    const radius = Math.hypot(x, y);
    if (radius < inner + GROUP_LABEL.inset || radius > outer - GROUP_LABEL.inset) return false;
    if (end - start >= 360) return true;
    const pad = (GROUP_LABEL.inset / radius) * (180 / Math.PI);
    const angle = angleOf(x, y);
    return angle >= start + pad && angle <= end - pad;
  });
}

// A group's sector shows its share where the measured text fits inside it; the ledger names every group beside its
// color, so every group reads the same way.
function fitGroupShare(share, sector, measureText) {
  const lines = measureLines([share], { style: TYPE_SCALE.smallStrong, measureText }), middle = (sector.start + sector.end) / 2;
  for (const depth of GROUP_LABEL.depths) {
    const at = pointAt(sector.inner + depth * (sector.outer - sector.inner), middle);
    const box = { left: at.x - lines.width / 2, right: at.x + lines.width / 2, top: at.y - lines.height / 2, bottom: at.y + lines.height / 2 };
    if (boxFitsSector(box, sector)) return { lines, x: at.x, y: box.top };
  }
  return null;
}

// The shortest distance from the ring's center to the straight leader between two points.
function centerDistance(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, -(from.x * dx + from.y * dy) / length)) : 0;
  return Math.hypot(from.x + t * dx, from.y + t * dy);
}

// Stacks one side's labels at the label column; null when they overrun the slack or a leader cuts back over the ring.
function stackSide(labels, { column, sign, bound, outer }) {
  if (!labels.length) return [];
  const blocks = labels.map((label) => ({ center: label.elbow.y - label.anchorOffset + label.text.height / 2, height: label.text.height }));
  const tops = spreadLabels(blocks, { top: -bound, bottom: bound, gap: LABEL.rowGap });
  const placed = labels.map((label, index) => ({ ...label, top: tops[index], end: { x: sign * (column - LEADER.gap), y: roundCoordinate(tops[index] + label.anchorOffset) } }));
  if (placed.some((label) => label.top + label.text.height > bound)) return null;
  if (placed.some((label) => centerDistance(label.elbow, label.end) < outer + LEADER.clearance)) return null;
  return placed;
}

export function layoutSunburst({ groups, segments, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const values = segments.map((segment) => segment.value);
  const groupTotals = groups.map((group) => sumAmounts(segments.filter((segment) => segment.group === group.name).map((segment) => segment.value)));
  const total = sumAmounts(values);
  const format = amountFormatter([...values, ...groupTotals, total], { prefix, suffix }, localize.language);
  const segmentShares = shareTexts(values, localize.language), groupShares = shareTexts(groupTotals, localize.language);

  const center = totalLabel === undefined ? null : wrapTitleBlock(
    { title: format(total), description: totalLabel },
    { maxWidth: RING.centerWidth, wordCap: RING.centerWordCap, style: { ...TITLE_BLOCK_STYLE, title: style.title, description: style.description }, measureText },
  );
  const hole = center ? evenCeil(Math.hypot(center.width, center.height) / 2 + treatment.padding / 2) : RING.emptyHole;
  if (hole > RING.maxHole) throw new TextFitError(`The total and its label must fit inside a ${RING.maxHole}px hole; shorten totalLabel or give the amounts in a larger unit`);
  const groupOuter = hole + RING.groupThickness, inner = groupOuter + RING.gap, outer = inner + RING.segmentThickness;

  const shares = sharesOf(values);
  let cursor = 0;
  const arcs = shares.map((share, index) => {
    const start = cursor * 360;
    cursor += share;
    return { index, start, end: index === shares.length - 1 ? 360 : cursor * 360 };
  });
  const groupSectors = groups.map((group, index) => {
    const members = arcs.filter(({ index: segment }) => segments[segment].group === group.name);
    const sector = { inner: hole, outer: groupOuter, start: members[0].start, end: members.at(-1).end };
    return { ...sector, label: sector.end > sector.start ? fitGroupShare(groupShares[index], sector, measureText) : null, total: groupTotals[index] };
  });

  const labelFor = (arc, keyedNumber) => {
    const middle = (arc.start + arc.end) / 2, sign = middle < 180 ? 1 : -1;
    const text = keyedNumber
      ? measureLines([String(keyedNumber)], { style: TYPE_SCALE.smallStrong, measureText })
      : wrapTitleBlock({ title: segments[arc.index].label, description: `${format(values[arc.index])} · ${segmentShares[arc.index]}` },
        { maxWidth: LABEL.width * scale, wordCap: LABEL.wordCap * scale, style: LABEL_STYLE, measureText });
    const start = pointAt(outer, middle), elbow = pointAt(outer + LEADER.radial, middle);
    return { arc, sign, keyedNumber, text, anchorOffset: TYPE_SCALE.smallStrong.lineSpacing / 2, start, elbow };
  };

  const drawn = arcs.filter((arc) => values[arc.index] > 0);
  const keyed = new Set(drawn.filter((arc) => arc.end - arc.start < LABEL.minSweep).map((arc) => arc.index));
  const column = outer + LEADER.radial + LEADER.run, bound = outer + LABEL.slack;
  let sides;
  for (;;) {
    const order = drawn.filter((arc) => keyed.has(arc.index)).map((arc) => arc.index);
    const labels = drawn.map((arc) => labelFor(arc, keyed.has(arc.index) ? order.indexOf(arc.index) + 1 : undefined));
    const right = stackSide(labels.filter((label) => label.sign > 0), { column, sign: 1, bound, outer });
    const left = stackSide(labels.filter((label) => label.sign < 0), { column, sign: -1, bound, outer });
    if (right && left) {
      sides = { right, left };
      break;
    }
    const failing = drawn.filter((arc) => !keyed.has(arc.index) && ((arc.start + arc.end) / 2 < 180 ? !right : !left));
    if (!failing.length) throw new TextFitError("The complete segment keys do not fit around the ring within its declared label clearance");
    keyed.add(failing.reduce((smallest, arc) => (arc.end - arc.start < smallest.end - smallest.start ? arc : smallest)).index);
  }
  const keyedOrder = drawn.filter((arc) => keyed.has(arc.index)).map((arc) => arc.index);

  const legendStyle = { size: "sm", maxWidth: LEDGER.labelWidth * scale, measureText, style };
  const groupEntries = groups.map((group, index) => measureLegendItem({ label: group.name, value: format(groupTotals[index]), secondary: groupShares[index] }, legendStyle));
  const listed = [...keyedOrder, ...segments.map((segment, index) => index).filter((index) => values[index] === 0)];
  const segmentEntries = listed.map((index) => measureLegendItem({
    label: keyed.has(index) ? `${keyedOrder.indexOf(index) + 1}. ${segments[index].label}` : segments[index].label,
    description: segments[index].group, value: format(values[index]), secondary: segmentShares[index],
  }, legendStyle));
  const columns = legendColumns([...groupEntries, ...segmentEntries]);
  const groupCaption = wrapEyebrow(localize("Groups"), { maxWidth: columns.width, measureText });
  const segmentCaption = segmentEntries.length ? wrapEyebrow(keyedOrder.length ? localize("Keyed segments") : localize("Zero segments"), { maxWidth: columns.width, measureText }) : null;
  const zeros = listed.length > keyedOrder.length;
  const noteText = localize("Angles proportional to amounts · Shares rounded{0}", [zeros ? localize(" · Zero amounts listed, not drawn") : ""]);
  let note = wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: columns.width, measureText });

  const rows = [];
  let ledgerHeight = groupCaption.height + LEDGER.rowGap;
  for (const [index, entry] of groupEntries.entries()) {
    rows.push({ entry, y: ledgerHeight, color: { group: index } });
    ledgerHeight += entry.height + LEDGER.rowGap;
  }
  let segmentCaptionY = null;
  if (segmentCaption) {
    segmentCaptionY = ledgerHeight - LEDGER.rowGap + LEDGER.sectionGap;
    ledgerHeight = segmentCaptionY + segmentCaption.height + LEDGER.rowGap;
    for (const [position, entry] of segmentEntries.entries()) {
      rows.push({ entry, y: ledgerHeight, color: { segment: listed[position] } });
      ledgerHeight += entry.height + LEDGER.rowGap;
    }
  }
  const noteY = ledgerHeight - LEDGER.rowGap + LEDGER.sectionGap;
  ledgerHeight = noteY + note.height;

  const placed = [...sides.left, ...sides.right];
  const sideWidth = (labels) => (labels.length ? column + Math.max(...labels.map((label) => label.text.width)) : outer);
  const leftReach = sideWidth(sides.left), rightReach = sideWidth(sides.right);
  const half = Math.max(outer, ...placed.map((label) => Math.max(-label.top, label.top + label.text.height)));
  const below = segmentEntries.length > 0 && ledgerHeight > 3 * half;
  const groupHeight = groupCaption.height + LEDGER.rowGap + groupEntries.reduce((height, entry) => height + entry.height + LEDGER.rowGap, 0) - LEDGER.rowGap;
  const contentHeight = Math.max(2 * half, below ? groupHeight : ledgerHeight);
  const cx = treatment.padding + leftReach, cy = treatment.padding + contentHeight / 2;
  const ledgerX = cx + rightReach + 2 * treatment.gap, ledgerTop = treatment.padding + (contentHeight - ledgerHeight) / 2;
  const width = evenCeil(ledgerX + columns.width + treatment.padding);
  let height = evenCeil(contentHeight + 2 * treatment.padding);
  let ledger;
  if (below) {
    const top = treatment.padding + (contentHeight - groupHeight) / 2;
    const captionY = treatment.padding + contentHeight + LEDGER.sectionGap;
    const columnCount = Math.max(1, Math.floor((width - 2 * treatment.padding + treatment.gap) / (columns.width + treatment.gap)));
    let rowY = captionY + segmentCaption.height + LEDGER.rowGap;
    const placedRows = rows.slice(0, groupEntries.length).map((row) => ({ ...row, x: ledgerX, y: top + row.y }));
    for (let start = 0; start < segmentEntries.length; start += columnCount) {
      const entries = segmentEntries.slice(start, start + columnCount);
      entries.forEach((entry, offset) => placedRows.push({ entry, x: treatment.padding + offset * (columns.width + treatment.gap), y: rowY, color: { segment: listed[start + offset] } }));
      rowY += Math.max(...entries.map((entry) => entry.height)) + LEDGER.rowGap;
    }
    note = wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: width - 2 * treatment.padding, measureText });
    const noteY = rowY - LEDGER.rowGap + LEDGER.sectionGap;
    height = evenCeil(noteY + note.height + treatment.padding);
    ledger = { rows: placedRows, columns, groupCaption, groupCaptionX: ledgerX, groupCaptionY: top, segmentCaption, segmentCaptionX: treatment.padding, segmentCaptionY: captionY, note, noteX: treatment.padding, noteY };
  } else {
    ledger = { rows: rows.map((row) => ({ ...row, x: ledgerX, y: ledgerTop + row.y })), columns, groupCaption, groupCaptionX: ledgerX, groupCaptionY: ledgerTop, segmentCaption, segmentCaptionX: ledgerX, segmentCaptionY: ledgerTop + segmentCaptionY, note, noteX: ledgerX, noteY: ledgerTop + noteY };
  }
  const shift = (point) => ({ x: roundCoordinate(cx + point.x), y: roundCoordinate(cy + point.y) });

  return {
    width, height,
    ring: { cx, cy, hole, groupOuter, inner, outer }, center, arcs, groupSectors: groupSectors.map((sector) => ({
      ...sector, label: sector.label && { lines: sector.label.lines, x: roundCoordinate(cx + sector.label.x), y: roundCoordinate(cy + sector.label.y) },
    })),
    labels: placed.map((label) => ({
      ...label, start: shift(label.start), elbow: shift(label.elbow), end: shift(label.end),
      textX: roundCoordinate(cx + label.sign * column), textY: roundCoordinate(cy + label.top),
    })),
    ledger,
    segments, groups, options,
  };
}

export function SunburstBody({ layout }) {
  const theme = useTheme();
  const { width, height, ring, center, arcs, groupSectors, labels, ledger, segments, groups, options } = layout;
  const groupColors = seriesColors(groups.length, { palette: options.palette || theme.colors.palette, theme });
  const groupIndex = new Map(groups.map((group, index) => [group.name, index]));
  const segmentColors = segments.map((segment, index) => {
    const members = segments.map((other, position) => ({ other, position })).filter(({ other }) => other.group === segment.group);
    const rank = members.findIndex(({ position }) => position === index);
    const mix = members.length === 1 ? SHADE.single : SHADE.near + ((SHADE.far - SHADE.near) * rank) / (members.length - 1);
    return mixHex(groupColors[groupIndex.get(segment.group)], theme.colors.surface, mix);
  });
  const sector = (inner, outer, start, end) => sectorPath({ cx: ring.cx, cy: ring.cy, inner, outer, start, end });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {groupSectors.map((group, index) => group.end > group.start && <path key={`g${index}`} d={sector(group.inner, group.outer, group.start, group.end)} fill={groupColors[index]} stroke={theme.colors.soft} strokeWidth={RING.separator} strokeLinejoin="round" />)}
    {arcs.map((arc) => segments[arc.index].value > 0 && <path key={`s${arc.index}`} d={sector(ring.inner, ring.outer, arc.start, arc.end)} fill={segmentColors[arc.index]} stroke={theme.colors.soft} strokeWidth={RING.separator} strokeLinejoin="round" />)}
    {groupSectors.map((group, index) => group.label && <TextLines key={`gl${index}`} textLines={group.label.lines} x={group.label.x} y={group.label.y} anchor="middle" textColor={textOn(groupColors[index])} />)}
    {center && <TitleBlock titleBlock={center} x={ring.cx} y={roundCoordinate(ring.cy - center.height / 2)} anchor="middle" />}
    {labels.map((label) => <g key={`l${label.arc.index}`}>
      <circle cx={label.start.x} cy={label.start.y} r={LEADER.dot} fill={theme.colors.muted} />
      <Connector x1={label.start.x} y1={label.start.y} x2={label.elbow.x} y2={label.elbow.y} lineWidth={1} />
      <Connector x1={label.elbow.x} y1={label.elbow.y} x2={label.end.x} y2={label.end.y} lineWidth={1} />
      {label.keyedNumber
        ? <TextLines textLines={label.text} x={label.textX} y={label.textY} anchor={label.sign > 0 ? "start" : "end"} textColor={theme.colors.strong} />
        : <TitleBlock titleBlock={label.text} x={label.textX} y={label.textY} anchor={label.sign > 0 ? "start" : "end"} />}
    </g>)}
    <TextLines textLines={ledger.groupCaption} x={ledger.groupCaptionX} y={ledger.groupCaptionY} textColor={theme.colors.muted} />
    {ledger.segmentCaption && <TextLines textLines={ledger.segmentCaption} x={ledger.segmentCaptionX} y={ledger.segmentCaptionY} textColor={theme.colors.muted} />}
    {ledger.rows.map((row, index) => <LegendItem key={`r${index}`} legendItem={row.entry} x={row.x} y={row.y} columns={ledger.columns}
      color={row.color.group !== undefined ? groupColors[row.color.group] : segmentColors[row.color.segment]} />)}
    <TextLines textLines={ledger.note} x={ledger.noteX} y={ledger.noteY} textColor={theme.colors.muted} />
  </g>;
}
