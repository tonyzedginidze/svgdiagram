import React from "react";
import {
  pointOnCircle,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  useTheme,
  itemColors,
  accentTint,
  textOn,
  readableInk,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const IRIS = Object.freeze({ padding: 24, copy: 84, twist: 56, overlap: 8 });
export function layout(p, measureText, options) {
  const style = styleText(options),
    stages = p.stages.map((s, i) => ({
      ...s,
      text: wrapTitleBlock(
        { eyebrow: String(i + 1), title: s.title },
        { maxWidth: 84, wordCap: 240 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
      ),
    })),
    subject = wrapTitleBlock(p.subject, {
      maxWidth: 110,
      wordCap: 260 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
      measureText,
      style,
    }),
    inner = Math.max(68, Math.hypot(subject.width, subject.height) / 2 + 18),
    band = Math.max(
      120,
      ...stages.map((s) => Math.hypot(s.text.width, s.text.height) + 24),
    ),
    outer = inner + band,
    width = 48 + outer * 2,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: 400 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
      measureText,
      style: TYPE_SCALE.small,
    });
  return {
    stages,
    subject,
    inner,
    outer,
    band,
    note,
    width,
    height: 48 + outer * 2 + note.height + 24,
    cx: width / 2,
    cy: 24 + outer,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    fills = colors.map((color) => accentTint(color, t)),
    step = 360 / l.stages.length,
    point = (r, a) =>
      pointOnCircle({ cx: l.cx, cy: l.cy, radius: r, angle: a });
  return (
    <g>
      {l.stages.map((s, i) => {
        const a = i * step,
          b = a + step + IRIS.overlap,
          [ox, oy] = point(l.outer, a),
          [ex, ey] = point(l.outer, b),
          [ix, iy] = point(l.inner, b + IRIS.twist),
          [sx, sy] = point(l.inner, a + IRIS.twist),
          [qx, qy] = point(l.outer * 0.8, b + IRIS.twist * 0.65),
          [rx, ry] = point(l.outer * 0.8, a + IRIS.twist * 0.65),
          d = `M${ox} ${oy} A${l.outer} ${l.outer} 0 0 1 ${ex} ${ey} Q${qx} ${qy} ${ix} ${iy} A${l.inner} ${l.inner} 0 0 0 ${sx} ${sy} Q${rx} ${ry} ${ox} ${oy}Z`;
        return (
          <path
            key={i}
            d={d}
            fill={fills[i]}
            stroke={t.colors.surface}
            strokeWidth={2}
          />
        );
      })}
      {l.stages.map((s, i) => {
        const [x, y] = point(
          l.inner + l.band * 0.56,
          i * step + step / 2 + IRIS.twist * 0.43,
        );
        return (
          <TitleBlock
            key={i}
            titleBlock={s.text}
            eyebrowColor={readableInk(t.colors.muted, textOn(fills[i]), fills[i])}
            x={x}
            y={y - s.text.height / 2}
            anchor="middle"
          />
        );
      })}
      <TitleBlock
        titleBlock={l.subject}
        x={l.cx}
        y={l.cy - l.subject.height / 2}
        anchor="middle"
      />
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
