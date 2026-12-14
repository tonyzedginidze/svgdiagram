import React from "react";
import { Connector, Surface, TextLines, TYPE_SCALE, accentShade, itemColors, mixHex, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function measure({ nodes, edges }, measureText, options) {
  const noun = label => wrapLines(label, { measureText, style: styleText(options).title, maxWidth: 140, wordCap: 600 });
  const sources = nodes.filter(node => edges.some(edge => edge.from === node.id));
  const headers = sources.map(node => noun(node.label));
  const rows = nodes.filter(node => !sources.includes(node)).map(node => ({
    name: noun(node.label),
    verbs: sources.map(source => wrapLines(edges.find(edge => edge.from === source.id && edge.to === node.id).label,
      { measureText, style: TYPE_SCALE.bodyStrong, maxWidth: 140, wordCap: 600 })),
  }));
  const page = Math.max(156, ...headers.map(block => block.width + 28), ...rows.flatMap(row => row.verbs.map(block => block.width + 38)));
  const spine = Math.max(128, ...rows.map(row => row.name.width + 36));
  const head = Math.max(...headers.map(block => block.height)) + 36;
  const row = Math.max(56, ...rows.flatMap(row => [row.name, ...row.verbs].map(block => block.height + 28)));
  return { headers, rows, page, spine, head, row, width: page * 2 + spine, height: head + rows.length * row + 16 };
}

export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { headers, rows, page, spine, head, row, width, height } = layout;
  const accents = itemColors(headers.length, { colors: "palette", palette: colors.palette });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {headers.map((block, side) => {
      const color = accents[side], start = side ? width : 0, dir = side ? -1 : 1;
      const headerFill = mixHex(color, colors.strong, 0.46);
      return <g key={side}>
        <path d={`M${start} 0 h${dir * (page - 15)} q${dir * 15} 0 ${dir * 15} 14 V${height} q${-dir * 10} -10 ${-dir * 26} -10 H${start} Z`} fill={mixHex(color, colors.surface, 0.89)} />
        <path d={`M${start} 0 h${dir * (page - 15)} q${dir * 15} 0 ${dir * 15} 14 V${head} q${-dir * 10} -10 ${-dir * 26} -10 H${start} Z`} fill={headerFill} />
        <TextLines textLines={block} x={start + dir * page / 2} y={(head - block.height - 8) / 2} anchor="middle" textColor={textOn(headerFill)} />
      </g>;
    })}
    {rows.map(({ name, verbs }, i) => {
      const y = head + (i + 0.5) * row;
      return <g key={i}>
        {verbs.map((verb, side) => {
          const x = side ? width - page / 2 : page / 2, edge = side ? width - page : page, dir = side ? -1 : 1;
          const arrowY = y + verb.height / 2 + 7;
          return <g key={side}>
            <Connector x1={x - dir * (verb.width / 2 + 6)} y1={arrowY} x2={edge - dir * 9} y2={arrowY}
              head={{ length: 6, halfWidth: 5 }} headStyle="open" lineWidth={1.8} color={accentShade(accents[side], theme)} />
            <TextLines textLines={verb} x={x} y={y - verb.height / 2} anchor="middle" />
          </g>;
        })}
        <TextLines textLines={name} x={width / 2} y={y - name.height / 2} anchor="middle" />
        {i + 1 < rows.length && <path d={`M${page + 12} ${y + row / 2} h${spine - 24}`} stroke={colors.edge} />}
      </g>;
    })}
  </g>;
}
