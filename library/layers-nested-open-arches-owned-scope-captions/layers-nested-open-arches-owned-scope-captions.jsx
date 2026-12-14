import React from "react";
import { TYPE_SCALE, styleText, StyleSolid, prismFaces, diagonalFloorPoint, isometricProjection, unionParts, TitleBlock, wrapTitleBlock, visibleParts, TextFitError, useTheme, itemColors, mixHex, styleGeometry, evenCeil } from "svgdiagram-ai/kit";
const ARCH=Object.freeze({margin:18,gap:12,leg:32,inset:12,samples:80});
export function layoutNestedArches(parameters,measureText, options = {}){
 const blocks=parameters.layers.map(layer=>wrapTitleBlock(layer,{maxWidth:180,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.body,gap:6}}));
 const band=evenCeil(Math.max(...blocks.map(b=>b.height))+54);
 const arc=(radius,height)=>Array.from({length:ARCH.samples+1},(_,i)=>{const a=Math.PI+i*Math.PI/ARCH.samples;return[radius*Math.cos(a),height*Math.sin(a)];});
 const shape=(inner,outer,innerY,outerY)=>[[-outer,ARCH.leg],...arc(outer,outerY),[outer,ARCH.leg],[inner,ARCH.leg],...arc(inner,innerY).reverse(),[-inner,ARCH.leg]];
 let start=90,layers;
 for(;start<=600;start+=8){layers=blocks.map((block,i)=>{const inner=start+i*(56+ARCH.gap),outer=inner+56,innerY=34+i*(band+ARCH.gap),outerY=innerY+band,y=-(innerY+outerY)/2-block.height/2,points=shape(inner,outer,innerY,outerY),w=block.width/2+ARCH.inset,h=ARCH.inset,box=[[-w,y-h],[w,y-h],[w,y+block.height+h],[-w,y+block.height+h]];return{block,inner,outer,innerY,outerY,y,points,box,fits:visibleParts(box,[points]).length===0};});if(layers.every(n=>n.fits))break;}
 if(layers.some(n=>!n.fits))throw new TextFitError('Complete scope captions do not fit their own arch crowns');
 const project=isometricProjection({x:0,y:16,unitX:1,unitZ:1});for(const layer of layers){layer.faces=prismFaces(project,layer.points.map(([x,y])=>diagonalFloorPoint([x,y*Math.sqrt(3)])),0,16);layer.faces.sides=unionParts(layer.faces.sides.map(side=>side.points)).flatMap(rings=>{if(rings.length!==1)throw new Error('An arch wall must have one exterior');return[{facing:'round',points:rings[0]}];});}const radius=layers.at(-1).outer,top=layers.at(-1).outerY;return{layers,radius,offset:[radius+ARCH.margin,top+ARCH.margin],width:evenCeil(radius*2+ARCH.margin*2),height:evenCeil(top+ARCH.leg+16+ARCH.margin*2)};
}
export function NestedArchesBody({layout:l}){const theme=useTheme(),colors=itemColors(3,{colors:'palette',palette:theme.colors.palette}),treatment=styleGeometry({cardFill:'solid',borderWeight:'none',shadow:'none'});return <g transform={`translate(${l.offset[0]} ${l.offset[1]})`}>{l.layers.map((layer,i)=><StyleSolid key={i} faces={layer.faces} color={mixHex(colors[i],theme.colors.surface,.58)} treatment={treatment} labels={{top:<TitleBlock titleBlock={layer.block} x={0} y={layer.y} anchor="middle"/>}}/>)}</g>;}
