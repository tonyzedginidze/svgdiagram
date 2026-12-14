import React from "react";
import { Connector, Divider, Marker, StyleShape, Surface, TextLines, TYPE_SCALE, TitleBlock, evenCeil, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";
// Half-diamond envelopes reserve complete measured text, rather than placing copy on a fixed illustrative shape.
const DIAMOND = Object.freeze({ textWidth: 106, anchorWidth: 180, inset: 12, halfWidthRatio: 1.9, heightRatio: 3.3 });
export function layoutDoubleDiamond(parameters, measureText, options) {
  const treatment = styleGeometry(options), { padding, gap } = treatment;
  const stages = ["discover", "define", "develop", "deliver"].map(id => { const stage = parameters.stages.find(stage => stage.id === id); return { ...stage, text: wrapTitleBlock({ title: stage.name, description: stage.description ?? parameters.status }, { maxWidth: DIAMOND.textWidth, wordCap: 44 * styleText(options).title.size, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.small, gap: 8 } }) }; });
  const milestones = ["challenge", "definition", "outcome"].map(id => { const milestone = parameters.milestones.find(milestone => milestone.id === id); return { ...milestone, text: wrapTitleBlock({ title: milestone.title, description: milestone.label }, { maxWidth: DIAMOND.anchorWidth, wordCap: 40 * TYPE_SCALE.smallStrong.size, measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 6 } }) }; });
  const halfWidth = evenCeil(Math.max(...stages.map(stage => stage.text.width)) * DIAMOND.halfWidthRatio + padding);
  const stageHeight = Math.max(...stages.map(stage => stage.text.height));
  const diamondHeight = evenCeil(stageHeight * DIAMOND.heightRatio + padding);
  const anchorsTop = DIAMOND.inset + diamondHeight + gap * 2;
  const note = wrapLines(parameters.relation, { style: TYPE_SCALE.small, maxWidth: halfWidth * 4, wordCap: Math.max(halfWidth * 4, 64 * TYPE_SCALE.small.size), measureText });
  const anchorsHeight = Math.max(...milestones.map(milestone => milestone.text.height));
  return { stages, milestones, treatment, padding, gap, halfWidth, stageHeight, diamondHeight, anchorsTop, anchorsHeight, note, width: DIAMOND.inset * 2 + halfWidth * 4, height: anchorsTop + anchorsHeight + gap + note.height + DIAMOND.inset };
}
export function DoubleDiamondBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const left = DIAMOND.inset, top = DIAMOND.inset, cy = top + l.diamondHeight / 2;
  const treatment = { ...l.treatment, options: { ...options, cardFill: "tinted", borderWeight: "none", shadow: "none" } };
  return <g>
    {[0, 1].map(index => {
      const x = left + index * l.halfWidth * 2;
      return <g key={index}>
        <StyleShape points={[[x, cy], [x + l.halfWidth, top], [x + l.halfWidth * 2, cy], [x + l.halfWidth, top + l.diamondHeight]]} color={accent} treatment={treatment} />
        <Divider x={x + l.halfWidth} y={top + l.padding} length={l.diamondHeight - l.padding * 2} orientation="vertical" />
      </g>;
    })}
    {l.stages.map((stage, index) => {
      const x = left + (index < 2 ? 0 : l.halfWidth * 2) + (index % 2 ? 1.32 : 0.68) * l.halfWidth;
      return <TitleBlock key={stage.id} titleBlock={stage.text} x={x} y={cy - l.stageHeight / 2} anchor="middle" mutedColor={theme.colors.body} />;
    })}
    {l.milestones.map((milestone, index) => {
      const x = left + index * l.halfWidth * 2, anchor = index === 0 ? "start" : index === 2 ? "end" : "middle";
      const panelX = index === 0 ? x : index === 2 ? x - milestone.text.width : x - milestone.text.width / 2;
      return <g key={milestone.id}>
        <Connector x1={x} y1={cy + markerExtent("sm")} x2={x} y2={l.anchorsTop - l.gap / 2} />
        <Marker x={x} y={cy} size="sm" color={accent} />
        <Surface x={panelX} y={l.anchorsTop} width={milestone.text.width} height={milestone.text.height} border={false} />
        <TitleBlock titleBlock={milestone.text} x={x} y={l.anchorsTop} anchor={anchor} />
      </g>;
    })}
    <Surface x={left} y={l.height - DIAMOND.inset - l.note.height} width={l.width - DIAMOND.inset * 2} height={l.note.height} border={false} />
    <TextLines textLines={l.note} x={l.width / 2} y={l.height - DIAMOND.inset - l.note.height} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
