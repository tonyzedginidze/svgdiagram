import React from "react";
import {
  englishLabels,
  Connector, TitleBlock, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines,
  segmentBoxRange, styleText, sumAmountProducts, useTheme, valuePosition, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ top: 46, bottom: 211, labelClearance: 2 });

export function minimumVarianceWeight(first, second, correlation) {
  const numerator = sumAmountProducts([[first, first], [-correlation, first, second]]);
  const denominator = sumAmountProducts([[first, first], [second, second], [-2, correlation, first, second]]);
  return numerator / denominator;
}

export function layoutTwoAssetFrontier(P, measureText, options, localize = englishLabels) {
  const title = (label, description, eyebrow) => wrapTitleBlock({ title: label, description, eyebrow }, { measureText, style: styleText(options), maxWidth: 162, wordCap: 480 });
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const [a,b]=[...P.assets].sort((a,b)=>a.expectedReturn-b.expectedReturn);
  const av=a.volatility,bv=b.volatility,corr=P.correlation;
  const minWeight=minimumVarianceWeight(av,bv,corr);
  const orthogonal=Math.sqrt((1-corr)*(1+corr));
  const point=w=>({
    vol:Math.hypot((1-w)*av+w*bv*corr,w*bv*orthogonal),
    ret:sumAmountProducts([[1-w,a.expectedReturn],[w,b.expectedReturn]]),
  });
  const min=point(minWeight),fmt=amountFormatter([av,bv,Math.abs(corr),Math.abs(min.ret)], undefined, localize.language);
  const short=(value)=>fmt(Number(value.toPrecision(6)));
  const weightReading=(fraction)=>{
    if(fraction<0.0001)return localize("Under 0.01%");
    if(fraction>0.9999)return localize("Over 99.99%");
    return localize.percent(fmt(Number((100*fraction).toFixed(2))));
  };
  const values=[0,.25,.5,.75,1].map(w=>({w,...point(w)}));
  const key=title(localize("{0}% volatility", [short(min.vol)]),localize("{0}% expected return", [short(min.ret)]),localize("Minimum risk"));
  const allocation=[{name:line(a.label),pct:line(weightReading(1-minWeight))},{name:line(b.label),pct:line(weightReading(minWeight))}];
  const correlation=line(localize("Correlation  {0}", [fmt(corr)]));
  const notes=line(localize("Minimum-risk readings rounded"),TYPE_SCALE.small);
  const minRisk=line(localize.percent(short(min.vol)),TYPE_SCALE.small);
  const maxRisk=line(localize.percent(fmt(Math.max(av,bv))),TYPE_SCALE.small);
  const returns=[a,b].map((asset)=>line(localize.percent(fmt(asset.expectedReturn)),TYPE_SCALE.small));
  const left=Math.max(43,...returns.map(({width})=>width+12)),right=left+302;
  const detail=right+Math.max(30,maxRisk.width/2+13);
  const width=evenCeil(detail+Math.max(160,correlation.width+6,notes.width+6,key.width+6,...allocation.map(r=>r.name.width+r.pct.width+22)));
  const { top, bottom, labelClearance } = PLOT;
  const maxVolatility = Math.max(av, bv);
  const x = (volatility) => left + valuePosition(volatility, min.vol * .76, maxVolatility) * (right - left);
  const y = (expectedReturn) => bottom - valuePosition(expectedReturn, a.expectedReturn, b.expectedReturn) * (bottom - top);
  const plotPoints = (from, to) => Array.from({ length: 61 }, (_, index) => {
    const { vol, ret } = point(from + (to - from) * index / 60);
    return [x(vol), y(ret)];
  });
  const branches = [plotPoints(0, minWeight), plotPoints(minWeight, 1)];
  const names = [a, b].map((asset, index) => {
    const text = line(asset.label);
    const rightward = x(asset.volatility) + (index ? 5 : text.width + 8);
    return { text, x: Math.min(right, Math.max(left + text.width, rightward)), y: y(asset.expectedReturn) - 21 };
  });
  const lower = names[0];
  const labelBox = {
    x: lower.x - lower.text.width - labelClearance, y: lower.y - labelClearance,
    width: lower.text.width + 2 * labelClearance, height: lower.text.height + 2 * labelClearance,
  };
  const needsLabelRow = branches.some((points) => points.slice(1)
    .some((last, index) => segmentBoxRange(points[index], last, labelBox) !== null));
  const axisOffset = needsLabelRow ? lower.text.height + 11 : 0;
  if (needsLabelRow) {
    const endX = x(av);
    lower.x = Math.max(left + lower.text.width, Math.min(right, endX + lower.text.width / 2));
    lower.y = bottom + 12;
    lower.leaderX = endX;
  }
  const risk = line(localize("Volatility"));
  return {a,b,minWeight,min,point,values,key,allocation,width,height:evenCeil(Math.max(266 + axisOffset,key.height+175)),
    names,risk,ret:line(localize("Expected return")),minRisk,maxRisk,returns,correlation,
    efficient:line(localize("Efficient mixes"),TYPE_SCALE.small),left,right,detail,notes,x,y,branches,axisOffset};
}

export function TwoAssetFrontierBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {a,b,min,key,allocation,width,height,left,right,detail,x,y,branches,axisOffset}=layout;
  const { bottom } = PLOT;
  const trace = (points) => points.map(([px, py], index) => (index ? "L" : "M") + px + " " + py).join(" ");
  const second=colors.palette[1%colors.palette.length],mx=x(min.vol),my=y(min.ret);
  return <g><TextLines x={left} y={1} textLines={layout.ret}/>
    {[a,b].map((asset,i)=><g key={i}><path d={`M${left} ${y(asset.expectedReturn)}H${right}`} stroke={colors.rule} strokeDasharray="2 3"/>
      <TextLines x={left-5} y={y(asset.expectedReturn)-7} textLines={layout.returns[i]} anchor="end"/></g>)}
    <path d={trace(branches[0])} fill="none" stroke={colors.muted} strokeDasharray="3 3" strokeWidth={2.3}/>
    <path d={trace(branches[1])} fill="none" stroke={colors.accent} strokeWidth={3}/>
    {layout.values.map(p=><circle key={p.w} cx={x(p.vol)} cy={y(p.ret)} r={3.3} fill={colors.surface} stroke={colors.accent} strokeWidth={1.8}/>)}
    <path d={`M${mx} ${my}V${bottom+2}`} stroke={second} strokeDasharray="2 3"/><circle cx={mx} cy={my} r={5} fill={second} stroke={colors.surface} strokeWidth={1.4}/>
    {layout.names.map(({ text, x: labelX, y: labelY, leaderX }, index) => <React.Fragment key={index}>
      {leaderX !== undefined && <Connector x1={leaderX} y1={bottom + 4.3} x2={leaderX} y2={labelY - 2} color={colors.muted} />}
      <TextLines x={labelX} y={labelY} anchor="end" textLines={text} />
    </React.Fragment>)}
    {mx+layout.minRisk.width/2+9<right-layout.maxRisk.width/2&&<TextLines x={mx} y={bottom+7+axisOffset} textLines={layout.minRisk} anchor="middle"/>}
    <TextLines x={right} y={bottom+7+axisOffset} textLines={layout.maxRisk} anchor="middle"/>
    <TextLines x={(left+right)/2} y={bottom+29+axisOffset} textLines={layout.risk} anchor="middle"/>
    <path d={`M${detail-14} 1V${height-7}`} stroke={colors.rule}/><TitleBlock x={detail} y={8} titleBlock={key}/>
    {allocation.map((r,i)=>{const yy=key.height+26+i*29;return <g key={i}><path d={`M${detail} ${yy+20}H${width-2}`} stroke={colors.rule}/><TextLines x={detail} y={yy} textLines={r.name}/><TextLines x={width-3} y={yy} textLines={r.pct} anchor="end"/></g>;})}
    <TextLines x={detail} y={key.height+95} textLines={layout.correlation}/>
    <path d={`M${detail} ${key.height+133}q10 -7 19 -7`} stroke={colors.accent} strokeWidth={2.4} fill="none"/><TextLines x={detail+28} y={key.height+120} textLines={layout.efficient}/>
    <TextLines x={detail} y={key.height+148} textLines={layout.notes} textColor={colors.muted}/>
  </g>;
}
