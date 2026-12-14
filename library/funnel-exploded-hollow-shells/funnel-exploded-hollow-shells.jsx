import React from "react";
import { visibleParts, TextFitError, StyleShape, TextLines, TYPE_SCALE, styleText, mixHex, rampColors, scopedId, styleGeometry, useTheme, wrapLines } from "svgdiagram-ai/kit";

const SHELL = Object.freeze({ width: 460, center: 230, top: 28, radius: 212, taper: 26, minFace: 76, gap: 40, textWidth: 174 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

export function layoutFunnel({ stages }, measureText, options = {}) {
  const measured = stages.map(stage => ({
    title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: SHELL.textWidth, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: SHELL.textWidth, wordCap: Infinity, measureText }),
  }));
  const extraRadius = Math.max(0, ...measured.flatMap(stage => [stage.title.width, stage.description.width]).map(width => width / 2 + 18 - (SHELL.radius - measured.length * SHELL.taper)));
  const center = SHELL.center + extraRadius;
  const face = Math.max(SHELL.minFace, ...measured.map(stage => stage.title.height + stage.description.height + 35));
  const shells = measured.map((stage, index) => {
    const y = SHELL.top + index*(face+SHELL.gap), radius = SHELL.radius+extraRadius-index*SHELL.taper, lower = radius-SHELL.taper;
    const x = center;
    const wall = `M ${x-radius} ${y} A ${radius} 19 0 0 0 ${x+radius} ${y} L ${x+lower} ${y+face} A ${lower} 19 0 0 1 ${x-lower} ${y+face} Z`;
    const textY = y+27+(face-27-stage.title.height-stage.description.height-5)/2;
    const width = Math.max(stage.title.width, stage.description.width), bottom = textY + stage.title.height + stage.description.height + 5;
    const caption = [[x-width/2-4,textY-4],[x+width/2+4,textY-4],[x+width/2+4,bottom+4],[x-width/2-4,bottom+4]];
    const curve = (r, cy, reverse) => Array.from({length:65}, (_,i) => {const angle = Math.PI * (reverse ? i : 64-i) / 64; return [x+r*Math.cos(angle),cy+19*Math.sin(angle)];});
    if (visibleParts(caption, [[...curve(radius,y,false),...curve(lower,y+face,true)]]).length) throw new TextFitError("A complete funnel caption must fit its hollow shell wall");
    return { ...stage, y, radius, lower, wall, clip: scopedId("funnel-shell-wall", [wall]), textY };
  });
  return { width: SHELL.width + extraRadius * 2, center, height: SHELL.top+(measured.length-1)*(face+SHELL.gap)+face+22, face, shells };
}

export function FunnelBody({ layout }) {
  const theme = useTheme(), x = layout.center;
  const colors = rampColors(theme.colors.accent,layout.shells.length,{faintest:0.72,deepest:0.04,theme});
  return <g>{layout.shells.map((shell,index) => <g key={index}>
    <ellipse cx={x} cy={shell.y} rx={shell.radius} ry={19} fill={mixHex(colors[index],theme.colors.strong,0.2)} />
    <ellipse cx={x} cy={shell.y-1} rx={shell.radius-11} ry={12} fill={theme.colors.surface} />
    <defs><clipPath id={shell.clip}><path d={shell.wall} /></clipPath></defs>
    <g clipPath={`url(#${shell.clip})`}>
      <StyleShape points={[[x-shell.radius,shell.y],[x+shell.radius,shell.y],[x+shell.radius,shell.y+layout.face+10],[x-shell.radius,shell.y+layout.face+10]]} color={colors[index]} radius={0} treatment={TREATMENT} light="round">
        <TextLines textLines={shell.title} x={x} y={shell.textY} anchor="middle" />
        <TextLines textLines={shell.description} x={x} y={shell.textY+shell.title.height+5} anchor="middle" />
      </StyleShape>
    </g>
    <path d={`M ${x-shell.radius} ${shell.y} A ${shell.radius} 19 0 0 0 ${x+shell.radius} ${shell.y}`} fill="none" stroke={mixHex(colors[index],theme.colors.surface,0.6)} strokeWidth={1.6} />
  </g>)}</g>;
}
