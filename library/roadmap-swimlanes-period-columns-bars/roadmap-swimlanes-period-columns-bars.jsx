import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TYPE_SCALE, accentTint, assignTracks,
  evenCeil, itemColors, periodSpan, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const LANE = Object.freeze({ maxText: 160, wordCap: 420 });
const COLUMN = Object.freeze({ minWidth: 140, maxHeader: 140 });
const BAR = Object.freeze({ maxText: 200, wordCap: 460 });
const CONTEXT = "Equal-width periods; start and end periods are included. Touching or overlapping work uses separate tracks.";

export function layoutSwimlanes({ laneLabel, lanes, periods, initiatives }, measureText, options, label) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const names = lanes.map((lane) => wrapLines(lane.name, { style: text.title, maxWidth: LANE.maxText * textScale,
    wordCap: LANE.wordCap * textScale, measureText }));
  const headerLabel = wrapLines(laneLabel, { style: TYPE_SCALE.smallStrong, maxWidth: LANE.maxText, measureText });
  const headers = periods.map((period) => wrapLines(period, { style: TYPE_SCALE.smallStrong, maxWidth: COLUMN.maxHeader, measureText }));
  const measured = initiatives.map((initiative, index) => ({ ...initiative, index, ...periodSpan(periods, initiative),
    block: wrapLines(initiative.title, { style: text.title, maxWidth: BAR.maxText * textScale,
      wordCap: BAR.wordCap * textScale, measureText }) }));
  const laneWidth = evenCeil(Math.max(headerLabel.width, ...names.map((name) => iconSize + gap + name.width)));
  const gridLeft = padding + laneWidth + gap;
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...headers.map((header) => header.width + gap),
    ...measured.map((bar) => (bar.block.width + padding * 2) / (bar.last - bar.first + 1))));
  const gridWidth = periods.length * columnWidth;
  const width = gridLeft + gridWidth + padding;
  const headerHeight = Math.max(headerLabel.height, ...headers.map((header) => header.height));
  const gridTop = padding + headerHeight + gap;
  let cursor = gridTop;
  const laidLanes = lanes.map((lane, laneIndex) => {
    const bars = measured.filter((bar) => bar.lane === lane.name).sort((a, b) => a.first - b.first || a.index - b.index);
    const assigned = assignTracks(bars.map((bar) => [bar.first, bar.last + 1]));
    const tracks = Array.from({ length: assigned.count }, (_, index) => {
      const content = bars.filter((_, barIndex) => assigned.tracks[barIndex] === index);
      return { bars: content, height: evenCeil(Math.max(...content.map((bar) => bar.block.height)) + padding) };
    });
    const tracksHeight = tracks.reduce((sum, track) => sum + track.height, 0) + gap / 2 * (tracks.length - 1);
    const height = evenCeil(Math.max(iconSize, names[laneIndex].height, tracksHeight) + gap * 2);
    const top = cursor;
    cursor += height;
    let trackTop = top + (height - tracksHeight) / 2;
    const placed = tracks.flatMap((track, trackIndex) => {
      const result = track.bars.map((bar) => ({ ...bar, track: trackIndex, left: gridLeft + bar.first * columnWidth,
        width: (bar.last - bar.first + 1) * columnWidth, top: trackTop, height: track.height }));
      trackTop += track.height + gap / 2;
      return result;
    });
    return { top, height, center: top + height / 2, name: names[laneIndex], bars: placed };
  });
  const context = wrapLines(label(CONTEXT), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText });
  return { treatment, width, height: cursor + gap + context.height + padding, gridTop, gridBottom: cursor,
    gridLeft, gridWidth, columnWidth, headerLabel, headerHeight, iconSize, laneWidth, context, contextTop: cursor + gap,
    headers: headers.map((block, index) => ({ block, x: gridLeft + (index + .5) * columnWidth })), lanes: laidLanes };
}

function SwimlaneContents({ lanes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(lanes.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, iconSize, headerHeight } = layout;
  const { padding, gap, centered } = treatment;
  const border = options.borderWeight === "none" ? false : theme.colors.edge;
  const borderWidth = { fine: 1, regular: 2, bold: 4 }[options.borderWeight];
  const anchor = centered ? "middle" : "start";
  return <g>
    <TextLines textLines={layout.headerLabel} x={padding}
      y={padding + (headerHeight - layout.headerLabel.height) / 2} />
    {layout.headers.map((header, index) => <TextLines key={index} textLines={header.block} x={header.x}
      y={padding + (headerHeight - header.block.height) / 2} anchor="middle" />)}
    {Array.from({ length: layout.headers.length + 1 }, (_, index) => <Connector key={index}
      x1={layout.gridLeft + index * layout.columnWidth} x2={layout.gridLeft + index * layout.columnWidth}
      y1={layout.gridTop} y2={layout.gridBottom} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {lanes.map((lane, index) => {
      const laid = layout.lanes[index];
      const color = colors[index];
      const fill = options.cardFill === "solid" ? color : options.cardFill === "tinted" ? accentTint(color, theme) : theme.colors.soft;
      return <g key={index}>
        <Connector x1={padding} x2={layout.width - padding} y1={laid.top} y2={laid.top}
          lineWidth={treatment.lineWidth} dash={treatment.dash} />
        <Badge icon={lane.icon} size={treatment.icon} x={padding} y={laid.center - iconSize / 2}
          radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
        <TextLines textLines={laid.name} x={padding + iconSize + gap} y={laid.center - laid.name.height / 2} />
        {laid.bars.map((bar) => <g key={bar.index}>
          <Surface x={bar.left} y={bar.top} width={bar.width} height={bar.height} fill={fill} border={border}
            borderWidth={border ? borderWidth : undefined} />
          <Connector x1={bar.left} x2={bar.left} y1={bar.top} y2={bar.top + bar.height} lineWidth={treatment.lineWidth} />
          <Connector x1={bar.left + bar.width} x2={bar.left + bar.width} y1={bar.top} y2={bar.top + bar.height} lineWidth={treatment.lineWidth} />
          <TextLines textLines={bar.block} x={bar.left + (centered ? bar.width / 2 : padding)}
            y={bar.top + (bar.height - bar.block.height) / 2} anchor={anchor} textColor={textOn(fill)} />
        </g>)}
      </g>;
    })}
    <Connector x1={padding} x2={layout.width - padding} y1={layout.gridBottom} y2={layout.gridBottom}
      lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <TextLines textLines={layout.context} x={centered ? layout.width / 2 : padding} y={layout.contextTop} anchor={anchor} />
  </g>;
}

export function SwimlanesBody({ lanes, layout, options }) {
  const neutralFrame = { ...layout.treatment, options: { ...options, cardFill: "neutral" } };
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={neutralFrame}>
    <SwimlaneContents lanes={lanes} layout={layout} options={options} />
  </StyleCard>;
}
