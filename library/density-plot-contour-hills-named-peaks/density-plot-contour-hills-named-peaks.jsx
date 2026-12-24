import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  PlotAnnotation,
  plotAnnotationCorners,
  TextLines,
  TextFitError,
  TYPE_SCALE,
  wrapLines,
  amountFormatter,
  sumAmounts,
  shareTexts,
  valueScale,
  valuePosition,
  roundCoordinate,
  rampColors,
  scopedId,
  useTheme,
} from "svgdiagram-ai/kit";
import { mixtureDensity, marginalDensity, densityGrid, enclosingLevels, traceContours } from "./contour-density.js";

const PLOT = Object.freeze({ width: 480, height: 340, cell: 4, spreads: 3, ticks: 5 });
// The share of all observations each contour encloses, in percent, from the outermost band to the summit band.
const ENCLOSED_PERCENTS = Object.freeze([90, 80, 70, 60, 50, 40, 30, 20, 10]);
// The bands the key names; the ones between them are read off the ramp.
const KEY_LABEL_EVERY = 2;
// The profile of each measure on its own, along the top and right edges of the plot, each scaled to its own peak.
const PROFILE = Object.freeze({ depth: 34, gap: 5, step: 2 });
const RAMP = Object.freeze({ faintest: 0.84, deepest: 0.08 });
const AXIS = Object.freeze({ tickLength: 4, labelGap: 6, titleGap: 10 });
const PEAK = Object.freeze({ markerSize: "sm", markerReach: 7, lineGap: 1, valueGap: 6, clearance: 5, edgeInset: 6, nearest: 14, furthest: 200, step: 2, angleStep: 15 });
const KEY = Object.freeze({ gap: 28, maxWidth: 168, swatchWidth: 26, swatchHeight: 13, swatchGap: 8, blockGap: 16, headGap: 8, markGap: 14, rowGap: 6, noteGap: 12 });
const PANEL = Object.freeze({ padding: 24 });

const tenth = (value) => Math.round(value * 10) / 10;

function axisTicks(low, high, format) {
  return valueScale([low, high], { ticks: PLOT.ticks }).ticks.filter((tick) => tick >= low && tick <= high).map((tick) => ({ tick, position: valuePosition(tick, low, high), text: format(tick) }));
}

function boxesTouch(a, b, clearance) {
  return a.x < b.x + b.width + clearance && b.x < a.x + a.width + clearance && a.y < b.y + b.height + clearance && b.y < a.y + a.height + clearance;
}

function nearestBoxPoint(box, x, y) {
  return [Math.max(box.x, Math.min(x, box.x + box.width)), Math.max(box.y, Math.min(y, box.y + box.height))];
}

function segmentTouchesBox([x1, y1], [x2, y2], box, clearance) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 3));
  return Array.from({ length: steps + 1 }, (_, index) => index / steps).some((t) => {
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    return x > box.x - clearance && x < box.x + box.width + clearance && y > box.y - clearance && y < box.y + box.height + clearance;
  });
}

// Each label sits on the lowland outside every contour, as near its own summit as the hills, the plot edge and the
// labels already placed allow, preferring the side facing away from the other groups.
function placePeakLabels(peaks, { bounds, isLowland }) {
  const total = sumAmounts(peaks.map((peak) => peak.count));
  const centroid = { x: sumAmounts(peaks.map((peak) => peak.px * peak.count)) / total, y: sumAmounts(peaks.map((peak) => peak.py * peak.count)) / total };
  const placed = [];
  const order = peaks.map((_, index) => index).sort((a, b) => peaks[b].count - peaks[a].count || a - b);
  for (const index of order) {
    const peak = peaks[index];
    const away = (Math.atan2(peak.py - centroid.y, peak.px - centroid.x) * 180) / Math.PI;
    const turn = (angle) => Math.abs(((angle - away + 540) % 360) - 180);
    const angles = Array.from({ length: 360 / PEAK.angleStep }, (_, step) => step * PEAK.angleStep).sort((a, b) => turn(a) - turn(b));
    const others = peaks.filter((_, other) => other !== index);
    let found;
    for (let distance = PEAK.nearest; distance <= PEAK.furthest && !found; distance += PEAK.step) {
      for (const angle of angles) {
        const dx = Math.cos((angle * Math.PI) / 180), dy = Math.sin((angle * Math.PI) / 180);
        const reach = Math.min(peak.width / 2 / Math.max(Math.abs(dx), 1e-9), peak.height / 2 / Math.max(Math.abs(dy), 1e-9));
        const box = { x: peak.px + dx * (distance + reach) - peak.width / 2, y: peak.py + dy * (distance + reach) - peak.height / 2, width: peak.width, height: peak.height };
        const leader = [[peak.px, peak.py], nearestBoxPoint(box, peak.px, peak.py)];
        const inside = box.x >= bounds.x + PEAK.edgeInset && box.y >= bounds.y + PEAK.edgeInset && box.x + box.width <= bounds.x + bounds.width - PEAK.edgeInset && box.y + box.height <= bounds.y + bounds.height - PEAK.edgeInset;
        if (!inside || !isLowland(box, PEAK.clearance)) continue;
        if (others.some((other) => boxesTouch(box, { x: other.px - PEAK.markerReach, y: other.py - PEAK.markerReach, width: PEAK.markerReach * 2, height: PEAK.markerReach * 2 }, PEAK.clearance))) continue;
        if (placed.some((label) => boxesTouch(box, label.box, PEAK.clearance * 2) || segmentTouchesBox(...label.leader, box, PEAK.clearance) || segmentTouchesBox(...leader, label.box, PEAK.clearance))) continue;
        found = { box, leader };
        break;
      }
    }
    if (!found) throw new TextFitError(`No clear place beside the contours for the label of group "${peak.name}"; shorten the name or use fewer groups`);
    placed.push({ index, ...found });
  }
  return placed.sort((a, b) => a.index - b.index);
}

export function layoutContourDensity({ xAxis, yAxis, countLabel, groups }, measureText, localize = englishLabels) {
  const block = (text, style = TYPE_SCALE.small, maxWidth = KEY.maxWidth) => wrapLines(text, { style, maxWidth, measureText });
  const xLow = Math.min(...groups.map((group) => group.x - PLOT.spreads * group.width)), xHigh = Math.max(...groups.map((group) => group.x + PLOT.spreads * group.width));
  const yLow = Math.min(...groups.map((group) => group.y - PLOT.spreads * group.height)), yHigh = Math.max(...groups.map((group) => group.y + PLOT.spreads * group.height));
  const columns = PLOT.width / PLOT.cell, rows = PLOT.height / PLOT.cell;
  const xAt = (column) => xLow + ((xHigh - xLow) * column) / columns, yAt = (row) => yHigh - ((yHigh - yLow) * row) / rows;
  const density = mixtureDensity(groups);
  const grid = densityGrid(density, { columns, rows, xAt, yAt });
  const counts = groups.map((group) => group.count);
  const total = sumAmounts(counts);
  const levels = enclosingLevels(grid, { cellArea: ((xHigh - xLow) / columns) * ((yHigh - yLow) / rows), total, shares: ENCLOSED_PERCENTS.map((percent) => percent / 100) });

  const xTicks = axisTicks(xLow, xHigh, amountFormatter([xLow, xHigh], undefined, localize.language)), yTicks = axisTicks(yLow, yHigh, amountFormatter([yLow, yHigh], undefined, localize.language));
  const xTickBlocks = xTicks.map((tick) => block(tick.text)), yTickBlocks = yTicks.map((tick) => block(tick.text));
  const axisTitle = (axis) => block(axis.label + (axis.unit ? ` (${axis.unit})` : ""), TYPE_SCALE.smallStrong, PLOT.width);
  const xTitle = axisTitle(xAxis), yTitle = axisTitle(yAxis);

  const gutter = Math.ceil(Math.max(...yTickBlocks.map((tick) => tick.width)) + AXIS.labelGap + AXIS.tickLength);
  const left = PANEL.padding + gutter, top = PANEL.padding + yTitle.height + AXIS.titleGap + PROFILE.depth + PROFILE.gap;
  const right = left + PLOT.width, bottom = top + PLOT.height;
  const toX = (value) => roundCoordinate(left + valuePosition(value, xLow, xHigh) * PLOT.width);
  const toY = (value) => roundCoordinate(bottom - valuePosition(value, yLow, yHigh) * PLOT.height);

  const bands = levels.map((level) => traceContours(grid, level)
    .map((loop) => `${loop.map(([column, row], index) => `${index ? "L" : "M"}${tenth(left + column * PLOT.cell)} ${tenth(top + row * PLOT.cell)}`).join("")}Z`).join(""));

  const format = amountFormatter([...counts, total], undefined, localize.language);
  const shares = shareTexts(counts, localize.language);
  const peaks = groups.map((group, index) => {
    const name = block(group.name, TYPE_SCALE.smallStrong), share = block(shares[index], TYPE_SCALE.smallStrong), count = block(format(group.count));
    return {
      name, share, count,
      px: toX(group.x), py: toY(group.y),
      width: Math.ceil(Math.max(name.width, share.width + PEAK.valueGap + count.width)),
      height: name.height + PEAK.lineGap + Math.max(share.height, count.height),
    };
  });
  const lowland = levels[0];
  const densityAtPixel = (px, py) => density(xLow + ((px - left) / PLOT.width) * (xHigh - xLow), yHigh - ((py - top) / PLOT.height) * (yHigh - yLow));
  const isLowland = (box, clearance) => {
    const xs = [0, 0.25, 0.5, 0.75, 1].map((t) => box.x - clearance + t * (box.width + clearance * 2));
    const ys = [0, 0.5, 1].map((t) => box.y - clearance + t * (box.height + clearance * 2));
    return xs.every((x) => ys.every((y) => densityAtPixel(x, y) < lowland));
  };
  const placements = placePeakLabels(peaks.map((peak, index) => ({ ...peak, name: groups[index].name, count: groups[index].count })), {
    bounds: { x: left, y: top, width: PLOT.width, height: PLOT.height }, isLowland,
  });
  const labels = peaks.map((peak, index) => {
    const { box, leader: [[fromX, fromY], [toXEdge, toYEdge]] } = placements[index];
    const length = Math.hypot(toXEdge - fromX, toYEdge - fromY);
    const x = roundCoordinate(box.x), y = roundCoordinate(box.y);
    return {
      ...peak, x, y,
      valueTop: y + peak.name.height + PEAK.lineGap,
      leader: {
        x1: roundCoordinate(fromX + ((toXEdge - fromX) * PEAK.markerReach) / length), y1: roundCoordinate(fromY + ((toYEdge - fromY) * PEAK.markerReach) / length),
        x2: roundCoordinate(toXEdge), y2: roundCoordinate(toYEdge),
      },
    };
  });

  const profile = (axis, low, high, length, point) => {
    const marginal = marginalDensity(groups, axis);
    const heights = Array.from({ length: length / PROFILE.step + 1 }, (_, index) => marginal(low + ((high - low) * index * PROFILE.step) / length));
    const peak = Math.max(...heights);
    const outline = heights.map((value, index) => point(index * PROFILE.step, (PROFILE.depth * value) / peak));
    return { outline: `M${outline.map(([x, y]) => `${tenth(x)} ${tenth(y)}`).join("L")}`, base: [point(length, 0), point(0, 0)].map(([x, y]) => `L${tenth(x)} ${tenth(y)}`).join("") };
  };
  const profiles = [
    profile("x", xLow, xHigh, PLOT.width, (along, rise) => [left + along, top - PROFILE.gap - rise]),
    profile("y", yLow, yHigh, PLOT.height, (along, rise) => [right + PROFILE.gap + rise, bottom - along]),
  ];

  const xTickTop = bottom + AXIS.tickLength + AXIS.labelGap;
  const xTitleTop = xTickTop + Math.max(...xTickBlocks.map((tick) => tick.height)) + AXIS.titleGap;
  const plotBottom = xTitleTop + xTitle.height;

  const keyX = right + PROFILE.gap + PROFILE.depth + KEY.gap;
  const countHead = block(countLabel), totalText = block(format(total), TYPE_SCALE.title);
  const bandHead = block(localize("Share inside each contour"));
  const bandLabels = [...ENCLOSED_PERCENTS].reverse().map((percent, index) => (index % KEY_LABEL_EVERY ? undefined : block(localize.decimal(`${percent}%`))));
  const markLabel = block(localize("Group center"));
  const profileLabel = block(localize("Each measure on its own"));
  const note = block(localize("Density modelled from each group's center, spread and count"));
  const swatchesHeight = ENCLOSED_PERCENTS.length * KEY.swatchHeight;
  const markRow = Math.max(markLabel.height, PEAK.markerReach * 2);
  const keyHeight = countHead.height + totalText.height + KEY.blockGap + bandHead.height + KEY.headGap + swatchesHeight + KEY.markGap + markRow * 2 + KEY.rowGap + KEY.noteGap + note.height;
  const keyTop = roundCoordinate(top + Math.max(0, (PLOT.height - keyHeight) / 2));
  const totalTop = keyTop + countHead.height;
  const bandHeadTop = totalTop + totalText.height + KEY.blockGap;
  const swatchTop = bandHeadTop + bandHead.height + KEY.headGap;
  const markTop = swatchTop + swatchesHeight + KEY.markGap;
  const profileTop = markTop + markRow + KEY.rowGap;
  const noteTop = profileTop + markRow + KEY.noteGap;
  const swatchLabelX = keyX + KEY.swatchWidth + KEY.swatchGap;
  const keyRight = Math.max(keyX + countHead.width, keyX + totalText.width, keyX + bandHead.width, swatchLabelX + Math.max(...bandLabels.map((label) => label?.width ?? 0)), keyX + PEAK.markerReach * 2 + KEY.swatchGap + Math.max(markLabel.width, profileLabel.width), keyX + note.width);

  return {
    width: Math.ceil(keyRight + PANEL.padding),
    height: Math.ceil(Math.max(plotBottom, keyTop + keyHeight) + PANEL.padding),
    plot: { left, top, right, bottom, width: PLOT.width, height: PLOT.height },
    bands, labels, profiles,
    xTicks: xTicks.map((tick, index) => ({ x: roundCoordinate(left + tick.position * PLOT.width), block: xTickBlocks[index] })),
    yTicks: yTicks.map((tick, index) => ({ y: roundCoordinate(bottom - tick.position * PLOT.height), block: yTickBlocks[index] })),
    xTickTop, xTitle, xTitleTop, xTitleX: roundCoordinate(left + PLOT.width / 2), yTitle, yTitleTop: PANEL.padding,
    key: {
      x: keyX, countHead, top: keyTop, totalText, totalTop, bandHead, bandHeadTop, swatchTop, swatchLabelX, markLabel, markTop, markRow, profileLabel, profileTop, note, noteTop,
      bandLabels: bandLabels.map((label, index) => label && { block: label, top: roundCoordinate(swatchTop + index * KEY.swatchHeight + (KEY.swatchHeight - label.height) / 2) }),
    },
  };
}

export function ContourDensityBody({ layout: l, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const paints = rampColors(options.accent ?? colors.accent, ENCLOSED_PERCENTS.length, { ...RAMP, theme });
  const { plot, key } = l;
  const clipId = scopedId("contour-plot", [plot.left, plot.top, plot.width, plot.height]);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={colors.soft} border={false} finish="flat" lift={false} />
      <defs>
        <clipPath id={clipId}><rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} /></clipPath>
      </defs>
      <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill={colors.surface} />
      {l.xTicks.map((tick, index) => <Connector key={`x${index}`} x1={tick.x} y1={plot.top} x2={tick.x} y2={plot.bottom} lineWidth={1} color={colors.edge} lineOpacity={0.7} />)}
      {l.yTicks.map((tick, index) => <Connector key={`y${index}`} x1={plot.left} y1={tick.y} x2={plot.right} y2={tick.y} lineWidth={1} color={colors.edge} lineOpacity={0.7} />)}
      <g clipPath={`url(#${clipId})`}>
        {l.bands.map((path, index) => <path key={index} d={path} fill={paints[index]} fillRule="evenodd" stroke={colors.surface} strokeWidth={0.75} strokeOpacity={0.75} strokeLinejoin="round" />)}
      </g>
      {l.profiles.map((profile, index) => (
        <g key={index}>
          <path d={`${profile.outline}${profile.base}Z`} fill={paints[1]} />
          <path d={profile.outline} fill="none" stroke={paints[Math.ceil(paints.length / 2)]} strokeWidth={1.25} strokeLinejoin="round" />
        </g>
      ))}
      <Connector x1={plot.left} y1={plot.top} x2={plot.left} y2={plot.bottom} lineWidth={1.5} />
      <Connector x1={plot.left} y1={plot.bottom} x2={plot.right} y2={plot.bottom} lineWidth={1.5} />
      {l.xTicks.map((tick, index) => (
        <g key={`xt${index}`}>
          <Connector x1={tick.x} y1={plot.bottom} x2={tick.x} y2={plot.bottom + AXIS.tickLength} lineWidth={1} />
          <TextLines textLines={tick.block} x={tick.x} y={l.xTickTop} anchor="middle" textColor={colors.muted} />
        </g>
      ))}
      {l.yTicks.map((tick, index) => (
        <g key={`yt${index}`}>
          <Connector x1={plot.left - AXIS.tickLength} y1={tick.y} x2={plot.left} y2={tick.y} lineWidth={1} />
          <TextLines textLines={tick.block} x={plot.left - AXIS.tickLength - AXIS.labelGap} y={roundCoordinate(tick.y - tick.block.height / 2)} anchor="end" textColor={colors.muted} />
        </g>
      ))}
      <TextLines textLines={l.yTitle} x={PANEL.padding} y={l.yTitleTop} textColor={colors.body} />
      <TextLines textLines={l.xTitle} x={l.xTitleX} y={l.xTitleTop} anchor="middle" textColor={colors.body} />
      {l.labels.map((label, index) => (
        <g key={index}>
          <Connector {...label.leader} lineWidth={1} color={colors.strong} />
          <Marker x={label.px} y={label.py} size={PEAK.markerSize} color={paints.at(-1)} />
          <PlotAnnotation x={label.x} y={label.y} width={label.width} height={label.height}>
            <TextLines textLines={label.name} x={label.x} y={label.y} textColor={colors.strong} />
            <TextLines textLines={label.share} x={label.x} y={label.valueTop} textColor={colors.strong} />
            <TextLines textLines={label.count} x={label.x + label.share.width + PEAK.valueGap} y={label.valueTop} textColor={colors.muted} />
          </PlotAnnotation>
        </g>
      ))}
      <TextLines textLines={key.countHead} x={key.x} y={key.top} textColor={colors.muted} />
      <TextLines textLines={key.totalText} x={key.x} y={key.totalTop} textColor={colors.strong} />
      <TextLines textLines={key.bandHead} x={key.x} y={key.bandHeadTop} textColor={colors.muted} />
      {key.bandLabels.map((label, index) => (
        <g key={index}>
          <rect x={key.x} y={key.swatchTop + index * KEY.swatchHeight} width={KEY.swatchWidth} height={KEY.swatchHeight} fill={paints[paints.length - 1 - index]} />
          {label && <TextLines textLines={label.block} x={key.swatchLabelX} y={label.top} />}
        </g>
      ))}
      <Marker x={key.x + PEAK.markerReach} y={roundCoordinate(key.markTop + key.markRow / 2)} size={PEAK.markerSize} color={paints.at(-1)} />
      <TextLines textLines={key.markLabel} x={key.x + PEAK.markerReach * 2 + KEY.swatchGap} y={roundCoordinate(key.markTop + (key.markRow - key.markLabel.height) / 2)} />
      <path d={`M${key.x} ${key.profileTop + key.markRow}c4 0 4 -${key.markRow} 7 -${key.markRow}s3 ${key.markRow} 7 ${key.markRow}z`} fill={paints[1]} stroke={paints[Math.ceil(paints.length / 2)]} strokeWidth={1.25} strokeLinejoin="round" />
      <TextLines textLines={key.profileLabel} x={key.x + PEAK.markerReach * 2 + KEY.swatchGap} y={roundCoordinate(key.profileTop + (key.markRow - key.profileLabel.height) / 2)} />
      <TextLines textLines={key.note} x={key.x} y={key.noteTop} textColor={colors.muted} />
    </g>
  );
}
