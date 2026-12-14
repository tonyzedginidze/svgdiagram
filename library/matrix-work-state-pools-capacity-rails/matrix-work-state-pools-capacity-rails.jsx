import React from "react";
import {
  TitleBlock,
  TextLines,
  Surface,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
  accentShade,
  STATUS_TONES,
  Connector,
} from "svgdiagram-ai/kit";
const POOL = Object.freeze({ margin: 18, gap: 12, padding: 14, cardGap: 8 });
export function layoutDiagram(p, measureText) {
  const groups = p.groups.map((g) => {
      const cards = p.cards
        .filter((c) => c.group === g.id)
        .map((c) => ({
          ...c,
          text: wrapTitleBlock(c, {
            maxWidth: 166,
            wordCap: 240,
            measureText,
            style: {
              title: TYPE_SCALE.smallStrong,
              description: TYPE_SCALE.small,
              gap: 6,
            },
          }),
        }));
      return {
        ...g,
        cards,
        text: wrapLines(g.name, {
          maxWidth: 190,
          wordCap: 240,
          style: TYPE_SCALE.title,
          measureText,
        }),
        capacityText: wrapLines(
          `${cards.length} / ${g.capacity} ${p.capacityLabel}`,
          { maxWidth: 190, wordCap: 260, style: TYPE_SCALE.small, measureText },
        ),
      };
    }),
    column = Math.max(
      212,
      ...groups.map((g) => g.text.width + 28),
      ...groups.map((g) => g.capacityText.width + 28),
      ...groups.flatMap((g) => g.cards.map((c) => c.text.width + 56)),
    ),
    headerHeight = Math.max(...groups.map((g) => g.text.height)) + 16,
    railTop = POOL.margin + headerHeight + 8,
    capacityHeight = Math.max(...groups.map((g) => g.capacityText.height)),
    cardsTop = railTop + 18 + capacityHeight + 18;
  for (const g of groups) {
    let y = cardsTop;
    for (const c of g.cards) {
      c.y = y;
      c.height = c.text.height + 24;
      y += c.height + POOL.cardGap;
    }
    g.bottom = y;
  }
  const height =
    Math.max(cardsTop + 70, ...groups.map((g) => g.bottom)) + POOL.margin;
  return {
    groups,
    column,
    headerHeight,
    railTop,
    cardsTop,
    width:
      POOL.margin * 2 + groups.length * column + (groups.length - 1) * POOL.gap,
    height,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.groups.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.groups.map((g, i) => {
        const x = POOL.margin + i * (l.column + POOL.gap),
          slots = Math.max(g.capacity, g.cards.length),
          step = Math.min(16, (l.column - 28) / slots),
          y = l.railTop;
        return (
          <g key={g.id}>
            <Surface
              x={x}
              y={POOL.margin}
              width={l.column}
              height={l.height - POOL.margin * 2}
              fill={theme.colors.soft}
              border={false}
            />
            <Surface
              x={x}
              y={POOL.margin}
              width={l.column}
              height={l.headerHeight}
              fill={accentTint(colors[i], theme)}
              border={false}
            />
            <TextLines textLines={g.text} x={x + 14} y={POOL.margin + 8} />
            {Array.from({ length: slots }, (_, j) => (
              <rect
                key={j}
                x={x + 14 + j * step}
                y={y}
                width={step - 3}
                height={7}
                rx={2}
                fill={
                  j < g.cards.length
                    ? j >= g.capacity
                      ? STATUS_TONES.warning
                      : colors[i]
                    : theme.colors.edge
                }
              />
            ))}
            <Connector
              x1={x + 14 + g.capacity * step - 1}
              y1={y - 3}
              x2={x + 14 + g.capacity * step - 1}
              y2={y + 10}
              color={theme.colors.strong}
            />
            <TextLines
              textLines={g.capacityText}
              x={x + 14}
              y={y + 17}
              textColor={
                g.cards.length > g.capacity
                  ? accentShade(STATUS_TONES.warning, theme)
                  : theme.colors.muted
              }
            />
            {g.cards.map((c, j) => (
              <g key={j}>
                <Surface
                  x={x + 12}
                  y={c.y}
                  width={l.column - 24}
                  height={c.height}
                  fill={theme.colors.surface}
                />
                <TitleBlock titleBlock={c.text} x={x + 24} y={c.y + 12} />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
