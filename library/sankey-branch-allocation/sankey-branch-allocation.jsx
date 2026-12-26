import React from "react";
import { Surface, TitleBlock, englishLabels, layoutSankey, mixHex, readableInk, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ label, rows, unit }, measureText, options, localize = englishLabels) {
  const groups = [...new Set(rows.map(r => r.group))], total = rows.reduce((sum, r) => sum + r.value, 0);
  const records = [{ id: "root", name: label, value: total },
    ...groups.map((g, i) => ({ id: "g" + i, group: i, name: g, value: rows.filter(r => r.group === g).reduce((sum, r) => sum + r.value, 0) })),
    ...rows.map((r, i) => ({ id: "r" + i, group: groups.indexOf(r.group), name: r.label, value: r.value }))];
  for (const r of records) r.block = wrapTitleBlock({ title: r.name, description: localize.withUnit(r.value, unit) }, { measureText, style: styleText(options), maxWidth: 125, wordCap: 510 });
  const nodeWidth = Math.max(...records.map(r => r.block.width + 18)), textHeight = Math.max(...records.map(r => r.block.height));
  const width = 3 * nodeWidth + 160, h = (textHeight + 16) * rows.length + 60;
  const links = records.slice(1).map(r => ({ source: r.id.startsWith("g") ? "root" : "g" + r.group, target: r.id, value: r.value }));
  const chart = layoutSankey({ nodes: records, links, width, height: h, nodeWidth, nodeGap: textHeight + 12 });
  return { width: width + 20, height: h + textHeight + 24, nodes: chart.nodes.map(n => ({ ...n, ...records.find(r => r.id === n.id) })), links: chart.links };
}
export function Body({ layout }) {
  const { colors } = useTheme();
  const groupHue = ({ group }) => colors.palette[group % colors.palette.length];
  const againstPanel = (ink, target) => readableInk(ink, colors.contrast, colors.soft, target);
  const tint = (hue, amount, target) => readableInk(
    mixHex(hue, colors.surface, amount), againstPanel(hue, target), colors.soft, target,
  );
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} />
    <g transform="translate(10 8)">
      {layout.links.map(link => {
        const n = layout.nodes.find(n => n.id === link.target);
        return <path key={n.id} d={link.path} fill={tint(groupHue(n), 0.64, 3.15)} />;
      })}
      {layout.nodes.map(n => {
        const hue = n.id === "root" ? colors.strong : groupHue(n);
        return <g key={n.id}>
          <rect x={n.x} y={n.y} width={n.width} height={n.height} fill={tint(hue, 0.49, 3.85)} />
          <path d={`M${n.x} ${n.y + n.height} h${n.width}`} stroke={againstPanel(hue, 3.15)} />
          <TitleBlock titleBlock={n.block} x={n.x + 2} y={n.y + n.height + 4} />
        </g>;
      })}
    </g>
  </g>;
}
