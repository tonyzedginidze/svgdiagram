import React from "react";
import {
  ribbonPath,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  useTheme,
  itemColors,
  accentTint,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const MAP = Object.freeze({ padding: 24, copy: 160, gap: 220, pitch: 90 });
export function layout(p, measureText, options) {
  const style = styleText(options),
    headers = [p.beforeLabel, p.afterLabel].map((title) =>
      wrapTitleBlock(
        { title },
        { maxWidth: 180, wordCap: 300, measureText, style },
      ),
    ),
    rows = p.rows.map((r) => ({
      ...r,
      left: wrapTitleBlock(
        { title: r.before },
        { maxWidth: 160, wordCap: 300, measureText, style },
      ),
      right: wrapTitleBlock(
        { title: r.after },
        { maxWidth: 160, wordCap: 300, measureText, style },
      ),
      key: wrapTitleBlock(
        { title: r.label },
        { maxWidth: 70, wordCap: 90, measureText, style },
      ),
    })),
    keyWidth = Math.max(...rows.map((r) => r.key.width)),
    copyX = 18 + keyWidth + 16,
    side = Math.max(
      160,
      ...headers.map((header) => header.width),
      ...rows.flatMap((r) => [r.left.width, r.right.width]).map((w) => w + copyX + 18),
    ),
    band = Math.max(
      56,
      ...rows
        .flatMap((r) => [r.left.height, r.right.height, r.key.height])
        .map((h) => h + 24),
    ),
    pitch = band + 24,
    top = 24 + Math.max(...headers.map((h) => h.height)) + 28,
    width = 48 + 2 * side + MAP.gap,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: 400,
      measureText,
      style: TYPE_SCALE.small,
    });
  return {
    headers,
    rows,
    copyX,
    side,
    band,
    pitch,
    top,
    note,
    width,
    height: top + pitch * rows.length + note.height + 32,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(l.rows.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    x1 = 24,
    x2 = 24 + l.side + MAP.gap;
  return (
    <g>
      <TitleBlock titleBlock={l.headers[0]} x={x1} y={24} />
      <TitleBlock titleBlock={l.headers[1]} x={x2} y={24} />
      {l.rows.map((r, i) => {
        const y1 = l.top + i * l.pitch,
          y2 = l.top + r.column * l.pitch,
          d = ribbonPath([
            { x: x1, y: y1, width: l.side, height: l.band },
            { x: x2, y: y2, width: l.side, height: l.band },
          ]);
        return (
          <g key={r.label}>
            <path
              d={d}
              fill={accentTint(colors[i], t)}
              stroke={t.colors.surface}
              strokeWidth={5}
            />
            <TitleBlock
              titleBlock={r.key}
              x={x1 + 18}
              y={y1 + (l.band - r.key.height) / 2}
            />
            <TitleBlock
              titleBlock={r.left}
              x={x1 + l.copyX}
              y={y1 + (l.band - r.left.height) / 2}
            />
            <TitleBlock
              titleBlock={r.key}
              x={x2 + 18}
              y={y2 + (l.band - r.key.height) / 2}
            />
            <TitleBlock
              titleBlock={r.right}
              x={x2 + l.copyX}
              y={y2 + (l.band - r.right.height) / 2}
            />
          </g>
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
