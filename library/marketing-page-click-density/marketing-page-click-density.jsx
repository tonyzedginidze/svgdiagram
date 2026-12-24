import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, ColorScale, Connector, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxesOverlap,
  countShareText, decimalIntegerGrid, densityContours, evenCeil, measureBadgeLabel, measureColorScale, mixHex,
  placePointLabels, readableInk, scopedId, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ x: 15, y: 31, width: 312, height: 208, toolbar: 18, gutter: 37, pad: 12 });
const KEY_SIZE = "xs";
const KEY = BADGE_SIZES[KEY_SIZE].badgeSize;

export function viewportGrid(regions, points = []) {
  const { values } = decimalIntegerGrid([
    100, ...regions.flatMap(({ x, y, width, height }) => [x, y, width, height]), ...points.flatMap(({ x, y }) => [x, y]),
  ]);
  const bounds = regions.map((_, i) => {
    const [left, top, width, height] = values.slice(1 + i * 4, 5 + i * 4);
    return { left, top, right: left + width, bottom: top + height };
  });
  const start = 1 + regions.length * 4;
  const locations = points.map((_, i) => values.slice(start + i * 2, start + i * 2 + 2));
  return { edge: values[0], bounds, locations };
}

export function layoutClickDensity({ regions, points }, measureText, options, localize = englishLabels) {
  const grid = viewportGrid(regions, points);
  const count = regions.map(() => 0);
  let outside = 0;
  grid.locations.forEach(([x, y], i) => {
    const included = grid.bounds.findIndex(({ left, top, right, bottom }) =>
      x >= left && (x < right || (right === grid.edge && x === right)) &&
      y >= top && (y < bottom || (bottom === grid.edge && y === bottom)));
    if (included < 0) outside += points[i].count;
    else count[included] += points[i].count;
  });
  const total = count.reduce((sum, value) => sum + value, outside);
  const format = amountFormatter([...count, outside, total], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 162) => wrapLines(text, { measureText, style, maxWidth, wordCap: 360 });
  const entries = regions.map(({ label, x, y, width, height }, index) => ({
    index, x: VIEW.x + x / 100 * VIEW.width, y: VIEW.y + y / 100 * VIEW.height,
    width: width / 100 * VIEW.width, height: height / 100 * VIEW.height,
    code: measureBadgeLabel(String.fromCharCode(65 + index), { size: KEY_SIZE, measureText }),
    name: fit(label, TYPE_SCALE.smallStrong), count: count[index],
    share: fit(format(count[index]) + " · " + countShareText(count[index], total, localize.language)),
  }));
  const fixed = entries.flatMap(({ index, x, y, width, height }) => width >= KEY + 5 && height >= KEY + 5
    ? [{ index, left: x + 3, top: y + 3, right: x + 3 + KEY, bottom: y + 3 + KEY }] : []);
  const fixedIds = new Set(fixed.map(({ index }) => index));
  const loose = placePointLabels(entries.filter(({ index }) => !fixedIds.has(index)).map(({ index, x, y, width, height }) => ({
    key: index, x: x + width / 2, y: y + height / 2, text: { width: KEY, height: KEY },
  })), {
    bounds: { x: 0, y: VIEW.y - 7, width: VIEW.x + VIEW.width + 10, height: VIEW.height + 18 },
    reach: 1, gap: 5, leader: 18,
    acceptLayout: (labels) => labels.every(({ label }) => fixed.every((badge) => !boxesOverlap({
      left: label.x, top: label.y, right: label.x + label.width, bottom: label.y + label.height,
    }, badge, 4))),
  });
  const keys = [
    ...fixed.map(({ index, left, top }) => ({ index, x: left, y: top })),
    ...loose.map(({ key: index, x, y, label }) => ({
      index, x: label.x, y: label.y,
      leader: {
        first: [x, y],
        last: [Math.max(label.x, Math.min(x, label.x + KEY)), Math.max(label.y, Math.min(y, label.y + KEY))],
      },
    })),
  ];
  const contours = densityContours({
    width: VIEW.width, height: VIEW.height,
    points: points.map(({ x, y, count: weight }) => ({ x: x / 100 * VIEW.width, y: y / 100 * VIEW.height, weight })),
    bandwidth: 12, levels: 6,
  });
  const summary = wrapTitleBlock({ eyebrow: localize("Recorded clicks"), title: format(total), description: localize("Counts and shares by region") },
    { measureText, maxWidth: 215, wordCap: 280, style: styleText(options) });
  const sorted = entries.toSorted((a, b) => b.count - a.count);
  const scaleTitle = fit(localize("Click density"), TYPE_SCALE.smallStrong);
  const scale = measureColorScale({ low: localize("Low"), high: localize("High") }, { measureText });
  const ledgerX = VIEW.x + Math.max(VIEW.width + VIEW.gutter, scaleTitle.width + 13 + scale.width + 26);
  const ledgerWidth = Math.max(summary.width, KEY + Math.max(...sorted.map(({ name }) => name.width))
    + Math.max(...sorted.map(({ share }) => share.width)) + 37);
  const outsideText = fit(localize("{0} outside regions", [format(outside) + (outside === 1 ? localize(" click") : localize(" clicks"))]), TYPE_SCALE.smallStrong, ledgerWidth);
  let nextY = summary.height + 18;
  const ledger = sorted.map((entry) => {
    const row = { ...entry, y: nextY };
    nextY += Math.max(KEY, entry.name.height, entry.share.height) + 11;
    return row;
  });
  const foot = fit(localize("Contours show smoothed concentration"), TYPE_SCALE.small, 260);
  const scaleY = VIEW.y + VIEW.height + 19;
  return {
    width: evenCeil(Math.max(ledgerX + ledgerWidth, VIEW.x + scaleTitle.width + 13 + scale.width) + VIEW.pad),
    height: evenCeil(Math.max(scaleY + scale.height + foot.height + 22, nextY + outsideText.height + VIEW.pad)),
    entries, keys, contours, summary, ledger, ledgerX, ledgerEnd: ledgerX + ledgerWidth, outsideText,
    outsideY: nextY, scaleTitle, scale, scaleY, foot,
  };
}

export function ClickDensityBody({ layout }) {
  const { colors } = useTheme();
  const { entries, keys, contours, summary, ledger, ledgerX, ledgerEnd, outsideText, outsideY, scaleTitle, scale, scaleY, foot } = layout;
  const mask = scopedId("click-density-viewport", [VIEW.x, VIEW.y, VIEW.width, VIEW.height]);
  const tint = (share) => mixHex(colors.accent, colors.surface, 0.88 - 0.74 * share);
  const contourInk = (share) => mixHex(colors.accent, colors.surface, 0.71 - 0.5 * share);
  const plotFills = [colors.surface, colors.soft, ...contours.flatMap(({ share }) => [tint(share), contourInk(share)])];
  const regionInk = plotFills.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), colors.line);
  return <g>
    <defs><clipPath id={mask}><rect x={VIEW.x} y={VIEW.y} width={VIEW.width} height={VIEW.height} /></clipPath></defs>
    <Surface x={VIEW.x} y={VIEW.y - VIEW.toolbar} width={VIEW.width} height={VIEW.height + VIEW.toolbar}
      radius={5} finish="flat" lift={false} />
    <Connector x1={VIEW.x} x2={VIEW.x + VIEW.width} y1={VIEW.y} y2={VIEW.y} lineWidth={1} />
    {[0, 1, 2].map((dot) => <circle key={dot} cx={VIEW.x + 9 + dot * 7} cy={VIEW.y - 8} r={1.7} fill={colors.muted} />)}
    <g clipPath={`url(#${mask})`}>
      {entries.map(({ index, x, y, width, height }) => <rect key={index} x={x} y={y} width={width} height={height} fill={colors.soft} />)}
      <g transform={`translate(${VIEW.x} ${VIEW.y})`}>
        {contours.map(({ path, share }) => <path key={share} d={path} fill={tint(share)}
          stroke={contourInk(share)} strokeWidth={0.75} fillRule="evenodd" />)}
      </g>
      {entries.map(({ index, x, y, width, height }) => <rect key={index} x={x} y={y} width={width} height={height}
        fill="none" stroke={regionInk} strokeWidth={1} />)}
    </g>
    {keys.map(({ index, x, y, leader }) => <g key={index}>
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={colors.strong} lineWidth={1} />}
      <Badge x={x} y={y} size={KEY_SIZE} label={entries[index].code} color={colors.strong} variant="solid" shell={false} finish="flat" />
    </g>)}
    <TextLines x={VIEW.x} y={scaleY} textLines={scaleTitle} textColor={colors.strong} />
    <ColorScale colorScale={scale} x={VIEW.x + scaleTitle.width + 13} y={scaleY} lowColor={tint(0)} highColor={tint(1)} />
    <TextLines x={VIEW.x} y={scaleY + scale.height + 8} textLines={foot} textColor={colors.muted} />
    <Connector x1={ledgerX - 16} x2={ledgerX - 16} y1={4} y2={layout.height - 8} lineWidth={1} />
    <TitleBlock x={ledgerX} y={0} titleBlock={summary} />
    {ledger.map(({ index, y, code, name, share }) => <g key={index}>
      <Connector x1={ledgerX} x2={ledgerEnd} y1={y - 5} y2={y - 5} lineWidth={1} />
      <Badge x={ledgerX} y={y} size={KEY_SIZE} label={code} color={colors.strong} variant="solid" shell={false} finish="flat" />
      <TextLines x={ledgerX + KEY + 10} y={y + 2} textLines={name} textColor={colors.strong} />
      <TextLines x={ledgerEnd} y={y + 2} textLines={share} textColor={colors.muted} anchor="end" />
    </g>)}
    <TextLines x={ledgerX} y={outsideY} textLines={outsideText} textColor={colors.muted} />
  </g>;
}
