import React from "react";
import { englishLabels, Axis, Connector, Marker, Surface, TextLines, TYPE_SCALE, evenCeil, markerExtent, measureAxis, measureLines, measureMatrixAxis, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";
// Low, balanced and high are equally spaced categorical slots; the key beside the plot keeps every supplied choice.
const MAP = Object.freeze({ axisMinimum: 248, keyInner: 224, keyGap: 32, pointGap: 6, prefixGap: 6, nameGap: 6, categoryGap: 3, wordCap: 320, marker: "sm" });
export function layoutCategoricalMap({ options, criteria, nodes }, measureText, styleOptions, localize = englishLabels) {
  const treatment = styleGeometry(styleOptions), style = styleText(styleOptions), { padding, gap, textScale } = treatment;
  const rowGap = gap + 6;
  const wrap = (text, textStyle = TYPE_SCALE.small, indent = 0) => wrapLines(text, { maxWidth: MAP.keyInner * textScale - indent, wordCap: MAP.wordCap * textScale, style: textStyle, measureText });
  const axes = criteria.map(criterion => ({ label: criterion.name, low: criterion.low, high: criterion.high }));
  const initial = axes.map(axis => measureMatrixAxis(axis, { minLength: MAP.axisMinimum, measureText })), plotLength = Math.max(...initial.map(axis => axis.length));
  const [resolvedX, resolvedY] = axes.map(axis => measureAxis(axis, { length: plotLength, measureText }));
  const plotX = padding + resolvedY.reach, plotY = padding, plotRight = plotX + plotLength, plotBottom = plotY + plotLength;
  const known = [], unpositioned = [];
  options.forEach(option => {
    const choices = criteria.map(criterion => nodes.find(node => node.group === option.id && node.from === criterion.id).kind);
    const descriptions = choices.map((kind, i) => `${criteria[i].name} · ${kind === "unknown" ? localize("Not specified") : kind === "balanced" ? localize("Balanced") : criteria[i][kind]}`);
    const record = { ...option, choices, descriptions };
    if (choices.includes("unknown")) { unpositioned.push(record); return; }
    let location = known.find(entry => JSON.stringify(entry.choices) === JSON.stringify(choices));
    if (!location) { location = { key: String(known.length + 1), choices, members: [] }; known.push(location); }
    location.members.push(record);
  });
  const heading = wrap(localize("Supplied choices"), TYPE_SCALE.smallStrong), unpositionedHeading = wrap(localize("Unpositioned"), TYPE_SCALE.smallStrong);
  const entries = known.map(location => {
    const prefix = measureLines([`${location.key} ·`], { style: style.title, measureText }), indent = prefix.width + MAP.prefixGap;
    return { ...location, prefix, indent, names: location.members.map(member => wrap(member.name, style.title, indent)), categories: location.members[0].descriptions.map(description => wrap(description, TYPE_SCALE.small, indent)) };
  });
  const unknownEntries = unpositioned.map(member => ({ ...member, indent: 0, names: [wrap(member.name, style.title)], categories: member.descriptions.map(description => wrap(description)) }));
  const keyWidth = evenCeil(Math.max(MAP.keyInner * textScale, heading.width, unpositionedHeading.width, ...[...entries, ...unknownEntries].flatMap(entry => [...entry.names, ...entry.categories].map(block => entry.indent + block.width))));
  const keyX = plotRight + MAP.keyGap;
  let cursor = padding + heading.height + rowGap;
  function place(entry) {
    entry.y = cursor; entry.namesY = []; entry.categoriesY = [];
    entry.names.forEach(block => { entry.namesY.push(cursor); cursor += block.height + MAP.categoryGap; }); cursor += MAP.nameGap - MAP.categoryGap;
    entry.categories.forEach(block => { entry.categoriesY.push(cursor); cursor += block.height + MAP.categoryGap; }); cursor += rowGap - MAP.categoryGap;
  }
  entries.forEach(place);
  const unpositionedY = cursor;
  if (unknownEntries.length) { cursor += unpositionedHeading.height + MAP.nameGap; unknownEntries.forEach(place); }
  const positions = { low: 0, balanced: 0.5, high: 1 }, reach = markerExtent(MAP.marker, "ring");
  entries.forEach(entry => { entry.x = plotX + positions[entry.choices[0]] * plotLength; entry.pointY = plotBottom - positions[entry.choices[1]] * plotLength; entry.keyBlock = measureLines([entry.key], { style: TYPE_SCALE.smallStrong, measureText }); });
  const note = wrapLines(known.length ? localize("Middle slot: balanced · spacing is categorical") : localize("No complete positions supplied · middle slot: balanced"), { maxWidth: plotLength + keyWidth + MAP.keyGap, style: TYPE_SCALE.small, measureText });
  const footerY = Math.max(plotBottom + resolvedX.reach, cursor - rowGap) + gap + 6;
  return { width: evenCeil(keyX + keyWidth + padding), height: evenCeil(footerY + note.height + padding), padding, criteria, xAxis: resolvedX, yAxis: resolvedY, plotX, plotY, plotRight, plotBottom, plotLength, known: entries, unknownEntries, heading, unpositionedHeading, unpositionedY, keyX, keyWidth, note, footerY, reach };
}
export function CategoricalMapBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  return <g>
    <Surface x={l.plotX} y={l.plotY} width={l.plotLength} height={l.plotLength} fill={theme.colors.soft} border={false} />
    {[0, 0.5, 1].map(slot => <g key={slot}>
      <Connector x1={l.plotX + slot * l.plotLength} y1={l.plotY} x2={l.plotX + slot * l.plotLength} y2={l.plotBottom} head={false} lineWidth={1} color={theme.colors.edge} />
      <Connector x1={l.plotX} y1={l.plotY + slot * l.plotLength} x2={l.plotRight} y2={l.plotY + slot * l.plotLength} head={false} lineWidth={1} color={theme.colors.edge} />
    </g>)}
    <Axis axis={l.xAxis} x={l.plotX} y={l.plotBottom} side="bottom" head={false} startHead={false} ticks={3} />
    <Axis axis={l.yAxis} x={l.plotX} y={l.plotBottom} side="left" head={false} startHead={false} ticks={3} />
    {l.known.map(location => <g key={JSON.stringify(location.choices)} data-joint-categories={JSON.stringify(location.choices)} data-position-members={JSON.stringify(location.members.map(member => member.id))}>
      <Marker x={location.x} y={location.pointY} size={MAP.marker} kind="ring" color={accent} />
      <TextLines textLines={location.keyBlock} x={location.x + l.reach + MAP.pointGap} y={location.pointY - location.keyBlock.height / 2} />
    </g>)}
    <TextLines textLines={l.heading} x={l.keyX} y={l.padding} textColor={theme.colors.muted} />
    {[...l.known, ...l.unknownEntries].map(entry => <g key={JSON.stringify(entry.members ? ["position", entry.key] : ["unpositioned", entry.id])} data-key-members={JSON.stringify(entry.members ? entry.members.map(member => member.id) : [entry.id])}>
      {entry.prefix && <TextLines textLines={entry.prefix} x={l.keyX} y={entry.namesY[0]} />}
      {entry.names.map((block, i) => <TextLines key={`name:${i}`} textLines={block} x={l.keyX + entry.indent} y={entry.namesY[i]} />)}
      {entry.categories.map((block, i) => <TextLines key={`category:${i}`} textLines={block} x={l.keyX + entry.indent} y={entry.categoriesY[i]} textColor={theme.colors.muted} />)}
    </g>)}
    {l.unknownEntries.length > 0 && <TextLines textLines={l.unpositionedHeading} x={l.keyX} y={l.unpositionedY} textColor={theme.colors.muted} />}
    <TextLines textLines={l.note} x={l.padding} y={l.footerY} textColor={theme.colors.muted} />
  </g>;
}
