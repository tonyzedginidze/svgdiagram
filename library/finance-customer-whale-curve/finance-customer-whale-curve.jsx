import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, measureLines, mixHex, readableInk, styleText, sumAmountProducts, sumAmounts, useTheme,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const accounts = [...P.rows].sort((a,b)=>b.value-a.value);
  const values=accounts.map(({value})=>value);
  const total=sumAmounts(values);
  const format=amountFormatter([...values,total], undefined, localize.language);
  const records=accounts.map((a,index)=>{
    const cumulative=sumAmounts(values.slice(0,index+1));
    return { ...a, fraction:cumulative/total, name:line(a.label), rank:line(index+1,TYPE_SCALE.small), amount:line((a.value>0?"+":"")+format(a.value)) };
  });
  const peak=Math.max(...records.map(r=>r.fraction));
  const peakRank=records.findIndex(r=>r.fraction===peak)+1;
  const percentage=peak*100;
  const shown=Number(percentage.toPrecision(5));
  const exact = sumAmountProducts([
    ...values.map((value) => [value, shown]),
    ...values.slice(0, peakRank).map((value) => [value, -100]),
  ]) === 0;
  const reading = shown <= 100 ? localize("Over 100%") : (exact ? "" : localize("About ")) + format(shown) + localize.percent;
  const peakText=line(localize("{0} at #{1}", [reading, peakRank]),styleText(options).title);
  const left=42, chartWidth=289, ledger=left+chartWidth+25;
  const unit=line(P.unit),col=line(localize("Ranked accounts"));
  const ledgerWidth=Math.max(140,unit.width+col.width+20,...records.map(r=>r.name.width+r.amount.width+53));
  const height=Math.max(245,records.length*23+52);
  return {records,peak,peakRank,peakText,left,chartWidth,ledger,ledgerWidth,height,width:ledger+ledgerWidth,
    unit,col,axis:line(localize("Accounts, most to least profitable"),TYPE_SCALE.small),
    total:line(localize("Net profit")),sum:line(format(total)), netLabel:line(localize.decimal("100%"),TYPE_SCALE.small),zero:line(localize.decimal("0%"),TYPE_SCALE.small)};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {records,peak,peakRank,peakText,left,chartWidth,ledger,ledgerWidth,height,width}=layout;
  const floor=height-40, top=Math.max(42,peakText.height+20);
  const x=i=>left+i/records.length*chartWidth, y=f=>floor-f/peak*(floor-top);
  const points=[{fraction:0},...records];
  const linePath=points.map((p,i)=>(i?"L":"M")+x(i)+" "+y(p.fraction)).join(" ");
  const netY=y(1), cap=colors.palette[1%colors.palette.length], tip=x(peakRank);
  const areaFill = mixHex(colors.accent, colors.surface, 0.85);
  const surplusFill = mixHex(cap, colors.surface, 0.62);
  const plotFills = [theme.grounds[0].background, colors.surface, areaFill, surplusFill];
  const plotInk = (color) => plotFills.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), color);
  const curveInk = plotInk(colors.accent), peakInk = plotInk(cap);
  const netLabelY=Math.min(netY-layout.netLabel.height/2,floor-layout.netLabel.height-layout.zero.height/2-6);
  let crossing=0;
  for(let i=1;i<=peakRank;i++) if(points[i-1].fraction<1 && points[i].fraction>=1) crossing=i-1+(1-points[i-1].fraction)/(points[i].fraction-points[i-1].fraction);
  const start=Math.floor(crossing)+1;
  const surplus="M"+x(crossing)+" "+netY+points.slice(start).map((p,i)=>"L"+x(i+start)+" "+y(p.fraction)).join(" ")+"Z";
  return <g>
    <path d={linePath+`V${floor}H${left}Z`} fill={areaFill}/>
    <path d={surplus} fill={surplusFill}/>
    <path d={`M${left} ${netY}h${chartWidth} M${left} ${floor}h${chartWidth}`} stroke={colors.edge} strokeDasharray="3 3"/>
    {netLabelY!==netY-layout.netLabel.height/2&&<Connector x1={left-5} x2={left} y1={netLabelY+layout.netLabel.height/2} y2={netY} lineWidth={0.7}/>}
    <TextLines x={left-6} y={netLabelY} anchor="end" textLines={layout.netLabel}/>
    <TextLines x={left-6} y={floor-layout.zero.height/2} anchor="end" textLines={layout.zero}/>
    <path d={linePath} fill="none" stroke={curveInk} strokeWidth={2.8} strokeLinejoin="round"/>
    <path d={`M${tip} ${top}V${floor}`} stroke={peakInk} strokeWidth={1} strokeDasharray="2 4"/>
    <TextLines x={Math.min(left+chartWidth-peakText.width/2,Math.max(left+peakText.width/2,tip))} y={top-peakText.height-8} textLines={peakText} anchor="middle"/>
    {records.map((r,i)=><g key={r.label}>
      <circle cx={x(i+1)} cy={y(r.fraction)} r={i+1===peakRank?4.8:2.7} fill={i+1===peakRank?peakInk:colors.surface} stroke={curveInk} strokeWidth={1.6}/>
      <TextLines x={x(i+1)} y={floor+4} anchor="middle" textLines={r.rank} textColor={colors.muted}/></g>)}
    <TextLines x={left+chartWidth/2} y={height-16} anchor="middle" textLines={layout.axis}/>
    <path d={`M${ledger-10} 0v${height}`} stroke={colors.rule}/>
    <TextLines x={ledger} y={1} textLines={layout.col}/><TextLines x={width-3} y={1} textLines={layout.unit} anchor="end"/>
    {records.map((r,i)=>{const yy=26+i*23;return <g key={r.label}>
      <path d={`M${ledger} ${yy+18}h${ledgerWidth}`} stroke={colors.rule} strokeWidth={0.7}/>
      <circle cx={ledger+8} cy={yy+6} r={8} fill={r.value<0?mixHex(cap,colors.surface,.74):colors.soft}/>
      <TextLines x={ledger+8} y={yy+6-r.rank.height/2} anchor="middle" textLines={r.rank}/>
      <TextLines x={ledger+24} y={yy+6-r.name.height/2} textLines={r.name}/>
      <TextLines x={width-3} y={yy+6-r.amount.height/2} textLines={r.amount} anchor="end"/></g>;})}
    <TextLines x={ledger} y={31+records.length*23} textLines={layout.total}/><TextLines x={width-3} y={31+records.length*23} textLines={layout.sum} anchor="end"/>
  </g>;
}
