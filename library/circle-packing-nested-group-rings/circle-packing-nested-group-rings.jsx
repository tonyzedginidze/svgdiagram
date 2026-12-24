import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, evenCeil, itemColors, legendColumns, measureLegendItem,
  measureLines, rampColors, roundCoordinate, shareTexts, sumAmounts, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";
import { packCircles, smallestGap } from "./circle-packing.js";

// The area every part's circle shares, in square pixels: one scale for the whole diagram.
const PLOT = Object.freeze({ area: 124000 });
// Clear space between two parts, between a group's parts and its ring, and between two rings.
const GAP = Object.freeze({ part: 3, ring: 7, group: 12 });
// Text inside a circle, inset from its edge; each line must fit the chord at its own height. A name tries each wrap
// width, widest first, as a share of the inset diameter.
const INSIDE = Object.freeze({ pad: 5, numberPad: 2, wraps: [1, 0.9, 0.8, 0.7, 0.6] });
const INSIDE_STYLES = Object.freeze([
  { label: TYPE_SCALE.bodyStrong, value: TYPE_SCALE.body },
  { label: TYPE_SCALE.smallStrong, value: TYPE_SCALE.small },
]);
// Part shades step from the group's color (largest) this far toward the card surface (smallest); the ring is paler.
const SHADE = Object.freeze({ faintest: 0.5, ring: 0.88, ringEdge: 0.66 });
// A group's name, total and share sit just outside its ring, on the side facing away from the cluster.
const GROUP_LABEL = Object.freeze({ gap: 7, clearance: 5, angleStep: 5, step: 2, furthest: 60, maxWidth: 150 });
const KEY = Object.freeze({ gap: 36, width: 210, wordCap: 250, rowGap: 6, headGap: 8, blockGap: 22, leader: 10, labelGap: 6, minRadius: 5, minStep: 16, references: 3 });
const PANEL = Object.freeze({ padding: 24 });

function fitting(measure) {
  try {
    return measure();
  } catch (error) {
    if (error instanceof TextFitError) return null;
    throw error;
  }
}

function stackInCircle(blocks, radius, measureText) {
  const height = sumAmounts(blocks.map((block) => block.height));
  let top = -height / 2;
  const placed = [];
  for (const block of blocks) {
    const fits = block.lines.every((line, index) => {
      const lineTop = top + index * block.style.lineSpacing, lineBottom = lineTop + block.style.lineSpacing;
      const reach = Math.max(Math.abs(lineTop), Math.abs(lineBottom));
      return Math.hypot(measureLines([line], { style: block.style, measureText }).width / 2, reach) <= radius;
    });
    if (!fits) return null;
    placed.push({ block, top });
    top += block.height;
  }
  return placed;
}

function fitInsideText(label, amount, radius, measureText) {
  const inner = radius - INSIDE.pad;
  if (inner <= 0) return null;
  for (const style of INSIDE_STYLES) {
    const value = measureLines([amount], { style: style.value, measureText });
    for (const share of INSIDE.wraps) {
      const name = fitting(() => wrapLines(label, { style: style.label, maxWidth: 2 * inner * share, measureText }));
      const stack = name && stackInCircle([name, value], inner, measureText);
      if (stack) return stack;
    }
  }
  return null;
}

function circleBoxGap(circle, box) {
  const dx = Math.max(box.x - circle.x, 0, circle.x - box.x - box.width), dy = Math.max(box.y - circle.y, 0, circle.y - box.y - box.height);
  return Math.hypot(dx, dy) - circle.r;
}

function boxesTouch(a, b, clearance) {
  return a.x < b.x + b.width + clearance && b.x < a.x + a.width + clearance && a.y < b.y + b.height + clearance && b.y < a.y + a.height + clearance;
}

// Each group's label goes outside its own ring, as near the direction facing away from the cluster's center as the
// other rings and the labels already placed allow; larger groups choose first.
function placeGroupLabels(rings, blocks) {
  const placed = new Map();
  const order = rings.map((_, index) => index).sort((a, b) => rings[b].r - rings[a].r || a - b);
  for (const index of order) {
    const ring = rings[index], { width, height } = blocks[index];
    const away = (Math.atan2(ring.y, ring.x) * 180) / Math.PI;
    const turn = (angle) => Math.abs(((angle - away + 540) % 360) - 180);
    const angles = Array.from({ length: 360 / GROUP_LABEL.angleStep }, (_, step) => step * GROUP_LABEL.angleStep).sort((a, b) => turn(a) - turn(b));
    let found;
    for (const angle of angles) {
      const dx = Math.cos((angle * Math.PI) / 180), dy = Math.sin((angle * Math.PI) / 180);
      for (let distance = 0; distance <= Math.max(GROUP_LABEL.furthest, Math.hypot(width, height) / 2 + GROUP_LABEL.gap + GROUP_LABEL.step); distance += GROUP_LABEL.step) {
        const box = { x: ring.x + dx * (ring.r + distance) - width / 2, y: ring.y + dy * (ring.r + distance) - height / 2, width, height };
        if (circleBoxGap(ring, box) < GROUP_LABEL.gap) continue;
        const clear = rings.every((other, at) => at === index || circleBoxGap(other, box) >= GROUP_LABEL.clearance)
          && [...placed.values()].every((label) => !boxesTouch(box, label.box, GROUP_LABEL.clearance));
        if (!clear) continue;
        found = { box, anchor: dx > 0.35 ? "start" : dx < -0.35 ? "end" : "middle" };
        break;
      }
      if (found) break;
    }
    if (!found) return null;
    placed.set(index, found);
  }
  return rings.map((_, index) => placed.get(index));
}

// Round reference amounts for the area key, largest first: 5, 2 or 1 times a power of ten, none above the largest
// part, each far enough below the last for its label to clear.
function referenceAmounts(largest, radiusOf) {
  const references = [];
  for (let power = Math.floor(Math.log10(largest)); references.length < KEY.references; power -= 1) {
    for (const digit of [5, 2, 1]) {
      const amount = Number(`${digit}e${power}`), radius = radiusOf(amount);
      if (amount > largest) continue;
      if (radius < KEY.minRadius) return references;
      if (references.length < KEY.references && (!references.length || 2 * (references.at(-1).radius - radius) >= KEY.minStep)) references.push({ amount, radius });
    }
  }
  return references;
}

export function layoutCirclePacking({ groups, parts, prefix, suffix }, measureText, localize = englishLabels) {
  const values = parts.map((part) => part.value);
  const total = sumAmounts(values);
  const members = groups.map((group) => parts.map((part, index) => ({ ...part, index })).filter((part) => part.group === group.name).sort((a, b) => b.value - a.value || a.index - b.index));
  const groupTotals = members.map((list) => sumAmounts(list.map((part) => part.value)));
  const format = amountFormatter([...values, ...groupTotals, total], { prefix, suffix }, localize.language);
  const groupShares = shareTexts(groupTotals, localize.language);
  const radiusOf = (amount) => Math.sqrt(((amount / total) * PLOT.area) / Math.PI);

  const packs = members.map((list) => packCircles(list.map((part) => radiusOf(part.value) + GAP.part / 2)));
  const ringRadii = packs.map((pack) => pack.radius - GAP.part / 2 + GAP.ring);
  const packOrder = groups.map((_, index) => index).sort((a, b) => ringRadii[b] - ringRadii[a] || a - b);
  const labelBlocks = groups.map((group, index) => {
    const name = wrapLines(group.name, { style: TYPE_SCALE.bodyStrong, maxWidth: GROUP_LABEL.maxWidth, wordCap: Infinity, measureText });
    const amount = measureLines([`${format(groupTotals[index])} · ${groupShares[index]}`], { style: TYPE_SCALE.small, measureText });
    return { name, amount, width: Math.ceil(Math.max(name.width, amount.width)), height: name.height + amount.height };
  });
  const placeRings = (gap) => {
    const cluster = packCircles(packOrder.map((index) => ringRadii[index] + gap / 2));
    return groups.map((group, index) => ({ name: group.name, ...cluster.centers[packOrder.indexOf(index)], r: ringRadii[index] }));
  };
  let rings = placeRings(GAP.group), labels = placeGroupLabels(rings, labelBlocks);
  if (!labels) {
    const labelGap = Math.max(...labelBlocks.map(({ width, height }) => Math.hypot(width, height))) + 2 * GROUP_LABEL.gap;
    rings = placeRings(labelGap);
    labels = placeGroupLabels(rings, labelBlocks);
    if (!labels) throw new TextFitError("No clear place for the group labels beside their rings");
  }

  const left = Math.min(...rings.map((ring) => ring.x - ring.r), ...labels.map((label) => label.box.x));
  const right = Math.max(...rings.map((ring) => ring.x + ring.r), ...labels.map((label) => label.box.x + label.box.width));
  const top = Math.min(...rings.map((ring) => ring.y - ring.r), ...labels.map((label) => label.box.y));
  const bottom = Math.max(...rings.map((ring) => ring.y + ring.r), ...labels.map((label) => label.box.y + label.box.height));
  const clusterHeight = bottom - top;

  const circles = rings.flatMap((ring, groupIndex) => members[groupIndex].map((part, rank) => {
    const center = packs[groupIndex].centers[rank], r = radiusOf(part.value);
    return { part, groupIndex, rank, x: ring.x + center.x, y: ring.y + center.y, r, text: fitInsideText(part.label, format(part.value), r, measureText) };
  }));
  if (smallestGap(circles) < 0 || smallestGap(rings) < 0) throw new Error("Circle packing left two circles overlapping");

  const keyed = circles.filter((circle) => !circle.text).sort((a, b) => a.part.index - b.part.index);
  keyed.forEach((circle, index) => {
    const number = measureLines([String(index + 1)], { style: TYPE_SCALE.smallStrong, measureText });
    if (!stackInCircle([number], circle.r - INSIDE.numberPad, measureText)) {
      throw new TextFitError(`Part "${circle.part.label}" is too small beside the others to draw with a key number; combine it with other small parts of its group`);
    }
    Object.assign(circle, { number });
  });

  const totalHead = wrapEyebrow(localize("Total"), { maxWidth: KEY.width, measureText });
  const totalText = measureLines([format(total)], { style: TYPE_SCALE.title, measureText });
  const areaHead = wrapEyebrow(localize("Circle area is the amount"), { maxWidth: KEY.width, measureText });
  const references = referenceAmounts(Math.max(...values), radiusOf).map((reference) => ({ ...reference, label: measureLines([format(reference.amount)], { style: TYPE_SCALE.small, measureText }) }));
  const referenceReach = references.length ? references[0].radius : 0;
  const referenceHeight = references.length ? Math.max(2 * referenceReach + references[0].label.height / 2, references[0].label.height) : 0;
  const entries = keyed.map((circle, index) => ({
    circle,
    item: measureLegendItem({ label: `${index + 1}. ${circle.part.label}`, value: format(circle.part.value) }, { size: "sm", shape: "circle", maxWidth: KEY.width - 70, wordCap: KEY.wordCap - 70, measureText }),
  }));
  const keyHead = entries.length ? wrapEyebrow(localize("Keyed amounts"), { maxWidth: KEY.width, measureText }) : null;
  const columns = entries.length ? legendColumns(entries.map((entry) => entry.item)) : null;
  const note = wrapLines(localize("A ring only groups its circles; its area is not an amount, and position carries no meaning"), { style: TYPE_SCALE.small, maxWidth: KEY.width, measureText });
  const entriesHeight = entries.length ? keyHead.height + KEY.headGap + sumAmounts(entries.map((entry) => entry.item.height)) + (entries.length - 1) * KEY.rowGap + KEY.blockGap : 0;
  const keyHeight = totalHead.height + totalText.height + KEY.blockGap + areaHead.height + KEY.headGap + referenceHeight + KEY.blockGap + entriesHeight + note.height;

  const bodyHeight = Math.max(clusterHeight, keyHeight);
  const shiftX = PANEL.padding - left, shiftY = PANEL.padding + (bodyHeight - clusterHeight) / 2 - top;
  const place = (circle) => ({ ...circle, x: roundCoordinate(circle.x + shiftX), y: roundCoordinate(circle.y + shiftY), r: roundCoordinate(circle.r) });

  const keyX = roundCoordinate(PANEL.padding + right - left + KEY.gap);
  const keyTop = roundCoordinate(PANEL.padding + (bodyHeight - keyHeight) / 2);
  const totalTop = keyTop + totalHead.height;
  const areaHeadTop = totalTop + totalText.height + KEY.blockGap;
  const referenceTop = areaHeadTop + areaHead.height + KEY.headGap + (referenceHeight - 2 * referenceReach);
  const referenceBottom = referenceTop + 2 * referenceReach;
  const referenceLabelX = roundCoordinate(keyX + 2 * referenceReach + KEY.leader + KEY.labelGap);
  let cursor = referenceBottom + KEY.blockGap;
  const keyHeadTop = cursor;
  if (entries.length) cursor += keyHead.height + KEY.headGap;
  for (const entry of entries) {
    entry.y = roundCoordinate(cursor);
    cursor += entry.item.height + KEY.rowGap;
  }
  const noteTop = roundCoordinate(entries.length ? cursor - KEY.rowGap + KEY.blockGap : cursor);
  const keyRight = Math.max(
    keyX + totalHead.width, keyX + totalText.width, keyX + areaHead.width, keyX + note.width, entries.length ? keyX + Math.max(columns.width, keyHead.width) : 0,
    ...references.map((reference) => referenceLabelX + reference.label.width),
  );

  return {
    width: evenCeil(keyRight + PANEL.padding),
    height: evenCeil(bodyHeight + 2 * PANEL.padding),
    rings: rings.map(place),
    circles: circles.map(place),
    groupLabels: labels.map(({ box, anchor }, index) => {
      const x = roundCoordinate(box.x + shiftX + (anchor === "start" ? 0 : anchor === "end" ? box.width : box.width / 2)), y = roundCoordinate(box.y + shiftY);
      return { ...labelBlocks[index], anchor, x, y, amountTop: y + labelBlocks[index].name.height };
    }),
    key: {
      x: keyX, top: keyTop, totalHead, totalText, totalTop, areaHead, areaHeadTop, keyHead, keyHeadTop, entries, columns, note, noteTop,
      references: references.map((reference) => {
        const circleTop = roundCoordinate(referenceBottom - 2 * reference.radius);
        return {
          ...reference, radius: roundCoordinate(reference.radius), cx: roundCoordinate(keyX + referenceReach), cy: roundCoordinate(referenceBottom - reference.radius), circleTop,
          leaderEnd: roundCoordinate(keyX + 2 * referenceReach + KEY.leader), labelX: referenceLabelX, labelTop: roundCoordinate(circleTop - reference.label.height / 2),
        };
      }),
    },
  };
}

export function CirclePackingBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const { rings, circles, groupLabels, key } = layout;
  const hues = itemColors(rings.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const ringPaint = (hue, mix) => rampColors(hue, 2, { faintest: mix, theme })[0];
  const groupSizes = rings.map((_, index) => circles.filter((circle) => circle.groupIndex === index).length);
  const fillOf = (circle) => rampColors(hues[circle.groupIndex], Math.max(2, groupSizes[circle.groupIndex]), { faintest: SHADE.faintest, theme }).reverse()[circle.rank];
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
      {rings.map((ring, index) => (
        <circle key={index} cx={ring.x} cy={ring.y} r={ring.r} fill={ringPaint(hues[index], SHADE.ring)} stroke={ringPaint(hues[index], SHADE.ringEdge)} strokeWidth={1} />
      ))}
      {circles.map((circle) => {
        const fill = fillOf(circle), ink = textOn(fill);
        return (
          <g key={circle.part.index}>
            <circle cx={circle.x} cy={circle.y} r={circle.r} fill={fill} />
            {circle.text?.map(({ block, top }, index) => <TextLines key={index} textLines={block} x={circle.x} y={roundCoordinate(circle.y + top)} anchor="middle" textColor={ink} />)}
            {circle.number && <TextLines textLines={circle.number} x={circle.x} y={roundCoordinate(circle.y - circle.number.height / 2)} anchor="middle" textColor={ink} />}
          </g>
        );
      })}
      {groupLabels.map((label, index) => (
        <g key={index}>
          <TextLines textLines={label.name} x={label.x} y={label.y} anchor={label.anchor} textColor={colors.strong} />
          <TextLines textLines={label.amount} x={label.x} y={label.amountTop} anchor={label.anchor} textColor={colors.muted} />
        </g>
      ))}
      <TextLines textLines={key.totalHead} x={key.x} y={key.top} textColor={colors.muted} />
      <TextLines textLines={key.totalText} x={key.x} y={key.totalTop} textColor={colors.strong} />
      <TextLines textLines={key.areaHead} x={key.x} y={key.areaHeadTop} textColor={colors.muted} />
      {key.references.map((reference, index) => (
        <g key={index}>
          <circle cx={reference.cx} cy={reference.cy} r={reference.radius} fill={index === key.references.length - 1 ? colors.edge : "none"} stroke={colors.line} strokeWidth={1} />
          <Connector x1={reference.cx} y1={reference.circleTop} x2={reference.leaderEnd} y2={reference.circleTop} lineWidth={1} dash="2 3" />
          <TextLines textLines={reference.label} x={reference.labelX} y={reference.labelTop} />
        </g>
      ))}
      {key.keyHead && <TextLines textLines={key.keyHead} x={key.x} y={key.keyHeadTop} textColor={colors.muted} />}
      {key.entries.map((entry, index) => <LegendItem key={index} legendItem={entry.item} x={key.x} y={entry.y} color={fillOf(entry.circle)} columns={key.columns} />)}
      <TextLines textLines={key.note} x={key.x} y={key.noteTop} textColor={colors.muted} />
    </g>
  );
}
