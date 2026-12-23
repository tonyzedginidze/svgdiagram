import React from "react";
import { Pill, TextLines, accentTint, evenAngles, evenCeil, itemColors, measurePill, pointOnCircle, roundCoordinate, sectorPath, styleGeometry, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

const WHEEL = Object.freeze({ labelWidth: 112, wordCap: 380, minInner: 44, gapAngle: 3 });

export function layoutWheel(segments, center, measureText, options, label) {
  const treatment = styleGeometry(options), style = styleText(options);
  const blocks = segments.map(segment => wrapLines(segment.label, { style: style.title, maxWidth: WHEEL.labelWidth * treatment.textScale, wordCap: WHEEL.wordCap * treatment.textScale, measureText }));
  const centerPill = measurePill(center, { measureText });
  const note = measurePill(label("Schematic areas"), { measureText });
  const inner = evenCeil(Math.max(WHEEL.minInner, Math.hypot(centerPill.width, centerPill.height) / 2 + treatment.gap));
  const halfBox = Math.max(...blocks.map(block => Math.hypot(block.width, block.height) / 2));
  const span = 360 / segments.length;
  const halfAngle = (span - WHEEL.gapAngle) * Math.PI / 360;
  const middle = evenCeil(Math.max(inner + halfBox + treatment.padding, (halfBox + treatment.padding) / Math.sin(halfAngle)));
  const outer = evenCeil(middle + halfBox + treatment.padding);
  const diameter = outer * 2;
  const labels = evenAngles(segments.length).map((angle, index) => {
    const [x, y] = pointOnCircle({ cx: outer, cy: outer, radius: middle, angle });
    return { x, y, block: blocks[index], path: sectorPath({ cx: outer, cy: outer, inner, outer, start: angle - (span - WHEEL.gapAngle) / 2, end: angle + (span - WHEEL.gapAngle) / 2 }) };
  });
  return { width: Math.max(diameter, note.width), height: diameter + treatment.gap + note.height, cx: outer, cy: outer, inner, outer, middle, labels, centerPill, note, noteTop: diameter + treatment.gap, treatment };
}

export function WheelBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.labels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.labels.map(({ path, block, x, y }, index) => {
      const fill = accentTint(colors[index], theme);
      return <g key={index}>
        <path d={path} fill={fill} />
        <TextLines textLines={block} x={layout.treatment.centered ? x : roundCoordinate(x - block.width / 2)} y={roundCoordinate(y - block.height / 2)} anchor={layout.treatment.centered ? "middle" : "start"} textColor={textOn(fill)} />
      </g>;
    })}
    <Pill pill={layout.centerPill} x={layout.cx - layout.centerPill.width / 2} y={layout.cy - layout.centerPill.height / 2} color={theme.colors.muted} variant="tint" />
    <Pill pill={layout.note} x={0} y={layout.noteTop} color={theme.colors.muted} variant="tint" />
  </g>;
}
