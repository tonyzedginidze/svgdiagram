import React from "react";
import {
  Connector,
  StyleShape,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const V = Object.freeze({
  padding: 24,
  sideWidth: 180,
  centerWidth: 160,
  inset: 30,
  gap: 16,
});
export function layout(p, measureText, options) {
  const style = styleText(options),
    head = [p.beforeLabel, p.afterLabel].map((title) =>
      wrapTitleBlock(
        { title },
        { maxWidth: 180, wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
      ),
    );
  const rows = p.rows.map((r) => ({
    ...r,
    left: wrapTitleBlock(
      { title: r.before },
      { maxWidth: 150, wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
    ),
    right: wrapTitleBlock(
      { title: r.after },
      { maxWidth: 150, wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
    ),
    link: wrapLines(r.label, {
      maxWidth: 150,
      wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
      measureText,
      style: TYPE_SCALE.small,
    }),
  }));
  const side = Math.max(
      180,
      ...head.map((b) => b.width + 24),
      ...rows.flatMap((r) => [r.left.width, r.right.width]).map((w) => w + 48),
    ),
    center = Math.max(160, ...rows.map((r) => r.link.width + 48)),
    pitch = Math.max(
      80,
      ...rows
        .flatMap((r) => [r.left.height, r.right.height, r.link.height])
        .map((h) => h + 36),
    );
  const subject = wrapTitleBlock(p.subject, {
      maxWidth: 240,
      wordCap: 360 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
      measureText,
      style,
    }),
    top = Math.max(...head.map((b) => b.height)) + 48,
    width = 48 + 2 * side + center + 2 * V.inset * (rows.length - 1);
  return {
    head,
    rows,
    side,
    center,
    pitch,
    subject,
    top,
    width,
    height: top + pitch * rows.length + subject.height + 64,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    c = options.accent || t.colors.accent,
    treatment = {
      ...styleGeometry(options),
      options: {
        ...options,
        shadow: "none",
        borderWeight: "none",
        cardFill: "tinted",
      },
    },
    n = l.rows.length;
  return (
    <g>
      <TitleBlock
        titleBlock={l.head[0]}
        x={24 + l.side / 2}
        y={24}
        anchor="middle"
      />
      <TitleBlock
        titleBlock={l.head[1]}
        x={l.width - 24 - l.side / 2}
        y={24}
        anchor="middle"
      />
      {l.rows.map((r, i) => {
        const left = 24 + i * V.inset,
          right = l.width - 24 - i * V.inset,
          y = l.top + i * l.pitch,
          h = l.pitch - 10;
        return (
          <g key={i}>
            <StyleShape
              points={[
                [left, y],
                [left + l.side, y],
                [left + l.side + V.inset, y + h],
                [left + V.inset, y + h],
              ]}
              color={c}
              treatment={treatment}
            />
            <StyleShape
              points={[
                [right - l.side, y],
                [right, y],
                [right - V.inset, y + h],
                [right - l.side - V.inset, y + h],
              ]}
              color={c}
              treatment={treatment}
            />
            <TitleBlock
              titleBlock={r.left}
              x={left + l.side / 2 + V.inset / 2}
              y={y + (h - r.left.height) / 2}
              anchor="middle"
            />
            <TitleBlock
              titleBlock={r.right}
              x={right - l.side / 2 - V.inset / 2}
              y={y + (h - r.right.height) / 2}
              anchor="middle"
            />
            <Connector
              x1={left + l.side + V.inset + 10}
              y1={y + h / 2}
              x2={right - l.side - V.inset - 10}
              y2={y + h / 2}
              dash="dashed"
              label={r.link}
            />
          </g>
        );
      })}
      <StyleShape
        points={[
          [24 + n * V.inset, l.top + n * l.pitch - 6],
          [l.width - 24 - n * V.inset, l.top + n * l.pitch - 6],
          [l.width - 24 - (n - 1) * V.inset, l.height - 24],
          [24 + (n - 1) * V.inset, l.height - 24],
        ]}
        color={c}
        treatment={treatment}
      >
      <TitleBlock
        titleBlock={l.subject}
        x={l.width / 2}
        y={l.top + n * l.pitch + 16}
        anchor="middle"
      />
      </StyleShape>
    </g>
  );
}
