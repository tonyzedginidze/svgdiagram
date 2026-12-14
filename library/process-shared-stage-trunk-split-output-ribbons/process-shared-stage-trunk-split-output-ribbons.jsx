import React from "react";
import { TYPE_SCALE, styleText, Connector, StyleShape, TitleBlock, TextLines, wrapTitleBlock, wrapLines, styleGeometry, useTheme, itemColors, mixHex, evenCeil } from "svgdiagram-ai/kit";

const TRUNK = Object.freeze({ stageWidth: 106, inset: 16, band: 22, bandGap: 3, fan: 112, outputWidth: 150, outputGap: 14, tip: 20, margin: 18, labelGap: 12 });

export function layoutSplitTrunk(parameters, measureText, options = {}) {
  const stages = parameters.stages.map((stage) => ({ title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: TRUNK.stageWidth, wordCap: Infinity, measureText }), description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: TRUNK.stageWidth, wordCap: Infinity, measureText }) }));
  const outputs = parameters.outputs.map((output) => wrapTitleBlock(output, { maxWidth: TRUNK.outputWidth, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: 6 } }));
  const stageWidth = evenCeil(Math.max(TRUNK.stageWidth, ...stages.flatMap(({ title, description }) => [title.width, description.width])) + TRUNK.inset * 2);
  const outputWidth = evenCeil(Math.max(TRUNK.outputWidth, ...outputs.map(({ width }) => width)) + TRUNK.inset * 3 + TRUNK.tip);
  const outputHeight = evenCeil(Math.max(...outputs.map(({ height }) => height)) + TRUNK.inset * 2);
  const fanHeight = outputs.length * outputHeight + (outputs.length - 1) * TRUNK.outputGap;
  const trunkHeight = outputs.length * TRUNK.band + (outputs.length - 1) * TRUNK.bandGap;
  const titleHeight = Math.max(...stages.map(({ title }) => title.height));
  const descriptionHeight = Math.max(...stages.map(({ description }) => description.height));
  const topReserve = TRUNK.margin + titleHeight + TRUNK.labelGap;
  const bottomReserve = TRUNK.margin + descriptionHeight + TRUNK.labelGap;
  const height = evenCeil(Math.max(fanHeight + TRUNK.margin * 2, topReserve + trunkHeight + bottomReserve));
  const trunkTop = Math.max(topReserve, Math.min((height - trunkHeight) / 2, height - bottomReserve - trunkHeight)), fanTop = (height - fanHeight) / 2;
  const rootX = TRUNK.margin, splitX = rootX + stages.length * stageWidth, outputX = splitX + TRUNK.fan;
  return { stages, outputs: outputs.map((block,index)=>{const top=fanTop+index*(outputHeight+TRUNK.outputGap),sourceTop=trunkTop+index*(TRUNK.band+TRUNK.bandGap),edge=(lower,reverse)=>Array.from({length:41},(_,j)=>{const t=(reverse?40-j:j)/40,s=t*t*(3-2*t),start=sourceTop+(lower?TRUNK.band:0),end=top+(lower?outputHeight:0);return[splitX+TRUNK.fan*t,start+(end-start)*s];});return{block,top,sourceTop,points:[[rootX,sourceTop],...edge(false,false),[outputX+outputWidth-TRUNK.tip,top],[outputX+outputWidth,top+outputHeight/2],[outputX+outputWidth-TRUNK.tip,top+outputHeight],...edge(true,true),[rootX,sourceTop+TRUNK.band]]};}), rootX, splitX, outputX, trunkTop, trunkHeight, stageWidth, outputWidth, outputHeight, titleY: trunkTop - titleHeight - TRUNK.labelGap, descriptionY: trunkTop + trunkHeight + TRUNK.labelGap, width: outputX + outputWidth + TRUNK.margin, height };
}

export function SplitTrunkBody({ layout: l }) {
  const theme = useTheme(), colors = itemColors(l.outputs.length, { colors: "palette", palette: theme.colors.palette });
  const treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {l.outputs.map((output, index) => {
      const center = output.top + l.outputHeight / 2;
      return <g key={index}>
        <StyleShape points={output.points} color={mixHex(colors[index],theme.colors.surface,.62)} treatment={treatment} radius={0}><TitleBlock titleBlock={output.block} x={l.outputX + TRUNK.inset} y={center - output.block.height / 2} /></StyleShape>
      </g>;
    })}
    {l.stages.map((stage, index) => {
      const left = l.rootX + index * l.stageWidth, center = left + l.stageWidth / 2;
      return <g key={index}>
        <TextLines textLines={stage.title} x={center} y={l.titleY} anchor="middle" />
        <TextLines textLines={stage.description} x={center} y={l.descriptionY} anchor="middle" />
        {index > 0 && <Connector x1={left} y1={l.trunkTop - 4} x2={left} y2={l.trunkTop + l.trunkHeight + 4} lineWidth={1} />}
        <Connector x1={center - 14} y1={l.trunkTop + l.trunkHeight / 2} x2={center + 14} y2={l.trunkTop + l.trunkHeight / 2} head={{ length: 6, halfWidth: 3 }} lineWidth={1} />
      </g>;
    })}
  </g>;
}
