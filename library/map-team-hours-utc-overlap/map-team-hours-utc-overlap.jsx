import React from "react";
import {
  englishLabels,
  Connector, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, evenCeil, geographicMap, markerExtent,
  mixHex, placePointLabels, readableInk, roundCoordinate, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const DAY = 1440;
const FRAME = Object.freeze({ mapWidth: 398, mapHeight: 232, span: 420, row: 53, gap: 25, pad: 10, bar: 16 });
const map = geographicMap({ projection: "equalEarth", center: [-28, 0], width: FRAME.mapWidth, height: FRAME.mapHeight, padding: 8 });

function clock(minute) {
  return [Math.floor(minute / 60), minute % 60].map((value) => String(value).padStart(2, "0")).join(":");
}

function windowSpans({ startMinute, endMinute, offsetMinutes }) {
  const duration = endMinute - startMinute + (endMinute < startMinute ? DAY : 0);
  if (duration === DAY) return [[0, DAY]];
  const start = ((startMinute - offsetMinutes) % DAY + DAY) % DAY;
  const end = start + duration;
  return end <= DAY ? [[start, end]] : [[start, DAY], [0, end - DAY]];
}

function sharedSpans(sites) {
  const edges = [...new Set([0, DAY, ...sites.flat(2)])].sort((a, b) => a - b);
  const shared = [];
  edges.slice(1).forEach((end, i) => {
    const start = edges[i];
    if (!sites.every((window) => window.some(([from, to]) => from <= start && to >= end))) return;
    const latest = shared.at(-1);
    if (latest && latest[1] === start) latest[1] = end;
    else shared.push([start, end]);
  });
  return shared;
}

export function layoutTeamHoursMap({ sites }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 151) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth + 30, Math.ceil(measureText(text, style))) });
  const spans = sites.map(windowSpans);
  const shared = sharedSpans(spans);
  const summary = wrapTitleBlock({
    eyebrow: localize("Everyone staffed"),
    title: shared.length ? shared.map(([start, end]) => clock(start) + "–" + clock(end)).join(", ") : localize("No shared window"),
    description: shared.length ? localize("UTC · shared working time") : localize("UTC · no overlap among all sites"),
  }, { measureText, style: styleText(options), maxWidth: 310, wordCap: 380 });
  const originMap = FRAME.pad;
  const trackSites = sites.map((site, i) => {
    const sign = site.offsetMinutes >= 0 ? "+" : "-";
    const code = String.fromCharCode(65 + i);
    const position = map.point([site.longitude, site.latitude]);
    if (!position) throw new TextFitError(`${site.label} cannot be shown at its exact coordinates on the world map`);
    return {
      name: fit(code + "  " + site.label, TYPE_SCALE.bodyStrong),
      local: fit(clock(site.startMinute) + "–" + clock(site.endMinute) + " · UTC" + sign + clock(Math.abs(site.offsetMinutes))),
      position,
      key: code,
    };
  });
  const columnWidth = Math.max(...trackSites.map(({ name, local }) => Math.max(name.width, local.width)));
  const labelX = FRAME.mapWidth + FRAME.gap + FRAME.pad;
  const left = labelX + columnWidth + 19;
  const right = left + FRAME.span;
  const header = fit(localize("UTC working windows"), TYPE_SCALE.smallStrong, 215);
  const mapCaption = fit(localize("Team locations"), TYPE_SCALE.smallStrong);
  const mapY = summary.height + 24;
  const top = mapY + 25;
  const rowPitch = Math.max(FRAME.row, ...trackSites.map(({ name, local }) => name.height + local.height + 14));
  const bottom = top + rowPitch * sites.length;
  const x = (value) => roundCoordinate(left + FRAME.span * value / DAY);
  const grouped = new Map();
  trackSites.forEach(({ position, key }, index) => {
    const id = position.join(",");
    if (!grouped.has(id)) grouped.set(id, { x: originMap + position[0], y: mapY + position[1], key, idx: index, codes: [] });
    grouped.get(id).codes.push(key);
  });
  const marks = placePointLabels([...grouped.values()].map((group) => ({ ...group, text: fit(group.codes.join(" "), TYPE_SCALE.smallStrong, 64) })), {
    bounds: { x: originMap + 3, y: mapY + 3, width: map.width - 6, height: map.height - 6 },
    reach: markerExtent("sm"), gap: 4, round: true, leader: 23, acceptLayout: () => true,
  });
  const note = fit(localize("Offsets apply to the supplied workday · shared hours use UTC"), TYPE_SCALE.small, 333);
  return {
    summary, map, originMap, mapY, mapCaption, rows: trackSites.map((site, i) => ({
      ...site, y: top + rowPitch * (i + 0.5), spans: spans[i].map(([start, end]) => [x(start), x(end)]),
    })),
    marks, header, labelX, left, right, top, bottom, note,
    shared: shared.map(([start, end]) => [x(start), x(end)]),
    ticks: [0, 240, 480, 720, 960, 1200, DAY].map((minute) => ({ x: x(minute), text: fit(clock(minute)) })),
    width: evenCeil(right + 26),
    height: evenCeil(Math.max(bottom + 29, mapY + FRAME.mapHeight + note.height + 27)),
  };
}

export function TeamHoursMapBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, map, originMap, mapY, mapCaption, marks, rows, header, labelX, left, right, top, bottom, shared, ticks, note } = layout;
  const palette = seriesColors(rows.length, { palette: colors.palette, theme });
  const ground = theme.grounds[0].background;
  const land = mixHex(colors.accent, colors.surface, 0.83);
  const sharedFill = mixHex(colors.accent, colors.surface, 0.87);
  const onMap = (ink) => [land, colors.soft, colors.surface, ground]
    .reduce((mark, fill) => readableInk(mark, colors.contrast, fill, 3), ink);
  const onTimeline = (ink) => readableInk(readableInk(ink, colors.contrast, ground, 3), colors.contrast, sharedFill, 3);
  const mapInks = palette.map(onMap);
  const barInks = palette.map(onTimeline);
  const leaderInk = onMap(colors.line);
  const sharedEdge = onTimeline(colors.accent);
  return <g>
    <TitleBlock x={originMap} y={0} titleBlock={summary} />
    <TextLines x={originMap} y={mapY - 16} textLines={mapCaption} textColor={colors.strong} />
    <g transform={`translate(${originMap} ${mapY})`}>
      <path d={map.outline} fill={colors.soft} stroke={colors.line} />
      <path d={map.graticule} fill="none" stroke={colors.line} strokeOpacity={0.58} strokeWidth={0.6} />
      <path d={map.features.map(({ path }) => path).join(" ")} fill={land} fillRule="evenodd" />
      <path d={map.borders} fill="none" stroke={colors.surface} strokeWidth={0.5} />
    </g>
    {marks.map(({ x, y, key, idx, label, text, leader }) => <g key={key}>
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={leaderInk} lineWidth={1} />}
      <Marker x={x} y={y} color={mapInks[idx]} size="sm" />
      <rect x={label.x - 2} y={label.y - 1} width={label.width + 4} height={label.height + 2} rx={2}
        fill={colors.surface} fillOpacity={0.94} />
      <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
    </g>)}
    <TextLines x={left} y={top - 25} textLines={header} textColor={colors.strong} />
    {shared.map(([start, end], i) => <rect key={i} x={start} y={top} width={end - start} height={bottom - top} fill={sharedFill} />)}
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.68} />
      <TextLines x={x} y={bottom + 8} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    {rows.map(({ name, local, y, spans }, i) => <g key={i}>
      <TextLines x={labelX} y={y - name.height} textLines={name} textColor={colors.strong} />
      <TextLines x={labelX} y={y + 2} textLines={local} textColor={colors.muted} />
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} />
      {spans.map(([start, end], j) => <rect key={j} x={start} y={y - FRAME.bar / 2} width={end - start} height={FRAME.bar} fill={barInks[i]} />)}
    </g>)}
    {shared.flatMap(([start, end], i) => [start, end].map((x, j) => <Connector key={i + "-" + j}
      x1={x} x2={x} y1={top} y2={bottom} color={sharedEdge} lineWidth={1} dash="dotted" />))}
    <TextLines x={originMap} y={mapY + FRAME.mapHeight + 13} textLines={note} textColor={colors.muted} />
  </g>;
}
