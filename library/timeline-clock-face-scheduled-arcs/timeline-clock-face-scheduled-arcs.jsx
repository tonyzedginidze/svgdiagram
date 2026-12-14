import React from "react";
import {
  TitleBlock,
  TextLines,
  Connector,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  sectorPath,
  pointOnCircle,
  useTheme,
  itemColors,
  evenCeil,
} from "svgdiagram-ai/kit";
const CLOCK = Object.freeze({
  margin: 18,
  outer: 154,
  inner: 114,
  labelRadius: 182,
  gap: 28,
});
export function layoutDiagram(p, measureText) {
  const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)),
    ticks = Array.from({ length: 12 }, (_, i) => ({
      angle: i * 30,
      text: wrapLines(String(i * 2).padStart(2, "0"), {
        maxWidth: 28,
        wordCap: 28,
        style: TYPE_SCALE.small,
        measureText,
      }),
    })),
    stages = p.stages.map((s, i) => ({
      ...s,
      index: i,
      startAngle: minutes(s.start) / 4,
      endAngle: minutes(s.end) / 4,
      text: wrapTitleBlock(
        {
          eyebrow: s.start + "–" + s.end,
          title: s.title,
          description: s.description,
        },
        {
          maxWidth: 238,
          wordCap: Math.max(24 * TYPE_SCALE.title.size, 48 * TYPE_SCALE.small.size),
          measureText,
          style: {
            title: TYPE_SCALE.title,
            description: TYPE_SCALE.small,
            gap: 6,
            eyebrow: TYPE_SCALE.smallStrong,
            eyebrowGap: 4,
          },
        },
      ),
    }));
  const center = wrapLines(p.center, {
      maxWidth: 150,
      wordCap: 28 * TYPE_SCALE.bodyStrong.size,
      style: TYPE_SCALE.bodyStrong,
      measureText,
    }),
    day = wrapLines("24 h", {
      maxWidth: 100,
      wordCap: 100,
      style: TYPE_SCALE.small,
      measureText,
    }),
    inner = evenCeil(Math.max(CLOCK.inner, Math.hypot(center.width / 2, center.height / 2 + 12) + 12, Math.hypot(day.width / 2, center.height / 2 + 4 + day.height) + 12)),
    outer = inner + CLOCK.outer - CLOCK.inner,
    labelRadius = outer + CLOCK.labelRadius - CLOCK.outer,
    dial = labelRadius * 2 + 32,
    listHeight =
      stages.reduce((n, s) => n + s.text.height, 0) + (stages.length - 1) * 18,
    height = Math.max(dial, listHeight) + CLOCK.margin * 2,
    cx = CLOCK.margin + dial / 2,
    cy = height / 2,
    listX = CLOCK.margin + dial + CLOCK.gap,
    width =
      listX + Math.max(...stages.map((s) => s.text.width)) + CLOCK.margin + 16;
  let y = (height - listHeight) / 2;
  for (const s of stages) {
    s.y = y;
    y += s.text.height + 18;
  }
  const note = wrapLines(p.footnote, {
    maxWidth: width - 36,
    wordCap: width - 36,
    style: TYPE_SCALE.small,
    measureText,
  });
  return {
    ticks,
    stages,
    center,
    day,
    inner,
    outer,
    labelRadius,
    cx,
    cy,
    listX,
    note,
    width,
    height: height + note.height + 22,
    noteY: height + 4,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      <circle
        cx={l.cx}
        cy={l.cy}
        r={(l.inner + l.outer) / 2}
        fill="none"
        stroke={theme.colors.soft}
        strokeWidth={l.outer - l.inner}
      />
      {Array.from({ length: 24 }, (_, hour) => {
        const a = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.outer + 4,
            angle: hour * 15,
          }),
          b = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.outer + (hour % 2 ? 8 : 12),
            angle: hour * 15,
          });
        return (
          <Connector
            key={hour}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            color={theme.colors.edge}
          />
        );
      })}
      {l.ticks.map((tick, i) => {
        const [x, y] = pointOnCircle({
          cx: l.cx,
          cy: l.cy,
          radius: l.labelRadius,
          angle: tick.angle,
        });
        return (
          <TextLines
            key={i}
            textLines={tick.text}
            x={x}
            y={y - tick.text.height / 2}
            anchor="middle"
            textColor={theme.colors.muted}
          />
        );
      })}
      {l.stages.map((s) => (
        <g key={s.index}>
          <path
            d={sectorPath({
              cx: l.cx,
              cy: l.cy,
              inner: l.inner,
              outer: l.outer,
              start: s.startAngle,
              end: s.endAngle,
            })}
            fill={colors[s.index]}
          />
          <rect
            x={l.listX}
            y={s.y}
            width={4}
            height={s.text.height}
            rx={2}
            fill={colors[s.index]}
          />
          <TitleBlock titleBlock={s.text} x={l.listX + 16} y={s.y} />
        </g>
      ))}
      <TextLines
        textLines={l.center}
        x={l.cx}
        y={l.cy - l.center.height / 2 - 12}
        anchor="middle"
      />
      <TextLines
        textLines={l.day}
        x={l.cx}
        y={l.cy + l.center.height / 2 + 4}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      <TextLines
        textLines={l.note}
        x={CLOCK.margin}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
