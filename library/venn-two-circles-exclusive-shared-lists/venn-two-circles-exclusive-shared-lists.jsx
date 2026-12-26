import React from "react";
import {
  BULLET, BULLET_GEOMETRY, Bullet, Pill, Surface, TextLines, TitleBlock, TYPE_SCALE,
  evenCeil, itemColors, measurePill, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Equal circles and a fixed center separation retain two exclusive regions and one shared lens.
const CIRCLE = Object.freeze({ minRadius: 116, borderWidth: 1.5, fillOpacity: 0.13 });
// Region stacks widen for actual whole words, then their rectangles determine the circle radius directly.
const REGION = Object.freeze({ width: 174, wordWidth: 260, inset: 16, pointGap: 8 });
const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;

function measureRegion({ title, eyebrow, elements }, measureText, options) {
  const style = styleText(options), scale = style.title.size / TYPE_SCALE.title.size;
  const titleCap = Math.max(REGION.wordWidth * scale, ...spaceSeparatedWords(title).map(word => Math.ceil(measureText(word, style.title))));
  const titleBlock = wrapTitleBlock({ title, eyebrow }, { style, maxWidth: REGION.width * scale, wordCap: titleCap, measureText });
  const points = elements.map(element => wrapLines(element, { style: TYPE_SCALE.body, maxWidth: REGION.width * scale - indent, wordCap: Math.max(REGION.wordWidth * scale, ...spaceSeparatedWords(element).map(word => Math.ceil(measureText(word, TYPE_SCALE.body)))), measureText }));
  const width = evenCeil(Math.max(titleBlock.width, ...points.map(point => point.width + indent)));
  const gap = styleGeometry(options).gap;
  let cursor = titleBlock.height + gap;
  const pointTops = points.map((point, index) => {
    if (index) cursor += REGION.pointGap;
    const top = cursor;
    cursor += point.height;
    return top;
  });
  return { titleBlock, points, pointTops, width, height: cursor };
}

function enclosingRadius({ width, height }, inset) {
  const b = width / 2 + 2 * inset;
  const c = width * width / 4 + height * height / 4 - inset * inset;
  return (b + Math.sqrt(b * b + 3 * c)) / 1.5;
}

export function layoutVennTwo({ sets, overlap }, measureText, options, label) {
  const treatment = styleGeometry(options);
  const regions = [
    measureRegion({ title: sets[0].name, eyebrow: label("Only"), elements: sets[0].elements }, measureText, options),
    measureRegion({ title: overlap.label ?? label("Both sets"), eyebrow: label("Shared"), elements: overlap.elements }, measureText, options),
    measureRegion({ title: sets[1].name, eyebrow: label("Only"), elements: sets[1].elements }, measureText, options),
  ];
  const inset = REGION.inset + treatment.spacing * 4;
  const radius = evenCeil(Math.max(CIRCLE.minRadius, ...regions.map(region => enclosingRadius(region, inset)), regions[0].width + 2 * inset, regions[2].width + 2 * inset));
  const padding = treatment.padding;
  const cy = padding + radius;
  const centers = [padding + radius, padding + 2 * radius];
  const note = measurePill(label("Schematic areas"), { measureText });
  const width = 3 * radius + 2 * padding;
  const noteY = padding + 2 * radius + treatment.gap;
  return {
    width, height: noteY + note.height + padding, radius, cy, centers, inset, treatment, note, noteY,
    regions: regions.map((region, index) => ({ ...region, centerX: padding + (index + 0.5) * radius, x: Math.round(padding + (index + 0.5) * radius - region.width / 2), y: Math.round(cy - region.height / 2), membership: index === 0 ? [0] : index === 1 ? [0, 1] : [1] })),
  };
}

function RegionText({ region, centered }) {
  const theme = useTheme();
  return <g>
    <TitleBlock titleBlock={region.titleBlock} x={centered ? region.centerX : region.x} y={region.y} anchor={centered ? "middle" : "start"} />
    {region.points.map((point, index) => <g key={index}>
      <Bullet x={region.x} y={region.y + region.pointTops[index]} lineSpacing={point.style.lineSpacing} color={theme.colors.body} />
      <TextLines textLines={point} x={region.x + indent} y={region.y + region.pointTops[index]} />
    </g>)}
  </g>;
}

export function VennTwoBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(2, { ...options, palette: options.palette || theme.colors.palette });
  // Both sets fill in the one accent, so the overlap deepens a single hue; each set keeps its own color on its outline.
  const fill = options.accent || theme.colors.accent;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.centers.map((cx, index) => <g key={`fill-${index}`} opacity={CIRCLE.fillOpacity}>
      <Surface x={cx - layout.radius} y={layout.cy - layout.radius} width={2 * layout.radius} height={2 * layout.radius} radius="full" fill={fill} border={false} finish="flat" lift={false} />
    </g>)}
    {layout.centers.map((cx, index) => <circle key={`boundary-${index}`} cx={cx} cy={layout.cy} r={layout.radius - CIRCLE.borderWidth / 2} fill="none" stroke={colors[index]} strokeWidth={CIRCLE.borderWidth} />)}
    {layout.regions.map((region, index) => <RegionText key={index} region={region} centered={layout.treatment.centered} />)}
    <Pill pill={layout.note} x={(layout.width - layout.note.width) / 2} y={layout.noteY} color={theme.colors.muted} variant="tint" />
  </g>;
}
