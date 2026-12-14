import React from "react";
import {TYPE_SCALE, itemColors, styleText,TitleBlock,wrapTitleBlock,sectorPath,scopedId,useTheme,mixHex,evenCeil} from "svgdiagram-ai/kit";
const RING=Object.freeze({band:30,overlap:18,inset:12,margin:18});
export function layoutMutualRings(parameters,measureText, options = {}){
 const blocks=parameters.nodes.map(node=>wrapTitleBlock(node,{maxWidth:130,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.small,gap:7}}));
 const inner=evenCeil(Math.max(96,...blocks.map(b=>Math.hypot(b.width/2+RING.inset,b.height/2+RING.inset)+RING.band+RING.overlap+4))),outer=inner+RING.band,distance=inner*2-RING.overlap,span=distance*Math.sqrt(3)/2;
 const nodes=blocks.map((block,index)=>({block,x:index===0?0:index===1?distance/2:-distance/2,y:index===0?0:span,cuts:[]}));
 const center=[0,span*2/3],middle=(inner+outer)/2;
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),h=Math.sqrt(middle*middle-d*d/4),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,points=[[mx-dy/d*h,my+dx/d*h],[mx+dy/d*h,my-dx/d*h]],point=points.sort((p,q)=>Math.hypot(q[0]-center[0],q[1]-center[1])-Math.hypot(p[0]-center[0],p[1]-center[1]))[0],angle=Math.atan2(point[0]-a.x,-(point[1]-a.y))*180/Math.PI;
  nodes[j].cuts.push({owner:i,start:angle-22,end:angle+22});
 }
 return{nodes,inner,outer,distance,offset:[outer+distance/2+RING.margin,outer+RING.margin],width:evenCeil(outer*2+distance+RING.margin*2),height:evenCeil(outer*2+span+RING.margin*2)};
}
export function MutualRingsBody({layout:l}){const theme=useTheme(),colors=itemColors(l.nodes.length,{colors:'palette',palette:theme.colors.palette}).map(color=>mixHex(color,theme.colors.surface,.34)),arc=(node,start,end,inset=0)=>sectorPath({cx:node.x+l.offset[0],cy:node.y+l.offset[1],inner:l.inner-inset,outer:l.outer+inset,start,end}),maskId=i=>scopedId('mutual-ring-weave',[l.inner,l.outer,i]);return <g><defs>{l.nodes.filter(n=>n.cuts.length).map(node=>{const index=l.nodes.indexOf(node);return <mask key={index} id={maskId(index)} maskUnits="userSpaceOnUse" x={0} y={0} width={l.width} height={l.height}><rect width={l.width} height={l.height} fill="white"/>{node.cuts.map(cut=><path key={cut.owner} d={arc(l.nodes[cut.owner],cut.start,cut.end,4)} fill="black"/>)}</mask>;})}</defs>{l.nodes.map((node,index)=><path key={index} d={arc(node,0,360)} fill={colors[index]} mask={node.cuts.length?`url(#${maskId(index)})`:undefined}/>)}{l.nodes.map((node,index)=><TitleBlock key={index} titleBlock={node.block} x={node.x+l.offset[0]} y={node.y+l.offset[1]-node.block.height/2} anchor="middle"/>)}</g>;}
