import React from "react";
import {
  englishLabels,
  Connector, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, geographicMap, mixHex,
  placePointLabels, readableInk, scopedId, seriesColors, styleText, sumAmountProducts, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ width: 405, height: 245, gap: 38, maxTrack: 9, pad: 10, mapPad: 7 });

const map = geographicMap({ region: "unitedStates", width: VIEW.width, height: VIEW.height, padding: VIEW.mapPad });

function coordinates({ longitude, latitude }) {
  return [longitude, latitude];
}

export function projectShipmentSite(site) {
  const at = map.point(coordinates(site));
  if (!at || at[0] < VIEW.mapPad || at[0] > VIEW.width - VIEW.mapPad || at[1] < VIEW.mapPad || at[1] > VIEW.height - VIEW.mapPad) return null;
  return at;
}

export function layoutShipmentHubConsolidation({ unit, distanceUnit, origins, hub, deliverySite, onwardDistance }, measureText, options, localize = englishLabels) {
  const count = origins.reduce((sum, site) => sum + site.count, 0);
  const directLegs = origins.map(({ count, directDistance }) => [count, directDistance]);
  const hubLegs = [...origins.map(({ count, hubDistance }) => [count, hubDistance]), [count, onwardDistance]];
  const direct = sumAmountProducts(directLegs);
  const withHub = sumAmountProducts(hubLegs);
  const diff = sumAmountProducts([...hubLegs, ...directLegs.map(([units, distance]) => [-units, distance])]);
  const format = amountFormatter([count, direct, withHub], undefined, localize.language);
  const amount = format;
  const signed = (value) => (value > 0 ? "+" : "") + amount(value);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 145) => wrapLines(value, { measureText, style, maxWidth, wordCap: Math.max(maxWidth + 29, Math.ceil(measureText(value, style))) });
  const summary = wrapTitleBlock({
    eyebrow: localize("Change in weighted distance"),
    title: localize.countedUnit(unit + " × " + distanceUnit).format(signed(diff)),
    description: localize("Via hub minus direct for the same {0} {1}", [amount(count), unit]),
  }, { measureText, style: styleText(options), maxWidth: 455, wordCap: 495 });
  const maxStroke = VIEW.maxTrack / count;
  const sites = [...origins, hub, deliverySite].map((site, index) => {
    const point = projectShipmentSite(site);
    if (!point) throw new TextFitError(site.label + " is outside the map frame");
    const role = site === hub ? "hub" : site === deliverySite ? "destination" : "origin";
    const text = fit(site.label, TYPE_SCALE.smallStrong);
    return { index, key: site.label, role, x: point[0], y: point[1], text, position: coordinates(site), site };
  });
  const hubSite = sites.at(-2), destinationSite = sites.at(-1);
  const leg = (from, to, size) => {
    const d = map.route(from.position, to.position);
    if (!d) throw new TextFitError("A supplied shipment leg leaves the map frame");
    return { d, size: size * maxStroke, index: from.index, common: from === hubSite };
  };
  const originSites = sites.filter(({ role }) => role === "origin");
  const panel = (throughHub) => {
    const named = throughHub ? sites : [...originSites, destinationSite];
    const activeLegs = originSites.map((site) => [site, throughHub ? hubSite : destinationSite, site.site.count]);
    if (throughHub) activeLegs.push([hubSite, destinationSite, count]);
    const markers = named.map((point, index) => {
      const near = named.some((other, i) => i !== index && Math.hypot(other.x - point.x, other.y - point.y) < 15);
      return { ...point, near, reach: near ? 3 : 7 };
    });
    const points = placePointLabels(markers, {
      bounds: { x: 4, y: 2, width: VIEW.width - 8, height: VIEW.height + 2 },
      reach: 7, gap: 6, leader: 25, round: true, acceptLayout: () => true,
      avoid: activeLegs.map(([from, to]) => ({ first: [from.x, from.y], last: [to.x, to.y] })),
    });
    return { points, legs: activeLegs.map(([from, to, size]) => leg(from, to, size)) };
  };
  const panels = [panel(false), panel(true)];
  const headers = [fit(localize("Direct shipping"), TYPE_SCALE.smallStrong), fit(localize("Through {0}", [hub.label]), TYPE_SCALE.smallStrong, VIEW.width - 24)];
  const top = summary.height + 60;
  const ledgerTop = top + VIEW.height + 22;
  const table = [fit(localize("Origin"), TYPE_SCALE.smallStrong), fit(unit, TYPE_SCALE.smallStrong), fit(localize("Direct · {0}", [distanceUnit]), TYPE_SCALE.smallStrong), fit(localize("Via hub · {0}", [distanceUnit]), TYPE_SCALE.smallStrong)];
  let y = ledgerTop + Math.max(...table.map(({ height }) => height)) + 8;
  const rows = origins.map(({ label, count, directDistance, hubDistance }, index) => {
    const text = [fit(label, TYPE_SCALE.smallStrong), fit(amount(count)), fit(amount(directDistance)), fit(amount(sumAmounts([hubDistance, onwardDistance])))];
    const result = { y, index, text, height: Math.max(...text.map(({ height }) => height)) };
    y += result.height + 9;
    return result;
  });
  const footer = [fit(localize("Weighted distance"), TYPE_SCALE.smallStrong), fit(amount(count), TYPE_SCALE.smallStrong),
    fit(amount(direct), TYPE_SCALE.smallStrong), fit(amount(withHub), TYPE_SCALE.smallStrong)];
  const note = fit(localize("Line width shows {0} · map lines connect endpoints · weighted distance = sum of count × supplied distance", [unit]), TYPE_SCALE.small, 730);
  const side = VIEW.width + VIEW.gap;
  const widths = table.map((item, index) => Math.max(item.width, footer[index].width,
    ...rows.map(({ text }) => text[index].width + (index === 0 ? 13 : 0))));
  const columns = [18];
  for (const [i, preferred] of [300, 511, 730].entries()) {
    columns.push(Math.ceil(Math.max(preferred, columns[i] + widths[i + 1] + (i === 0 ? widths[0] : 0) + 20)));
  }
  const width = Math.max(VIEW.width * 2 + VIEW.gap + VIEW.pad * 2, columns.at(-1) + VIEW.pad);
  const noteY = y + 19 + Math.max(...footer.map(({ height }) => height));
  return {
    width: evenCeil(width), height: evenCeil(noteY + note.height + 14),
    top, rowBottom: y, ledgerTop, summary, side, panels, headers, table, rows, footer, note, noteY, columns,
    features: map.features.map(({ path }) => path).join(" "), borders: map.borders,
  };
}

export function ShipmentHubConsolidationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, panels, features, borders, headers, top, ledgerTop, table, rows, footer, note, noteY, rowBottom, side, columns } = layout;
  const palette = seriesColors(rows.length, { palette: colors.palette, theme });
  const neutralLand = mixHex(colors.line, colors.surface, 0.55);
  const ground = theme.grounds[0].background;
  const mapInks = [neutralLand, colors.surface, ground];
  const onMap = (ink) => mapInks.reduce((mark, fill) => readableInk(mark, colors.contrast, fill, 3), ink);
  const routes = palette.map((ink) => onMap(mixHex(ink, neutralLand, 0.22)));
  const commonRoute = onMap(mixHex(colors.accent, neutralLand, 0.16));
  const labelRoute = onMap(mixHex(colors.muted, neutralLand, 0.38));
  const origins = palette.map(onMap);
  const hubInk = onMap(colors.accent);
  const atlas = scopedId("consolidation-atlas", [VIEW.width, VIEW.height, VIEW.mapPad, neutralLand, colors.surface]);
  const frame = scopedId("consolidation-frame", [VIEW.width, VIEW.height]);
  return <g>
    <defs>
      <clipPath id={frame}><rect width={VIEW.width} height={VIEW.height} /></clipPath>
      <g id={atlas}>
        <path d={features} fill={neutralLand} fillRule="evenodd" />
        {borders && <path d={borders} fill="none" stroke={colors.surface} strokeWidth={0.65} />}
      </g>
    </defs>
    <TitleBlock titleBlock={summary} x={VIEW.pad} y={0} />
    {panels.map(({ points, legs }, index) => <g key={index} transform={`translate(${VIEW.pad + (index ? side : 0)} ${top})`}>
      <TextLines x={VIEW.width / 2} y={-headers[index].height - 9} textLines={headers[index]} anchor="middle" textColor={colors.strong} />
      <use href={`#${atlas}`} />
      <g clipPath={`url(#${frame})`}>
        {legs.map(({ d, size, index, common }) => <path key={index} d={d} fill="none" stroke={common ? commonRoute : routes[index]}
          strokeWidth={size} strokeLinecap="butt" />)}
      </g>
      {points.map(({ index, role, x, y, text, label, leader, near }) => <g key={index}>
        {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]}
          color={labelRoute} lineWidth={0.9} />}
        {near ? <circle cx={x} cy={y} r={2.7} fill={role === "hub" ? hubInk : role === "destination" ? colors.strong : origins[index]} />
          : role === "hub"
          ? <path d={`M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z`} fill={colors.surface} stroke={hubInk} strokeWidth={1.65} />
          : <Marker x={x} y={y} size="sm" color={role === "destination" ? colors.strong : origins[index]} />}
        <rect x={label.x - 2} y={label.y - 1} width={label.width + 4} height={label.height + 2} rx={2.5} fill={colors.surface} fillOpacity={0.93} />
        <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
      </g>)}
    </g>)}
    {table.map((entry, i) => <TextLines key={i} x={columns[i]} y={ledgerTop} textLines={entry} anchor={i ? "end" : "start"} textColor={colors.muted} />)}
    {rows.map(({ y, index, text, height }) => <g key={index}>
      <Connector x1={VIEW.pad} x2={layout.width - VIEW.pad} y1={y - 4} y2={y - 4} lineWidth={1} lineOpacity={0.56} />
      <circle cx={columns[0] + 3} cy={y + 7} r={3.5} fill={origins[index]} />
      {text.map((entry, i) => <TextLines key={i} x={columns[i] + (i ? 0 : 13)} y={y + (height - entry.height) / 2}
        textLines={entry} anchor={i ? "end" : "start"} textColor={i ? colors.muted : colors.strong} />)}
    </g>)}
    <Connector x1={VIEW.pad} x2={layout.width - VIEW.pad} y1={rowBottom - 1} y2={rowBottom - 1} lineWidth={1} />
    {footer.map((entry, i) => <TextLines key={i} x={columns[i]} y={rowBottom + 8} textLines={entry} anchor={i ? "end" : "start"} textColor={colors.strong} />)}
    <TextLines x={VIEW.pad} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}
