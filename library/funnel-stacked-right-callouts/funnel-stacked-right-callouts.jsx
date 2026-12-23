import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, accentTint,
  evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared row pitch clears callout cards and curved rims; widths express schematic stage order only.
const FUNNEL = Object.freeze({ topRadius: 148, extraRadius: 16, bottomRadius: 56, taper: 64, ellipseRatio: 0.16, bandGap: 16, minPitch: 92 });
const CALLOUT = Object.freeze({ maxWidth: 220, wordCap: 460, leaderGap: 44, inset: 8 });
const VALUE = Object.freeze({ maxWidth: 260, wordCap: 400, padding: 18 });
const rimDepth = (radius) => roundCoordinate(radius * FUNNEL.ellipseRatio);

export function layoutFunnel(stages, measureText, options, label) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const callouts = stages.map((stage) => wrapTitleBlock(stage, { maxWidth: CALLOUT.maxWidth, wordCap: CALLOUT.wordCap * treatment.textScale, measureText, style }));
  const values = stages.map((stage) => stage.value ? wrapLines(stage.value, { maxWidth: VALUE.maxWidth, wordCap: VALUE.wordCap * treatment.textScale, style: style.title, measureText }) : null);
  const note = wrapLines(label("Schematic shape"), { maxWidth: VALUE.maxWidth, style: TYPE_SCALE.small, measureText });
  const bottomRadius = evenCeil(Math.max(FUNNEL.bottomRadius, ...values.map((value) => (value?.width ?? 0) / 2 + VALUE.padding)));
  const topRadius = Math.max(FUNNEL.topRadius + (stages.length - 3) * FUNNEL.extraRadius, bottomRadius + FUNNEL.taper);
  const cardWidth = evenCeil(treatment.padding * 2 + iconSize + treatment.gap + Math.max(...callouts.map((block) => block.width)));
  const cardHeight = evenCeil(treatment.padding * 2 + Math.max(iconSize, ...callouts.map((block) => block.height)));
  const pitch = evenCeil(Math.max(FUNNEL.minPitch, cardHeight + treatment.gap, Math.max(...values.map((value) => value?.height ?? 0)) + rimDepth(topRadius) * 2 + treatment.padding * 2 + FUNNEL.bandGap));
  const top = treatment.padding + rimDepth(topRadius);
  const bottom = top + stages.length * pitch - FUNNEL.bandGap;
  const radiusAt = (y) => roundCoordinate(topRadius - ((y - top) / (bottom - top)) * (topRadius - bottomRadius));
  const axis = treatment.padding + topRadius;
  const bands = stages.map((_, index) => {
    const yTop = top + index * pitch, yBottom = yTop + pitch - FUNNEL.bandGap;
    const radiusTop = radiusAt(yTop), radiusBottom = radiusAt(yBottom);
    const center = Math.round((yTop + rimDepth(radiusTop) + yBottom + rimDepth(radiusBottom)) / 2);
    return { yTop, yBottom, radiusTop, radiusBottom, center, edge: axis + radiusTop, value: values[index], callout: callouts[index] };
  });
  const cardLeft = treatment.padding + topRadius * 2 + CALLOUT.leaderGap;
  const contentBottom = Math.max(bottom + rimDepth(bottomRadius), bands.at(-1).center + cardHeight / 2);
  const noteTop = evenCeil(contentBottom + treatment.gap);
  return { width: cardLeft + cardWidth + treatment.padding, height: evenCeil(noteTop + note.height + treatment.padding), axis, cardLeft, cardWidth, cardHeight, iconSize, note, noteTop, treatment, bands };
}

function bandPath({ yTop, yBottom, radiusTop, radiusBottom }, axis) {
  const left = roundCoordinate(axis - radiusTop), right = roundCoordinate(axis + radiusTop);
  const bottomLeft = roundCoordinate(axis - radiusBottom), bottomRight = roundCoordinate(axis + radiusBottom);
  return `M${left} ${yTop}A${radiusTop} ${rimDepth(radiusTop)} 0 0 0 ${right} ${yTop}L${bottomRight} ${yBottom}A${radiusBottom} ${rimDepth(radiusBottom)} 0 0 1 ${bottomLeft} ${yBottom}Z`;
}

export function FunnelBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, axis } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    {layout.bands.map((band, index) => ({ band, index })).reverse().map(({ band, index }) => {
      const color = colors[index], cardTop = band.center - layout.cardHeight / 2;
      const textLeft = layout.cardLeft + treatment.padding + layout.iconSize + treatment.gap;
      const textWidth = layout.cardWidth - treatment.padding * 2 - layout.iconSize - treatment.gap;
      return <g key={index}>
        <path d={bandPath(band, axis)} fill={color} />
        <ellipse cx={axis} cy={band.yTop} rx={band.radiusTop} ry={rimDepth(band.radiusTop)} fill={accentTint(color, theme)} />
        {band.value ? <TextLines textLines={band.value} x={axis} y={band.center - band.value.height / 2} anchor="middle" textColor={textOn(color)} /> : null}
        <Connector x1={band.edge + CALLOUT.inset} y1={band.center} x2={layout.cardLeft - CALLOUT.inset} y2={band.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />
        <StyleCard x={layout.cardLeft} y={cardTop} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={treatment}>
          <Badge icon={stages[index].icon} size={treatment.icon} x={layout.cardLeft + treatment.padding} y={band.center - layout.iconSize / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={color} />
          <TitleBlock titleBlock={band.callout} x={treatment.centered ? textLeft + textWidth / 2 : textLeft} y={band.center - band.callout.height / 2} anchor={treatment.centered ? "middle" : "start"} />
        </StyleCard>
      </g>;
    })}
    <TextLines textLines={layout.note} x={axis} y={layout.noteTop} anchor="middle" />
  </g>;
}
