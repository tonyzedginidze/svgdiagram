import React from "react";
import {
  TextLines,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
  roundedPolygonPath,
  Surface,
  Connector,
} from "svgdiagram-ai/kit";
const FLAG = Object.freeze({ margin: 18, gap: 12, inset: 22, tip: 18 });
export function layoutDiagram(p, measureText) {
  const wrap = (text, maxWidth, style = TYPE_SCALE.body) =>
    wrapLines(text, { maxWidth, wordCap: 260, style, measureText });
  const rows = p.changes.map((r) => ({
      ...r,
      aspect: wrap(r.aspect, 104, TYPE_SCALE.smallStrong),
      before: wrap(r.before, 196),
      after: wrap(r.after, 196),
    })),
    left = wrap(p.beforeLabel, 240, TYPE_SCALE.title),
    right = wrap(p.afterLabel, 240, TYPE_SCALE.title),
    middle = Math.max(126, ...rows.map((r) => r.aspect.width + 24)),
    wing = Math.max(
      240,
      ...rows
        .flatMap((r) => [r.before.width, r.after.width])
        .map((w) => w + FLAG.inset * 2),
    ),
    headingHeight = Math.max(left.height, right.height);
  let y = FLAG.margin + headingHeight + 24;
  for (const row of rows) {
    row.y = y;
    row.height =
      Math.max(row.aspect.height, row.before.height, row.after.height) + 28;
    y += row.height + FLAG.gap;
  }
  return {
    rows,
    left,
    right,
    middle,
    wing,
    headingHeight,
    width: FLAG.margin * 2 + wing * 2 + middle + FLAG.gap * 2,
    height: y - FLAG.gap + FLAG.margin,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    leftX = FLAG.margin,
    middleX = leftX + l.wing + FLAG.gap,
    rightX = middleX + l.middle + FLAG.gap;
  return (
    <g>
      <TextLines
        textLines={l.left}
        x={leftX + l.wing / 2}
        y={FLAG.margin}
        anchor="middle"
      />
      <TextLines
        textLines={l.right}
        x={rightX + l.wing / 2}
        y={FLAG.margin}
        anchor="middle"
      />
      <Connector
        x1={middleX + l.middle / 2}
        y1={FLAG.margin + l.headingHeight + 12}
        x2={middleX + l.middle / 2}
        y2={l.height - FLAG.margin}
        color={theme.colors.edge}
      />
      {l.rows.map((r, i) => {
        const y = r.y,
          h = r.height;
        return (
          <g key={i}>
            <path
              d={roundedPolygonPath(
                [
                  [leftX, y],
                  [leftX + l.wing - FLAG.tip, y],
                  [leftX + l.wing, y + h / 2],
                  [leftX + l.wing - FLAG.tip, y + h],
                  [leftX, y + h],
                  [leftX + FLAG.tip, y + h / 2],
                ],
                4,
              )}
              fill={accentTint(colors[0], theme)}
            />
            <path
              d={roundedPolygonPath(
                [
                  [rightX + FLAG.tip, y],
                  [rightX + l.wing, y],
                  [rightX + l.wing - FLAG.tip, y + h / 2],
                  [rightX + l.wing, y + h],
                  [rightX + FLAG.tip, y + h],
                  [rightX, y + h / 2],
                ],
                4,
              )}
              fill={accentTint(colors[1], theme)}
            />
            <Surface
              x={middleX}
              y={y + (h - r.aspect.height) / 2 - 8}
              width={l.middle}
              height={r.aspect.height + 16}
              border={false}
              fill={theme.colors.surface}
            />
            <TextLines
              textLines={r.aspect}
              x={middleX + l.middle / 2}
              y={y + (h - r.aspect.height) / 2}
              anchor="middle"
            />
            <TextLines
              textLines={r.before}
              x={leftX + l.wing / 2}
              y={y + (h - r.before.height) / 2}
              anchor="middle"
            />
            <TextLines
              textLines={r.after}
              x={rightX + l.wing / 2}
              y={y + (h - r.after.height) / 2}
              anchor="middle"
            />
          </g>
        );
      })}
    </g>
  );
}
