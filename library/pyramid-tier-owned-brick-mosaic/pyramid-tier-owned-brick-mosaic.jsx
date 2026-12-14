import React from "react";
import {
  TitleBlock,
  TextLines,
  Surface,
  Connector,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  mixHex,
  textOn,
  readableInk,
} from "svgdiagram-ai/kit";
const MOSAIC = Object.freeze({ margin: 18, gap: 5, padding: 16 });
export function layoutDiagram(p, measureText) {
  const levels = p.levels.map((l) => ({
    ...l,
    text: wrapLines(l.name, {
      maxWidth: 118,
      wordCap: 220,
      style: TYPE_SCALE.smallStrong,
      measureText,
    }),
    entries: p.entries
      .filter((e) => e.group === l.id)
      .map((e) => ({
        ...e,
        text: wrapTitleBlock(
          { title: e.label, description: e.description },
          {
            maxWidth: 132,
            wordCap: 220,
            measureText,
            style: {
              title: TYPE_SCALE.smallStrong,
              description: TYPE_SCALE.small,
              gap: 6,
            },
          },
        ),
      })),
  }));
  const tileWidth = Math.max(
      154,
      ...levels.flatMap((l) =>
        l.entries.map((e) => e.text.width + MOSAIC.padding * 2),
      ),
    ),
    tileHeight =
      Math.max(...levels.flatMap((l) => [l.text.height, ...l.entries.map((e) => e.text.height)])) +
      MOSAIC.padding * 2,
    headingWidth = Math.max(118, ...levels.map((l) => l.text.width)) + 24,
    pyramidWidth = levels.length * tileWidth + (levels.length - 1) * MOSAIC.gap;
  return {
    levels,
    tileWidth,
    tileHeight,
    headingWidth,
    pyramidWidth,
    width: MOSAIC.margin * 2 + headingWidth + pyramidWidth,
    height:
      MOSAIC.margin * 2 +
      levels.length * tileHeight +
      (levels.length - 1) * MOSAIC.gap,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.levels.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.levels.map((level, i) => {
        const y = MOSAIC.margin + i * (l.tileHeight + MOSAIC.gap),
          groupWidth =
            level.entries.length * l.tileWidth +
            (level.entries.length - 1) * MOSAIC.gap,
          x =
            MOSAIC.margin + l.headingWidth + (l.pyramidWidth - groupWidth) / 2;
        return (
          <g key={level.id}>
            <TextLines
              textLines={level.text}
              x={MOSAIC.margin}
              y={y + (l.tileHeight - level.text.height) / 2}
            />
            <Connector
              x1={MOSAIC.margin + l.headingWidth - 18}
              y1={y + l.tileHeight / 2}
              x2={x - 8}
              y2={y + l.tileHeight / 2}
              color={theme.colors.edge}
            />
            {level.entries.map((entry, j) => {
              const fill = mixHex(colors[i], theme.colors.surface, 0.82 + j * 0.015),
                ink = textOn(fill);
              return (
                <g key={j}>
                  <Surface
                    x={x + j * (l.tileWidth + MOSAIC.gap)}
                    y={y}
                    width={l.tileWidth}
                    height={l.tileHeight}
                    fill={fill}
                    border={false}
                  />
                  <TitleBlock
                    titleBlock={entry.text}
                    x={x + j * (l.tileWidth + MOSAIC.gap) + l.tileWidth / 2}
                    y={y + MOSAIC.padding}
                    anchor="middle"
                    mutedColor={readableInk(theme.colors.muted, ink, fill)}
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
