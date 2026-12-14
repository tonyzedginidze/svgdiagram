import React from "react";
import { visibleParts, TextFitError, StyleShape, TextLines, TYPE_SCALE, styleText, rampColors, styleGeometry, useTheme, wrapLines } from "svgdiagram-ai/kit";

const RIBBON = Object.freeze({ width: 452, top: 14, inset: 14, taper: 54, minFace: 74, returnHeight: 28, textWidth: 174, padding: 18 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

export function layoutFunnel({ stages }, measureText, options = {}) {
  const measured = stages.map((stage, index) => ({
    title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: RIBBON.textWidth, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: RIBBON.textWidth, wordCap: Infinity, measureText }),
    number: wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: 24, wordCap: Infinity, measureText }),
  }));
  const width = Math.max(RIBBON.width, ...measured.flatMap(stage => [stage.title.width, stage.description.width]).map(textWidth => textWidth + 66 + 24 + 2 * (RIBBON.inset + (measured.length - 1) * RIBBON.taper / 2)));
  const face = Math.max(RIBBON.minFace, ...measured.map(stage => stage.title.height + stage.description.height + 2 * RIBBON.padding + 5));
  const pitch = face + RIBBON.returnHeight;
  const bands = measured.map((stage, index) => {
    const left = RIBBON.inset + index * RIBBON.taper / 2;
    const right = width - left;
    const y = RIBBON.top + index * pitch;
    const slope = index % 2 ? -6 : 6;
    const points = [[left,y],[right,y+slope],[right-12,y+face+slope],[left+12,y+face]];
    const textY = y+face/2-(stage.title.height+stage.description.height+5)/2+slope/2;
    const captionWidth = Math.max(stage.title.width,stage.description.width), bottom = textY+stage.title.height+stage.description.height+5;
    const caption = [[left+62,textY-4],[left+70+captionWidth,textY-4],[left+70+captionWidth,bottom+4],[left+62,bottom+4]];
    if (visibleParts(caption,[points]).length) throw new TextFitError("A complete funnel caption must fit its ribbon face");
    return { ...stage, left, right, y, slope, points, face, textY };
  });
  return { width, height: RIBBON.top + (measured.length - 1) * pitch + face + 18, bands };
}

export function FunnelBody({ layout }) {
  const theme = useTheme();
  const colors = rampColors(theme.colors.accent, layout.bands.length, { faintest: 0.77, deepest: 0.05, theme });
  return <g>
    {layout.bands.slice(0, -1).map((band, index) => {
      const next = layout.bands[index + 1];
      const right = index % 2 === 0;
      const start = band.points[right ? 2 : 3];
      const finish = next.points[right ? 0 : 1];
      const inset = right ? -1 : 1;
      return <StyleShape key={`fold-${index}`} points={[[start[0] + inset * 22, start[1] - 12], [start[0] + inset * 4, start[1]], [finish[0] - inset * 22, finish[1] + 12], [finish[0] - inset * 4, finish[1]]]} color={colors[index + 1]} radius={3} treatment={TREATMENT} light="upright" />;
    })}
    {layout.bands.map((band, index) => {
      const textY = band.textY;
      return <StyleShape key={index} points={band.points} color={colors[index]} radius={7} treatment={TREATMENT}>
        <TextLines textLines={band.number} x={band.left + 26} y={textY + 1} />
        <TextLines textLines={band.title} x={band.left + 66} y={textY} />
        <TextLines textLines={band.description} x={band.left + 66} y={textY + band.title.height + 5} />
      </StyleShape>;
    })}
  </g>;
}
