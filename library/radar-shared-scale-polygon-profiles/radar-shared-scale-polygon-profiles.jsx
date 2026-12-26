import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  wrapLines,
  measureLines,
  evenAngles,
  pointOnCircle,
  placeRadialLabel,
  radialBounds,
  styleGeometry,
  styleText,
  amountFormatter,
  itemColors,
  useTheme,
  evenCeil,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({
  radius: 140,
  labelWidth: 150,
  wordCap: 420,
  keyWidth: 220,
  dashes: [undefined, "dashed", "dotted"],
});
export function layoutRadar(
  { categories, scoreMax, unit, series },
  measureText,
  options, localize = englishLabels,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    angles = evenAngles(categories.length);
  const headings = categories.map((c) =>
    wrapLines(c, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  );
  const radius = Math.max(
    PLOT.radius,
    (Math.max(...headings.map((t) => t.width)) * categories.length) /
      (2 * Math.PI) +
      gap * 2,
  );
  const at = (radius, angle) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle });
    return { x, y };
  };
  const labels = headings.map((text, i) => {
    const p = at(radius, angles[i]);
    return {
      ...placeRadialLabel({
        ...p,
        angle: angles[i],
        offset: gap,
        width: text.width,
        height: text.height,
        discs: [{ x: 0, y: 0, radius }],
      }),
      text,
    };
  });
  const bounds = radialBounds(labels, [{ x: 0, y: 0, radius }]),
    cx = padding - bounds.left,
    cy = padding - bounds.top,
    plotWidth = bounds.right - bounds.left;
  const fmt = amountFormatter([
      0,
      scoreMax,
      ...series.flatMap((s) => s.values),
    ], undefined, localize.language),
    keyLeft = padding + plotWidth + gap;
  const rows = series.map((s, i) => ({
    name: wrapLines(s.name, {
      style: style.title,
      maxWidth: PLOT.keyWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    value: wrapLines(s.values.map(fmt).join(", "), {
      style: style.description,
      maxWidth: PLOT.keyWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    dash: PLOT.dashes[i],
  }));
  let y = padding;
  for (const r of rows) {
    r.y = y;
    y += r.name.height + 6 + r.value.height + gap;
  }
  const scaleEnd = unit === "%" && localize.language
    ? [localize.percent(fmt(scoreMax)), ""]
    : [fmt(scoreMax), unit ? ` ${unit}` : ""];
  const scaleNote = wrapLines(
    localize("Shared scale: 0 to {0}{1}. Values follow the clockwise dimension order, starting at the top.", scaleEnd),
    {
      style: style.description,
      maxWidth: plotWidth,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const noteY = Math.max(padding + bounds.bottom - bounds.top, y - gap) + gap;
  const rings = [0.25, 0.5, 0.75, 1].map((f) =>
    angles.map((a) => at(radius * f, a)),
  );
  const profiles = series.map((s) =>
    s.values.map((v, i) => at(radius * (v / scoreMax), angles[i])),
  );
  const tick = measureLines([fmt(scoreMax / 2)], {
    style: style.description,
    measureText,
  });
  return {
    width: evenCeil(
      keyLeft +
        32 +
        Math.max(...rows.map((r) => Math.max(r.name.width, r.value.width))) +
        padding,
    ),
    height: evenCeil(noteY + scaleNote.height + padding),
    treatment,
    cx,
    cy,
    labels,
    rings,
    profiles,
    rows,
    keyLeft,
    scaleNote,
    noteY,
    tick,
    radius,
  };
}
export function RadarBody({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.rows.length, {
      ...options,
      accent: options.accent ?? theme.colors.accent,
    });
  const segment = (a, b, key, color, dash, width = 1) =>
    a.x !== b.x || a.y !== b.y ? (
      <Connector
        key={key}
        x1={l.cx + a.x}
        y1={l.cy + a.y}
        x2={l.cx + b.x}
        y2={l.cy + b.y}
        head={false}
        color={color}
        dash={dash}
        lineWidth={width}
      />
    ) : null;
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
      {l.rings.map((ring, j) =>
        ring.map((p, i) =>
          segment(
            p,
            ring[(i + 1) % ring.length],
            `r${j}-${i}`,
            theme.colors.edge,
          ),
        ),
      )}
      {l.rings
        .at(-1)
        .map((p, i) => segment({ x: 0, y: 0 }, p, `s${i}`, theme.colors.line))}
      {l.labels.map((t, i) => (
        <TextLines
          key={i}
          textLines={t.text}
          x={l.cx + t.textX}
          y={l.cy + t.top}
          anchor={t.anchor}
        />
      ))}
      {l.profiles.map((ps, j) => (
        <g key={j}>
          {ps.map((p, i) =>
            segment(
              p,
              ps[(i + 1) % ps.length],
              i,
              colors[j],
              l.rows[j].dash,
              2,
            ),
          )}
          {ps.map((p, i) => (
            <Marker
              key={i}
              x={l.cx + p.x}
              y={l.cy + p.y}
              size="sm"
              color={colors[j]}
              backdrop={theme.colors.soft}
            />
          ))}
        </g>
      ))}
      <TextLines
        textLines={l.tick}
        x={l.cx + 8}
        y={l.cy - l.radius / 2 - l.tick.height / 2}
        textColor={theme.colors.muted}
      />
      {l.rows.map((r, i) => (
        <g key={i}>
          <Connector
            x1={l.keyLeft}
            y1={r.y + r.name.height / 2}
            x2={l.keyLeft + 24}
            y2={r.y + r.name.height / 2}
            head={false}
            color={colors[i]}
            dash={r.dash}
            lineWidth={2}
          />
          <TextLines textLines={r.name} x={l.keyLeft + 32} y={r.y} />
          <TextLines
            textLines={r.value}
            x={l.keyLeft + 32}
            y={r.y + r.name.height + 6}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <TextLines
        textLines={l.scaleNote}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
