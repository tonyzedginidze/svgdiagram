import React from "react";
import {
  Connector,
  StyleShape,
  StyleCard,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const CASCADE = Object.freeze({ padding: 24, copy: 170, middle: 160, gap: 32 });
export function layout(p, measureText, options) {
  const style = styleText(options),
    headers = [p.beforeLabel, p.afterLabel].map((title) =>
      wrapTitleBlock(
        { title },
        { maxWidth: 190, wordCap: 24 * style.title.size, measureText, style },
      ),
    ),
    rows = p.rows.map((r) => ({
      ...r,
      left: wrapTitleBlock(
        { title: r.before },
        { maxWidth: 170, wordCap: 40 * style.title.size, measureText, style },
      ),
      right: wrapTitleBlock(
        { title: r.after },
        { maxWidth: 170, wordCap: 40 * style.title.size, measureText, style },
      ),
      level: wrapTitleBlock(
        { title: r.title },
        { maxWidth: 120, wordCap: 24 * style.title.size, measureText, style },
      ),
    })),
    side = Math.max(
      220,
      ...headers.map((header) => header.width + 48),
      ...rows.flatMap((r) => [r.left, r.right]).map((b) => b.width + 48),
    ),
    middle = Math.max(160, ...rows.map((r) => r.level.width + 32)),
    pitch = Math.max(
      100,
      ...rows
        .flatMap((r) => [r.left, r.right, r.level])
        .map((b) => b.height + 36),
    ),
    top = 24 + Math.max(...headers.map((h) => h.height)) + 24;
  const width = 112 + 2 * side + middle,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: Math.max(width - 48, 80 * TYPE_SCALE.small.size),
      measureText,
      style: TYPE_SCALE.small,
    });
  return {
    headers,
    rows,
    side,
    middle,
    pitch,
    top,
    note,
    width,
    height: top + rows.length * pitch + note.height + 48,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    left = 56,
    right = l.width - 56,
    innerL = left + l.side,
    innerR = innerL + l.middle,
    b = l.top + l.pitch * l.rows.length,
    treatment = {
      ...styleGeometry(options),
      options: {
        ...options,
        cardFill: "tinted",
        shadow: "none",
        borderWeight: "none",
      },
    };
  return (
    <g>
      <TitleBlock
        titleBlock={l.headers[0]}
        x={left + l.side / 2}
        y={24}
        anchor="middle"
      />
      <TitleBlock
        titleBlock={l.headers[1]}
        x={right - l.side / 2}
        y={24}
        anchor="middle"
      />
      <StyleShape
        points={[
          [left, l.top],
          [innerL - 16, l.top],
          [innerL - 32, b],
          [left, b],
        ]}
        color={colors[0]}
        treatment={treatment}
      />
      <StyleShape
        points={[
          [innerR + 16, l.top],
          [right, l.top],
          [right, b],
          [innerR + 32, b],
        ]}
        color={colors[1]}
        treatment={treatment}
      />
      <Connector
        x1={32}
        y1={l.top + 12}
        x2={32}
        y2={b - 12}
        lineWidth={3}
        head
        color={colors[0]}
      />
      <Connector
        x1={l.width - 32}
        y1={b - 12}
        x2={l.width - 32}
        y2={l.top + 12}
        lineWidth={3}
        head
        color={colors[1]}
      />
      {l.rows.map((r, i) => {
        const y = l.top + i * l.pitch,
          cy = y + l.pitch / 2;
        return (
          <g key={i}>
            <TitleBlock
              titleBlock={r.left}
              x={left + l.side / 2 - 8}
              y={cy - r.left.height / 2}
              anchor="middle"
            />
            <TitleBlock
              titleBlock={r.right}
              x={right - l.side / 2 + 8}
              y={cy - r.right.height / 2}
              anchor="middle"
            />
            <StyleCard
              x={innerL}
              y={y + 10}
              width={l.middle}
              height={l.pitch - 20}
              treatment={styleGeometry(options)}
            >
              <TitleBlock
                titleBlock={r.level}
                x={innerL + l.middle / 2}
                y={cy - r.level.height / 2}
                anchor="middle"
              />
            </StyleCard>
            <Connector x1={32} y1={cy} x2={left - 6} y2={cy} />
            <Connector x1={right + 6} y1={cy} x2={l.width - 32} y2={cy} />
            {i ? (
              <g>
                <Connector x1={left + 12} y1={y} x2={innerL - 48} y2={y} />
                <Connector x1={innerR + 48} y1={y} x2={right - 12} y2={y} />
              </g>
            ) : null}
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
