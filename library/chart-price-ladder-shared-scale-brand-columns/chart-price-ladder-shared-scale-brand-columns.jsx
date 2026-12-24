import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  Pill,
  Bracket,
  TextLines,
  TYPE_SCALE,
  wrapLines,
  measureLines,
  measurePill,
  measureBracket,
  markerExtent,
  styleGeometry,
  styleText,
  valueScale,
  amountFormatter,
  spreadLabels,
  itemColors,
  rampColors,
  useTheme,
  evenCeil,
  roundCoordinate,
} from "svgdiagram-ai/kit";

// The plot: its shortest height, the tick count, and the gap between tick labels and the plot.
const PLOT = Object.freeze({ minHeight: 360, ticks: 6, tickGap: 10 });
// One group's column: the space before its rail, the leader from a marker to its label, the gap between stacked labels,
// the widest name line before it wraps, the widest price and tier line before the tier moves to its own line, the widest
// one long word may take, and the space after its labels.
const COLUMN = Object.freeze({ inset: 18, leader: 20, labelGap: 6, labelWidth: 132, detailWidth: 168, wordCap: 280, trail: 14 });
// An offer's mark on its rail, and the gap between an offer's name and its price line.
const MARK = Object.freeze({ size: "sm", detailGap: 2 });
// A price zone: its band shades from faintest (the lowest zone) to deepest toward the accent; its bracket sits gap right
// of the plot, at least minSpan tall, with its name and range labelGap beyond it, wrapping at labelWidth.
const ZONE = Object.freeze({ faintest: 0.94, deepest: 0.85, gap: 10, shape: "square", minSpan: 16, labelGap: 8, labelWidth: 110, rowGap: 6 });

// Short parts that must each stay whole (an amount with its unit, a tier name): one line joined by joiner when that fits
// maxWidth, otherwise one line per part, each but the last ending in lineEnd.
function partLines(parts, { joiner, lineEnd, style, maxWidth, measureText }) {
  const joined = measureLines([parts.join(joiner)], { style, measureText });
  if (parts.length === 1 || joined.width <= maxWidth) return joined;
  return measureLines(
    parts.map((part, i) => (i < parts.length - 1 ? `${part}${lineEnd}` : part)),
    { style, measureText },
  );
}

function measureOffer(entry, format, { measureText, textScale, style }) {
  const name = wrapLines(entry.name, {
    style: style.title,
    maxWidth: COLUMN.labelWidth * textScale,
    wordCap: COLUMN.wordCap * textScale,
    measureText,
  });
  const detail = partLines(
    entry.tierName ? [format(entry.price), entry.tierName] : [format(entry.price)],
    { joiner: " · ", lineEnd: "", style: TYPE_SCALE.small, maxWidth: COLUMN.detailWidth * textScale, measureText },
  );
  return {
    name,
    detail,
    width: Math.max(name.width, detail.width),
    height: name.height + MARK.detailGap + detail.height,
  };
}

function measureZone(zone, format, { measureText, textScale }) {
  const maxWidth = ZONE.labelWidth * textScale;
  const name = wrapLines(zone.name, {
    style: TYPE_SCALE.smallStrong,
    maxWidth,
    wordCap: COLUMN.wordCap * textScale,
    measureText,
  });
  const range = partLines([format(zone.start), format(zone.end)], {
    joiner: " – ",
    lineEnd: " –",
    style: TYPE_SCALE.small,
    maxWidth,
    measureText,
  });
  return {
    name,
    range,
    width: Math.max(name.width, range.width),
    height: name.height + MARK.detailGap + range.height,
  };
}

// The plot height that gives every zone's band room for its bracket.
function zoneHeight(zones, scale) {
  return Math.max(
    0,
    ...zones.map((zone) => ZONE.minSpan / (scale.position(zone.end) - scale.position(zone.start))),
  );
}

export function layoutPriceLadder(
  { valueLabel, prefix, suffix, groups, entries, zones = [], highlight },
  measureText,
  options, localize = englishLabels,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    measure = { measureText, textScale, style };
  const prices = entries.map((entry) => entry.price),
    bounds = zones.flatMap((zone) => [zone.start, zone.end]),
    scale = valueScale([...prices, ...bounds], { ticks: PLOT.ticks }),
    format = amountFormatter([...prices, ...bounds], { prefix, suffix }, localize.language),
    tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) =>
    measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }),
  );
  const tickWidth = Math.max(...ticks.map((tick) => tick.width));
  const caption = wrapLines(valueLabel, {
    style: TYPE_SCALE.eyebrow,
    maxWidth: 240 * textScale,
    wordCap: COLUMN.wordCap * textScale,
    measureText,
  });
  const labels = entries.map((entry) => measureOffer(entry, format, measure));
  const zoneLabels = zones.map((zone) => measureZone(zone, format, measure));
  const members = groups.map((group) =>
    entries.flatMap((entry, index) => (entry.group === group.name ? [index] : [])),
  );
  const headers = groups.map((group) =>
    measurePill(group.name, { size: "md", measureText }),
  );
  const markReach = markerExtent(MARK.size);
  const columns = groups.map((group, g) => {
    const labelWidth = Math.max(...members[g].map((index) => labels[index].width));
    const width = evenCeil(
      Math.max(
        COLUMN.inset + markReach + COLUMN.leader + labelWidth + COLUMN.trail,
        COLUMN.inset / 2 + headers[g].width + COLUMN.trail,
      ),
    );
    return { name: group.name, width, header: headers[g], members: members[g] };
  });
  const stackHeight = (blocks, rowGap) =>
    blocks.reduce((sum, block) => sum + block.height, 0) + rowGap * (blocks.length - 1);
  const height = roundCoordinate(
    Math.max(
      PLOT.minHeight,
      scale.minimumLength(
        ticks.map((tick) => tick.height),
        gap,
      ),
      ...columns.map((column) =>
        stackHeight(column.members.map((index) => labels[index]), COLUMN.labelGap),
      ),
      stackHeight(zoneLabels, ZONE.rowGap),
      zoneHeight(zones, scale),
    ),
  );
  const headerHeight = Math.max(...headers.map((header) => header.height));
  const top = roundCoordinate(padding + caption.height + gap + headerHeight + gap);
  const bottom = top + height;
  const y = (value) => roundCoordinate(top + (1 - scale.position(value)) * height);
  const left = Math.ceil(padding + tickWidth + PLOT.tickGap);
  let cursor = left;
  const placed = columns.map((column) => {
    const x = cursor,
      rail = x + COLUMN.inset,
      labelX = rail + markReach + COLUMN.leader;
    cursor += column.width;
    const centers = column.members.map((index) => y(entries[index].price));
    const tops = spreadLabels(
      column.members.map((index, i) => ({
        height: labels[index].height,
        center: centers[i] + (labels[index].height - labels[index].name.height) / 2,
      })),
      { top, bottom, gap: COLUMN.labelGap },
    );
    return {
      ...column,
      x,
      rail,
      labelX,
      highlighted: highlight?.name === column.name,
      offers: column.members.map((index, i) => ({
        label: labels[index],
        y: centers[i],
        labelY: tops[i],
      })),
    };
  });
  const right = cursor;
  const spine = right + ZONE.gap + measureBracket({}, { length: ZONE.minSpan, shape: ZONE.shape, side: "right" }).reach;
  const zoneTops = spreadLabels(
    zones.map((zone, i) => ({
      height: zoneLabels[i].height,
      center: (y(zone.end) + y(zone.start)) / 2,
    })),
    { top, bottom, gap: ZONE.rowGap },
  );
  const zoneBands = zones.map((zone, i) => {
    const yTop = y(zone.end),
      yBottom = y(zone.start);
    return {
      yTop,
      yBottom,
      middle: roundCoordinate((yTop + yBottom) / 2),
      bracket: measureBracket({}, { length: yBottom - yTop, shape: ZONE.shape, side: "right" }),
      label: zoneLabels[i],
      labelY: zoneTops[i],
      shifted: Math.abs(zoneTops[i] + zoneLabels[i].height / 2 - (yTop + yBottom) / 2) > 1,
    };
  });
  const zoneReach = zones.length
    ? spine - right + ZONE.labelGap + Math.max(...zoneLabels.map((label) => label.width))
    : 0;
  return {
    width: evenCeil(right + zoneReach + padding),
    height: evenCeil(bottom + Math.max(...ticks.map((tick) => tick.height)) / 2 + padding),
    padding,
    caption,
    captionY: padding,
    headerY: padding + caption.height + gap,
    top,
    bottom,
    left,
    right,
    spine,
    ticks: scale.ticks.map((value, i) => ({ y: y(value), text: ticks[i] })),
    columns: placed,
    zones: zoneBands,
    markReach,
    highlighted: Boolean(highlight),
  };
}

export function PriceLadderBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    colors = itemColors(l.columns.length, {
      ...options,
      accent,
      palette: options.palette || theme.colors.palette,
    }),
    zoneFills = rampColors(accent, Math.max(2, l.zones.length), {
      faintest: ZONE.faintest,
      deepest: ZONE.deepest,
      theme,
    });
  const columnColor = (column, i) =>
    l.highlighted && !column.highlighted ? theme.colors.muted : colors[i];
  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={l.width}
        height={l.height}
        fill={theme.colors.soft}
        border={false}
        finish="flat"
      />
      <Surface
        x={l.left}
        y={l.top}
        width={l.right - l.left}
        height={l.bottom - l.top}
        fill={theme.colors.surface}
        border={false}
        finish="flat"
        radius={0}
      />
      {l.zones.map((zone, i) => (
        <Surface
          key={i}
          x={l.left}
          y={zone.yTop}
          width={l.right - l.left}
          height={zone.yBottom - zone.yTop}
          fill={zoneFills[i]}
          border={false}
          finish="flat"
          radius={0}
        />
      ))}
      <TextLines
        textLines={l.caption}
        x={l.padding}
        y={l.captionY}
        textColor={theme.colors.muted}
      />
      {l.ticks.map((tick, i) => (
        <g key={i}>
          <TextLines
            textLines={tick.text}
            x={l.left - PLOT.tickGap}
            y={tick.y - tick.text.height / 2}
            anchor="end"
            textColor={theme.colors.muted}
          />
          <Connector
            x1={l.left}
            y1={tick.y}
            x2={l.right}
            y2={tick.y}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
        </g>
      ))}
      {l.zones.map((zone, i) => {
        const center = zone.labelY + zone.label.name.height / 2;
        return (
          <g key={i}>
            <Bracket bracket={zone.bracket} x={l.right + ZONE.gap} y={zone.yTop} />
            {zone.shifted && (
              <Connector
                x1={l.spine}
                y1={zone.middle}
                x2={l.spine + ZONE.labelGap - 2}
                y2={center}
                head={false}
                lineWidth={1}
              />
            )}
            <TextLines
              textLines={zone.label.name}
              x={l.spine + ZONE.labelGap}
              y={zone.labelY}
              textColor={theme.colors.body}
            />
            <TextLines
              textLines={zone.label.range}
              x={l.spine + ZONE.labelGap}
              y={zone.labelY + zone.label.name.height + MARK.detailGap}
              textColor={theme.colors.muted}
            />
          </g>
        );
      })}
      {l.columns.map((column, i) => {
        const color = columnColor(column, i);
        return (
          <g key={i}>
            <Pill
              pill={column.header}
              x={column.rail - COLUMN.inset / 2}
              y={l.headerY}
              color={color}
              variant={column.highlighted ? "solid" : "tint"}
            />
            <Connector
              x1={column.rail}
              y1={l.top}
              x2={column.rail}
              y2={l.bottom}
              head={false}
              color={column.highlighted ? color : theme.colors.line}
              lineWidth={column.highlighted ? 2 : 1.5}
            />
            {column.offers.map((offer, j) => {
              const center = offer.labelY + offer.label.name.height / 2;
              return (
                <g key={j}>
                  <Connector
                    x1={column.rail + l.markReach}
                    y1={offer.y}
                    x2={column.labelX - 4}
                    y2={center}
                    head={false}
                    color={color}
                    lineWidth={1}
                  />
                  <Marker
                    x={column.rail}
                    y={offer.y}
                    size={MARK.size}
                    color={color}
                    backdrop={theme.colors.surface}
                  />
                  <TextLines
                    textLines={offer.label.name}
                    x={column.labelX}
                    y={offer.labelY}
                  />
                  <TextLines
                    textLines={offer.label.detail}
                    x={column.labelX}
                    y={offer.labelY + offer.label.name.height + MARK.detailGap}
                    textColor={theme.colors.muted}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
