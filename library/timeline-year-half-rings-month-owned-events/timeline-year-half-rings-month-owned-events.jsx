import React from "react";
import {
  Surface,
  Pill,
  TextLines,
  Connector,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  sectorPath,
  pointOnCircle,
  accentTint,
  useTheme,
  anyBoxesOverlap,
  radialBoxReach,
} from "svgdiagram-ai/kit";
const CALENDAR = Object.freeze({ inner: 110, band: 38, gap: 12 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    months = p.months.map((v) => ({
      ...v,
      pill: measurePill(v.name, { measureText }),
    })),
    rings = p.rings.map((v) => ({
      ...v,
      pill: measurePill(v.year, { measureText }),
    })),
    events = p.events.map((v, i) => ({
      ...v,
      key: measurePill(String(i + 1), { measureText }),
      block: wrapLines(
        `${p.months[Number(v.date.slice(5)) - 1].name} · ${v.label}`,
        { style: s.description, maxWidth: 180, wordCap: Math.max(250, 24 * s.description.size), measureText },
      ),
    }));
  const groups = [...new Set(events.map((v) => v.date))].map((date) => ({
    date,
    pill: measurePill(
      events
        .flatMap((v, i) => (v.date === date ? [String(i + 1)] : []))
        .join("·"),
      { measureText },
    ),
  }));
  const band = Math.max(
    CALENDAR.band,
    ...groups.map((v) =>
      Math.ceil(Math.hypot(v.pill.width, v.pill.height) + 8),
    ),
  );
  let inner = CALENDAR.inner;
  let monthOffset = 25;
  let positions;
  let monthPositions;
  let monthBoxes;
  for (;;) {
    positions = groups.map((group) => {
      const r = rings.findIndex((v) => v.year === group.date.slice(0, 4)),
        month = Number(group.date.slice(5)) - 1;
      const [x, y] = pointOnCircle({
        cx: 0,
        cy: 0,
        radius: inner + r * (band + CALENDAR.gap) + band / 2,
        angle: 270 + (month + 0.5) * 15,
      });
      return { ...group, x, y };
    });
    const candidateOuter =
      inner + rings.length * band + (rings.length - 1) * CALENDAR.gap;
    monthPositions = months.map((month, i) => {
      const angle = 270 + (i + 0.5) * 15;
      return pointOnCircle({
        cx: 0,
        cy: 0,
        radius: candidateOuter + Math.max(monthOffset, radialBoxReach({ ...month.pill, angle }) + 12),
        angle,
      });
    });
    monthBoxes = months.map((month, i) => {
      const [x, y] = monthPositions[i];
      return {
        left: x - month.pill.width / 2,
        right: x + month.pill.width / 2,
        top: y - month.pill.height / 2,
        bottom: y + month.pill.height / 2,
      };
    });
    const eventBoxes = positions.map((v) => ({
          left: v.x - v.pill.width / 2,
          right: v.x + v.pill.width / 2,
          top: v.y - v.pill.height / 2,
          bottom: v.y + v.pill.height / 2,
        }));
    if (!anyBoxesOverlap([...monthBoxes, ...eventBoxes], 6)) break;
    if (anyBoxesOverlap(monthBoxes, 6) || anyBoxesOverlap(eventBoxes, 6)) inner += 4;
    else monthOffset += 4;
  }
  const outer = inner + rings.length * band + (rings.length - 1) * CALENDAR.gap,
    plotInset = Math.max(44, -Math.min(...monthBoxes.map(box => box.top)) - outer + 7),
    margin = Math.max(...months.map((v) => v.pill.width / 2)) + 38,
    plotWidth = 2 * Math.max(outer + margin, ...monthBoxes.flatMap(box => [-box.left + 24, box.right + 24])),
    ledgerColumn =
      Math.max(190, ...events.map((v) => v.key.width + 12 + v.block.width)) +
      g.padding,
    ledgerHeight =
      Math.max(
        ...rings.map((r) =>
          rings.length
            ? events
                .filter((e) => e.date.startsWith(r.year + "-"))
                .reduce(
                  (a, e) => a + Math.max(e.block.height, e.key.height) + 10,
                  0,
                )
            : 0,
        ),
      ) +
      rings[0].pill.height +
      26,
    width = Math.max(plotWidth, ledgerColumn * rings.length + 24);
  return {
    width,
    height: outer + 62 + ledgerHeight + 34 + plotInset - 44,
    cx: width / 2,
    cy: outer + plotInset,
    monthPositions,
    outer,
    inner,
    band,
    positions,
    months,
    rings,
    events,
    ledgerColumn,
    ledgerTop: outer + plotInset + 50,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.rings.length, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.rings.map((r, i) => {
        const radius = l.inner + i * (l.band + CALENDAR.gap);
        return (
          <g key={r.year}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner: radius,
                outer: radius + l.band,
                start: 270,
                end: 450,
              })}
              fill={accentTint(colors[i], theme)}
            />
            <Pill
              pill={r.pill}
              x={l.cx - radius - l.band / 2 - r.pill.width / 2}
              y={l.cy + 12}
              color={colors[i]}
            />
          </g>
        );
      })}
      {Array.from({ length: 13 }, (_, i) => {
        const angle = 270 + i * 15,
          [x1, y1] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.inner,
            angle,
          }),
          [x2, y2] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.outer,
            angle,
          });
        return <Connector key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {l.months.map((m, i) => {
        const [x, y] = l.monthPositions[i];
        return (
          <Pill
            key={m.id}
            pill={m.pill}
            x={l.cx + x - m.pill.width / 2}
            y={l.cy + y - m.pill.height / 2}
          />
        );
      })}
      {l.positions.map((v) => (
        <Pill
          key={v.date}
          pill={v.pill}
          x={l.cx + v.x - v.pill.width / 2}
          y={l.cy + v.y - v.pill.height / 2}
        />
      ))}
      {l.rings.map((r, i) => {
        const left =
          (l.width - l.ledgerColumn * l.rings.length) / 2 + i * l.ledgerColumn;
        let y = l.ledgerTop + r.pill.height + 14;
        return (
          <g key={r.year}>
            <Pill pill={r.pill} x={left} y={l.ledgerTop} color={colors[i]} />
            {l.events
              .filter((e) => e.date.startsWith(r.year + "-"))
              .map((e) => {
                const at = y;
                y += Math.max(e.block.height, e.key.height) + 10;
                return (
                  <g key={e.date + at}>
                    <Pill pill={e.key} x={left} y={at} color={colors[i]} />
                    <TextLines
                      textLines={e.block}
                      x={left + e.key.width + 12}
                      y={at}
                    />
                  </g>
                );
              })}
          </g>
        );
      })}
    </g>
  );
}
