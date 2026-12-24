import React from "react";
import {
  englishLabels,
  TextLines,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  amountFormatter,
  Connector,
} from "svgdiagram-ai/kit";
const BAR = Object.freeze({
  margin: 18,
  wing: 236,
  gap: 14,
  height: 22,
  rowGap: 18,
});
export function layoutDiagram(p, measureText, localize = englishLabels) {
  const format = amountFormatter(p.changes.flatMap((r) => [r.before, r.after]), undefined, localize.language);
  const rows = p.changes.map((r) => ({
    ...r,
    text: wrapLines(r.aspect, {
      maxWidth: 116,
      wordCap: 220,
      style: TYPE_SCALE.smallStrong,
      measureText,
    }),
    left: wrapLines(format(r.before), {
      maxWidth: 110,
      wordCap: 220,
      style: TYPE_SCALE.small,
      measureText,
    }),
    right: wrapLines(format(r.after), {
      maxWidth: 110,
      wordCap: 220,
      style: TYPE_SCALE.small,
      measureText,
    }),
  }));
  const middle = Math.max(132, ...rows.map((r) => r.text.width + 20)),
    valueWidth =
      Math.max(...rows.flatMap((r) => [r.left.width, r.right.width])) + 10,
    wing = Math.max(BAR.wing, valueWidth * 2),
    left = wrapLines(p.beforeLabel, {
      maxWidth: wing,
      wordCap: wing,
      style: TYPE_SCALE.title,
      measureText,
    }),
    right = wrapLines(p.afterLabel, {
      maxWidth: wing,
      wordCap: wing,
      style: TYPE_SCALE.title,
      measureText,
    }),
    unit = wrapLines(p.unit, {
      maxWidth: middle,
      wordCap: middle,
      style: TYPE_SCALE.small,
      measureText,
    }),
    headingHeight = Math.max(left.height, right.height, unit.height);
  const pitch =
      Math.max(BAR.height, ...rows.map((r) => r.text.height)) + BAR.rowGap,
    max = Math.max(...p.changes.flatMap((r) => [r.before, r.after])),
    scale = max ? (wing - valueWidth) / max : 0;
  return {
    rows,
    middle,
    wing,
    valueWidth,
    left,
    right,
    unit,
    max,
    scale,
    pitch,
    top: BAR.margin + headingHeight + 24,
    width: BAR.margin * 2 + wing * 2 + middle + BAR.gap * 2,
    height: BAR.margin * 2 + headingHeight + 24 + pitch * rows.length,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    leftZero = BAR.margin + l.wing,
    middleX = leftZero + BAR.gap,
    rightZero = middleX + l.middle + BAR.gap;
  return (
    <g>
      <TextLines
        textLines={l.left}
        x={BAR.margin + l.wing / 2}
        y={BAR.margin}
        anchor="middle"
      />
      <TextLines
        textLines={l.right}
        x={rightZero + l.wing / 2}
        y={BAR.margin}
        anchor="middle"
      />
      <TextLines
        textLines={l.unit}
        x={middleX + l.middle / 2}
        y={BAR.margin}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      <Connector
        x1={leftZero}
        y1={l.top - 8}
        x2={leftZero}
        y2={l.height - BAR.margin}
        color={theme.colors.edge}
      />
      <Connector
        x1={rightZero}
        y1={l.top - 8}
        x2={rightZero}
        y2={l.height - BAR.margin}
        color={theme.colors.edge}
      />
      {l.rows.map((r, i) => {
        const y = l.top + i * l.pitch,
          cy = y + l.pitch / 2,
          before = r.before * l.scale,
          after = r.after * l.scale;
        return (
          <g key={i}>
            {before > 0 ? (
              <rect
                x={leftZero - before}
                y={cy - BAR.height / 2}
                width={before}
                height={BAR.height}
                fill={colors[0]}
              />
            ) : null}
            {after > 0 ? (
              <rect
                x={rightZero}
                y={cy - BAR.height / 2}
                width={after}
                height={BAR.height}
                fill={colors[1]}
              />
            ) : null}
            <TextLines
              textLines={r.left}
              x={leftZero - before - 8}
              y={cy - r.left.height / 2}
              anchor="end"
            />
            <TextLines
              textLines={r.right}
              x={rightZero + after + 8}
              y={cy - r.right.height / 2}
            />
            <TextLines
              textLines={r.text}
              x={middleX + l.middle / 2}
              y={cy - r.text.height / 2}
              anchor="middle"
            />
          </g>
        );
      })}
    </g>
  );
}
