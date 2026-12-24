import React from "react";
import {
  englishLabels,
  sumAmounts,
  amountFormatter,
  evenCeil,
  sectorPath,
  Connector,
  Marker,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const DONUT = Object.freeze({
  padding: 24,
  radius: 126,
  thickness: 24,
  gap: 12,
  row: 42,
});
export function layout(p, measureText, options, localize = englishLabels) {
  const style = styleText(options),
    totals = [
      sumAmounts(p.rows.map((r) => r.before)),
      sumAmounts(p.rows.map((r) => r.after)),
    ],
    format = amountFormatter([
      ...p.rows.flatMap((r) => [r.before, r.after]),
      ...totals,
    ], undefined, localize.language),
    headers = [p.beforeLabel, p.afterLabel].map((title) =>
      wrapTitleBlock(
        { title },
        { maxWidth: 120, wordCap: 250, measureText, style },
      ),
    ),
    rows = p.rows.map((r) => ({
      ...r,
      text: wrapTitleBlock(
        { title: r.title },
        { maxWidth: 170, wordCap: 300, measureText, style },
      ),
      values: [r.before, r.after].map((v) =>
        wrapTitleBlock(
          { title: format(v) },
          { maxWidth: 110, wordCap: 320, measureText, style },
        ),
      ),
    })),
    unit = wrapTitleBlock(
      { title: p.unit },
      { maxWidth: 120, wordCap: 250, measureText, style },
    ),
    footer = wrapTitleBlock(
      { title: p.totalLabel },
      { maxWidth: 170, wordCap: 300, measureText, style },
    ),
    totalText = totals.map((v) =>
      wrapTitleBlock(
        { title: format(v) },
        { maxWidth: 110, wordCap: 320, measureText, style },
      ),
    ),
    labelW = Math.max(130, ...rows.map((r) => r.text.width), footer.width),
    valueW = Math.max(
      90,
      ...rows.flatMap((r) => r.values).map((b) => b.width + 24),
      ...headers.map((h) => h.width + 24),
      ...totalText.map((b) => b.width + 24),
    ),
    rowH = Math.max(
      42,
      ...rows.flatMap((r) => [r.text, ...r.values]).map((b) => b.height + 14),
    ),
    head = Math.max(...headers.map((h) => h.height)),
    radius = evenCeil(Math.max(
      DONUT.radius,
      Math.hypot(unit.width / 2, unit.height / 2) + 12 + DONUT.thickness * 2 + DONUT.gap,
    )),
    plotW = Math.max(2 * radius + 48, headers.reduce((sum, header) => sum + header.width, 0) + 72),
    top = 24 + head + 42,
    width = plotW + 48 + labelW + 2 * valueW + 40;
  return {
    totals,
    radius,
    headers,
    rows,
    unit,
    footer,
    totalText,
    labelW,
    valueW,
    rowH,
    head,
    plotW,
    top,
    width,
    height: Math.max(
      top + 2 * radius + 24,
      24 + head + 28 + rowH * (rows.length + 1) + 24,
    ),
    cx: plotW / 2,
    cy: top + radius,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(l.rows.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    radii = [l.radius - DONUT.thickness - DONUT.gap, l.radius],
    ledger = l.plotW + 24;
  return (
    <g>
      {radii.map((outer, which) => {
        let start = 0;
        const total = l.totals[which],
          key = which ? "after" : "before";
        return (
          <g key={which}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner: outer - DONUT.thickness,
                outer,
                start: 0,
                end: 360,
              })}
              fill={t.colors.edge}
            />
            {total
              ? l.rows.map((r, i) => {
                  const amount = r[key];
                  if (!amount) return null;
                  const end = Math.min(360, start + (amount / total) * 360);
                  if (!(end > start))
                    throw new RangeError(
                      `Category ${r.id} cannot retain a distinct positive share`,
                    );
                  const path = sectorPath({
                    cx: l.cx,
                    cy: l.cy,
                    inner: outer - DONUT.thickness,
                    outer,
                    start,
                    end,
                  });
                  start = end;
                  return <path key={r.id} d={path} fill={colors[i]} />;
                })
              : null}
          </g>
        );
      })}
      {l.headers.map((b, i) => (
        <g key={i}>
          <TitleBlock
            titleBlock={b}
            x={i ? l.plotW - 24 : 24}
            y={24}
            anchor={i ? "end" : "start"}
          />
          <Connector
            color={t.colors.surface}
            lineWidth={5}
            x1={i ? l.plotW - 24 - b.width / 2 : 24 + b.width / 2}
            y1={24 + b.height + 8}
            x2={l.cx + (i ? 1 : -1) * radii[i] * 0.6}
            y2={l.cy - radii[i] * 0.8}
          />
          <Connector
            x1={i ? l.plotW - 24 - b.width / 2 : 24 + b.width / 2}
            y1={24 + b.height + 8}
            x2={l.cx + (i ? 1 : -1) * radii[i] * 0.6}
            y2={l.cy - radii[i] * 0.8}
            head
            headStyle="dot"
          />
        </g>
      ))}
      <TitleBlock
        titleBlock={l.unit}
        x={l.cx}
        y={l.cy - l.unit.height / 2}
        anchor="middle"
      />
      {l.headers.map((b, i) => (
        <TitleBlock
          key={i}
          titleBlock={b}
          x={ledger + l.labelW + 24 + (i + 0.5) * l.valueW}
          y={24}
          anchor="middle"
        />
      ))}
      {l.rows.map((r, i) => {
        const y = 24 + l.head + 28 + i * l.rowH;
        return (
          <g key={r.id}>
            <Marker
              x={ledger + 6}
              y={y + r.text.height / 2}
              size="sm"
              color={colors[i]}
            />
            <TitleBlock titleBlock={r.text} x={ledger + 22} y={y} />
            {r.values.map((b, j) => (
              <TitleBlock
                key={j}
                titleBlock={b}
                x={ledger + l.labelW + 24 + (j + 0.5) * l.valueW}
                y={y}
                anchor="middle"
              />
            ))}
          </g>
        );
      })}
      <Connector
        x1={ledger}
        y1={24 + l.head + 20 + l.rows.length * l.rowH}
        x2={l.width - 24}
        y2={24 + l.head + 20 + l.rows.length * l.rowH}
      />
      <TitleBlock
        titleBlock={l.footer}
        x={ledger + 22}
        y={24 + l.head + 36 + l.rows.length * l.rowH}
      />
      {l.totalText.map((b, i) => (
        <TitleBlock
          key={i}
          titleBlock={b}
          x={ledger + l.labelW + 24 + (i + 0.5) * l.valueW}
          y={24 + l.head + 36 + l.rows.length * l.rowH}
          anchor="middle"
        />
      ))}
    </g>
  );
}
