import React from "react";
import { englishLabels, Connector, Pill, StyleShape, TextLines, evenCeil, itemColors, measurePill, roundCoordinate, trapezoidPoints, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

// All names fit the narrowest band; taper expresses order, never a quantitative scale.
const FUNNEL = Object.freeze({ textWidth: 224, minTextWidth: 180, wordCap: 340, taper: 24 });

export function layoutTrapezoidFunnel(stages, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const names = stages.map((stage) => wrapLines(stage.title, { style: styleText(options).title, maxWidth: FUNNEL.textWidth, wordCap: FUNNEL.wordCap * treatment.textScale, measureText }));
  const values = stages.map((stage) => stage.value !== undefined ? measurePill(stage.value, { measureText }) : null);
  const rates = stages.map((stage) => stage.rate !== undefined ? measurePill(stage.rate, { measureText }) : null);
  const note = measurePill(localize("Schematic shape"), { measureText });
  const valueHeader = values.some(Boolean) ? measurePill(localize("Stage value"), { measureText }) : null;
  const rateHeader = rates.some(Boolean) ? measurePill(localize("From previous"), { measureText }) : null;
  const textWidth = evenCeil(Math.max(FUNNEL.minTextWidth, ...names.map((name) => name.width)));
  const bottomRadius = textWidth / 2 + treatment.padding;
  const topRadius = bottomRadius + FUNNEL.taper * stages.length;
  const shadow = cardShadowReach(options);
  const bandHeight = evenCeil(Math.max(...names.map((name) => name.height)) + treatment.padding * 2);
  const headerHeight = Math.max(valueHeader?.height || 0, rateHeader?.height || 0);
  const top = headerHeight ? headerHeight + treatment.gap : 0;
  const valueWidth = Math.max(valueHeader?.width || 0, ...values.map((value) => value?.width || 0));
  const rateWidth = Math.max(rateHeader?.width || 0, ...rates.map((rate) => rate?.width || 0));
  const sideX = topRadius * 2 + shadow + treatment.gap * 2;
  const rateX = sideX + (valueWidth ? valueWidth + treatment.gap : 0);
  const bands = names.map((name, index) => {
    const y = top + index * (bandHeight + shadow + treatment.gap);
    const radiusTop = topRadius - FUNNEL.taper * index;
    const radiusBottom = radiusTop - FUNNEL.taper;
    return { top: y, center: y + bandHeight / 2, height: bandHeight, radiusTop, radiusBottom, edge: topRadius + (radiusTop + radiusBottom) / 2, name, value: values[index], rate: rates[index] };
  });
  const width = Math.max(note.width, rateWidth ? rateX + rateWidth : valueWidth ? sideX + valueWidth : topRadius * 2 + shadow);
  const noteTop = bands.at(-1).top + bandHeight + shadow + treatment.gap;
  return { width, height: noteTop + note.height, axis: topRadius, textWidth, shadow, sideX, rateX, valueWidth, rateWidth, valueHeader, rateHeader, note, noteTop, treatment, bands };
}

function Band({ band, layout, color }) {
  const { treatment, axis, shadow } = layout;
  const points = trapezoidPoints({ axis, top: band.top, bottom: band.top + band.height, topHalfWidth: band.radiusTop, bottomHalfWidth: band.radiusBottom });
  const textX = treatment.centered ? axis : axis - layout.textWidth / 2;
  return <g>
    <StyleShape points={points} color={color} treatment={treatment}>
      <TextLines textLines={band.name} x={textX} y={roundCoordinate(band.center - band.name.height / 2)} anchor={treatment.centered ? "middle" : "start"} />
    </StyleShape>
    {(band.value || band.rate) && <Connector x1={band.edge + shadow + treatment.gap / 2} y1={band.center} x2={layout.sideX - treatment.gap / 2} y2={band.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />}
    {band.value && <Pill variant="tint" pill={band.value} x={layout.sideX} y={roundCoordinate(band.center - band.value.height / 2)} color={color} />}
    {band.rate && <Pill variant="tint" pill={band.rate} x={layout.rateX} y={roundCoordinate(band.center - band.rate.height / 2)} color={color} />}
  </g>;
}

export function TrapezoidFunnelBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.bands.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.valueHeader && <Pill variant="tint" pill={layout.valueHeader} x={layout.sideX} y={0} color={theme.colors.muted} />}
    {layout.rateHeader && <Pill variant="tint" pill={layout.rateHeader} x={layout.rateX} y={0} color={theme.colors.muted} />}
    {layout.bands.map((band, index) => <Band key={index} band={band} layout={layout} color={colors[index]} />)}
    <Pill variant="tint" pill={layout.note} x={0} y={layout.noteTop} color={theme.colors.muted} />
  </g>;
}
