import React from "react";
import { visibleParts, TextFitError, StyleSolid, TextLines, TYPE_SCALE, styleText, rampColors, styleGeometry, useTheme, wrapLines } from "svgdiagram-ai/kit";

const SHEET = Object.freeze({ width: 452, inset: 12, top: 10, taper: 25, minPitch: 84, textWidth: 180, valley: 23, thickness: 5 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

export function layoutFunnel({ stages }, measureText, options = {}) {
  const measured = stages.map((stage, index) => ({
    title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: SHEET.textWidth, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: SHEET.textWidth, wordCap: Infinity, measureText }),
    number: wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: 24, wordCap: Infinity, measureText }),
  }));
  const numberWidth = Math.max(...measured.map(stage => stage.number.width));
  const width = Math.max(SHEET.width, ...measured.flatMap(stage => [stage.title.width, stage.description.width]).map(textWidth => textWidth + 2 * (SHEET.inset + (measured.length - 1) * SHEET.taper + 31 + numberWidth + 12 - 8)));
  const pitch = Math.max(SHEET.minPitch, ...measured.map(stage => stage.title.height + stage.description.height + 48));
  const tiers = measured.map((stage, index) => {
    const y = SHEET.top + index * pitch, left = SHEET.inset + index * SHEET.taper, right = width - left, center = width / 2;
    const points = [[left, y], [center, y + SHEET.valley], [right, y], [right - SHEET.taper, y + pitch], [center, y + pitch + SHEET.valley], [left + SHEET.taper, y + pitch]];
    const rim = points.slice(3);
    const faces = { top: points, sides: [{ facing: "right", points: [...rim, ...rim.map(([x, py]) => [x, py + SHEET.thickness]).reverse()] }] };
    const captionWidth = Math.max(stage.title.width,stage.description.width), captionX = center+8, captionY = y+38, captionBottom = y+44+stage.title.height+stage.description.height;
    const caption = [[captionX-captionWidth/2-4,captionY-4],[captionX+captionWidth/2+4,captionY-4],[captionX+captionWidth/2+4,captionBottom+4],[captionX-captionWidth/2-4,captionBottom+4]];
    if (visibleParts(caption,[points]).length) throw new TextFitError("A complete funnel caption must fit its chevron sheet");
    return { ...stage, y, left, faces };
  });
  return { width, height: SHEET.top + pitch * measured.length + SHEET.valley + SHEET.thickness + 12, tiers };
}

export function FunnelBody({ layout }) {
  const theme = useTheme();
  const colors = rampColors(theme.colors.accent, layout.tiers.length, { faintest: 0.72, deepest: 0.05, theme });
  return <g>{layout.tiers.map((tier, index) => <StyleSolid key={index} faces={tier.faces} color={colors[index]} treatment={TREATMENT} labels={{ top: <g>
    <TextLines textLines={tier.number} x={tier.left + 31} y={tier.y + 39} />
    <TextLines textLines={tier.title} x={layout.width / 2 + 8} y={tier.y + 38} anchor="middle" />
    <TextLines textLines={tier.description} x={layout.width / 2 + 8} y={tier.y + 44 + tier.title.height} anchor="middle" />
  </g> }} />)}</g>;
}
