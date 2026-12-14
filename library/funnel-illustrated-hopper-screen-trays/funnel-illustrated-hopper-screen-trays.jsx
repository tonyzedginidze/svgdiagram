import React from "react";
import { visibleParts, TextFitError, StyleShape, TextLines, TYPE_SCALE, styleText, rampColors, scopedId, styleGeometry, useTheme, mixHex, textOn, wrapLines } from "svgdiagram-ai/kit";

const HOPPER = Object.freeze({ width: 456, center: 228, top: 32, radius: 210, minPitch: 84, textWidth: 170, trayTop: 58 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

export function layoutFunnel({ stages }, measureText, options = {}) {
  const measured = stages.map(stage => ({
    title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: HOPPER.textWidth, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: HOPPER.textWidth, wordCap: Infinity, measureText }),
  }));
  const horizontalScale = Math.max(1, ...measured.flatMap(stage => [stage.title.width, stage.description.width]).map(width => (width / 2 + 18) / (182 - (measured.length - 2) * 36 - 25)));
  const pitch = Math.max(HOPPER.minPitch, ...measured.map(stage => stage.title.height + stage.description.height + 40));
  for (const [index,stage] of measured.slice(0,-1).entries()) {
    const radius = (182-index*36)*horizontalScale, lower = radius-25*horizontalScale, face = pitch-14;
    const width = Math.max(stage.title.width,stage.description.width), top = 17, bottom = top+stage.title.height+5+stage.description.height;
    const caption = [[-width/2-4,top-4],[width/2+4,top-4],[width/2+4,bottom+4],[-width/2-4,bottom+4]];
    if (visibleParts(caption,[[[-radius,8],[radius,8],[lower,face],[-lower,face]]]).length) throw new TextFitError("A complete funnel caption must fit its hopper tray");
  }
  const outcomeHeight = measured.at(-1).title.height + measured.at(-1).description.height + 39;
  return { width: HOPPER.width * horizontalScale, horizontalScale, height: HOPPER.trayTop + pitch * (measured.length - 1) + 64 + outcomeHeight + 26, pitch, outcomeHeight, stages: measured };
}

export function FunnelBody({ layout }) {
  const theme = useTheme(), scale = layout.horizontalScale, x = HOPPER.center * scale, end = HOPPER.trayTop + layout.pitch * (layout.stages.length - 1);
  const horizontal = value => value * scale;
  const colors = rampColors(theme.colors.accent, layout.stages.length, { faintest: 0.78, deepest: 0.04, theme });
  const rim = mixHex(theme.colors.accent, theme.colors.surface, 0.68);
  return <g>
    <path d={`M ${horizontal(18)} 32 Q ${x} 3 ${horizontal(438)} 32 L ${horizontal(324)} ${end-13} Q ${horizontal(311)} ${end+5} ${horizontal(272)} ${end+10} V ${end+25} Q ${x} ${end+40} ${horizontal(184)} ${end+25} V ${end+10} Q ${horizontal(145)} ${end+5} ${horizontal(132)} ${end-13} Z`} fill={mixHex(theme.colors.accent, theme.colors.surface, 0.96)} stroke={rim} strokeWidth={1.5} />
    <ellipse cx={x} cy={32} rx={210 * scale} ry={22} fill={rim} />
    <ellipse cx={x} cy={30} rx={198 * scale} ry={14} fill={theme.colors.surface} />
    {layout.stages.slice(0, -1).map((stage, index) => {
      const y = HOPPER.trayTop + index * layout.pitch, r = (182 - index * 36) * scale, lower = r - 25 * scale;
      const fill = colors[index], face = layout.pitch - 14;
      const textY = y + 17;
      const outline = `M ${x-r} ${y} Q ${x} ${y+15} ${x+r} ${y} L ${x+lower} ${y+face} Q ${x} ${y+face+15} ${x-lower} ${y+face} Z`;
      const clip = scopedId("funnel-screen", [outline]);
      return <g key={index}>
        <defs><clipPath id={clip}><path d={outline} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          <StyleShape points={[[x-r, y], [x+r, y], [x+r, y+face+8], [x-r, y+face+8]]} color={fill} treatment={TREATMENT} radius={0} light="round">
            <TextLines textLines={stage.title} x={x} y={textY} anchor="middle" />
            <TextLines textLines={stage.description} x={x} y={textY+stage.title.height+5} anchor="middle" />
          </StyleShape>
        </g>
        <path d={`M ${x-r} ${y} Q ${x} ${y+15} ${x+r} ${y}`} fill="none" stroke={mixHex(fill, theme.colors.surface, 0.55)} strokeWidth={2} />
      </g>;
    })}
    <path d={`M ${horizontal(184)} ${end+25} Q ${x} ${end+40} ${horizontal(272)} ${end+25}`} fill="none" stroke={mixHex(theme.colors.accent, theme.colors.strong, 0.2)} />
    <path d={`M ${horizontal(118)} ${end+64} Q ${x} ${end+81} ${horizontal(338)} ${end+64} L ${horizontal(329)} ${end+64+layout.outcomeHeight} Q ${x} ${end+80+layout.outcomeHeight} ${horizontal(127)} ${end+64+layout.outcomeHeight} Z`} fill={colors.at(-1)} />
    <ellipse cx={x} cy={end+64} rx={110 * scale} ry={15} fill={rim} />
    <ellipse cx={x} cy={end+63} rx={101 * scale} ry={8} fill={mixHex(colors.at(-1), theme.colors.strong, 0.2)} />
    <TextLines textLines={layout.stages.at(-1).title} x={x} y={end+84} anchor="middle" textColor={textOn(colors.at(-1))} />
    <TextLines textLines={layout.stages.at(-1).description} x={x} y={end+89+layout.stages.at(-1).title.height} anchor="middle" textColor={textOn(colors.at(-1))} />
  </g>;
}
