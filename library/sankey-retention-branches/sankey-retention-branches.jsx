import React from "react";
import { englishLabels, Surface, TitleBlock, layoutSankey, mixHex, readableInk, seriesColors, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ stages, count, remainingLabel, unit }, measureText, options, localize = englishLabels) {
  const nodes = [{ id: "input" }], links = [];
  let retained = count, previous = "input";
  const labels = [];
  const label = (title, value) => wrapTitleBlock({ title, description: `${value} ${unit}` }, { measureText, style: styleText(options), maxWidth: 130, wordCap: 510 });
  for (const [i, stage] of stages.entries()) {
    const exit = "exit-" + i, through = "through-" + i;
    retained -= stage.count;
    nodes.push({ id: exit }, { id: through });
    links.push({ source: previous, target: exit, value: stage.count }, { source: previous, target: through, value: retained });
    labels.push(label(stage.label, stage.count));
    previous = through;
  }
  labels.push(label(remainingLabel, retained));
  const input = label(localize("Intake"), count);
  const slot = Math.max(...labels.map(b => b.width + 22), 113);
  const chart = layoutSankey({ nodes, links, width: slot * stages.length + 20, height: 170, nodeWidth: 12, nodeGap: 22, align: "left" });
  const graphLeft = input.width + 30;
  const keyRow = Math.max(...labels.map(b => b.height)) + 20;
  return { labels, input, slot, chart, graphLeft, width: Math.max(graphLeft + chart.nodes.at(-1).x + 32, slot * labels.length), height: 206 + keyRow };
}
export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { input, labels, chart, graphLeft, slot } = layout;
  const terminal = id => id.startsWith("exit") ? Number(id.slice(5)) : id === "through-" + (labels.length - 2) ? labels.length - 1 : -1;
  const palette = seriesColors(labels.length, { palette: colors.palette, theme });
  const againstPanel = (ink, target) => readableInk(ink, colors.contrast, colors.soft, target);
  const terminalInk = palette.map((ink) => againstPanel(ink, 3.85));
  const ribbonInk = (hue) => readableInk(mixHex(hue, colors.surface, 0.56), againstPanel(hue, 3.15), colors.soft, 3.15);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} />
    <TitleBlock titleBlock={input} x={10} y={20 + chart.nodes[0].y + (chart.nodes[0].height - input.height) / 2} />
    <g transform={`translate(${graphLeft} 16)`}>
      {chart.links.map(link => <path key={link.target} d={link.path} fill={ribbonInk(palette[terminal(link.target)] ?? colors.muted)} />)}
      {chart.nodes.map(n => <rect key={n.id} x={n.x} y={n.y} width={n.width} height={n.height} fill={terminalInk[terminal(n.id)] ?? colors.strong} />)}
    </g>
    {labels.map((block, i) => <g key={i}>
      <path d={`M${i * slot + 9} 199 h${slot - 16}`} stroke={terminalInk[i]} strokeWidth={4} />
      <TitleBlock titleBlock={block} x={i * slot + 9} y={210} />
    </g>)}
  </g>;
}
