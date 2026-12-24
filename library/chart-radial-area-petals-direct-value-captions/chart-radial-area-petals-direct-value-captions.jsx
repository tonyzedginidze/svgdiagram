import React from "react";
import { englishLabels, TYPE_SCALE, styleText, TextLines, wrapLines, useTheme, itemColors, mixHex, textOn, amountFormatter, sectorPath, pointOnCircle, intersectParts, visibleParts, TextFitError, evenCeil } from "svgdiagram-ai/kit";
const PETALS=Object.freeze({inner:44,outer:142,halfAngle:34,gap:18,margin:18});
export function layoutAreaPetals(parameters,measureText,options={}, localize = englishLabels){
 const wrap=(text,style,width)=>wrapLines(text,{style,maxWidth:width,wordCap:Infinity,measureText});
 const unit=wrap(parameters.unit,TYPE_SCALE.smallStrong,74),format=amountFormatter(parameters.nodes.map(node=>node.value), undefined, localize.language),peak=Math.max(...parameters.nodes.map(node=>node.value));
 const inner=Math.max(PETALS.inner,Math.hypot(unit.width/2+8,unit.height/2+8));
 const entries=parameters.nodes.map((node,i)=>({...node,label:wrap(node.label,styleText(options).title,124),valueText:wrap(format(node.value),TYPE_SCALE.display,170),angle:i*90}));
 let outer=Math.max(PETALS.outer,inner+86),nodes;
 for(;outer<=1600;outer+=4){
  nodes=entries.map(node=>{
   const radius=peak?Math.sqrt(inner*inner+node.value/peak*(outer*outer-inner*inner)):inner;
   if(node.value>0&&radius-inner<.05)throw new TextFitError('A positive petal area is below the coordinate resolution');
   const points=node.value?[
    ...Array.from({length:65},(_,j)=>pointOnCircle({cx:0,cy:0,radius,angle:node.angle-PETALS.halfAngle+2*PETALS.halfAngle*j/64})),
    ...Array.from({length:65},(_,j)=>pointOnCircle({cx:0,cy:0,radius:inner,angle:node.angle+PETALS.halfAngle-2*PETALS.halfAngle*j/64}))
   ]:[];
   const [valueX,valueY]=pointOnCircle({cx:0,cy:0,radius:(inner+radius)/2,angle:node.angle});
   const valueBox=[[valueX-node.valueText.width/2-8,valueY-node.valueText.height/2-8],[valueX+node.valueText.width/2+8,valueY-node.valueText.height/2-8],[valueX+node.valueText.width/2+8,valueY+node.valueText.height/2+8],[valueX-node.valueText.width/2-8,valueY+node.valueText.height/2+8]];
   return{...node,radius,points,valueX,valueY,valueBox,width:node.value?node.label.width:Math.max(node.label.width,node.valueText.width),height:node.label.height+(node.value?0:6+node.valueText.height)};
  });
  if(nodes.every(node=>!node.value||!visibleParts(node.valueBox,[node.points]).length))break;
 }
 if(outer>1600)throw new TextFitError('Every positive count must fit inside its exact proportional petal');
 const positions=nodes.map((node,i)=>{const reach=node.radius+PETALS.gap;if(i===0)return[0,-reach-node.height];if(i===1)return[reach+node.width/2,-node.height/2];if(i===2)return[0,reach];return[-reach-node.width/2,-node.height/2];});
 const boxes=nodes.map((node,i)=>{const[x,y]=positions[i];return[[x-node.width/2-4,y-4],[x+node.width/2+4,y-4],[x+node.width/2+4,y+node.height+4],[x-node.width/2-4,y+node.height+4]];});
 for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++){if(nodes[j].points.length&&intersectParts(boxes[i],nodes[j].points).length)throw new TextFitError('A direct caption crosses a value petal');if(i<j&&intersectParts(boxes[i],boxes[j]).length)throw new TextFitError('Direct category captions collide');}
 const corners=[...nodes.flatMap(node=>node.points),...boxes.flat(),[-inner,-inner],[inner,inner]],left=Math.min(...corners.map(p=>p[0])),right=Math.max(...corners.map(p=>p[0])),top=Math.min(...corners.map(p=>p[1])),bottom=Math.max(...corners.map(p=>p[1])),cx=PETALS.margin-left,cy=PETALS.margin-top;
 return{nodes:nodes.map((node,i)=>({...node,x:positions[i][0]+cx,y:positions[i][1]+cy,valueX:node.valueX+cx,valueY:node.valueY+cy})),unit,inner,outer,cx,cy,width:evenCeil(right-left+PETALS.margin*2),height:evenCeil(bottom-top+PETALS.margin*2)};
}
export function AreaPetalsBody({layout:l,options={}}){const theme=useTheme(),colors=itemColors(4,{...options,accent:options.accent??theme.colors.accent,palette:options.palette??theme.colors.palette});return <g>{l.nodes.map((node,i)=>{const fill=mixHex(colors[i],theme.colors.surface,.25);return <g key={i}>{node.value>0&&<path d={sectorPath({cx:l.cx,cy:l.cy,inner:l.inner,outer:node.radius,start:node.angle-PETALS.halfAngle,end:node.angle+PETALS.halfAngle})} fill={fill}/>}<TextLines textLines={node.label} x={node.x} y={node.y} anchor="middle"/><TextLines textLines={node.valueText} x={node.value?node.valueX:node.x} y={node.value?node.valueY-node.valueText.height/2:node.y+node.label.height+6} anchor="middle" textColor={node.value?textOn(fill):undefined}/></g>;})}<TextLines textLines={l.unit} x={l.cx} y={l.cy-l.unit.height/2} anchor="middle"/></g>;}
