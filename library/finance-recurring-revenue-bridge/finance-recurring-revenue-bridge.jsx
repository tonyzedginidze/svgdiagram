import React from "react";
import { englishLabels, Connector, Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk, styleText, sumAmounts, useTheme, valuePosition, wrapLines } from "svgdiagram-ai/kit";

export function recurringRevenueBalances(start, rows) {
  const deltas = rows.map(({delta})=>delta);
  return [start, ...deltas.map((_, i)=>sumAmounts([start,...deltas.slice(0,i+1)]))];
}

export function layoutRecurringRevenueBridge({ start, beforeLabel, afterLabel, rows, unit }, measureText, options, localize = englishLabels) {
  const balances = recurringRevenueBalances(start, rows);
  const values = [{ label: beforeLabel, lo:0, hi:start, value:start, total:true }];
  rows.forEach(({label,delta},i)=>values.push({label,lo:balances[i],hi:balances[i+1],value:delta,total:false}));
  const closing = balances.at(-1);
  values.push({ label:afterLabel, lo:0, hi:closing, value:closing, total:true });
  const fmt = amountFormatter(values.map(({value})=>value), undefined, localize.language);
  const entries = values.map(r => ({ ...r, name:wrapLines(r.label,{measureText,style:styleText(options).title,maxWidth:146,wordCap:460}),
    amount:measureLines([(r.value > 0 && !r.total ? "+" : "") + fmt(r.value)],{measureText,style:TYPE_SCALE.bodyStrong}) }));
  const delta=sumAmounts(rows.map(({delta})=>delta)), net=measureLines([localize("Net movement   {0}{1} {2}", [delta>0?"+":"", fmt(delta), unit])],{measureText,style:TYPE_SCALE.bodyStrong});
  const amountHeading=measureLines([unit],{measureText,style:TYPE_SCALE.smallStrong});
  const left=Math.max(...entries.map(e=>e.name.width))+34, right=Math.max(amountHeading.width,...entries.map(e=>e.amount.width))+29;
  const row=Math.max(41,...entries.map(e=>e.name.height+16)),plot=Math.max(286,net.width+amountHeading.width+42-left-right);
  return {entries,net,amountHeading,left,row,plot,ceiling:Math.max(...balances),width:evenCeil(left+right+plot),height:evenCeil(entries.length*row+49)};
}
export function RecurringRevenueBridgeBody({layout}) {
  const {colors}=useTheme(),{entries,net,amountHeading,left,row,plot,ceiling,width,height}=layout;
  const at=n=>left+valuePosition(n,0,ceiling)*plot;
  const positive = readableInk(colors.accent, colors.contrast, colors.soft, 3.2);
  const negative = readableInk(mixHex(colors.palette[2 % colors.palette.length], colors.strong, 0.18), colors.contrast, colors.soft, 3.2);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false}/>
    <TextLines textLines={net} x={14} y={13}/><TextLines textLines={amountHeading} x={width-13} y={13} anchor="end" textColor={colors.muted}/>
    {entries.map((r,i)=>{
      const cy=43+row*(i+0.5),start=at(Math.min(r.lo,r.hi)),end=at(Math.max(r.lo,r.hi));
      const hue = r.total ? colors.strong : r.value < 0 ? negative : positive;
      const amountInk = r.total ? colors.strong : readableInk(hue, colors.contrast, colors.soft);
      return <g key={i}>
        {r.total&&<rect x={5} y={cy-row/2+2} width={width-10} height={row-4} rx={5} fill={colors.surface}/>}
        {i<entries.length-1&&<Connector x1={at(r.hi)} x2={at(r.hi)} y1={cy+8} y2={cy+row-8} color={colors.muted} lineWidth={1} dash="dotted"/>}
        {start===end?<Connector x1={start} x2={start} y1={cy-8} y2={cy+8} color={colors.muted} lineWidth={1}/>:
          <rect x={start} y={cy-8} width={end-start} height={16} fill={hue}/>}
        {!r.total&&start!==end&&<path d={`M${start} ${cy-8} H${end} v4 H${start} Z`} fill={mixHex(hue,colors.surface,0.34)}/>}
        <TextLines textLines={r.name} x={14} y={cy-r.name.height/2}/>
        <TextLines textLines={r.amount} x={width-13} y={cy-r.amount.height/2} anchor="end" textColor={amountInk}/>
      </g>;
    })}
  </g>;
}
