import React from "react";
import { TYPE_SCALE, styleText, Surface, TextLines, Connector, wrapLines, itemColors, mixHex, useTheme, evenCeil } from "svgdiagram-ai/kit";
const AGENDA = Object.freeze({ column: 218, inset: 14, headerGap: 16, gutter: 8, rowGap: 5, margin: 16, minimumScale: 1.7 });
const clock = (minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
export function layoutTrackAgenda(parameters, measureText, options = {}) {
 const wrap = (text, style, width) => wrapLines(text, { style, maxWidth: width, wordCap: Infinity, measureText });
 const headers = parameters.tracks.map(({ title }) => wrap(title, styleText(options).title, AGENDA.column)), axis = wrap(parameters.label, TYPE_SCALE.smallStrong, 74);
 const records = parameters.events.map((event) => { const title = wrap(event.title, styleText(options).title, AGENDA.column - AGENDA.inset * 2), description = wrap(event.description, TYPE_SCALE.body, AGENDA.column - AGENDA.inset * 2), time = wrap(`${clock(event.start)}–${clock(event.end)}`, TYPE_SCALE.small, AGENDA.column - AGENDA.inset * 2); return { ...event, titleBlock: title, descriptionBlock: description, timeBlock: time, textHeight: time.height + title.height + description.height + AGENDA.rowGap * 2 }; });
 const columnWidth = evenCeil(Math.max(AGENDA.column,...headers.map(header=>header.width+AGENDA.inset*2),...records.flatMap(record=>[record.titleBlock.width,record.descriptionBlock.width,record.timeBlock.width].map(width=>width+AGENDA.inset*2))));
 const scale = Math.max(AGENDA.minimumScale, ...records.map((record) => (record.textHeight + AGENDA.inset * 2 + 2) / (record.end - record.start)));
 const plotHeight = (parameters.end - parameters.start) * scale;
 const times = [...new Set([parameters.start, parameters.end, ...Array.from({ length: Math.floor(parameters.end / 30) - Math.ceil(parameters.start / 30) + 1 }, (_, i) => Math.ceil(parameters.start / 30) * 30 + i * 30)])].sort((a, b) => a - b);
 const candidates = times.map((minute) => ({ minute, block: wrap(clock(minute), TYPE_SCALE.small, 70) }));
 const tickGap = Math.max(...candidates.map(({ block }) => block.height)) + 8;
 const ticks = candidates.filter(({ minute }) => minute === parameters.start || minute === parameters.end || ((minute - parameters.start) * scale >= tickGap && (parameters.end - minute) * scale >= tickGap));
 const ruler = Math.max(axis.width, ...ticks.map(({ block }) => block.width)) + AGENDA.headerGap, plotX = AGENDA.margin + ruler;
 const plotY = AGENDA.margin + Math.max(axis.height, ...headers.map(({ height }) => height)) + AGENDA.headerGap;
 const width = plotX + columnWidth * 2 + AGENDA.gutter + AGENDA.margin;
 const events = records.map((record) => { const shared = record.tracks.length === 2, column = shared ? 0 : parameters.tracks.findIndex(({ id }) => id === record.tracks[0]); const x = plotX + column * (columnWidth + AGENDA.gutter), y = plotY + (record.start - parameters.start) * scale, height = (record.end - record.start) * scale; return { ...record, shared, column, x, y, width: shared ? columnWidth * 2 + AGENDA.gutter : columnWidth, height }; });
 return { columnWidth, axis, headers, ticks: ticks.map((tick) => ({ ...tick, y: plotY + (tick.minute - parameters.start) * scale })), events, plotX, plotY, plotHeight, scale, width, height: evenCeil(plotY + plotHeight + Math.max(...ticks.map(({ block }) => block.height)) / 2 + AGENDA.margin) };
}
export function TrackAgendaBody({ layout: l }) {
 const theme = useTheme(), colors = itemColors(2, { colors: "palette", palette: theme.colors.palette });
 return <g>
  <TextLines textLines={l.axis} x={AGENDA.margin} y={AGENDA.margin} />
  {l.headers.map((header, index) => <g key={index}><TextLines textLines={header} x={l.plotX + index * (l.columnWidth + AGENDA.gutter) + l.columnWidth / 2} y={AGENDA.margin} anchor="middle" /><Surface x={l.plotX + index * (l.columnWidth + AGENDA.gutter)} y={l.plotY} width={l.columnWidth} height={l.plotHeight} radius={0} fill={theme.colors.soft} border={false} /></g>)}
  {l.ticks.map((tick, index) => <g key={index}><TextLines textLines={tick.block} x={l.plotX - AGENDA.headerGap} y={tick.y - tick.block.height / 2} anchor="end" /><Connector x1={l.plotX - 7} x2={l.width - AGENDA.margin} y1={tick.y} y2={tick.y} lineWidth={1} lineOpacity={.35} /></g>)}
  {l.events.map((event, index) => <g key={index}><Surface x={event.x} y={event.y} width={event.width} height={event.height} radius={0} fill={event.shared ? mixHex(theme.colors.accent, theme.colors.surface, .64) : mixHex(colors[event.column], theme.colors.surface, .82)} border={false} /><Connector x1={event.x} x2={event.x + event.width} y1={event.y} y2={event.y} lineWidth={1} />
   <TextLines textLines={event.timeBlock} x={event.x + AGENDA.inset} y={event.y + AGENDA.inset} /><TextLines textLines={event.titleBlock} x={event.x + AGENDA.inset} y={event.y + AGENDA.inset + event.timeBlock.height + AGENDA.rowGap} /><TextLines textLines={event.descriptionBlock} x={event.x + AGENDA.inset} y={event.y + AGENDA.inset + event.timeBlock.height + event.titleBlock.height + AGENDA.rowGap * 2} />
  </g>)}
 </g>;
}
