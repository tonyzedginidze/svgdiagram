import React from "react";
import {
  englishLabels,
  amountFormatter,
  pointOnCircle,
  Connector,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const ARC = Object.freeze({
  padding: 24,
  inner: 82,
  pitch: 30,
  thickness: 17,
  start: 225,
  sweep: 270,
  gap: 42,
});
export function layout(p, measureText, options, localize = englishLabels) {
  const style = styleText(options),
    format = amountFormatter(p.rows.map((r) => r.value), undefined, localize.language),
    rows = p.rows.map((r) => ({
      ...r,
      text: wrapTitleBlock(r, {
        maxWidth: 180,
        wordCap: 300,
        measureText,
        style,
      }),
      valueText: wrapTitleBlock(
        { title: format(r.value) + localize.percent },
        { maxWidth: 130, wordCap: 300, measureText, style },
      ),
    })),
    outer = ARC.inner + (rows.length - 1) * ARC.pitch,
    plot = outer * 2 + 48,
    label = Math.max(150, ...rows.map((r) => r.text.width)),
    value = Math.max(70, ...rows.map((r) => r.valueText.width)),
    rowH = Math.max(
      58,
      ...rows.map((r) => Math.max(r.text.height, r.valueText.height) + 24),
    ),
    width = plot + ARC.gap + 32 + label + 24 + value + 24,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: 400,
      measureText,
      style: TYPE_SCALE.small,
    }),
    endLabels = [localize.decimal("0%"), localize.decimal("100%")].map((title) =>
      wrapTitleBlock(
        { title },
        {
          maxWidth: 70,
          wordCap: 100,
          measureText,
          style: { title: TYPE_SCALE.small },
        },
      ),
    );
  return {
    rows,
    outer,
    plot,
    label,
    value,
    rowH,
    note,
    endLabels,
    width,
    height: Math.max(plot + 32, rowH * rows.length + 48) + note.height + 24,
    cx: plot / 2,
    cy: plot / 2,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(l.rows.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    legend = l.plot + ARC.gap,
    legendTop = Math.max(24, l.cy - (l.rows.length * l.rowH) / 2);
  return (
    <g>
      {l.rows.map((r, i) => {
        const radius = l.outer - i * ARC.pitch,
          end = ARC.start + (r.value / 100) * ARC.sweep;
        if (r.value > 0 && !(end > ARC.start))
          throw new RangeError(
            `Progress ${r.title} cannot retain its positive angular span`,
          );
        return (
          <g key={i}>
            <Connector
              route="arc"
              arc={{
                cx: l.cx,
                cy: l.cy,
                radius,
                start: ARC.start,
                end: ARC.start + ARC.sweep,
              }}
              color={t.colors.edge}
              lineWidth={ARC.thickness}
              cap="butt"
            />
            {r.value > 0 ? (
              <Connector
                route="arc"
                arc={{ cx: l.cx, cy: l.cy, radius, start: ARC.start, end }}
                color={colors[i]}
                lineWidth={ARC.thickness}
                cap="butt"
              />
            ) : null}
            <Connector
              x1={legend}
              y1={legendTop + i * l.rowH + r.text.height / 2}
              x2={legend + 20}
              y2={legendTop + i * l.rowH + r.text.height / 2}
              color={colors[i]}
              lineWidth={5}
            />
            <TitleBlock
              titleBlock={r.text}
              x={legend + 32}
              y={legendTop + i * l.rowH}
            />
            <TitleBlock
              titleBlock={r.valueText}
              x={l.width - 24}
              y={legendTop + i * l.rowH}
              anchor="end"
            />
          </g>
        );
      })}
      {l.endLabels.map((b, i) => {
        const point = pointOnCircle({
          cx: l.cx,
          cy: l.cy,
          radius: l.outer + 24,
          angle: i ? ARC.start + ARC.sweep : ARC.start,
        });
        return (
          <TitleBlock
            key={i}
            titleBlock={b}
            x={point[0]}
            y={point[1]}
            anchor="middle"
          />
        );
      })}
      <TextLines
        textLines={l.note}
        x={l.width / 2}
        y={l.height - l.note.height - 24}
        anchor="middle"
        textColor={t.colors.muted}
      />
    </g>
  );
}
