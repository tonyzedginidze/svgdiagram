import React from "react";
import { TYPE_SCALE, styleText, Surface, StyleShape, Connector, TextLines, TitleBlock, wrapTitleBlock, wrapLines, styleGeometry, useTheme, itemColors, mixHex, evenCeil, measurePill, Pill } from "svgdiagram-ai/kit";

const BAY = Object.freeze({ textWidth: 144, inset: 18, gap: 18, margin: 16, connection: 34, shoulder: 12 });

export function layoutBlueprint(parameters, measureText, options = {}) {
  const lanes = parameters.lanes.map((lane) => ({ ...lane, block: wrapLines(lane.title, { maxWidth: 108, wordCap: Infinity, style: styleText(options).title, measureText }) }));
  const label = measurePill(parameters.label, { size: "sm", measureText });
  const stages = parameters.stages.map((stage) => ({ heading: wrapTitleBlock({ title: stage.title, description: stage.action }, { maxWidth: BAY.textWidth, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: 7 } }), front: wrapLines(stage.frontstage, { maxWidth: BAY.textWidth, wordCap: Infinity, style: TYPE_SCALE.body, measureText }), back: wrapLines(stage.backstage, { maxWidth: BAY.textWidth, wordCap: Infinity, style: TYPE_SCALE.body, measureText }) }));
  const gutter = Math.max(...lanes.map(({ block }) => block.width)) + BAY.inset * 2;
  const bayWidth = evenCeil(Math.max(...stages.flatMap(({ heading, front, back }) => [heading.width, front.width, back.width])) + BAY.inset * 2);
  const actionHeight = evenCeil(Math.max(...stages.map(({ heading }) => heading.height), lanes[0].block.height) + BAY.inset * 2);
  const frontHeight = evenCeil(Math.max(...stages.map(({ front }) => front.height), lanes[1].block.height) + BAY.inset * 2);
  const backHeight = evenCeil(Math.max(...stages.map(({ back }) => back.height), lanes[2].block.height) + BAY.inset * 2);
  const actionY = BAY.margin, frontY = actionY + actionHeight + BAY.connection;
  const seamY = frontY + frontHeight + BAY.connection;
  const backY = seamY + BAY.connection;
  return { lanes, label, stages, gutter, bayWidth, actionHeight, frontHeight, backHeight, actionY, frontY, seamY, backY, width: BAY.margin * 2 + gutter + stages.length * bayWidth + (stages.length - 1) * BAY.gap, height: backY + backHeight + BAY.margin };
}

export function BlueprintBody({ layout: l }) {
  const theme = useTheme(), colors = itemColors(l.stages.length, { colors: "palette", palette: theme.colors.palette });
  const treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} border={false} fill={theme.colors.soft} />
    {l.lanes.map(({ block }, index) => { const y = [l.actionY, l.frontY, l.backY][index], height = [l.actionHeight, l.frontHeight, l.backHeight][index]; return <TextLines key={index} textLines={block} x={BAY.margin} y={y + (height - block.height) / 2} />; })}
    <Connector x1={BAY.margin} y1={l.seamY} x2={l.width - BAY.margin} y2={l.seamY} dash="dashed" />
    <Pill pill={l.label} x={BAY.margin} y={l.seamY - l.label.height / 2} />
    {l.stages.map((stage, index) => {
      const x = BAY.margin + l.gutter + index * (l.bayWidth + BAY.gap), mid = x + l.bayWidth / 2, right = x + l.bayWidth;
      return <g key={index}>
        <StyleShape points={[[x, l.actionY], [right - BAY.shoulder, l.actionY], [right, l.actionY + l.actionHeight / 2], [right - BAY.shoulder, l.actionY + l.actionHeight], [x, l.actionY + l.actionHeight]]} color={mixHex(colors[index], theme.colors.surface, .72)} treatment={treatment}><TitleBlock titleBlock={stage.heading} x={x + BAY.inset} y={l.actionY + BAY.inset} /></StyleShape>
        <Connector x1={mid} y1={l.actionY + l.actionHeight + 5} x2={mid} y2={l.frontY - 5} head={{ length: 6, halfWidth: 3 }} />
        <StyleShape points={[[x, l.frontY], [right, l.frontY], [right, l.frontY + l.frontHeight - BAY.shoulder], [mid, l.frontY + l.frontHeight], [x, l.frontY + l.frontHeight - BAY.shoulder]]} color={mixHex(colors[index], theme.colors.surface, .72)} treatment={treatment}><TextLines textLines={stage.front} x={mid} y={l.frontY + (l.frontHeight - stage.front.height - BAY.shoulder) / 2} anchor="middle" /></StyleShape>
        <Connector x1={mid} y1={l.backY - 5} x2={mid} y2={l.frontY + l.frontHeight + 5} head={{ length: 7, halfWidth: 3.5 }} />
        <StyleShape points={[[x, l.backY + BAY.shoulder], [mid, l.backY], [right, l.backY + BAY.shoulder], [right, l.backY + l.backHeight], [x, l.backY + l.backHeight]]} color={mixHex(colors[index], theme.colors.surface, .72)} treatment={treatment}><TextLines textLines={stage.back} x={mid} y={l.backY + (l.backHeight - stage.back.height + BAY.shoulder) / 2} anchor="middle" /></StyleShape>
      </g>;
    })}
  </g>;
}
