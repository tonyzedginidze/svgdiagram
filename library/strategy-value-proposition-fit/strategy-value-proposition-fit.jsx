import React from "react";
import {
  englishLabels,
  TitleBlock, TextLines, TYPE_SCALE, measureLines, mixHex, readableInk, sectorPath, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const INSET = 6;
const SECTIONS = [
  { key: "creators", title: "Gain creators", tone: 1, anchor: [0.35, -0.53], polygon: [[-1, -1], [1, -1], [1, 0], [0, 0]] },
  { key: "products", title: "Products & services", tone: 0, anchor: [-0.55, 0], polygon: [[-1, -1], [0, 0], [-1, 1]] },
  { key: "relievers", title: "Pain relievers", tone: 2, anchor: [0.35, 0.53], polygon: [[-1, 1], [0, 0], [1, 0], [1, 1]] },
  { key: "jobs", title: "Customer jobs", tone: 0, anchor: [0.45, 0.37], sector: [60, 180] },
  { key: "pains", title: "Pains", tone: 2, anchor: [-0.48, 0.37], sector: [180, 300] },
  { key: "gains", title: "Gains", tone: 1, anchor: [0, -0.51], sector: [300, 420] },
];

function unitRay(angle) {
  const radians = angle * Math.PI / 180;
  return [Math.sin(radians), -Math.cos(radians)];
}

function sectionRadius({ anchor: [x, y], polygon, sector }, { width, height }) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const edgeRadius = ([fromX, fromY], [toX, toY]) => {
    const normalX = fromY - toY;
    const normalY = toX - fromX;
    const depth = normalX * (x - fromX) + normalY * (y - fromY);
    return (Math.abs(normalX) * halfWidth + Math.abs(normalY) * halfHeight + INSET * Math.hypot(normalX, normalY)) / depth;
  };
  if (polygon) return Math.max(...polygon.map((point, i) => edgeRadius(point, polygon[(i + 1) % polygon.length])));

  const [start, end] = sector;
  const inside = 1 - x ** 2 - y ** 2;
  const offset = Math.abs(x) * halfWidth + Math.abs(y) * halfHeight + INSET;
  const extent = halfWidth ** 2 + halfHeight ** 2 - INSET ** 2;
  const arcRadius = (offset + Math.sqrt(offset ** 2 + inside * extent)) / inside;
  return Math.max(edgeRadius([0, 0], unitRay(start)), edgeRadius(unitRay(end), [0, 0]), arcRadius);
}

export function measure({ beforeLabel, afterLabel, blocks }, measureText, options, localize = englishLabels) {
  const style = styleText(options);
  const supplied = Object.fromEntries(blocks.map(({ block, description }) => [block, description]));
  const sections = SECTIONS.map((section) => {
    const { key } = section;
    const title = localize(section.title);
    const description = supplied[key];
    const wordCap = Math.ceil(Math.max(95, measureText(description, style.description), measureText(title, style.title)));
    const text = wrapTitleBlock({ title, description }, { measureText, style, maxWidth: 95, wordCap });
    return { ...section, text };
  });
  const labels = [beforeLabel, afterLabel].map((label) => measureLines([label], { measureText, style: TYPE_SCALE.bodyStrong }));
  const r = Math.ceil(Math.max(124, ...sections.map((section) => sectionRadius(section, section.text)),
    ...labels.map(({ width }) => width / 2 + INSET)));
  const gap = 25;
  const cx = 3 + r, cy = 36 + r;
  const other = cx + 2 * r + gap;
  const placements = sections.map(({ key, anchor, tone, polygon, sector, text }) => {
    const center = sector ? other : cx;
    const [x, y] = [center + anchor[0] * r - text.width / 2, cy + anchor[1] * r - text.height / 2];
    const path = polygon
      ? `M${polygon.map(([u, v]) => [center + u * r, cy + v * r].join(" ")).join("L")}Z`
      : sectorPath({ cx: center, cy, inner: 0, outer: r, start: sector[0], end: sector[1] });
    return { key, x, y, tone, path, text };
  });
  return { r, cx, cy, other, placements, labels, width: 4 * r + gap + 8, height: 2 * r + 45 };
}

export function Body({ layout }) {
  const { colors } = useTheme();
  const { r, cx, cy, other, placements, labels } = layout;
  const fills = [
    mixHex(colors.accent, colors.surface, 0.87),
    mixHex(colors.palette[1 % colors.palette.length], colors.surface, 0.86),
    mixHex(colors.palette[2 % colors.palette.length], colors.surface, 0.86),
  ];
  return <g>
    {labels.map((label, i) => <TextLines key={i} x={i ? other : cx} y={0} anchor="middle" textLines={label} />)}
    {placements.map(({ key, path, tone }) => <path key={key} d={path} fill={fills[tone]} stroke={colors.surface} strokeWidth={2} />)}
    <path d={`M${other - r} ${cy}H${cx + r + 3}m6 -4l-6 4 6 4`} fill="none" stroke={colors.muted} strokeWidth={1.4} />
    {placements.map(({ key, x, y, text, tone }) => <TitleBlock key={key} x={x} y={y} titleBlock={text}
      mutedColor={readableInk(colors.muted, colors.contrast, fills[tone])} />)}
  </g>;
}
