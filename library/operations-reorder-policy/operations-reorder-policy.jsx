import React from "react";
import {
  englishLabels,
  TitleBlock, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk, styleText,
  sumAmountProducts, sumAmounts, useTheme, valuePosition, wrapTitleBlock,
} from "svgdiagram-ai/kit";


export function layoutReorderPolicy(P, measureText, options, localize = englishLabels) {
  const title = (label, description, eyebrow) => wrapTitleBlock({ title: label, description, eyebrow }, { measureText, style: styleText(options), maxWidth: 162, wordCap: 480 });
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const cycle=P.quantity/P.demandRate;
  const trigger=sumAmountProducts([[P.safetyStock,1],[P.demandRate,P.leadTime]]);
  const peak=sumAmounts([P.safetyStock,P.quantity]);
  const fmt=amountFormatter([peak,trigger,P.safetyStock,P.leadTime,P.demandRate], undefined, localize.language);
  // Fractional days can take a different unit form from both one and several days.
  const duration = localize.language && !Number.isInteger(P.leadTime)
    ? new Intl.NumberFormat(localize.language, { style: "unit", unit: "day", unitDisplay: "long", maximumSignificantDigits: 21 }).format(P.leadTime)
    : localize(P.leadTime === 1 ? "{0} day" : "{0} days", [fmt(P.leadTime)]);
  const key = [
    title(fmt(trigger) + " " + P.unit, localize("Inventory at the order trigger"), localize("Reorder point")),
    title(fmt(P.safetyStock) + " " + P.unit, localize("Stock left just before receipt"), localize("Safety stock")),
    title(duration, localize("{0} {1} consumed per day", [fmt(P.demandRate), P.unit]), localize("Supplier lead time")),
  ];
  const ticks=[...new Set([peak,trigger,P.safetyStock,0])].map(value=>({value,label:line(fmt(value),TYPE_SCALE.small)}));
  const time=[0,cycle,2*cycle,3*cycle].map(d=>line(fmt(Number(d.toPrecision(6))),TYPE_SCALE.small));
  const left=Math.max(...ticks.map(({label})=>label.width))+11;
  const span=Math.max(310,...time.slice(1).map((tick,i)=>3*((tick.width+time[i].width)/2+14)));
  const right=left+span,legend=right+Math.max(23,time.at(-1).width/2+19);
  return {cycle,trigger,peak,lead:P.leadTime,reserve:P.safetyStock,key,ticks,left,right,span,legend,
    width:evenCeil(legend+Math.max(...key.map(({width})=>width))+9),
    height:evenCeil(Math.max(263,key.reduce((sum,k)=>sum+k.height+15,0)+7)),
    stock:line(localize("On-hand {0}", [P.unit])),order:line(localize("Open purchase orders")),days:line(localize("Days · ticks rounded")),time};
}

export function ReorderPolicyBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {cycle,trigger,peak,lead,reserve,key,ticks,left,right,span,legend,height}=layout;
  const top=39,bottom=161;
  const x=d=>left+valuePosition(d,0,3*cycle)*span,y=v=>bottom-valuePosition(v,0,peak)*(bottom-top);
  const orderHue = colors.palette[1 % colors.palette.length];
  const orderArea = mixHex(orderHue, colors.surface, 0.77);
  const fills = [theme.grounds[0].background, colors.soft, orderArea];
  const inkOnChart = (hue) => fills.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), hue);
  const paint = inkOnChart(colors.accent), orderPaint = inkOnChart(orderHue);
  const path=Array.from({length:3},(_,i)=>`M${x(i*cycle)} ${y(peak)} L${x((i+1)*cycle)} ${y(reserve)} V${y(peak)}`).join(" ");
  let keyY=6;
  return <g><TextLines x={left} y={3} textLines={layout.stock}/>
    <rect x={left} y={y(reserve)} width={span} height={bottom-y(reserve)} fill={colors.soft}/>
    {ticks.map(({value,label},i)=>{
      const at=y(value),endpoint=i===0||i===ticks.length-1;
      const clear=endpoint||ticks.filter((candidate,j)=>j!==i&&(j===0||j===ticks.length-1||j<i))
        .every((candidate)=>Math.abs(at-y(candidate.value))>(label.height+candidate.label.height)/2+3);
      return <g key={value}><path d={`M${left} ${at}H${right}`} stroke={value===trigger?orderPaint:colors.rule} strokeDasharray={value===trigger?"4 3":undefined}/>
        {clear&&<TextLines x={left-5} y={at-label.height/2} textLines={label} anchor="end"/>}</g>;
    })}
    {Array.from({length:3},(_,i)=>{const finish=(i+1)*cycle,at=finish-lead;return <g key={i}>
      <path d={`M${x(at)} ${y(trigger)}L${x(finish)} ${y(reserve)}H${x(at)}Z`} fill={orderArea}/>
      <path d={`M${x(at)} ${y(trigger)}V203 M${x(finish)} ${y(reserve)}V203`} stroke={colors.rule} strokeDasharray="2 3"/>
      <path d={`M${x(at)} 202v5H${x(finish)}v-5`} stroke={orderPaint} fill="none" strokeWidth={2}/>
      <circle cx={x(at)} cy={y(trigger)} r={3.5} fill={orderPaint}/>
      </g>;})}
    <path d={path} stroke={paint} strokeLinejoin="round" strokeWidth={2.2} fill="none"/>
    <TextLines x={left} y={176} textLines={layout.order}/>
    {layout.time.map((t,i)=><TextLines key={i} x={x(i*cycle)} y={216} textLines={t} anchor="middle"/>)}
    <TextLines x={(left+right)/2} y={235} textLines={layout.days} anchor="middle"/>
    <path d={`M${legend-9} 1V${height-1}`} stroke={colors.rule}/>
    {key.map((b,i)=>{const yy=keyY;keyY+=b.height+15;return <TitleBlock key={i} x={legend} y={yy} titleBlock={b}/>;})}</g>;
}
