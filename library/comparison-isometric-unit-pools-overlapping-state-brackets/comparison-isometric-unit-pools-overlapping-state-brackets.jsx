import React from "react";
import { TYPE_SCALE, styleText, StyleSolid, TextLines, Marker, Bracket, boxFaces, isometricProjection, isometricPaintOrder, wrapLines, measureBracket, useTheme, itemColors, mixHex, evenCeil, roundCoordinate, styleGeometry, scopedId } from "svgdiagram-ai/kit";

const POOL=Object.freeze({cube:30,pitch:32,columns:4,gap:28,padding:16,labelWidth:140,margin:18,bracketGap:18,keyGap:24});
const CUBE_FACES=boxFaces(isometricProjection({x:0,y:0,unitX:1,unitZ:1}),[0,0,0],[POOL.cube,POOL.cube,POOL.cube]);
export function layoutUnitPools(parameters,measureText,options={}){
 const wrap=(text,style,width)=>wrapLines(text,{style,maxWidth:width,wordCap:Infinity,measureText});
 const groups=["removed","retained","added"].map(kind=>{const group=parameters.groups.find(group=>group.kind===kind),name=wrap(group.name,styleText(options).title,POOL.labelWidth),count=wrap(String(group.value),TYPE_SCALE.display,POOL.labelWidth);const columns=Math.min(POOL.columns,Math.max(1,group.value)),rows=Math.max(1,Math.ceil(group.value/POOL.columns));const cubeWidth=(columns+rows)*POOL.pitch-4;return{...group,name,count,columns,rows,width:evenCeil(Math.max(cubeWidth,name.width,count.width)+POOL.padding*2)};});
 let cursor=POOL.margin;groups.forEach(group=>{group.x=cursor;cursor+=group.width+POOL.gap;});
 const before=groups[0].value+groups[1].value,after=groups[1].value+groups[2].value;
 const beforeText=wrap(`${parameters.beforeLabel} · ${before}`,styleText(options).title,groups[1].x+groups[1].width-groups[0].x),afterText=wrap(`${parameters.afterLabel} · ${after}`,styleText(options).title,groups[2].x+groups[2].width-groups[1].x);
 const extra=evenCeil(Math.max(0,beforeText.width-(groups[1].x+groups[1].width-groups[0].x),afterText.width-(groups[2].x+groups[2].width-groups[1].x)));
 groups[1].width+=extra;groups[2].x+=extra;cursor+=extra;
 const previous=measureBracket({label:beforeText},{length:groups[1].x+groups[1].width-groups[0].x,shape:"square",side:"top"}),current=measureBracket({label:afterText},{length:groups[2].x+groups[2].width-groups[1].x,shape:"square",side:"bottom"});
 const plotY=POOL.margin+previous.reach+POOL.bracketGap;
 const maximumRows=Math.max(...groups.map(group=>group.rows));
 const gridHeight=(POOL.columns+maximumRows)*POOL.pitch/Math.sqrt(3)+POOL.cube;
 const groupLabelY=plotY+gridHeight+12;
 for(const group of groups){const project=isometricProjection({x:group.x+(group.width-(group.columns-group.rows)*POOL.pitch)/2,y:plotY+POOL.cube,unitX:1,unitZ:1});const cubes=Array.from({length:group.value},(_,index)=>({at:[(index%POOL.columns)*POOL.pitch,Math.floor(index/POOL.columns)*POOL.pitch,0],size:[POOL.cube,POOL.cube,POOL.cube]}));group.cubes=isometricPaintOrder(cubes).map(cube=>({...cube,translation:project(cube.at)}));group.center=group.x+group.width/2;}
 const labelHeight=Math.max(...groups.map(group=>group.name.height+6+group.count.height));
 const afterY=groupLabelY+labelHeight+POOL.bracketGap,keyY=afterY+current.reach+POOL.keyGap,key=wrap(`= 1 ${parameters.unit}`,TYPE_SCALE.body,260);
 const keyFaces=boxFaces(isometricProjection({x:POOL.margin+POOL.cube,y:keyY+POOL.cube,unitX:1,unitZ:1}),[0,0,0],[POOL.cube,POOL.cube,POOL.cube]);
 return{groups,cubeFaces:CUBE_FACES,before,after,previous,current,plotY,groupLabelY,afterY,key,keyY,keyFaces,width:evenCeil(Math.max(cursor-POOL.gap+POOL.margin,POOL.margin*2+POOL.cube*2+12+key.width)),height:evenCeil(keyY+POOL.cube*2/Math.sqrt(3)+POOL.cube+POOL.margin)};
}
export function UnitPoolsBody({layout:l,options={}}){
 const theme=useTheme(),colors=itemColors(3,{colors:"palette",palette:options.palette??theme.colors.palette}),treatment=styleGeometry({cardFill:"solid",borderWeight:"none",shadow:"none"});
 const prototypes=l.groups.map((group,index)=>{if(!group.cubes.length)return null;const color=mixHex(colors[index],theme.colors.surface,.5);return{color,id:scopedId("unit-pool-cube",[POOL.cube,group.kind,color,theme.mode,theme.colors.surface,theme.colors.strong,theme.material.finish,theme.material.depth,treatment.options.cardFill,treatment.options.borderWeight,treatment.options.shadow])};});
 return <g>
  {prototypes.some(Boolean)&&<defs>{prototypes.filter(Boolean).map(prototype=><g key={prototype.id} id={prototype.id}><StyleSolid faces={l.cubeFaces} color={prototype.color} treatment={treatment}/></g>)}</defs>}
  <Bracket lineWidth={2} textColor={theme.colors.strong} bracket={l.previous} x={l.groups[0].x} y={l.plotY-POOL.bracketGap}/>
  {l.groups.map((group,index)=><g key={group.kind}>
   {group.cubes.map((cube,position)=><use key={position} href={`#${prototypes[index].id}`} transform={`translate(${roundCoordinate(cube.translation[0])} ${roundCoordinate(cube.translation[1])})`}/>)}
   {group.value===0&&<Marker x={group.center} y={l.plotY+40} size="sm" kind="hollow" color={colors[index]}/>}
   <TextLines textLines={group.name} x={group.center} y={l.groupLabelY} anchor="middle"/><TextLines textLines={group.count} x={group.center} y={l.groupLabelY+group.name.height+6} anchor="middle"/>
  </g>)}
  <Bracket lineWidth={2} textColor={theme.colors.strong} bracket={l.current} x={l.groups[1].x} y={l.afterY}/>
  <StyleSolid faces={l.keyFaces} color={mixHex(theme.colors.muted,theme.colors.surface,.65)} treatment={treatment}/><TextLines textLines={l.key} x={POOL.margin+POOL.cube*2+12} y={l.keyY+POOL.cube/2}/>
 </g>;
}
