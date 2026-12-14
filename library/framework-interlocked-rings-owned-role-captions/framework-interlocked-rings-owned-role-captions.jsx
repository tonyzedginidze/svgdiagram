import React from "react";
import { TYPE_SCALE, itemColors, styleText, TitleBlock, wrapTitleBlock, useTheme, mixHex, sectorPath, scopedId, evenCeil } from "svgdiagram-ai/kit";
const RINGS=Object.freeze({margin:16,depth:12,band:44,overlap:18,inset:10});
export function layoutLinkedRings(parameters,measureText, options = {}){
 const blocks=parameters.nodes.map(node=>wrapTitleBlock(node,{maxWidth:120,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.body,gap:8}})),inner=evenCeil(Math.max(88,...blocks.map(block=>Math.max(block.width/2+RINGS.overlap+RINGS.band+RINGS.inset,Math.hypot(block.width/2+RINGS.inset,block.height/2+RINGS.inset))))),outer=inner+RINGS.band,pitch=inner*2-RINGS.overlap,cy=outer+RINGS.margin;
 return{nodes:blocks.map((block,i)=>({block,cx:outer+RINGS.margin+i*pitch})),inner,outer,pitch,cy,crossing:Math.asin(pitch/(2*(inner+RINGS.band/2)))*180/Math.PI,width:evenCeil(outer*2+pitch*2+RINGS.margin*2),height:evenCeil(cy*2+RINGS.depth)};
}
export function LinkedRingsBody({layout:l}){
 const theme=useTheme(),colors=itemColors(l.nodes.length,{colors:'palette',palette:theme.colors.palette}).map(color=>mixHex(color,theme.colors.surface,.24)),arc=(node,start,end,inset=0)=>sectorPath({cx:node.cx,cy:l.cy,inner:l.inner-inset,outer:l.outer+inset,start,end}),maskId=i=>scopedId('linked-ring-crossing',[l.inner,l.outer,l.pitch,i]);
 const rings=(depth)=> <g transform={`translate(0 ${depth})`}>{l.nodes.map((node,i)=><path key={i} d={arc(node,0,360)} fill={depth?mixHex(colors[i],theme.colors.strong,.24):colors[i]} mask={i?`url(#${maskId(i)})`:undefined}/>)}</g>;
 return <g><defs>{l.nodes.slice(1).map((node,i)=><mask key={i} id={maskId(i+1)} maskUnits="userSpaceOnUse" x={0} y={0} width={l.width} height={l.height}><rect width={l.width} height={l.height} fill="white"/><path d={arc(l.nodes[i],l.crossing-21,l.crossing+21,4)} fill="black"/></mask>)}</defs>{rings(RINGS.depth)}{rings(0)}{l.nodes.map((node,i)=><TitleBlock key={i} titleBlock={node.block} x={node.cx} y={l.cy-node.block.height/2} anchor="middle"/>)}</g>;
}
