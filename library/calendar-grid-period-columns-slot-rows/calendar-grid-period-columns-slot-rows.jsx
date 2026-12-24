import React from "react";
import {
  englishLabels,
  Divider, StyleCard, Surface, TYPE_SCALE, TextLines, cardShadowReach, evenCeil, layoutHeaderGrid, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every column is as wide as the widest event label wraps (between minWidth and maxWidth; wordCap lets one long word
// widen it), and every slot reserves its label and a proportional share of each event label, so a spanning event always
// has room for its text. A header wraps to its column; a slot label sits at the top of its row.
const CONTEXT = "Equal-height slots; start and end slots included.";
const EVENT = Object.freeze({ minWidth: 104, maxWidth: 148, wordCap: 280, minHeight: 36, gap: 6, slotLabelWidth: 90 });

export function layoutCalendar({ periods, slots, events }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options), shadow = cardShadowReach(options);
  const { padding, textScale } = treatment;
  const wordCap = EVENT.wordCap * textScale;
  const measured = events.map((event) => ({ ...event, label: wrapLines(event.label, { style: text.title, maxWidth: EVENT.maxWidth, wordCap, measureText }) }));
  const columnHeads = periods.map((period) => wrapLines(period, { style: text.title, maxWidth: EVENT.maxWidth, wordCap, measureText }));
  const slotHeads = slots.map((slot) => wrapLines(slot, { style: TYPE_SCALE.small, maxWidth: EVENT.slotLabelWidth, wordCap, measureText }));
  const columnWidth = evenCeil(Math.max(EVENT.minWidth, ...columnHeads.map((head) => head.width), ...measured.map((event) => event.label.width + padding * 2 + shadow)));
  const slotHeight = evenCeil(Math.max(EVENT.minHeight, ...slotHeads.map((head) => head.height), ...measured.map((event) => (event.label.height + padding * 2 + shadow - (event.end - event.start) * EVENT.gap) / (event.end - event.start + 1))));
  const frame = layoutHeaderGrid({
    columnHeads, rowHeads: slotHeads.map((head) => ({ width: head.width + EVENT.gap, height: head.height })),
    columnWidths: periods.map(() => columnWidth), rowHeights: slots.map(() => slotHeight), gap: EVENT.gap,
  });
  const context = wrapLines(localize(CONTEXT), { style: TYPE_SCALE.small, maxWidth: frame.width, measureText });
  const contextTop = padding + frame.height + treatment.gap;
  return {
    context, contextTop, treatment, shadow, frame, columnHeads, slotHeads, events: measured,
    width: evenCeil(padding * 2 + frame.width), height: evenCeil(contextTop + context.height + padding),
  };
}

export function CalendarBody({ layout }) {
  const theme = useTheme();
  const { treatment, shadow, frame, columnHeads, slotHeads, events, width, height } = layout;
  const { padding } = treatment;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {columnHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding + frame.columns[index].center - shadow / 2} y={roundCoordinate(padding + (frame.columnHeadHeight - head.height) / 2)} anchor="middle" textColor={theme.colors.strong} />)}
    {frame.rows.map((row, index) => <g key={index}>
      <Divider x={padding} y={padding + row.top - EVENT.gap / 2} length={frame.width} />
      <TextLines textLines={slotHeads[index]} x={padding} y={padding + row.top} textColor={theme.colors.muted} />
    </g>)}
    <Divider x={padding} y={padding + frame.height + EVENT.gap / 2} length={frame.width} />
    <TextLines textLines={layout.context} x={padding} y={layout.contextTop} textColor={theme.colors.muted} />
    {events.map((event, index) => {
      const column = frame.columns[event.column], first = frame.rows[event.start], last = frame.rows[event.end];
      const x = padding + column.left, y = padding + first.top;
      return <StyleCard key={index} x={x} y={y} width={column.width} height={last.top + last.height - first.top} treatment={treatment}>
        <TextLines textLines={event.label} x={x + (treatment.centered ? (column.width - shadow) / 2 : padding)} y={y + padding} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>;
    })}
  </g>;
}
