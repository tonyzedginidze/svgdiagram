import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TYPE_SCALE, evenCeil, markerExtent, mixHex, seriesColors, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";


function Vehicle({kind,x,y,colors}){
  const dark=colors.strong,ink=colors.accent,light=mixHex(ink,colors.surface,.72);
  const wheel=cx=><g key={cx}><circle cx={cx} cy={24} r={3.6} fill={dark}/><circle cx={cx} cy={24} r={1.4} fill={colors.surface}/></g>;
  const container=(cx,cy,w)=><g key={cx+","+cy}><rect x={cx} y={cy} width={w} height={9} fill={light} stroke={ink} strokeWidth={.75}/>
    {Array.from({length:Math.floor(w/4)},(_,i)=><path key={i} d={`M${cx+2+i*4} ${cy+1}v7`} stroke={ink} strokeWidth={.6}/>)}</g>;
  return <g transform={`translate(${x} ${y})`}>
    {kind==="sea"?<g>{container(17,8,18)}{container(36,8,18)}{container(23,-2,18)}
      <path d="M5 17V3h9v14Z" fill={light} stroke={ink}/><path d="M6 5h7v3H6Z M8 -2h4v5H8Z" fill={dark}/>
      <path d="M0 17h48l15-5-6 12-7 2H7Z" fill={dark}/><path d="M8 23h44" stroke={colors.surface} strokeWidth={1}/></g>:
    kind==="road"?<g>{container(1,3,36)}<path d="M1 12h36v8H1Z" fill={ink}/><path d="M39 6h12l10 10v6H39Z" fill={light} stroke={dark}/>
      <path d="M43 8h7l6 7H43Z" fill={dark}/><path d="M0 21h61" stroke={dark} strokeWidth={2}/>{[8,27,48,57].map(wheel)}</g>:
    <g>{container(2,9,25)}{container(34,9,25)}<path d="M0 20h62M29 17v5m3-5v5" stroke={dark} strokeWidth={2}/>{[6,22,39,55].map(wheel)}<path d="M0 29h63" stroke={colors.muted}/></g>}
  </g>;
}

const PAD = 8;
const RAIL_Y = 82;
const MODE_LABELS = { road: "Road", rail: "Rail", sea: "Ocean" };
const ROW_LABELS = [{ field: "payer", title: "Freight cost" }, { field: "riskHolder", title: "Cargo risk" }];

export function layoutFreightResponsibility({ legs }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.smallStrong) => wrapLines(text, {
    style, measureText, maxWidth: 105, wordCap: Math.max(160, Math.ceil(measureText(text, style))),
  });
  const modes = legs.map(({ kind }) => ({ kind, label: fit(localize(MODE_LABELS[kind]), TYPE_SCALE.small) }));
  const nodes = [legs[0].from, ...legs.map(({ to }) => to)].map((label) => fit(label));
  const parties = [...new Set(legs.flatMap(({ payer, riskHolder }) => [payer, riskHolder]))];
  const labels = new Map(parties.map((name, index) => [name, { index, label: fit(name) }]));
  const titles = ROW_LABELS.map(({ title }) => fit(localize(title), styleText(options).title));
  const step = evenCeil(Math.max(110, ...[...nodes, ...[...labels.values()].map(({ label }) => label)].map(({ width }) => width + 14)));
  const left = evenCeil(Math.max(81, nodes[0].width / 2 + PAD, ...titles.map(({ width }) => width + 10 + PAD)));
  const right = left + step * legs.length;
  const bandsTop = RAIL_Y + 14 + Math.max(...nodes.map(({ height }) => height)) + 15;
  let bandY = bandsTop;
  const bands = ROW_LABELS.map(({ field }, index) => {
    const spans = [];
    for (const [i, leg] of legs.entries()) {
      const party = leg[field];
      const last = spans.at(-1);
      if (last?.party === party) last.end = i + 1;
      else spans.push({ party, start: i, end: i + 1, ...labels.get(party) });
    }
    const title = titles[index];
    const height = Math.max(25, title.height + 8, ...spans.map(({ label }) => label.height + 9));
    const y = bandY;
    bandY += height + 10;
    return { spans, title, y, height };
  });
  const note = wrapLines(localize("Equal leg widths are schematic"), { style: TYPE_SCALE.small, maxWidth: 220, measureText });
  return {
    modes, nodes, step, left, right, bands, parties,
    bandBottom: bandY - 7, note, noteY: bandY + 3,
    width: evenCeil(Math.max(right + nodes.at(-1).width / 2 + PAD, left + note.width + PAD)),
    height: evenCeil(bandY + note.height + 8),
  };
}

export function FreightResponsibilityBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { modes, nodes, step, left, bands, parties, bandBottom, note, noteY } = layout;
  const inks = seriesColors(parties.length, { palette: colors.palette, theme });
  const reach = markerExtent("sm");
  return <g>
    {modes.map(({ kind, label }, index) => {
      const mid = left + (index + 0.5) * step;
      const start = left + index * step;
      return <g key={index}>
        <Vehicle kind={kind} x={mid - 32} y={22} colors={colors} />
        <TextLines x={mid} y={57} textLines={label} anchor="middle" />
        <Connector x1={start + reach} x2={start + step - reach} y1={RAIL_Y} y2={RAIL_Y} lineWidth={1.5} />
      </g>;
    })}
    {nodes.map((label, index) => {
      const x = left + index * step;
      const labelY = RAIL_Y + 12;
      return <g key={index}>
        <Marker x={x} y={RAIL_Y} size="sm" color={colors.strong} />
        <TextLines x={x} y={labelY} textLines={label} anchor="middle" />
        <Connector x1={x} x2={x} y1={labelY + label.height + 4} y2={bandBottom} dash="dotted" lineWidth={0.75} />
      </g>;
    })}
    {bands.map(({ title, spans, y, height }, index) => <g key={index}>
      <TextLines x={left - 10} y={y + (height - title.height) / 2} textLines={title} anchor="end" />
      {spans.map(({ start, end, index: colorIndex, label }) => {
        const x = left + start * step, width = (end - start) * step;
        const color = inks[colorIndex];
        return <g key={start}>
          <rect x={x + 1} y={y} width={width - 2} height={height} fill={mixHex(color, colors.surface, index ? 0.89 : 0.79)} />
          <Connector x1={x + 1} x2={x + width - 1} y1={y + height} y2={y + height} color={color} cap="butt" lineWidth={1.7} />
          <TextLines x={x + width / 2} y={y + (height - label.height) / 2} textLines={label} anchor="middle" />
        </g>;
      })}
    </g>)}
    <TextLines x={left} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}
