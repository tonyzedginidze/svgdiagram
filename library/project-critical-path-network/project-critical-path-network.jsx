import React from "react";
import {
  englishLabels, localeNumberFormat,
  Connector, useTheme, TextLines, TYPE_SCALE, decimalIntegerGrid, measureLines, mixHex, readableInk,
} from "svgdiagram-ai/kit";


export function measure({ unit, nodes: activities, edges }, measureText, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const { values: durations, exponent } = decimalIntegerGrid(activities.map(({ duration }) => duration));
  const format = localeNumberFormat(localize.language ?? "en-US", { maximumFractionDigits: Math.max(0, -exponent) });
  const fmt = (value) => format.format(value + "e" + exponent);
  const nodes = activities.map((activity, i) => ({
    ...activity, durationTicks: durations[i], parents: [], children: [], name: line(activity.label),
  }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const { from, to } of edges) {
    const predecessor = byId.get(from), successor = byId.get(to);
    predecessor.children.push(successor);
    successor.parents.push(predecessor);
  }
  const pending = new Set(nodes), ordered = [];
  const later = (first, second) => first > second ? first : second;
  const earlier = (first, second) => first < second ? first : second;
  while (pending.size) {
    const node = [...pending].find(({ parents }) => parents.every((parent) => !pending.has(parent)));
    node.earlyStart = node.parents.map(({ earlyFinish }) => earlyFinish).reduce(later, 0n);
    node.earlyFinish = node.earlyStart + node.durationTicks;
    node.layer = Math.max(0, ...node.parents.map(({ layer }) => layer + 1));
    ordered.push(node);
    pending.delete(node);
  }
  const end = nodes.map(({ earlyFinish }) => earlyFinish).reduce(later, 0n);
  for (const node of [...ordered].reverse()) {
    node.lateFinish = node.children.map(({ lateStart }) => lateStart).reduce(earlier, end);
    node.lateStart = node.lateFinish - node.durationTicks;
    node.critical = node.earlyStart === node.lateStart;
    node.early = line(fmt(node.earlyStart) + "  /  " + fmt(node.earlyFinish), TYPE_SCALE.small);
    node.late = line(fmt(node.lateStart) + "  /  " + fmt(node.lateFinish), TYPE_SCALE.small);
    node.span = line(fmt(node.durationTicks) + " " + unit, TYPE_SCALE.small);
  }
  const layers = Array.from({ length: Math.max(...nodes.map(n => n.layer)) + 1 }, (_, i) => nodes.filter(n => n.layer === i));
  const w = Math.max(95, ...nodes.flatMap(n => [n.name.width, n.early.width, n.late.width, n.span.width]).map(v => v + 16));
  const h = 77, gap = 27, row = 104;
  const netHeight = Math.max(...layers.map(l => l.length)) * row;
  const departures = layers.map(() => 0), arrivals = layers.map(() => 0);
  const skipEdges = edges.flatMap(edge => {
    const from = byId.get(edge.from), to = byId.get(edge.to);
    if (to.layer - from.layer < 2) return [];
    return [{ edge, from, to, departure: departures[from.layer]++, arrival: arrivals[to.layer]++ }];
  });
  let layerX = 2;
  const plotTop = 40 + Math.max(0, skipEdges.length - 1) * 9;
  layers.forEach((group, layer) => {
    group.forEach((node, i) => {
      node.x = layerX;
      node.y = plotTop + (netHeight - row * group.length) / 2 + i * row;
    });
    if (layer + 1 < layers.length) {
      const trackGap = 19 + 4 * (Math.max(0, departures[layer] - 1) + Math.max(0, arrivals[layer + 1] - 1));
      layerX += w + Math.max(gap, trackGap);
    }
  });
  const skipRoutes = new Map(skipEdges.map(({ edge, from, to, departure, arrival }, i) => {
    const startX = from.x + w, startY = from.y + h / 2;
    const endX = to.x, endY = to.y + h / 2;
    const departureX = startX + 6 + 4 * departure, arrivalX = endX - 9 - 4 * arrival;
    const laneY = 31 + i * 9;
    return [edge, [[startX, startY], [departureX, startY], [departureX, laneY], [arrivalX, laneY], [arrivalX, endY], [endX, endY]]];
  }));
  return {
    nodes, byId, edges, skipRoutes, w, h, width: Math.max(400, layerX + w + 2), height: netHeight + plotTop + 58,
    summary: line(localize("Project duration    {0} {1}", [fmt(end), unit])), legend: line(localize("Critical path")),
    key: line(localize("Top: early start / finish     ·     Bottom: late start / finish"), TYPE_SCALE.small),
  };
}

export function Body({ layout }) {
  const { colors, grounds } = useTheme();
  const dependencyInk = readableInk(colors.edge, colors.contrast, grounds[0].background, 3.2);
  const {nodes,byId,edges,skipRoutes,w,h,width,height}=layout;
  return <g><TextLines x={1} y={1} textLines={layout.summary}/><path d={`M${width-layout.legend.width-27} 8h18`} stroke={colors.accent} strokeWidth={3}/><TextLines x={width} y={1} anchor="end" textLines={layout.legend}/>
    {edges.map(e=>{const a=byId.get(e.from),b=byId.get(e.to),critical=a.critical&&b.critical&&a.earlyFinish===b.earlyStart;
      const ax=a.x+w,ay=a.y+h/2,bx=b.x,by=b.y+h/2,mx=(ax+bx)/2,ink=critical?colors.accent:dependencyInk;
      const key = JSON.stringify([a.id, b.id]);
      const skipRoute = skipRoutes.get(e);
      if (skipRoute) return <Connector key={key} route="orthogonal" points={skipRoute} radius={3} color={ink}
        lineWidth={critical ? 2.6 : 1.5} head={{ length: 6, halfWidth: 3 }} />;
      return <g key={key}><path d={`M${ax} ${ay}C${mx} ${ay} ${mx} ${by} ${bx-4} ${by}`} stroke={ink} strokeWidth={critical?2.6:1.5} fill="none"/>
        <path d={`M${bx} ${by}l-6 -3v6Z`} fill={ink}/></g>;})}
    {nodes.map(n=>{const {x,y}=n,ink=n.critical?colors.accent:colors.edge;
      return <g key={n.id}><rect x={x} y={y} width={w} height={h} rx={5} fill={colors.surface} stroke={ink} strokeWidth={n.critical?1.8:1}/>
        <path d={`M${x+1} ${y+20}h${w-2}v37h-${w-2}Z`} fill={n.critical?mixHex(colors.accent,colors.surface,.88):colors.soft}/>
        <TextLines x={x+w/2} y={y+3} textLines={n.early} anchor="middle"/><TextLines x={x+w/2} y={y+23} textLines={n.name} anchor="middle"/>
        <TextLines x={x+w/2} y={y+40} textLines={n.span} anchor="middle"/><TextLines x={x+w/2} y={y+60} textLines={n.late} anchor="middle"/>
      </g>;})}
    <path d={`M1 ${height-38}H${width}`} stroke={colors.rule}/><TextLines x={1} y={height-26} textLines={layout.key}/></g>;
}
