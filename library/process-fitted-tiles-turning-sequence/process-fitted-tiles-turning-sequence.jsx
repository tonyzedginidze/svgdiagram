import React from "react";
import {
  TitleBlock,
  TextLines,
  Connector,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  roundedPolygonPath,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
} from "svgdiagram-ai/kit";
const TILE = Object.freeze({
  margin: 18,
  inset: 26,
  joint: 18,
  gap: 4,
  turn: 46,
});
export function layoutDiagram(p, measureText) {
  const count = Math.ceil(p.steps.length / 2),
    steps = p.steps.map((s, i) => ({
      ...s,
      index: i,
      row: i < count ? 0 : 1,
      column: i < count ? i : count * 2 - 1 - i,
      text: wrapTitleBlock(s, {
        maxWidth: 142,
        wordCap: 240,
        measureText,
        style: {
          title: TYPE_SCALE.title,
          description: TYPE_SCALE.small,
          gap: 8,
        },
      }),
      number: wrapLines(String(i + 1), {
        maxWidth: 30,
        wordCap: 30,
        style: TYPE_SCALE.smallStrong,
        measureText,
      }),
    }));
  const width = Math.max(
      194,
      ...steps.map((s) => s.text.width + TILE.inset * 2),
    ),
    height = Math.max(...steps.map((s) => s.text.height)) + 70;
  for (const s of steps) {
    s.x = TILE.margin + s.column * (width - TILE.joint + TILE.gap);
    s.y = TILE.margin + s.row * (height + TILE.turn);
  }
  return {
    steps,
    count,
    tileWidth: width,
    tileHeight: height,
    width:
      TILE.margin * 2 +
      count * (width - TILE.joint + TILE.gap) +
      TILE.joint +
      TILE.turn,
    height: TILE.margin * 2 + height * 2 + TILE.turn,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.steps.length, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    topLast = l.steps[l.count - 1],
    bottomFirst = l.steps[l.count],
    right = topLast.x + l.tileWidth + TILE.turn / 2;
  return (
    <g>
      <Connector
        route="orthogonal"
        points={[
          [topLast.x + l.tileWidth, topLast.y + l.tileHeight / 2],
          [right, topLast.y + l.tileHeight / 2],
          [right, bottomFirst.y + l.tileHeight / 2],
          [bottomFirst.x + l.tileWidth, bottomFirst.y + l.tileHeight / 2],
        ]}
        color={theme.colors.accent}
        head={{ length: 8, halfWidth: 4 }}
      />
      {l.steps.map((s, i) => {
        const fill = accentTint(colors[i], theme),
          x = s.x,
          y = s.y,
          w = l.tileWidth,
          h = l.tileHeight,
          j = TILE.joint,
          points = [
            [x, y],
            [x + w - j, y],
            [x + w - j, y + h * 0.3],
            [x + w, y + h * 0.4],
            [x + w, y + h * 0.6],
            [x + w - j, y + h * 0.7],
            [x + w - j, y + h],
            [x, y + h],
            [x, y + h * 0.7],
            [x + j, y + h * 0.6],
            [x + j, y + h * 0.4],
            [x, y + h * 0.3],
          ];
        return (
          <g key={i}>
            <path
              d={roundedPolygonPath(points, 5)}
              fill={fill}
            />
            <TextLines
              textLines={s.number}
              x={x + w / 2}
              y={y + 16}
              anchor="middle"
              textColor={readableInk(colors[i], textOn(fill), fill)}
            />
            <TitleBlock
              titleBlock={s.text}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={x + w / 2}
              y={y + 42}
              anchor="middle"
            />
          </g>
        );
      })}
    </g>
  );
}
