import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, amountFormatter, decimalIntegerGrid, measureLines, mixHex, rationalNumber, readableInk,
  styleText, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

const fields = ({ netIncome, revenue, averageAssets, averageEquity }) => [netIncome, revenue, averageAssets, averageEquity];

export function layoutDupontFactorBridge({ periods }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const [a,b]=periods;
  const { values: [netA, revA, assetsA, equityA, netB, revB, assetsB, equityB] } = decimalIntegerGrid([...fields(a), ...fields(b)]);
  const factors = (net, rev, assets, equity) => [rationalNumber(net, rev), rationalNumber(rev, assets), rationalNumber(assets, equity)];
  const before=factors(netA, revA, assetsA, equityA),after=factors(netB, revB, assetsB, equityB);
  const stages=[
    [100n * netA, equityA],
    [100n * netB * revA, revB * equityA],
    [100n * netB * assetsA, assetsB * equityA],
    [100n * netB, equityB],
  ];
  const values=stages.map(([numerator, denominator])=>rationalNumber(numerator,denominator));
  const format=amountFormatter(values, undefined, localize.language);
  const fmt=(value)=>format(Number(value.toPrecision(4)));
  const factor=(v,i)=>fmt(v*(i===0?100:1))+(i===0?localize.percent:"×");
  const names=[localize("Net margin"),localize("Asset turnover"),localize("Equity multiplier")],numer=[localize("Net income"),localize("Revenue"),localize("Avg. assets")],denom=[localize("Revenue"),localize("Avg. assets"),localize("Avg. equity")];
  const factorsInfo=names.map((n,i)=>{
    const [from, fromDenominator]=stages[i];
    const [to, toDenominator]=stages[i+1];
    const effect=rationalNumber(to*fromDenominator-from*toDenominator,toDenominator*fromDenominator);
    return {title:line(n),numer:line(numer[i],TYPE_SCALE.small),denom:line(denom[i],TYPE_SCALE.small),before:line(factor(before[i],i)),after:line(factor(after[i],i)),effect:line(localize("{0} pp", [(effect>0?"+":"")+fmt(effect)])),effectValue:effect};
  });
  const rowNames=[a.label,b.label,localize("ROE effect")].map(s=>line(s));
  const endpoints=[line(a.label+"  ·  "+fmt(values[0])+localize.percent),line(b.label+"  ·  "+fmt(values[3])+localize.percent)];
  const roe=line(localize("Return on equity"),styleText(options).title);
  const notes=line(localize("Values rounded to four significant digits"),TYPE_SCALE.small);
  const gutter=Math.max(89,...rowNames.map(r=>r.width+18));
  const step=Math.max(116,(endpoints[0].width+endpoints[1].width+20)/3,
    ...factorsInfo.flatMap(f=>[f.title,f.numer,f.denom,f.before,f.after,f.effect].map(label=>label.width+14)));
  const headerGap=Math.max(0,roe.height-17);
  return {values,factorsInfo,rowNames,gutter,step,width:gutter+3*step+13,height:303+headerGap,
    endpoints,roe,notes,headerGap,formula:line(localize("Definition"),TYPE_SCALE.small)};
}

export function DupontFactorBridgeBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {values,factorsInfo,rowNames,gutter,step,width,endpoints,headerGap}=layout;
  const low=Math.min(...values),high=Math.max(...values),range=high-low;
  const y=v=>range?93-valuePosition(v,low,high)*46:70;
  const axis=i=>gutter+i*step, accent=colors.accent,secondary=colors.palette[1%colors.palette.length];
  const background = theme.grounds[0].background;
  const accentInk = readableInk(accent, colors.contrast, background);
  const secondaryInk = readableInk(secondary, colors.contrast, background);
  return <g>
    <TextLines x={0} y={2} textLines={layout.roe}/>
    <g transform={`translate(0 ${headerGap})`}>
    <TextLines x={axis(0)} y={24} textLines={endpoints[0]}/><TextLines x={axis(3)} y={24} textLines={endpoints[1]} anchor="end"/>
    {factorsInfo.map((f,i)=>{const a=axis(i),b=axis(i+1),mid=(a+b)/2,from=y(values[i]),to=y(values[i+1]),paint=f.effectValue>=0?accent:secondary;
      const effectInk = f.effectValue >= 0 ? accentInk : secondaryInk;
      return <g key={i}>
        <path d={`M${a} ${from}H${b}V${to}Z`} fill={mixHex(paint,colors.surface,.7)}/>
        <path d={`M${a} ${from}H${b}`} stroke={colors.edge} strokeDasharray="3 3"/>
        <path d={`M${a} ${from}L${b} ${to}`} stroke={paint} strokeWidth={2.8}/>
        <path d={`M${b} ${to}V100`} stroke={colors.rule} strokeDasharray="2 3"/>
        <circle cx={a} cy={from} r={3.2} fill={colors.surface} stroke={colors.strong} strokeWidth={1.5}/>
        {i===2&&<circle cx={b} cy={to} r={3.2} fill={colors.surface} stroke={colors.strong} strokeWidth={1.5}/>}
        <path d={`M${a+3} 103q0 4 5 4h${step/2-14}l6 4 6-4h${step/2-14}q5 0 5-4`} stroke={colors.edge} fill="none"/>
        <TextLines x={mid} y={119} anchor="middle" textLines={f.title}/>
        <TextLines x={mid} y={146} anchor="middle" textLines={f.numer}/>
        <path d={`M${mid-33} 161h66`} stroke={colors.muted}/>
        <TextLines x={mid} y={166} anchor="middle" textLines={f.denom}/>
        {[f.before,f.after,f.effect].map((v,j)=><TextLines key={j} x={mid} y={201+j*30} anchor="middle" textLines={v} textColor={j===2?effectInk:colors.strong}/>)}
      </g>;})}
    <TextLines x={1} y={155} textLines={layout.formula}/>
    {rowNames.map((s,i)=><g key={i}><path d={`M0 ${192+i*30}H${width}`} stroke={colors.rule}/><TextLines x={1} y={201+i*30} textLines={s}/></g>)}
    <TextLines x={1} y={285} textLines={layout.notes} textColor={colors.muted}/>
    </g>
  </g>;
}
