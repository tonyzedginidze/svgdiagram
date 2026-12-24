import React from "react";
import { englishLabels, Connector, visibleParts, TextFitError, StyleShape, TextLines, TYPE_SCALE, styleText, pointOnCircle, rampColors, styleGeometry, useTheme, wrapLines } from "svgdiagram-ai/kit";

const RINGS = Object.freeze({ inset: 12, gap: 9, minBand: 60, textInset: 12, textWidth: 164, centerWidth: 126, openStart: 270, openEnd: 450, segments: 64 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

function ringPoints(center, inner, outer) {
  const angles = Array.from({ length: RINGS.segments + 1 }, (_, index) => RINGS.openStart + (RINGS.openEnd - RINGS.openStart) * index / RINGS.segments);
  return [...angles.map(angle => pointOnCircle({ cx: center, cy: center, radius: outer, angle })), ...angles.reverse().map(angle => pointOnCircle({ cx: center, cy: center, radius: inner, angle }))];
}

export function layoutFunnel({ stages }, measureText, options = {}, localize = englishLabels) {
  const measured = stages.map((stage, index) => {
    const width = index === stages.length - 1 ? RINGS.centerWidth : RINGS.textWidth;
    const title = wrapLines(stage.title, { style: styleText(options).title, maxWidth: width, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: width, wordCap: Infinity, measureText });
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: 24, wordCap: Infinity, measureText });
    return { title, description, number, width: Math.max(title.width, description.width), height: title.height + description.height + 5 };
  });
  const last = measured.at(-1);
  const coreRadius = Math.ceil(Math.hypot(last.width / 2 + RINGS.textInset, last.height / 2 + RINGS.textInset));
  let previousRadius = coreRadius;
  const bands = [];
  for (let index = measured.length - 2; index >= 0; index--) {
    const stage = measured[index], inner = previousRadius + RINGS.gap;
    const outer = Math.ceil(Math.max(inner + RINGS.minBand, Math.hypot(stage.width / 2 + RINGS.textInset, inner + stage.height + 2 * RINGS.textInset)));
    bands.unshift({ ...stage, inner, outer, index });
    previousRadius = outer;
  }
  const center = previousRadius + RINGS.inset;
  for (const band of bands) {
    const top = center-band.inner-band.height-RINGS.textInset, bottom = top+band.height;
    const caption = [[center-band.width/2-4,top-4],[center+band.width/2+4,top-4],[center+band.width/2+4,bottom+4],[center-band.width/2-4,bottom+4]];
    if (visibleParts(caption,[ringPoints(center,band.inner,band.outer)]).length) throw new TextFitError("A complete funnel caption must fit its inward ring band");
  }
  const note = wrapLines(localize("Read outside to center"), { style: TYPE_SCALE.small, maxWidth: 200, wordCap: Infinity, measureText });
  const noteY = center + coreRadius + 20;
  return { width: center * 2, height: noteY + note.height + 12, center, coreRadius, core: last, bands: bands.map(band => ({ ...band, points: ringPoints(center, band.inner, band.outer), textY: center - band.inner - band.height - RINGS.textInset })), note, noteY };
}

export function FunnelBody({ layout }) {
  const theme = useTheme(), { center } = layout;
  const colors = rampColors(theme.colors.accent, layout.bands.length + 1, { faintest: 0.79, deepest: 0.02, theme });
  const corePoints = Array.from({ length: 80 }, (_, index) => pointOnCircle({ cx: center, cy: center, radius: layout.coreRadius, angle: index * 4.5 }));
  return <g>
    {layout.bands.map(band => <StyleShape key={band.index} points={band.points} color={colors[band.index]} radius={2} treatment={TREATMENT}>
      <TextLines textLines={band.title} x={center} y={band.textY} anchor="middle" />
      <TextLines textLines={band.description} x={center} y={band.textY+band.title.height+5} anchor="middle" />
      <TextLines textLines={band.number} x={center-(band.inner+band.outer)/2} y={center-band.number.height-12} anchor="middle" />
    </StyleShape>)}
    <StyleShape points={corePoints} color={colors.at(-1)} radius={0} treatment={TREATMENT}>
      <TextLines textLines={layout.core.title} x={center} y={center-layout.core.height/2} anchor="middle" />
      <TextLines textLines={layout.core.description} x={center} y={center-layout.core.height/2+layout.core.title.height+5} anchor="middle" />
    </StyleShape>
    {layout.bands.map(band => <Connector key={band.index} x1={center+band.outer-8} y1={center+18} x2={center+band.inner+7} y2={center+18} head headStyle="open" lineWidth={1.5} />)}
    <TextLines textLines={layout.note} x={center} y={layout.noteY} anchor="middle" />
  </g>;
}
