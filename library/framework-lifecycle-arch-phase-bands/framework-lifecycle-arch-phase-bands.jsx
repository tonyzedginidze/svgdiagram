import React from "react";
import {
  Marker,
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
  accentTint,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const LIFE = Object.freeze({ padding: 24, cell: 160, plot: 180, gap: 24 });
export function layout(p, measureText, options) {
  const style = styleText(options),
    stages = p.stages.map((s) => ({
      ...s,
      titleBlock: wrapTitleBlock(
        { title: s.title },
        { maxWidth: 140, wordCap: 24 * style.title.size, measureText, style },
      ),
      action: wrapTitleBlock(
        { title: s.label },
        { maxWidth: 140, wordCap: 36 * style.title.size, measureText, style },
      ),
    })),
    cell = Math.max(
      160,
      ...stages
        .flatMap((s) => [s.titleBlock.width, s.action.width])
        .map((w) => w + 24),
    ),
    top = 24 + Math.max(...stages.map((s) => s.titleBlock.height)) + 32,
    width = 48 + cell * stages.length,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: Math.max(width - 48, 80 * TYPE_SCALE.small.size),
      measureText,
      style: TYPE_SCALE.small,
    }),
    actionH = Math.max(...stages.map((s) => s.action.height));
  return {
    stages,
    cell,
    top,
    note,
    width,
    height: top + LIFE.plot + 32 + actionH + note.height + 48,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    c = options.accent || t.colors.accent,
    base = l.top + LIFE.plot,
    span = l.cell * l.stages.length,
    y = (t) => base - LIFE.plot * 0.9 * Math.sin(Math.PI * t) ** 2,
    points = Array.from({ length: 65 }, (_, i) => [
      24 + (i * span) / 64,
      y(i / 64),
    ]),
    d = points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" "),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    });
  return (
    <g>
      {l.stages.map((s, i) => {
        const x = 24 + i * l.cell;
        return (
          <g key={i}>
            <StyleCard
              x={x + 4}
              y={24}
              width={l.cell - 8}
              height={LIFE.plot + l.top - 24 + 12}
              color={colors[i]}
              treatment={{
                ...styleGeometry(options),
                options: {
                  ...options,
                  cardFill: "tinted",
                  borderWeight: "none",
                  shadow: "none",
                },
              }}
            >
              <TitleBlock
                titleBlock={s.titleBlock}
                x={x + l.cell / 2}
                y={36}
                anchor="middle"
              />
            </StyleCard>
            <TitleBlock
              titleBlock={s.action}
              x={x + l.cell / 2}
              y={base + 32}
              anchor="middle"
            />
          </g>
        );
      })}
      <path
        d={d + ` L${24 + span} ${base} L24 ${base} Z`}
        fill={accentTint(c, t)}
      />
      <path
        d={d}
        fill="none"
        stroke={c}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {l.stages.map((s, i) => (
        <Marker
          key={i}
          x={24 + (i + 0.5) * l.cell}
          y={y((i + 0.5) / l.stages.length)}
          size="sm"
          color={c}
        />
      ))}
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
