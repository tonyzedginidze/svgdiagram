import React from "react";
import {
  englishLabels,
  Badge, Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, badgeDimensions, evenCeil, geographicMap, markerExtent, measureBadgeLabel, mixHex,
  placePointLabels, readableInk, scopedId, segmentBoxRange, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const MAP = Object.freeze({ width: 363, height: 221, pad: 9, gap: 23, row: 29 });
const map = geographicMap({ region: "unitedStates", width: MAP.width, height: MAP.height, padding: MAP.pad });
const features = new Map(map.features.map((entry) => [entry.id, entry]));
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const DOT_REACH = 2.2;

function attachLabel({ x, y, reach, label }) {
  const center = [label.x + BADGE_SIZE / 2, label.y + BADGE_SIZE / 2];
  const length = Math.hypot(center[0] - x, center[1] - y);
  const dx = (center[0] - x) / length, dy = (center[1] - y) / length;
  return {
    first: [x + dx * reach, y + dy * reach],
    last: [center[0] - dx * BADGE_SIZE / 2, center[1] - dy * BADGE_SIZE / 2],
  };
}

export function layoutTerritoryReassignment({ beforeLabel, afterLabel, groups, regions }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 175) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: Math.max(maxWidth + 29, Math.ceil(measureText(text, style))),
  });
  const indexed = new Map(groups.map(({ id, label }, i) => [id, { i, label }]));
  const listed = new Map(regions.map(({ stateCode, before, after }) => [stateCode, [indexed.get(before).i, indexed.get(after).i]]));
  const shifted = regions.filter(({ before, after }) => before !== after).map(({ stateCode, before, after }, i) => ({
    ...features.get(stateCode), name: localize(features.get(stateCode).name),
    key: String.fromCharCode(65 + i), before: indexed.get(before), after: indexed.get(after),
  }));
  const smallUnchanged = regions.flatMap(({ stateCode, before, after }) => {
    const feature = features.get(stateCode);
    return before === after && feature.clearance < DOT_REACH
      ? [{ ...feature, name: localize(feature.name), key: stateCode, territory: indexed.get(before) }]
      : [];
  });
  const annotated = [...shifted, ...smallUnchanged];
  const summary = wrapTitleBlock({
    eyebrow: localize("Reassigned areas"), title: localize("{0} of {1}", [shifted.length, regions.length]),
    description: localize("Across all supplied territory assignments"),
  }, { measureText, style: styleText(options), maxWidth: 230, wordCap: 272 });
  const names = [beforeLabel, afterLabel].map((label) => fit(label, TYPE_SCALE.bodyStrong));
  const points = annotated.map(({ anchor: [x, y], key, territory, name }, index) => {
    const close = annotated.some(({ anchor: [otherX, otherY] }, i) => i !== index && Math.hypot(otherX - x, otherY - y) < markerExtent("sm") * 2 + 2);
    return {
      x, y, key, close, territory, name, reach: close || territory ? DOT_REACH : markerExtent("sm"),
      text: { width: BADGE_SIZE, height: BADGE_SIZE },
      badge: measureBadgeLabel(key, { size: "xs", measureText }),
    };
  });
  const marks = placePointLabels(points, {
    bounds: { x: 0, y: 0, width: MAP.width, height: MAP.height },
    gap: 4, round: true, leader: 17,
    acceptLayout: (labels) => labels.every((point) => {
      const { first, last } = attachLabel(point);
      return labels.every((other) => other === point || (
        !segmentBoxRange(first, last, other.label) &&
        !segmentBoxRange(first, last, {
          x: other.x - other.reach, y: other.y - other.reach, width: other.reach * 2, height: other.reach * 2,
        })
      ));
    }),
  }).map((point) => ({ ...point, link: attachLabel(point) }));
  const legend = groups.map(({ id, label }) => ({
    label: fit(label, TYPE_SCALE.smallStrong),
    count: fit(localize("{0} to {1}", [regions.filter(({ before }) => before === id).length, regions.filter(({ after }) => after === id).length])),
  }));
  const legendWidth = legend.reduce((sum, { label, count }) => sum + label.width + count.width + 32, 0);
  const legendHeight = Math.max(...legend.map(({ label, count }) => Math.max(label.height, count.height)));
  const topHeight = Math.max(summary.height, legendHeight);
  const mapY = topHeight + Math.max(...names.map(({ height }) => height)) + 32;
  const note = fit(localize("Neutral areas sit outside the supplied plan"), TYPE_SCALE.small, 283);
  const smallKey = smallUnchanged.length ? fit(localize("State codes mark small unchanged assignments"), TYPE_SCALE.small, 283) : null;
  const noChanges = shifted.length ? null : fit(localize("No reassignments"), TYPE_SCALE.smallStrong);
  const rowText = shifted.map(({ key, name, before, after }) => ({
    who: fit(`${key}  ${name}`, TYPE_SCALE.smallStrong), before: fit(before.label), after: fit(after.label, TYPE_SCALE.smallStrong),
    source: before.i, target: after.i,
  }));
  const axisTicks = [fit(localize("Reassigned area"), TYPE_SCALE.smallStrong), ...names];
  const rows = [axisTicks, ...rowText.map(({ who, before, after }) => [who, before, after])];
  const colWidths = axisTicks.map((_, index) => Math.max(...rows.map((cells) => cells[index].width)));
  const tableWidth = colWidths.reduce((sum, width) => sum + width, 0) + MAP.pad * 2 + 68;
  const mapWidth = 2 * MAP.width + MAP.gap;
  const deck = evenCeil(Math.max(mapWidth + 2 * MAP.pad, summary.width + legendWidth + 2 * MAP.pad + 30, tableWidth));
  const rowY = mapY + MAP.height + note.height + (smallKey ? smallKey.height + 4 : 0) + 24;
  const afterX = deck - MAP.pad - 16;
  const beforeX = Math.min(afterX - colWidths[2] - 26, Math.max(MAP.pad + colWidths[0] + colWidths[1] + 26, deck * 0.66));
  const colX = [MAP.pad, beforeX, afterX];
  const rowPitch = Math.max(MAP.row, ...rows.flatMap((cells) => cells.map(({ height }) => height + 9)));
  const height = evenCeil(rowY + Math.max(1, rowText.length + 1) * rowPitch + 11);
  return {
    listed, marks, summary, names, colX, deck, width: deck, height, mapY, rowY, rowPitch, axisTicks, legend, note, smallKey, rowText,
    mapX: (deck - mapWidth) / 2,
    legendY: topHeight - legendHeight,
    keyX: Math.max(summary.width + 32, deck - legendWidth - MAP.pad),
    noChanges,
  };
}

export function TerritoryReassignmentBody({ layout, localize = englishLabels }) {
  const theme = useTheme();
  const { colors } = theme;
  const { listed, marks, summary, names, colX, deck, mapX, mapY, rowY, rowPitch, axisTicks, legend, note, smallKey, rowText, keyX, legendY, noChanges } = layout;
  const palette = seriesColors(legend.length, { palette: colors.palette, theme });
  const ground = theme.grounds[0].background;
  const swatches = palette.map((hue) => readableInk(hue, colors.contrast, ground, 3));
  const fill = palette.map((hue) => {
    const fromNeutral = readableInk(mixHex(hue, colors.surface, 0.39), colors.contrast, colors.soft, 3);
    return readableInk(fromNeutral, colors.contrast, colors.surface, 3);
  });
  const paths = map.features.map(({ id, path }) => ({ id, path, def: scopedId("territory-state", [id, MAP.width, MAP.height, MAP.pad]) }));
  let next = keyX;
  return <g>
    <defs>{paths.map(({ def, path }) => <path key={def} id={def} d={path} />)}</defs>
    <TitleBlock x={MAP.pad} y={0} titleBlock={summary} />
    {legend.map(({ label, count }, i) => {
      const x = next;
      next += label.width + count.width + 32;
      return <g key={i}>
        <rect x={x} y={legendY + 3} width={9} height={9} rx={2} fill={swatches[i]} />
        <TextLines x={x + 15} y={legendY} textLines={label} textColor={colors.strong} />
        <TextLines x={x + 20 + label.width} y={legendY} textLines={count} textColor={colors.muted} />
      </g>;
    })}
    {names.map((text, i) => {
      const left = mapX + i * (MAP.width + MAP.gap);
      return <g key={i}>
        <TextLines x={left + MAP.width / 2} y={mapY - text.height - 8} anchor="middle" textLines={text} textColor={colors.strong} />
        <g transform={`translate(${left} ${mapY})`}>
          {paths.map(({ id, def }) => {
            const membership = listed.get(id)?.[i];
            return <use key={def} href={`#${def}`} fill={membership === undefined ? colors.soft : fill[membership]}
              stroke={colors.surface} strokeWidth={0.65} fillRule="evenodd" />;
          })}
          {marks.map(({ key, link }) => <Connector key={key} x1={link.first[0]} y1={link.first[1]} x2={link.last[0]} y2={link.last[1]} lineWidth={0.85} color={colors.strong} />)}
          {marks.map(({ key, x, y, close, territory, name, label, badge }) => {
            const ink = territory ? swatches[territory.i] : colors.strong;
            return <g key={key}>
              {territory && <title>{localize("{0} · unchanged in {1}", [name, territory.label])}</title>}
              {close || territory
                ? <circle cx={x} cy={y} r={DOT_REACH} fill={ink} stroke={territory ? colors.surface : undefined} />
                : <Marker x={x} y={y} size="sm" color={ink} />}
              <Badge x={label.x} y={label.y} size="xs" radius={territory ? 4 : "full"} shell={!territory} variant="solid" color={ink} label={badge} />
            </g>;
          })}
        </g>
      </g>;
    })}
    <TextLines x={MAP.pad} y={mapY + MAP.height + 5} textLines={note} textColor={colors.muted} />
    {smallKey && <TextLines x={MAP.pad} y={mapY + MAP.height + note.height + 9} textLines={smallKey} textColor={colors.muted} />}
    {noChanges && <TextLines x={MAP.pad} y={rowY} textLines={noChanges} textColor={colors.strong} />}
    {rowText.length > 0 && <>
      {axisTicks.map((text, i) => <TextLines key={i} x={colX[i]} y={rowY} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
      {rowText.map(({ who, before, after, source, target }, i) => {
        const y = rowY + (i + 1) * rowPitch;
        return <g key={i}>
          <Connector x1={MAP.pad} x2={deck - MAP.pad} y1={y - 6} y2={y - 6} lineWidth={1} />
          <TextLines x={colX[0]} y={y} textLines={who} textColor={colors.strong} />
          <TextLines x={colX[1]} y={y} textLines={before} anchor="end" textColor={colors.body} />
          <TextLines x={colX[2]} y={y} textLines={after} anchor="end" textColor={colors.strong} />
          <circle cx={colX[1] + 11} cy={y + 7} r={3} fill={swatches[source]} />
          <circle cx={colX[2] + 11} cy={y + 7} r={3} fill={swatches[target]} />
        </g>;
      })}
    </>}
  </g>;
}
