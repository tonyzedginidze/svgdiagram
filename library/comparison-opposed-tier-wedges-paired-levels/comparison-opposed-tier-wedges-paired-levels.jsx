import React from "react";
import {
  TextLines,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
  roundedPolygonPath,
  Connector,
  Surface,
} from "svgdiagram-ai/kit";
const TIER = Object.freeze({ margin: 18, gap: 7, depth: 32 });
export function layoutDiagram(p, measureText) {
  const wrap = (text, maxWidth, style = TYPE_SCALE.small) =>
      wrapLines(text, { maxWidth, wordCap: 240, style, measureText }),
    levels = p.levels.map((s) => ({
      ...s,
      label: wrap(s.label, 108, TYPE_SCALE.smallStrong),
      before: wrap(s.before, 148),
      after: wrap(s.after, 148),
    }));
  const minWidth = Math.max(
      188,
      ...levels
        .flatMap((s) => [s.before.width, s.after.width])
        .map((w) => w + 40),
    ),
    maxWidth = minWidth + TIER.depth * levels.length,
    middle = Math.max(132, ...levels.map((s) => s.label.width + 24)),
    left = wrap(p.beforeLabel, maxWidth, TYPE_SCALE.title),
    right = wrap(p.afterLabel, maxWidth, TYPE_SCALE.title),
    headingHeight = Math.max(left.height, right.height),
    row = Math.max(
      72,
      ...levels
        .flatMap((s) => [s.label.height, s.before.height, s.after.height])
        .map((h) => h + 28),
    ),
    width = TIER.margin * 2 + maxWidth * 2 + middle;
  const note = wrapLines(p.footnote, {
    maxWidth: width - 36,
    wordCap: width - 36,
    measureText,
    style: TYPE_SCALE.small,
  });
  return {
    levels,
    minWidth,
    maxWidth,
    middle,
    left,
    right,
    headingHeight,
    row,
    top: TIER.margin + headingHeight + 24,
    note,
    width,
    height:
      TIER.margin * 2 +
      headingHeight +
      24 +
      levels.length * (row + TIER.gap) +
      18 +
      note.height,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    leftCenter = TIER.margin + l.maxWidth / 2,
    rightCenter = TIER.margin + l.maxWidth + l.middle + l.maxWidth / 2,
    center = TIER.margin + l.maxWidth + l.middle / 2;
  return (
    <g>
      <TextLines
        textLines={l.left}
        x={leftCenter}
        y={TIER.margin}
        anchor="middle"
      />
      <TextLines
        textLines={l.right}
        x={rightCenter}
        y={TIER.margin}
        anchor="middle"
      />
      <Connector
        x1={center}
        y1={l.top}
        x2={center}
        y2={l.top + l.levels.length * (l.row + TIER.gap) - TIER.gap}
        color={theme.colors.edge}
      />
      {l.levels.map((s, i) => {
        const y = l.top + i * (l.row + TIER.gap),
          leftTop = l.maxWidth - i * TIER.depth,
          leftBottom = leftTop - TIER.depth,
          rightTop = l.minWidth + i * TIER.depth,
          rightBottom = rightTop + TIER.depth;
        return (
          <g key={i}>
            <path
              d={roundedPolygonPath(
                [
                  [leftCenter - leftTop / 2, y],
                  [leftCenter + leftTop / 2, y],
                  [leftCenter + leftBottom / 2, y + l.row],
                  [leftCenter - leftBottom / 2, y + l.row],
                ],
                4,
              )}
              fill={accentTint(colors[0], theme)}
            />
            <path
              d={roundedPolygonPath(
                [
                  [rightCenter - rightTop / 2, y],
                  [rightCenter + rightTop / 2, y],
                  [rightCenter + rightBottom / 2, y + l.row],
                  [rightCenter - rightBottom / 2, y + l.row],
                ],
                4,
              )}
              fill={accentTint(colors[1], theme)}
            />
            <TextLines
              textLines={s.before}
              x={leftCenter}
              y={y + (l.row - s.before.height) / 2}
              anchor="middle"
            />
            <TextLines
              textLines={s.after}
              x={rightCenter}
              y={y + (l.row - s.after.height) / 2}
              anchor="middle"
            />
            <Surface
              x={center - l.middle / 2}
              y={y + (l.row - s.label.height) / 2 - 8}
              width={l.middle}
              height={s.label.height + 16}
              border={false}
            />
            <TextLines
              textLines={s.label}
              x={center}
              y={y + (l.row - s.label.height) / 2}
              anchor="middle"
            />
          </g>
        );
      })}
      <TextLines
        textLines={l.note}
        x={l.width / 2}
        y={l.height - TIER.margin - l.note.height}
        anchor="middle"
        textColor={theme.colors.muted}
      />
    </g>
  );
}
