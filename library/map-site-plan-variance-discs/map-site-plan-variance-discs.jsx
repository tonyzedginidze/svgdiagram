import React from "react";
import {
  englishLabels,
  Connector, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, geographicMap, mixHex, placePointLabels,
  readableInk, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ mapWidth: 513, mapHeight: 323, pad: 28, gap: 29, radius: 25 });

const map = geographicMap({ region: "unitedStates", width: VIEW.mapWidth, height: VIEW.mapHeight, padding: 23 });

export function projectVarianceSite({ longitude, latitude }) {
  const point = map.point([longitude, latitude]);
  return point && point[0] >= 0 && point[0] <= VIEW.mapWidth && point[1] >= 0 && point[1] <= VIEW.mapHeight ? point : null;
}

export function layoutSitePlanVarianceDiscs({ sites, unit }, measureText, options, localize = englishLabels) {
  const planned = sites.reduce((sum, item) => sum + item.plannedCount, 0);
  const actual = sites.reduce((sum, item) => sum + item.actualCount, 0);
  const delta = actual - planned;
  const format = amountFormatter([planned, actual], undefined, localize.language);
  const signed = (value) => (value > 0 ? "+" : "") + format(value);
  const fit = (label, style = TYPE_SCALE.small, maxWidth = 164) => wrapLines(label, { measureText, style, maxWidth, wordCap: Math.max(maxWidth + 30, Math.ceil(measureText(label, style))) });
  const summary = wrapTitleBlock({
    eyebrow: localize("All supplied sites · actual minus plan"), title: localize.countedUnit(unit).format(signed(delta)),
    description: localize("{0} actual · {1} planned", [format(actual), format(planned)]),
  }, { measureText, style: styleText(options), maxWidth: 421, wordCap: 452 });
  const maximum = Math.max(...sites.flatMap(({ actualCount, plannedCount }) => [actualCount, plannedCount]));
  const radius = (volume) => maximum === 0 ? 0 : VIEW.radius * Math.sqrt(volume / maximum);
  const prepared = sites.map((site, index) => {
    const point = projectVarianceSite(site);
    if (!point) throw new TextFitError(site.label + " is outside the map frame");
    const size = [radius(site.plannedCount), radius(site.actualCount)];
    const discRadius = Math.max(...size);
    const delta = site.actualCount - site.plannedCount;
    const code = String.fromCharCode(65 + index);
    return { ...site, delta, index, code, key: site.label, x: point[0], y: point[1], size, discRadius, reach: Math.max(4, discRadius), text: fit(site.label, TYPE_SCALE.smallStrong, 122) };
  });
  const overlapping = new Set(prepared.filter((site) => site.discRadius > 0 && prepared.some((other) =>
    other !== site && other.discRadius > 0 && Math.hypot(site.x - other.x, site.y - other.y) < site.discRadius + other.discRadius
  )).map(({ index }) => index));
  const labelOptions = {
    bounds: { x: 2, y: 1, width: VIEW.mapWidth - 4, height: VIEW.mapHeight - 2 },
    gap: 5, round: true, leader: 34, acceptLayout: () => true,
  };
  let places, keyed = false;
  try {
    places = placePointLabels(prepared, labelOptions);
  } catch (error) {
    if (!(error instanceof TextFitError)) throw error;
    keyed = true;
    places = placePointLabels(prepared.map((site) => ({ ...site, text: fit(site.code, TYPE_SCALE.smallStrong) })), labelOptions);
  }
  const top = summary.height + VIEW.radius + 9;
  const key = [localize("Plan"), localize("Actual above plan"), localize("Actual below plan"), localize("Actual equals plan")].map((item) => fit(item));
  const keyWidth = key.reduce((sum, entry) => sum + entry.width + 36, 0);
  const mapKey = overlapping.size
    ? localize("Disc area shows {0} on one scale · outlined labels flag overlap", [unit])
    : localize("Disc area represents {0} on one shared scale · center dots mark sites", [unit]);
  const note = fit(localize(keyed ? "{0} · letters key crowded sites" : "{0}", [mapKey]), TYPE_SCALE.small, 450);
  const headers = [localize("Site"), localize("Plan"), localize("Actual"), localize("Change")].map((item) => fit(item, TYPE_SCALE.smallStrong));
  let rowY = top + 22 + Math.max(...headers.map(({ height }) => height));
  const rows = prepared.map(({ label, code, plannedCount, actualCount, delta, index }) => {
    const text = [fit(keyed ? `${code} · ${label}` : label, TYPE_SCALE.smallStrong, 156), fit(format(plannedCount)),
      fit(format(actualCount), TYPE_SCALE.smallStrong), fit(signed(delta), TYPE_SCALE.smallStrong)];
    const y = rowY, barY = y + Math.max(...text.map(({ height }) => height)) + 6;
    rowY = barY + 22;
    return { delta, index, text, y, barY };
  });
  const labelWidth = Math.max(headers[0].width, ...rows.map(({ text }) => text[0].width + 17));
  const widths = headers.slice(1).map((header, i) => Math.max(header.width, ...rows.map(({ text }) => text[i + 1].width)) + 15);
  const ledger = VIEW.mapWidth + VIEW.gap + VIEW.pad;
  const positions = [ledger, ...widths.map((_, i) => ledger + labelWidth + widths.slice(0, i + 1).reduce((sum, value) => sum + value, 0))];
  const graphRight = positions.at(-1) + 4;
  const maximumChange = Math.max(1, ...prepared.map(({ delta }) => Math.abs(delta)));
  const footer = Math.max(top + VIEW.mapHeight + VIEW.radius + 6, rowY);
  const noteY = footer + Math.max(...key.map(({ height }) => height)) + 8;
  return {
    width: evenCeil(Math.max(graphRight + 16, keyWidth + VIEW.pad + 4)), height: evenCeil(noteY + note.height + 16),
    places, rows, headers, summary, top, ledger, positions, graphRight, footer, maximumChange, key, note, noteY, overlapping,
    features: map.features.map(({ path }) => path).join(" "), borders: map.borders,
  };
}

export function SitePlanVarianceDiscsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { places, rows, headers, summary, top, ledger, positions, graphRight, footer, maximumChange, key, note, noteY, features, borders, overlapping } = layout;
  const [more, less] = seriesColors(2, { palette: colors.palette, theme });
  const ink = (change) => change > 0 ? more : change < 0 ? less : colors.muted;
  const ground = theme.grounds[0].background;
  const land = mixHex(colors.line, colors.surface, 0.53);
  const rimInk = (hue) => [land, ground, mixHex(hue, land, 0.61), mixHex(hue, ground, 0.61)]
    .reduce((mark, fill) => readableInk(mark, colors.contrast, fill, 3), hue);
  const keyColors = [colors.muted, more, less, colors.muted];
  let keyX = VIEW.pad;
  return <g>
    <TitleBlock titleBlock={summary} x={VIEW.pad} y={0} />
    <g transform={`translate(${VIEW.pad} ${top})`}>
      <path d={features} fill={land} fillRule="evenodd" />
      {borders && <path d={borders} fill="none" stroke={colors.surface} strokeWidth={0.65} />}
      {places.toSorted((a, b) => b.reach - a.reach).map(({ index, x, y, size: [plan, actual], delta }) => {
        const width = Math.min(1, actual * 0.25);
        const fill = ink(delta);
        return <g key={index}>
          {actual > 0 && <circle cx={x} cy={y} r={actual - width / 2} fill={fill} fillOpacity={0.39}
            stroke={rimInk(fill)} strokeWidth={width} />}
          {plan > 0 && <circle cx={x} cy={y} r={plan - Math.min(1.15, plan * 0.25) / 2} fill="none" stroke={colors.strong}
            strokeWidth={Math.min(1.15, plan * 0.25)} strokeDasharray="3 2" strokeOpacity={0.78} />}
          <circle cx={x} cy={y} r={2.3} fill={colors.strong} stroke={colors.surface} strokeWidth={0.6} />
        </g>;
      })}
      {places.map(({ index, text, label, leader }) => {
        const outlined = overlapping.has(index);
        return <g key={index}>
          {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={colors.muted} lineWidth={0.85} />}
          <rect x={label.x - 2} y={label.y - 1} width={label.width + 4} height={label.height + 2} rx={2} fill={colors.surface} fillOpacity={0.91}
            stroke={outlined ? colors.muted : undefined} strokeWidth={outlined ? 0.8 : undefined} />
          <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
        </g>;
      })}
    </g>
    {headers.map((label, i) => <TextLines key={i} x={positions[i]} y={top + 7} textLines={label} anchor={i ? "end" : "start"} textColor={colors.strong} />)}
    {rows.map(({ text, delta, index, y, barY }) => {
      const mid = (ledger + graphRight) / 2;
      const end = mid + (graphRight - ledger - 8) / 2 * delta / maximumChange;
      const changeInk = readableInk(ink(delta), colors.contrast, ground);
      return <g key={index}>
        <Connector x1={ledger} x2={graphRight} y1={y - 5} y2={y - 5} lineWidth={1} lineOpacity={0.67} />
        {text.map((entry, i) => <TextLines key={i} x={positions[i]} y={y} textLines={entry} anchor={i ? "end" : "start"}
          textColor={i === 3 ? changeInk : i === 1 ? colors.muted : colors.strong} />)}
        <Connector x1={ledger} x2={graphRight - 4} y1={barY} y2={barY} lineWidth={1} lineOpacity={0.49} />
        <Connector x1={mid} x2={mid} y1={barY - 5} y2={barY + 5} color={colors.muted} lineWidth={1} />
        {delta !== 0 && <Connector x1={mid} x2={end} y1={barY} y2={barY} color={changeInk} lineWidth={2.3} cap="butt" />}
        <circle cx={end} cy={barY} r={2.8} fill={changeInk} stroke={colors.surface} strokeWidth={0.55} />
      </g>;
    })}
    {key.map((entry, i) => {
      const x = keyX;
      keyX += entry.width + 36;
      return <g key={i}>
        <circle cx={x + 6} cy={footer + 7} r={5.5} fill={i ? keyColors[i] : "none"}
          fillOpacity={i ? 0.39 : 1} stroke={i ? rimInk(keyColors[i]) : colors.strong} strokeWidth={1} strokeDasharray={i ? undefined : "2 1"} />
        <TextLines x={x + 16} y={footer} textLines={entry} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={VIEW.pad} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}
