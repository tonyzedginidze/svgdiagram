import React from "react";
import { Connector, TextLines, TYPE_SCALE, accentShade, itemColors, mixHex, pointOnCircle, sectorPath, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function measure({ nodes, edges }, measureText, options) {
  const stations = [];
  let next = nodes[0];
  for (let i = 0; i < nodes.length; i++) {
    const link = edges.find(edge => edge.from === next.id);
    const block = wrapLines(next.label, { measureText, style: styleText(options).title, maxWidth: 118, wordCap: 600 });
    const verb = wrapLines(link.label, { measureText, style: TYPE_SCALE.bodyStrong, maxWidth: 120, wordCap: 600 });
    stations.push({ block, verb });
    next = nodes.find(node => node.id === link.to);
  }
  const band = Math.max(...stations.map(({ block }) => Math.hypot(block.width, block.height))) + 40;
  const radius = Math.max(110, band * 0.93, ...stations.map(({ verb }) => verb.width));
  const outer = radius + band / 2;
  const labelRadius = outer + Math.max(...stations.map(({ verb }) => Math.hypot(verb.width, verb.height) / 2)) + 6;
  const margin = Math.max(8, labelRadius / Math.SQRT2 + Math.max(...stations.map(({ verb }) => verb.width)) / 2 - outer);
  const center = Math.ceil(outer + margin + 18);
  return { stations, labelRadius, band, radius, outer, center, width: 2 * center, height: 2 * center };
}

export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme, { stations, band, radius, outer, center } = layout;
  const accents = itemColors(stations.length, { colors: "palette", palette: colors.palette });
  const circle = { cx: center, cy: center };
  return <g>{stations.map(({ block, verb }, i) => {
    const angle = i * 90, color = accents[i];
    const segment = { ...circle, start: angle - 43, end: angle + 43 };
    const [x, y] = pointOnCircle({ ...circle, radius, angle });
    const [vx, vy] = pointOnCircle({ ...circle, radius: layout.labelRadius, angle: angle + 45 });
    return <g key={i}>
      <path d={sectorPath({ ...segment, inner: radius - band / 2, outer })} fill={mixHex(color, colors.surface, 0.84)} />
      <Connector route="arc" arc={{ ...circle, radius: outer - 7, start: angle - 38, end: angle + 36 }}
        head={{ length: 9, halfWidth: 4 }} color={accentShade(color, theme)} />
      <TextLines textLines={block} x={x} y={y - block.height / 2} anchor="middle" />
      <TextLines textLines={verb} x={vx} y={vy - verb.height / 2} anchor="middle" />
    </g>;
  })}</g>;
}
