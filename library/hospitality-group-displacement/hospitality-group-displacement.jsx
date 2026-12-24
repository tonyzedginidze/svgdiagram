import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, readableInk, styleText, sumAmountProducts, useTheme,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const fmt=amountFormatter(P.rows.flatMap(({transientRate,groupRate})=>[transientRate,groupRate]), undefined, localize.language);
  const records=P.rows.map(r=>{const retained=Math.min(r.demand,P.capacity-r.quantity),displaced=Math.min(r.demand,P.capacity)-retained;
    const net=sumAmountProducts([[r.quantity,r.groupRate],[-displaced,r.transientRate]]);
    return {...r,retained,displaced,net,name:line(r.label),lost:line(displaced),money:line((net>0?"+":"")+fmt(net))};
  });
  const net=sumAmountProducts(records.flatMap(({quantity,groupRate,displaced,transientRate})=>[[quantity,groupRate],[-displaced,transientRate]]));
  const left=Math.max(88,...records.map(r=>r.name.width+12)),cols=Math.min(30,P.capacity),step=Math.max(7,Math.min(10,263/cols)),chart=cols*step;
  const lines=Math.ceil(P.capacity/cols),rowH=Math.max(36,lines*11+15);
  const legend=[localize("Transient"),localize("Group · spare"),localize("Group · displaced"),localize("Vacant")].map(s=>line(s,TYPE_SCALE.small));
  const metric=line((net>0?"+":"")+fmt(net)+" "+P.unit,styleText(options).title);
  const sum=line(localize("Net incremental contribution"));
  const note=line(localize("One mark shows one sellable room-night"),TYPE_SCALE.small);
  const lost=line(localize("Displaced"),TYPE_SCALE.small),margin=line(localize("Net · {0}", [P.unit]),TYPE_SCALE.small);
  const netWidth=Math.max(margin.width,...records.map(r=>r.money.width));
  const lostWidth=Math.max(lost.width,...records.map(r=>r.lost.width));
  const width=evenCeil(Math.max(left+chart+netWidth+lostWidth+36,legend.reduce((w,k)=>w+k.width+27,0),sum.width+metric.width+24,note.width+6));
  const summaryY=62+records.length*rowH;
  return {records,capacity:P.capacity,left,cols,step,rowH,width,height:evenCeil(summaryY+Math.max(sum.height,metric.height)+note.height+17),
    legend,metric,sum,lost,margin,note,summaryY,lostX:width-netWidth-19};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {records,capacity,left,cols,step,rowH,width,lostX,summaryY}=layout;
  const inks=[colors.strong,colors.accent,colors.palette[1%colors.palette.length],colors.surface];
  const vacant = [colors.surface, theme.grounds[0].background]
    .reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 4), colors.edge);
  let at=0;
  return <g>
    {layout.legend.map((k,i)=>{const x=at;at+=k.width+27;return <g key={i}><circle cx={x+5} cy={8} r={3.6} fill={inks[i]} stroke={i === 3 ? vacant : inks[i]}/><TextLines x={x+14} y={1} textLines={k}/></g>;})}
    <TextLines x={lostX} y={28} anchor="end" textLines={layout.lost}/><TextLines x={width-3} y={28} anchor="end" textLines={layout.margin}/>
    {records.map((r,i)=>{const yy=51+i*rowH;
      return <g key={r.label}><TextLines x={left-8} y={yy} anchor="end" textLines={r.name}/>
        {Array.from({length:capacity},(_,j)=>{const kind=j<r.retained?0:j<r.retained+r.quantity-r.displaced?1:j<r.retained+r.quantity?2:3;return <circle key={j} cx={left+(j%cols+.5)*step} cy={yy+7+Math.floor(j/cols)*11} r={step*.34} fill={inks[kind]} stroke={kind === 3 ? vacant : inks[kind]} strokeWidth={kind === 3 ? 1 : 0.8}/>;})}
        <TextLines x={lostX} y={yy} textLines={r.lost} anchor="end"/><TextLines x={width-3} y={yy} textLines={r.money} anchor="end"/>
        <Connector x1={1} x2={width-1} y1={yy+rowH-9} y2={yy+rowH-9} color={colors.rule} lineWidth={1}/></g>;})}
    <TextLines x={0} y={summaryY} textLines={layout.sum}/><TextLines x={width-3} y={summaryY} textLines={layout.metric} anchor="end"/>
    <TextLines x={0} y={summaryY+Math.max(layout.metric.height,layout.sum.height)+5} textLines={layout.note} textColor={colors.muted}/></g>;
}
