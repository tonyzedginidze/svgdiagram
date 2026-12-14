import React from "react";
import {TYPE_SCALE, itemColors, styleText,TitleBlock,StyleShape,wrapTitleBlock,visibleParts,TextFitError,styleGeometry,useTheme,mixHex,evenCeil} from "svgdiagram-ai/kit";
const CONE=Object.freeze({inset:18,margin:18,depth:.25});
export function layoutInvertedCone(parameters,measureText, options = {}){
 const blocks=parameters.levels.map(level=>wrapTitleBlock(level,{maxWidth:190,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.body,gap:7}}));
 let radius=100,tiers,pitch,height;
 for(;radius<=1600;radius+=4){pitch=evenCeil(Math.max(Math.max(...blocks.map(block=>block.height))+CONE.inset*2+radius*CONE.depth/(blocks.length+1),radius*.35));height=pitch*(blocks.length+1);
  const tangent=Math.asin(radius*CONE.depth/height),at=y=>radius*(1-y/height),arc=y=>Array.from({length:81},(_,j)=>{const angle=Math.PI-tangent-(Math.PI-2*tangent)*j/80,r=at(y);return[r*Math.cos(angle),y+r*CONE.depth*Math.sin(angle)];});
  tiers=blocks.map((block,index)=>{const top=index*pitch,bottom=index===blocks.length-1?height:(index+1)*pitch,points=[...arc(top),...arc(bottom).toReversed()],y=top+at(top)*CONE.depth+CONE.inset,box=[[-block.width/2-6,y-6],[block.width/2+6,y-6],[block.width/2+6,y+block.height+6],[-block.width/2-6,y+block.height+6]];return{block,points,y,box};});
  if(tiers.every(tier=>!visibleParts(tier.box,[tier.points]).length))break;
 }
 if(radius>1600)throw new TextFitError('Complete hierarchy captions cannot fit their curved tier faces');
 const cap=Array.from({length:120},(_,i)=>{const a=i*Math.PI/60;return[radius*Math.cos(a),radius*CONE.depth*Math.sin(a)];});
 return{tiers,cap,radius,pitch,offset:[radius+CONE.margin,radius*CONE.depth+CONE.margin],width:evenCeil(radius*2+CONE.margin*2),height:evenCeil(height+radius*CONE.depth+CONE.margin*2)};
}
export function InvertedConeBody({layout:l}){const theme=useTheme(),colors=itemColors(l.tiers.length,{colors:'palette',palette:theme.colors.palette}),treatment=styleGeometry({cardFill:'solid',borderWeight:'none',shadow:'none'});return <g transform={`translate(${l.offset[0]} ${l.offset[1]})`}><StyleShape points={l.cap} radius={0} color={mixHex(colors[0],theme.colors.surface,.79)} treatment={treatment}/>{l.tiers.map((tier,index)=><StyleShape key={index} points={tier.points} radius={0} color={mixHex(colors[index],theme.colors.surface,.52)} treatment={treatment} light="upright"><TitleBlock titleBlock={tier.block} x={0} y={tier.y} anchor="middle"/></StyleShape>)}</g>;}
