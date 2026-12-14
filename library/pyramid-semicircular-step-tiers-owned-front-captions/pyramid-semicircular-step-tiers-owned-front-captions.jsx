import React from "react";
import { TYPE_SCALE, styleText, TitleBlock, StyleSolid, wrapTitleBlock, prismFaces, isometricProjection, diagonalFloorPoint, styleGeometry, useTheme, mixHex, evenCeil, visibleParts, TextFitError } from "svgdiagram-ai/kit";
const TIERS=Object.freeze({textWidth:184,inset:18,step:48,margin:18,roofRatio:.48});
export function layoutSemicircularTiers(parameters,measureText, options = {}){
 const blocks=parameters.levels.map(level=>wrapTitleBlock(level,{maxWidth:TIERS.textWidth,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.body,gap:6}}));
 const inner=evenCeil(Math.max(126,...blocks.map(block=>block.width/2+TIERS.inset))),rise=evenCeil(Math.max(...blocks.map(block=>block.height))+TIERS.inset*2),outer=inner+TIERS.step*2,cx=outer+TIERS.margin,top=outer*TIERS.roofRatio+TIERS.margin;
 const layers=blocks.map((block,index)=>{const radius=inner+index*TIERS.step,y=top+index*rise,points=Array.from({length:65},(_,i)=>{const angle=Math.PI+i*Math.PI/64;return[cx+radius*Math.cos(angle),y+radius*TIERS.roofRatio*Math.sin(angle)];}),faces=prismFaces(isometricProjection({x:0,y:rise,unitX:1,unitZ:1}),points.map(([x,y])=>diagonalFloorPoint([x,y*Math.sqrt(3)])),0,rise),center=[cx,y+rise/2],box=[[cx-block.width/2-8,center[1]-block.height/2-8],[cx+block.width/2+8,center[1]-block.height/2-8],[cx+block.width/2+8,center[1]+block.height/2+8],[cx-block.width/2-8,center[1]+block.height/2+8]],front=faces.sides.find(face=>!visibleParts(box,[face.points]).length);
 if(!front)throw new TextFitError('The complete caption must fit the tier front face');
 return{block,index,radius,faces,center,box,facing:front.facing};});
 return{layers:layers.toReversed(),width:evenCeil(outer*2+TIERS.margin*2),height:evenCeil(top+rise*3+TIERS.margin)};
}
export function SemicircularTiersBody({layout:l}){const theme=useTheme(),treatment=styleGeometry({cardFill:'solid',borderWeight:'none',shadow:'none'});return <g>{l.layers.map(layer=><StyleSolid key={layer.index} faces={layer.faces} color={mixHex(theme.colors.accent,theme.colors.surface,.20+layer.index*.18)} treatment={treatment} labels={{[layer.facing]:<TitleBlock titleBlock={layer.block} x={layer.center[0]} y={layer.center[1]-layer.block.height/2} anchor="middle"/>}}/>)}</g>;}
