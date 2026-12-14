import React from "react";
import {
  Badge, BADGE_SIZES, Surface, measureBadgeLabel, TYPE_SCALE, TextLines, evenCeil, mixHex, offsetBand, paletteColor, roundCoordinate, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Each facet is width wide, gap from the next; the innermost turns on radius innerRadius and every outer facet on one
// pitch more, so all turns share one center and the bars stack one pitch apart.
const FACET = Object.freeze({ width: 36, gap: 8, innerRadius: 24, samples: 14, shade: 0.16, highlight: 0.4, highlightHalf: 1.2 });
// The body runs body px below the lowest bar before the wooden cone, whose height is cone times the body width; the
// graphite is the last lead share of it.
const PENCIL = Object.freeze({ body: 150, cone: 0.95, lead: 0.3, groove: 0.62, wood: 0.62 });
// Bar titles sit padX inside their bar; the numbered disc stands discGap past the bar end and the description textGap past it.
const BAR = Object.freeze({ padX: 16, discGap: 14, disc: "sm", textGap: 12, description: 300, wordCap: 340 });

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

export function layoutSegmentedPencil({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = steps.length, pitch = FACET.width + FACET.gap, half = FACET.width / 2;
  const titles = steps.map((step) => wrapLines(step.title, { style: TYPE_SCALE.bodyStrong, maxWidth: 400, measureText }));
  const descriptions = steps.map((step) => wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: BAR.description, wordCap: BAR.wordCap, measureText }));
  const titleWidth = Math.ceil(Math.max(...titles.map((block) => block.width)));
  const discSize = BADGE_SIZES[BAR.disc].badgeSize;

  const x0 = padding, bodyWidth = count * pitch - FACET.gap;
  const outerRadius = FACET.innerRadius + (count - 1) * pitch;
  const cx = x0 + (count - 1) * pitch + half + FACET.innerRadius;
  const descriptionOverhang = Math.max(0, ...descriptions.map((block) => block.height / 2 - half));
  const cy = Math.round(padding + descriptionOverhang + outerRadius + half);
  const barEnd = cx + BAR.padX * 2 + titleWidth;
  const bottom = cy + PENCIL.body;
  const coneTip = bottom + bodyWidth * PENCIL.cone;

  const facets = steps.map((step, index) => {
    const x = x0 + index * pitch + half, radius = cx - x, barY = cy - radius;
    const arc = Array.from({ length: FACET.samples + 1 }, (_, sample) => {
      const angle = Math.PI + (Math.PI / 2) * sample / FACET.samples;
      return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    });
    const centerline = [[x, bottom], ...arc, [barEnd, barY]].map((point) => point.map(roundCoordinate));
    const shadeLine = offsetBand(centerline, FACET.width / 4).right;
    const lightLine = offsetBand(centerline, half - 3).left;
    return {
      step, x, barY, number: measureBadgeLabel(String(index + 1), { size: BAR.disc, measureText }),
      outline: polygonPath(offsetBand(centerline, half).points),
      shade: polygonPath(offsetBand(shadeLine, FACET.width / 4).points),
      light: polygonPath(offsetBand(lightLine, FACET.highlightHalf).points),
      title: titles[index], titleY: roundCoordinate(barY - titles[index].height / 2),
      discX: roundCoordinate(barEnd + half + BAR.discGap), discY: roundCoordinate(barY - discSize / 2),
      description: descriptions[index], descriptionX: roundCoordinate(barEnd + half + BAR.discGap + discSize + BAR.textGap),
      descriptionY: roundCoordinate(barY - descriptions[index].height / 2),
    };
  });
  const middle = x0 + bodyWidth / 2;
  const woodLeft = x0 - 1, woodRight = x0 + bodyWidth + 1;
  const leadY = coneTip - (coneTip - bottom) * PENCIL.lead, leadSpread = (bodyWidth / 2 + 1) * PENCIL.lead;
  const width = Math.max(...facets.map((facet) => facet.descriptionX + facet.description.width));
  return {
    width: evenCeil(width + padding), height: evenCeil(coneTip + padding),
    facets, titleX: cx + BAR.padX,
    groove: { x: x0, y: cy, width: bodyWidth, height: bottom - cy },
    wood: polygonPath([[woodLeft, bottom], [woodRight, bottom], [middle, coneTip]].map((point) => point.map(roundCoordinate))),
    lead: polygonPath([[middle - leadSpread, leadY], [middle + leadSpread, leadY], [middle, coneTip]].map((point) => point.map(roundCoordinate))),
    bottom, half, barEnd: roundCoordinate(barEnd),
  };
}

export function SegmentedPencilBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.facets.length, { palette: options.palette || colors.palette, theme });
  const wood = mixHex(paletteColor("amber"), colors.surface, PENCIL.wood);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <path d={layout.wood} fill={wood} />
    <path d={layout.lead} fill={colors.strong} />
    <rect x={layout.groove.x} y={layout.groove.y} width={layout.groove.width} height={layout.groove.height} fill={mixHex(colors.strong, colors.surface, PENCIL.groove)} />
    {layout.facets.map((facet, index) => {
      const fill = fills[index], shade = mixHex(fill, colors.strong, FACET.shade);
      return <g key={index}>
        <circle cx={roundCoordinate(facet.x)} cy={layout.bottom} r={layout.half} fill={fill} />
        <path d={facet.outline} fill={fill} />
        <path d={facet.shade} fill={shade} />
        <path d={facet.light} fill={mixHex(fill, colors.surface, FACET.highlight)} />
        <circle cx={layout.barEnd} cy={roundCoordinate(facet.barY)} r={layout.half} fill={fill} />
      </g>;
    })}
    {layout.facets.map((facet, index) => <g key={index}>
      <TextLines textLines={facet.title} x={layout.titleX} y={facet.titleY} textColor={textOn(fills[index])} />
      <Badge label={facet.number} size={BAR.disc} x={facet.discX} y={facet.discY} radius="full" color={fills[index]} variant="solid" />
      <TextLines textLines={facet.description} x={facet.descriptionX} y={facet.descriptionY} textColor={colors.body} />
    </g>)}
  </g>;
}
