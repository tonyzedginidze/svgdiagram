import React from "react";
import {
  englishLabels,
  Surface,
  TextLines,
  wrapLines,
  measureLines,
  styleGeometry,
  styleText,
  amountFormatter,
  itemColors,
  accentTint,
  useTheme,
  evenCeil,
  sumAmounts,
  ribbonPath,
} from "svgdiagram-ai/kit";
const FLOW = Object.freeze({
  height: 240,
  length: 260,
  nodeWidth: 12,
  labelWidth: 140,
  keyWidth: 220,
  wordCap: 440,
});
export function layoutSankey(
  { sources, destinations, edges, unit },
  measureText,
  options, localize = englishLabels,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    total = sumAmounts(edges.map((e) => e.value)),
    format = amountFormatter([total, ...edges.map((e) => e.value)], undefined, localize.language);
  const column = (names, key) =>
    names.map((name) => {
      const amounts = edges.filter((e) => e[key] === name).map((e) => e.value),
        value = amounts.length ? sumAmounts(amounts) : 0;
      return {
        name,
        title: wrapLines(name, {
          style: style.title,
          maxWidth: FLOW.labelWidth * textScale,
          wordCap: FLOW.wordCap * textScale,
          measureText,
        }),
        amount: measureLines([format(value)], {
          style: style.description,
          measureText,
        }),
        height: (value / total) * FLOW.height,
        value,
        offsets: [],
      };
    });
  const leftNodes = column(sources, "from"),
    rightNodes = column(destinations, "to");
  const labelWidth = Math.max(
    ...[...leftNodes, ...rightNodes].map((n) =>
      Math.max(n.title.width, n.amount.width),
    ),
  );
  const left = padding + labelWidth + gap,
    right = left + FLOW.nodeWidth + FLOW.length;
  for (const nodes of [leftNodes, rightNodes]) {
    let y = padding;
    for (const n of nodes) {
      n.labelHeight = n.title.height + 4 + n.amount.height;
      n.y = y + n.labelHeight / 2;
      y += n.height + n.labelHeight + gap;
    }
  }
  const bands = edges.map((e, index) => {
    const from = leftNodes.find((n) => n.name === e.from),
      to = rightNodes.find((n) => n.name === e.to),
      height = (e.value / total) * FLOW.height;
    const position = (n) =>
      n.y +
      (n.offsets.length ? (sumAmounts(n.offsets) / total) * FLOW.height : 0);
    const y1 = position(from),
      y2 = position(to);
    from.offsets.push(e.value);
    to.offsets.push(e.value);
    return { index, source: sources.indexOf(e.from), y1, y2, height };
  });
  const keyLeft = right + FLOW.nodeWidth + gap + labelWidth + gap;
  const rows = edges.map((e, i) => ({
    name: wrapLines(localize("{0}. {1} to {2}", [i + 1, e.from, e.to]), {
      style: style.title,
      maxWidth: FLOW.keyWidth * textScale,
      wordCap: FLOW.wordCap * textScale,
      measureText,
    }),
    amount: measureLines([`${format(e.value)}${unit ? ` ${unit}` : ""}`], {
      style: style.description,
      measureText,
    }),
  }));
  let y = padding;
  for (const r of rows) {
    r.y = y;
    y += r.name.height + 4 + r.amount.height + gap;
  }
  const note = wrapLines(
    localize("Flow runs left to right; thickness shows amount on one shared scale{0}. Node totals derive from supplied flows.", [unit ? ` (${unit})` : ""]),
    {
      style: style.description,
      maxWidth: keyLeft - padding - gap,
      wordCap: FLOW.wordCap * textScale,
      measureText,
    },
  );
  const noteY =
    Math.max(
      ...[...leftNodes, ...rightNodes].map(
        (n) => n.y + n.height + n.labelHeight / 2,
      ),
    ) + gap;
  return {
    width: evenCeil(
      keyLeft +
        Math.max(...rows.map((r) => Math.max(r.name.width, r.amount.width))) +
        padding,
    ),
    height: evenCeil(Math.max(noteY + note.height, y - gap) + padding),
    treatment,
    left,
    right,
    leftNodes,
    rightNodes,
    bands,
    rows,
    keyLeft,
    note,
    noteY,
  };
}
export function SankeyBody({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.leftNodes.length, {
      ...options,
      colors: "palette",
      accent: options.accent ?? theme.colors.accent,
    });
  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={l.width}
        height={l.height}
        fill={theme.colors.soft}
        border={false}
        finish="flat"
      />
      {l.bands.map((b) => {
        const x = l.left + FLOW.nodeWidth,
          z = l.right;
        return (
          <path
            key={b.index}
            d={ribbonPath([{ x, y: b.y1, width: 0, height: b.height }, { x: z, y: b.y2, width: 0, height: b.height }])}
            fill={accentTint(colors[b.source], theme)}
          />
        );
      })}
      {[l.leftNodes, l.rightNodes].map((nodes, side) =>
        nodes.map((n, i) => {
          const x = side ? l.right : l.left,
            labelX = side
              ? x + FLOW.nodeWidth + l.treatment.gap
              : x - l.treatment.gap;
          return (
            <g key={`${side}-${i}`}>
              <rect
                x={x}
                y={n.y}
                width={FLOW.nodeWidth}
                height={n.height}
                fill={side ? theme.colors.line : colors[i]}
              />
              <TextLines
                textLines={n.title}
                x={labelX}
                y={n.y + n.height / 2 - n.labelHeight / 2}
                anchor={side ? "start" : "end"}
              />
              <TextLines
                textLines={n.amount}
                x={labelX}
                y={n.y + n.height / 2 - n.labelHeight / 2 + n.title.height + 4}
                anchor={side ? "start" : "end"}
                textColor={theme.colors.muted}
              />
            </g>
          );
        }),
      )}
      {l.rows.map((r, i) => (
        <g key={i}>
          <TextLines textLines={r.name} x={l.keyLeft} y={r.y} />
          <TextLines
            textLines={r.amount}
            x={l.keyLeft}
            y={r.y + r.name.height + 4}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
