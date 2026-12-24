import React from "react";
import { englishLabels, TYPE_SCALE, styleText, Marker, TextLines, TitleBlock, ColorScale, wrapLines, wrapTitleBlock, measureMarkerLabel, measureColorScale, amountFormatter, useTheme, mixHex, evenCeil } from "svgdiagram-ai/kit";
import { COUNTRIES, MAP_SIZE } from "./geography.js";

const MAP=Object.freeze({margin:18,ledgerGap:30,keyGap:12,rowGap:14,headingGap:22,scaleGap:20});
export function layoutCountryValues(parameters,measureText, options = {}, localize = englishLabels){
 const known=parameters.nodes.filter(node=>node.value!==null).map(node=>node.value),low=known.length?Math.min(...known):null,high=known.length?Math.max(...known):null,format=amountFormatter(known.length?known:[0], undefined, localize.language);
 const wrap=(text,style,width)=>wrapLines(text,{style,maxWidth:width,wordCap:Infinity,measureText});
 const heading=wrapTitleBlock({title:parameters.valueLabel,description:parameters.unit},{maxWidth:260,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.small,gap:6}});
 const rows=parameters.nodes.map(node=>{const country=COUNTRIES.find(country=>country.id===node.id);return{...node,country,name:wrap(localize(country.name),TYPE_SCALE.bodyStrong,160),valueText:wrap(node.value===null?parameters.label:format(node.value),styleText(options).title,150)};});
 const keyLabels=COUNTRIES.map(country=>measureMarkerLabel(country.key,{size:'lg',measureText}));
 const label=wrap(parameters.label,TYPE_SCALE.small,220),colorScale=low!==null&&low!==high?measureColorScale({low:format(low),high:format(high)},{measureText}):null,constant=low!==null&&low===high?wrap(format(low),TYPE_SCALE.smallStrong,180):null;
 const rowHeight=Math.max(...rows.map(row=>Math.max(row.name.height,row.valueText.height)))+MAP.rowGap;
 const nameWidth=Math.max(...rows.map(row=>row.name.width)),valueWidth=Math.max(...rows.map(row=>row.valueText.width)),ledgerWidth=evenCeil(Math.max(heading.width,nameWidth+valueWidth+MAP.keyGap+30,colorScale?.width??0,(constant?.width??0)+24,label.width+24));
 const ledgerX=MAP.margin+MAP_SIZE.width+MAP.ledgerGap,rowY=MAP.margin+heading.height+MAP.headingGap;
 const scaleY=rowY+rows.length*rowHeight+MAP.scaleGap,missingY=scaleY+(colorScale?.height??constant?.height??0)+(known.length?16:0),ledgerHeight=missingY+label.height+MAP.margin;
 return{countries:COUNTRIES.map((country,index)=>({...country,value:parameters.nodes.find(node=>node.id===country.id).value,keyLabel:keyLabels[index]})),rows,keyLabels,low,high,heading,label,colorScale,constant,rowHeight,rowY,ledgerX,ledgerWidth,scaleY,missingY,width:evenCeil(ledgerX+ledgerWidth+MAP.margin),height:evenCeil(Math.max(MAP_SIZE.height+MAP.margin*2,ledgerHeight))};
}
export function CountryValuesBody({layout:l}){const theme=useTheme(),lowColor=mixHex(theme.colors.accent,theme.colors.surface,.9),highColor=mixHex(theme.colors.accent,theme.colors.surface,.25),constantColor=mixHex(theme.colors.accent,theme.colors.surface,.55);const fill=value=>value===null?theme.colors.soft:l.low===l.high?constantColor:mixHex(lowColor,highColor,(value-l.low)/(l.high-l.low));return <g>
 <g transform={`translate(${MAP.margin} ${MAP.margin})`}>
  {l.countries.map(country=><path key={country.id} d={country.polygons.map(rings=>rings.map(ring=>`M${ring.map(point=>point.join(' ')).join('L')}Z`).join(' ')).join(' ')} fillRule="evenodd" fill={fill(country.value)} stroke={theme.colors.line} strokeWidth={1}/>)}
  {l.countries.map(country=><Marker key={country.id} x={country.anchor[0]} y={country.anchor[1]} label={country.keyLabel} size="lg" kind="hollow" color={theme.colors.muted}/>)}
 </g>
 <TitleBlock titleBlock={l.heading} x={l.ledgerX} y={MAP.margin}/>
 {l.rows.map((row,index)=>{const y=l.rowY+index*l.rowHeight;return <g key={row.id}><TextLines textLines={l.keyLabels[COUNTRIES.findIndex(country=>country.id===row.id)].text} x={l.ledgerX} y={y}/><TextLines textLines={row.name} x={l.ledgerX+26} y={y}/><TextLines textLines={row.valueText} x={l.ledgerX+l.ledgerWidth} y={y} anchor="end"/></g>;})}
 {l.colorScale&&<ColorScale colorScale={l.colorScale} x={l.ledgerX} y={l.scaleY} lowColor={lowColor} highColor={highColor}/>}
 {l.constant&&<g><rect x={l.ledgerX} y={l.scaleY+3} width={10} height={10} rx={2} fill={constantColor}/><TextLines textLines={l.constant} x={l.ledgerX+22} y={l.scaleY}/></g>}
 <rect x={l.ledgerX} y={l.missingY+3} width={10} height={10} rx={2} fill={theme.colors.soft} stroke={theme.colors.line} strokeWidth={1}/><TextLines textLines={l.label} x={l.ledgerX+22} y={l.missingY}/>
 </g>;}
