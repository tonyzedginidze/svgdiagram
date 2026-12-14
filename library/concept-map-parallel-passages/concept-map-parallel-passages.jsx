import React from "react";
import { Surface, TextLines, TYPE_SCALE, mixHex, readableInk, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function measure({ nodes, edges }, measureText, options) {
  const block = (label, style) => wrapLines(label, { measureText, style, maxWidth: 120, wordCap: 600 });
  const source = nodes.find(node => !edges.some(edge => edge.to === node.id));
  const sink = nodes.find(node => !edges.some(edge => edge.from === node.id));
  const titles = [source, sink].map(node => block(node.label, styleText(options).title));
  const routes = nodes.filter(node => node !== source && node !== sink).map(node => ({
    name: block(node.label, styleText(options).title),
    verbs: [edges.find(edge => edge.to === node.id), edges.find(edge => edge.from === node.id)].map(edge => block(edge.label, TYPE_SCALE.body)),
  }));
  const cap = Math.max(...titles.map(label => label.width)) + 32;
  const mid = Math.max(...routes.map(route => route.name.width)) + 34;
  const bend = Math.max(107, ...routes.flatMap(route => route.verbs.map(verb => verb.width + 28)));
  const lane = Math.max(50, ...routes.map(route => route.name.height + 22));
  const rise = Math.max(72, lane, ...routes.flatMap(route => route.verbs.map(verb => verb.height + 26)));
  const width = cap * 2 + bend * 2 + mid;
  return { titles, routes, cap, mid, bend, lane, rise, width, height: 2 * rise + lane + 22 };
}

export function Body({ layout }) {
  const { colors } = useTheme(), { titles, routes, cap, mid, bend, lane, rise, height, width } = layout;
  const cy = height / 2, left = cap + bend, right = left + mid;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {routes.map(({ name, verbs }, i) => {
      const sign = i ? 1 : -1, y = cy + sign * rise, h = lane / 2, color = colors.palette[i % colors.palette.length];
      const ribbonFill = mixHex(color, colors.surface, 0.74);
      const panelInk = readableInk(color, colors.contrast, colors.soft, 3);
      const routeInk = readableInk(panelInk, colors.contrast, ribbonFill, 3);
      const curve = (delta, inset) => `M${cap} ${cy + sign * 9 + inset} C${cap + bend / 2} ${cy + sign * 9 + inset} ${left - bend / 2} ${y + delta} ${left} ${y + delta} H${right} C${right + bend / 2} ${y + delta} ${width - cap - bend / 2} ${cy + sign * 9 + inset} ${width - cap} ${cy + sign * 9 + inset}`;
      const lower = `C${width - cap - bend / 2} ${cy + sign * 9 + 4} ${right + bend / 2} ${y + h} ${right} ${y + h} H${left} C${left - bend / 2} ${y + h} ${cap + bend / 2} ${cy + sign * 9 + 4} ${cap} ${cy + sign * 9 + 4} Z`;
      return <g key={i}>
        <path d={curve(-h, -4) + ` v8 ` + lower} fill={ribbonFill} />
        <path d={curve(h - 3, 3)} fill="none" stroke={routeInk} strokeWidth={2} />
        <TextLines textLines={name} x={width / 2} y={y - name.height / 2} anchor="middle" />
        {verbs.map((verb, j) => {
          const x = j ? right + bend / 2 : cap + bend / 2, vy = cy + sign * (rise - 9);
          return <g key={j}>
            <Surface x={x - verb.width / 2 - 5} y={vy - verb.height / 2 - 2} width={verb.width + 10} height={verb.height + 4} fill={colors.soft} border={false} radius={4} />
            <TextLines textLines={verb} x={x} y={vy - verb.height / 2} anchor="middle" />
          </g>;
        })}
      </g>;
    })}
    {titles.map((block, i) => {
      const x = i ? width - cap : 0, h = Math.max(block.height + 28, 52);
      return <g key={i}>
        <path d={`M${x} ${cy - h / 2} h${cap - 10} l10 ${h / 2} l-10 ${h / 2} H${x} Z`} fill={colors.strong} />
        <TextLines textLines={block} x={x + cap / 2 - 4} y={cy - block.height / 2} anchor="middle" textColor={colors.surface} />
      </g>;
    })}
  </g>;
}
