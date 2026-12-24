import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, calendarDate, calendarDay, evenCeil,
  mixHex, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const TRACK = Object.freeze({ span: 512, lane: 93, height: 11, depth: 17, slope: 0.65, inset: 13, nudge: 0.54 });

export function layoutVersionSupport({ versions }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 158) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 30 });
  const times = versions.map((version) => [version.releaseDate, version.fullSupportEnd, version.supportEnd].map((date) => calendarDay(date, "version date")));
  const min = times[0][0];
  const max = Math.max(...times.map((row) => row[2]));
  const overlaps = times.slice(1).map(([release, , stop], i) => ({ start: release, stop: Math.max(release, Math.min(stop, times[i][2])) }));
  const latest = overlaps.at(-1);
  const shared = latest.stop - latest.start;
  const summary = wrapTitleBlock({
    eyebrow: localize("Latest migration window"),
    title: shared ? localize("{0} of overlap", [shared + (shared === 1 ? localize(" day") : localize(" days"))]) : localize("No shared support"),
    description: localize("{0} and {1}", [versions.at(-2).label, versions.at(-1).label]),
  }, { measureText, style: styleText(options), maxWidth: 238, wordCap: 297 });
  const names = versions.map(({ label }) => fit(label, TYPE_SCALE.bodyStrong));
  const ticks = [...new Set(Array.from({ length: 5 }, (_, i) => Math.round(min + (max - min) * i / 4)))];
  const tickText = ticks.map((day) => fit(calendarDate(day)));
  const span = evenCeil(Math.max(TRACK.span, ...ticks.slice(1).map((day, i) => (tickText[i].width / 2 + tickText[i + 1].width / 2 + 12) * (max - min) / (day - ticks[i]))));
  const left = evenCeil(Math.max(...names.map(({ width }) => width)) + TRACK.inset + 21);
  const firstY = summary.height + 82;
  const x = (day) => roundCoordinate(left + (day - min) / (max - min) * span);
  const right = left + span;
  const rows = times.map(([start, cut, stop], i) => {
    const y = firstY + i * TRACK.lane;
    const project = ([u, v, z]) => [roundCoordinate(u + (v - TRACK.depth) * TRACK.nudge), roundCoordinate(y + (v - TRACK.depth) * TRACK.slope - z)];
    const parts = [[x(start), x(cut)], [x(cut), x(stop)]].flatMap(([first, end], index) =>
      end > first ? [{ index, faces: boxFaces(project, [first, 0, 0], [end - first, TRACK.depth, TRACK.height]) }] : []);
    return { name: names[i], y, parts, end: fit(versions[i].supportEnd) };
  });
  const passages = overlaps.map(({ start, stop }, i) => {
    const duration = stop - start;
    const note = fit(duration ? localize(duration === 1 ? "{0} day shared" : "{0} days shared", [duration]) : localize("No overlap"), TYPE_SCALE.smallStrong, 158);
    const x1 = x(start), x2 = x(stop);
    const width = x2 - x1;
    const visible = duration > 0 && width > 0;
    const outside = visible && width < note.width + 10;
    const east = outside && (right - x2 >= note.width + 12 || x1 - left < note.width + 12);
    const labelX = outside ? (east ? x2 + 11 : x1 - 11) : Math.min(right - note.width / 2 + 17, Math.max(left + note.width / 2, (x2 + x1) / 2));
    return {
      x1, x2, y: rows[i].y + 18, bottom: rows[i + 1].y - TRACK.height - 5, labelX,
      anchor: outside ? (east ? "start" : "end") : "middle",
      leader: outside ? (east ? x2 : x1) : null,
      note, visible, overflow: east ? labelX + note.width : right,
    };
  });
  const key = [localize("Full support"), localize("Maintenance"), localize("Shared support")].map((label) => fit(label, TYPE_SCALE.small, 143));
  const lastY = rows.at(-1).y + 12;
  const footer = fit(localize("Elapsed days · each period ends at its displayed boundary"), TYPE_SCALE.small, 379);
  const width = evenCeil(Math.max(right + tickText.at(-1).width / 2 + 8, ...rows.map(({ end }) => right + end.width + 27), ...passages.map(({ overflow }) => overflow + 8)));
  return { summary, rows, passages, key, left, right, firstY, lastY, footer, width,
    ticks: ticks.map((day, i) => ({ x: x(day), text: tickText[i] })),
    height: evenCeil(lastY + 47 + footer.height),
  };
}

export function VersionSupportBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, rows, passages, key, left, right, firstY, lastY, footer, ticks } = layout;
  const [full, maintenance] = seriesColors(2, { palette: colors.palette, theme });
  const track = [mixHex(full, colors.surface, 0.25), mixHex(maintenance, colors.surface, 0.54)];
  const sharedFill = mixHex(full, colors.surface, 0.9);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  let legendX = left;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {key.map((text, i) => {
      const x = legendX;
      legendX += text.width + 33;
      return <g key={i}>
        <rect x={x} y={summary.height + 12} width={10} height={10} rx={2} fill={[...track, sharedFill][i]} stroke={i === 2 ? colors.line : "none"} />
        <TextLines x={x + 16} y={summary.height + 9} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {ticks.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={firstY - 29} y2={lastY} lineWidth={1} lineOpacity={0.66} />
      <TextLines x={x} y={lastY + 8} textLines={text} anchor="middle" textColor={colors.muted} />
    </g>)}
    {passages.map(({ x1, x2, y, bottom, labelX, anchor, leader, note, visible }, i) => <g key={i}>
      {visible && <>
        <path d={`M${x1} ${y - 18}H${x2}V${bottom + 19}H${x1}Z`} fill={sharedFill} />
        {[x1, x2].map((x) => <Connector key={x} x1={x} x2={x} y1={y - 18} y2={bottom + 18} lineWidth={1} dash="dotted" color={full} />)}
      </>}
      {leader !== null && <Connector x1={leader} x2={labelX + (anchor === "start" ? -3 : 3)}
        y1={(y + bottom) / 2} y2={(y + bottom) / 2} lineWidth={1} color={full} />}
      <TextLines x={labelX} y={(y + bottom - note.height) / 2} textLines={note} anchor={anchor} textColor={colors.strong} />
    </g>)}
    {rows.map(({ y, name, parts, end }, i) => <g key={i}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} />
      <TextLines x={left - 14} y={y - name.height - 1} anchor="end" textLines={name} textColor={colors.strong} />
      {parts.map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={track[index]} treatment={paint} />)}
      <TextLines x={right + 18} y={y - end.height + 1} textLines={end} textColor={colors.muted} />
    </g>)}
    <TextLines x={left} y={lastY + 37} textLines={footer} textColor={colors.muted} />
  </g>;
}
