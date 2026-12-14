import React from "react";
import {
  Surface,
  Pill,
  Bracket,
  measureBracket,
  measurePill,
  wrapLines,
  wrapTitleBlock,
  TitleBlock,
  styleText,
  styleGeometry,
  sectorPath,
  pointOnCircle,
  accentTint,
  readableInk,
  textOn,
  useTheme,
} from "svgdiagram-ai/kit";
// Two opposed brackets identify the two groups across their owned quarter-ring fields.
export function layoutDiagram(p, measureText, options) {
  const geometry = styleGeometry(options),
    styles = styleText(options);
  const entries = [0, 1].flatMap((group) =>
    p.entries
      .filter((entry) => entry.group === p.groups[group].name)
      .map((entry) => ({
        ...entry,
        block: wrapTitleBlock(
          { title: entry.label, description: entry.description },
          { maxWidth: 122, wordCap: 42 * styles.title.size, measureText, style: styles },
        ),
      })),
  );
  const center = measurePill(p.center, { measureText }),
    inner = Math.max(58, center.width / 2 + 16),
    labelRadius = Math.max(...entries.map((entry) => Math.hypot(entry.block.width, entry.block.height) / 2 + geometry.padding / 2)),
    radius = Math.max(
      inner + labelRadius * 2,
      labelRadius * 2 / Math.sin(43 * Math.PI / 180) - inner,
      inner +
      Math.max(
        144,
        ...entries.map(
          (entry) => Math.hypot(entry.block.width, entry.block.height) * 0.9,
        ),
      ) +
      geometry.gap -
      18,
    );
  const brackets = p.groups.map((group, index) =>
    measureBracket(
      {
        label: wrapLines(group.name, {
          style: styles.description,
          maxWidth: 110,
          wordCap: 20 * styles.description.size,
          measureText,
        }),
      },
      { length: radius * 1.7, shape: "square", side: index ? "right" : "left" },
    ),
  );
  const margin = Math.max(...brackets.map((bracket) => bracket.reach)) + 28;
  return {
    entries,
    center,
    brackets,
    inner,
    geometry,
    radius,
    cx: radius + margin,
    cy: radius + 24,
    width: radius * 2 + margin * 2,
    height: radius * 2 + 48,
  };
}
export function DiagramBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    fill = accentTint(accent, theme);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.entries.map((entry, index) => {
        const angle = index < 2 ? 225 + index * 90 : 45 + (index - 2) * 90,
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: (l.inner + l.radius) / 2,
            angle,
          });
        return (
          <g key={index}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner: l.inner,
                outer: l.radius,
                start: angle - 43,
                end: angle + 43,
              })}
              fill={fill}
            />
            <TitleBlock
              titleBlock={entry.block}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={x}
              y={y - entry.block.height / 2}
              anchor="middle"
            />
          </g>
        );
      })}
      <Pill
        pill={l.center}
        x={l.cx - l.center.width / 2}
        y={l.cy - l.center.height / 2}
        color={accent}
      />
      <Bracket
        bracket={l.brackets[0]}
        x={l.cx - l.radius - 12}
        y={l.cy - l.radius * 0.85}
      />
      <Bracket
        bracket={l.brackets[1]}
        x={l.cx + l.radius + 12}
        y={l.cy - l.radius * 0.85}
      />
    </g>
  );
}
