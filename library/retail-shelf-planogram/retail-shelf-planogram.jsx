import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, amountFormatter, measureLines, mixHex, seriesColors, styleText, sumAmountProducts, useTheme,
} from "svgdiagram-ai/kit";


function Pack({x,base,w,kind,ink,paper,dark}){
  const minor=mixHex(ink,paper,.66),edge=mixHex(ink,dark,.25);
  return <g transform={`translate(${x+w*.045} ${base}) scale(${w*.91/24} 1)`}>
    {kind==="bottle"?<g>
      <path d="M8 -49h8v7c0 5 7 7 7 15v23q0 3-3 3H4q-3 0-3-3v-23c0-8 7-10 7-15z" fill={minor} stroke={edge} strokeWidth={.85}/>
      <path d="M7.5 -51h9v4h-9z" fill={edge}/><path d="M1.4 -25q10 2 21.2 0v15q-11 2-21.2 0z" fill={ink}/>
      <path d="M4 -24v11M10 -43v3" stroke={paper} opacity={.65}/></g>:
    kind==="carton"?<g>
      <path d="M1 -39l4 -9h13l5 9v38H1Z" fill={minor} stroke={edge} strokeWidth={.85}/>
      <path d="M5 -48l3 8h15l-5-8Z M17 -39h6v38h-6Z" fill={ink}/>
      <path d="M1 -29l16 -5v16L1 -13Z" fill={ink}/><path d="M5 -50h13v3H5Z" fill={edge}/></g>:
    <g><path d="M1 -35q0 -3 11 -3t11 3v32q0 3-11 3T1 -3Z" fill={minor} stroke={edge} strokeWidth={.85}/>
      <ellipse cx={12} cy={-35} rx={11} ry={2.4} fill={paper} stroke={edge} strokeWidth={.9}/>
      <path d="M1.5 -27q10 2 21 0v15q-10 2-21 0Z" fill={ink}/><path d="M2 -4q10 3 20 0" stroke={edge} fill="none"/></g>}
  </g>;
}

export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const fmt=amountFormatter([P.width,...P.products.map(p=>p.width)], undefined, localize.language);
  const products=P.products.map((p,index)=>({...p,index,code:line(String.fromCharCode(65+index),TYPE_SCALE.smallStrong),name:line(p.label),
    metric:line(localize("{0} × {1} cm", [p.facings, fmt(p.width)]),TYPE_SCALE.small),shelfLabel:line(p.shelf,TYPE_SCALE.small)}));
  const shelves=P.shelves.map(s=>{
    const items=products.filter(p=>p.shelf===s.label);
    const terms=items.map(p=>[p.facings,p.width]);
    const used=sumAmountProducts(terms);
    return {items:items.map((p,i)=>({...p,start:i?sumAmountProducts(terms.slice(0,i)):0,end:sumAmountProducts(terms.slice(0,i+1))})),
      label:line(s.label),used:line(localize("{0} / {1} cm", [fmt(used), fmt(P.width)]),TYPE_SCALE.small)};
  });
  const face=Math.max(321,...shelves.map(({label,used})=>label.width+used.width+24)),register=face+27;
  const key=line(localize("Facing allocation"),styleText(options).title);
  const note=line(localize("Widths to scale · pack heights schematic"),TYPE_SCALE.small);
  const firstLegend=key.height+20;
  const rowHeight=Math.max(...products.map(p=>Math.max(p.name.height,p.metric.height)+p.shelfLabel.height+16));
  const legendWidth=Math.max(...products.map(p=>Math.max(p.name.width+p.metric.width+47,p.shelfLabel.width+28)),key.width+5,185);
  return {shelves,products,face,register,capacity:P.width,width:register+legendWidth,
    height:Math.max(shelves.length*112+14,firstLegend+products.length*rowHeight+8),key,note,firstLegend,rowHeight};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {shelves,products,face,register,capacity,width,height,note,firstLegend,rowHeight}=layout;
  const palette=seriesColors(products.length,{palette:colors.palette,theme});
  const pigment=p=>palette[p.index];
  return <g>
    {shelves.map((s,row)=>{const headerY=row*112+1,base=headerY+78;
      return <g key={row}><TextLines x={4} y={headerY} textLines={s.label}/><TextLines x={face+5} y={headerY} textLines={s.used} anchor="end"/>
        <path d={`M4 ${base-56}v57h${face+1}v-57`} stroke={colors.edge} fill={colors.soft}/>
        {s.items.map(p=>{const start=5+p.start/capacity*face,end=5+p.end/capacity*face,w=(end-start)/p.facings;
          return <g key={p.label}>
            {Array.from({length:p.facings},(_,i)=><Pack key={i} x={start+w*i} base={base} w={w} kind={p.kind} ink={pigment(p)} paper={colors.surface} dark={colors.strong}/>)}
            {end-start>=p.code.width+6&&<>
              <path d={`M${start+1} ${base+11}v4H${end-1}v-4`} fill="none" stroke={colors.edge}/>
              <TextLines x={(start+end)/2} y={base+17} textLines={p.code} anchor="middle"/>
            </>}
          </g>;})}
        <path d={`M3 ${base}h${face+4}v6H3Z`} fill={colors.edge}/>
        <path d={`M3 ${base+6}h${face+4}`} stroke={colors.strong} strokeWidth={.8}/>
      </g>;})}
    <TextLines x={4} y={shelves.length*112} textLines={note}/>
    <path d={`M${register-10} 0v${height}`} stroke={colors.rule}/><TextLines x={register} y={1} textLines={layout.key}/>
    {products.map((p,i)=>{const yy=firstLegend+i*rowHeight;return <g key={p.label}>
      <circle cx={register+8} cy={yy+6} r={8} fill={mixHex(pigment(p),colors.surface,.79)}/><TextLines x={register+8} y={yy+6-p.code.height/2} textLines={p.code} anchor="middle"/>
      <TextLines x={register+23} y={yy} textLines={p.name}/><TextLines x={width-2} y={yy} textLines={p.metric} anchor="end"/>
      <TextLines x={register+23} y={yy+p.name.height+3} textLines={p.shelfLabel}/>
      <path d={`M${register} ${yy+rowHeight-5}H${width}`} stroke={colors.rule}/></g>;})}</g>;
}
