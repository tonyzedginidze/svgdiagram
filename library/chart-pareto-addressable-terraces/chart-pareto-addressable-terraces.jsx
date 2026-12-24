import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil, mixHex, readableInk, scopedId,
  seriesColors, styleText, sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=18;
const plotHeight=244;
const depth=38;
const skew=0.55;
const formatPoints=(points)=>points.map(([x,y])=>x+","+y).join(" ");

export function layoutParetoAddressableTerraces({causes},measureText,options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 103) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 320) });
  const sorted = causes.toSorted((a, b) => b.count - a.count);
  const total=sumAmounts(sorted.map(({count})=>count));
  const addressable=sumAmounts(sorted.map(({addressableCount})=>addressableCount));
  const fmt=amountFormatter([total,addressable], undefined, localize.language);
  const summary=wrapTitleBlock({
    eyebrow:localize("Ranked causes"),title:total===1?localize("1 case · {0} addressable", [fmt(addressable)]):localize("{0} of {1} cases are addressable", [fmt(addressable), fmt(total)]),
    description:localize("Each cause advances both cumulative counts"),
  },{measureText,style:styleText(options),maxWidth:613,wordCap:641});
  const scale=valueScale([0,total],{ticks:6});
  const ticks=scale.ticks.map((value)=>({value,label:fit(fmt(value))}));
  const labels=sorted.map(({label})=>fit(label,TYPE_SCALE.smallStrong));
  const ledger=sorted.map(({count,addressableCount})=>fit(localize("{0} of {1}", [fmt(addressableCount), fmt(count)])));
  const totalTitle=fit(localize("All cases"),TYPE_SCALE.smallStrong,220);
  const subsetTitle=fit(localize("Addressable"),TYPE_SCALE.smallStrong,220);
  const countTitle=fit(localize("Cumulative cases"),TYPE_SCALE.smallStrong,251);
  const subsetOffset=Math.max(101,subsetTitle.width);
  const totalOffset=subsetOffset+Math.max(72,totalTitle.width+14);
  const step=evenCeil(Math.max(105,(countTitle.width+totalOffset+14)/sorted.length,...labels.map(({width},i)=>Math.max(width,ledger[i].width)+15)));
  const left=pad+25+Math.max(...ticks.map(({label})=>label.width)),top=summary.height+84,base=top+plotHeight;
  const y=(count)=>base-plotHeight*scale.position(count);
  const project=([u,v,z])=>[left+u+v*skew,y(z)-v*0.43];
  const stages=sorted.map(({count,addressableCount},i)=>{
    const prefix=sorted.slice(0,i+1);
    const all=sumAmounts(prefix.map(({count})=>count));
    const addressed=sumAmounts(prefix.map(({addressableCount})=>addressableCount));
    const start=i*step;
    const totalFaces=all>addressed?boxFaces(project,[start,0,addressed],[step,depth,all-addressed]):null;
    const addressedFaces=addressed?boxFaces(project,[start,0,0],[step,depth,addressed]):null;
    return {
      from:left+start,end:left+start+step,center:left+start+step/2,
      totalFaces,addressedFaces,all,addressed,yAll:y(all),yAddressed:y(addressed),allLabel:fit(fmt(all),TYPE_SCALE.smallStrong),
      addressedLabel:fit(fmt(addressed),TYPE_SCALE.smallStrong),label:labels[i],details:ledger[i],count,addressableCount,
    };
  });
  const right=left+stages.length*step;
  const note=fit(localize("Causes are ranked by total count · figures below each cause show its own addressable count out of all its cases"),TYPE_SCALE.small,654);
  const shift=Math.max(...stages.map(({label,details})=>label.height+details.height));
  const foot=base+41+shift;
  return {
    summary,stages,ticks:ticks.map((tick)=>({...tick,y:y(tick.value)})),base,left,right,note,foot,
    width:evenCeil(Math.max(right+depth*skew+pad,summary.width+pad*2,note.width+pad*2)),height:evenCeil(foot+note.height+28),
    totalTitle,subsetTitle,countTitle,totalOffset,subsetOffset,top,
  };
}

export function ParetoAddressableTerracesBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [subset,rest]=seriesColors(2,{theme,palette:colors.palette});
  const {summary,stages,ticks,base,left,right,note,foot,totalTitle,subsetTitle,countTitle,top}=layout;
  const hatch = scopedId("pareto-other", [rest, colors.surface]);
  const pale=mixHex(rest,colors.surface,0.85);
  const hatchOpacity = 0.44;
  const subsetTop = mixHex(subset, colors.surface, 0.47);
  const subsetFace = mixHex(subset, colors.surface, 0.62);
  const totalTop = mixHex(rest, colors.surface, 0.62);
  const background = theme.grounds[0].background;
  const backgrounds = [background, pale, mixHex(rest, pale, 1 - hatchOpacity), totalTop, subsetTop, subsetFace];
  const [subsetInk, totalInk] = [subset, rest].map((color) => (
    backgrounds.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), color)
  ));
  const [subsetText, totalText] = [subset, rest].map((color) => readableInk(color, colors.contrast, background));
  const face=(points,fill)=> <polygon points={formatPoints(points)} fill={fill}/>;
  const renderDepth=(faces,ink,fill)=> <>
    {face(faces.right,mixHex(ink,colors.strong,0.2))}
    {face(faces.top,fill)}
  </>;
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={7} height={7}>
      <rect width={7} height={7} fill={pale}/>
      <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" stroke={rest} strokeOpacity={hatchOpacity} strokeWidth={0.85}/>
    </pattern></defs>
    <TitleBlock x={pad} y={0} titleBlock={summary}/>
    <TextLines x={left} y={top-54} textLines={countTitle} textColor={colors.strong}/>
    <TextLines x={right-layout.totalOffset} y={top-54} textLines={totalTitle} textColor={totalText}/>
    <TextLines x={right-layout.subsetOffset} y={top-54} textLines={subsetTitle} textColor={subsetText}/>
    {ticks.map(({value,y,label})=><g key={value}>
      <Connector x1={left-7} x2={right} y1={y} y2={y} lineWidth={0.85} lineOpacity={0.54}/>
      <TextLines x={left-12} y={y-label.height/2} textLines={label} anchor="end" textColor={colors.muted}/>
    </g>)}
    {stages.map(({from,end,center,yAll,yAddressed,allLabel,addressedLabel,totalFaces,addressedFaces,all,addressed},i)=>{
      const width=end-from;
      return <g key={i}>
        {addressedFaces&&renderDepth(addressedFaces,subset,subsetTop)}
        {totalFaces&&renderDepth(totalFaces,rest,totalTop)}
        {all>addressed&&<rect x={from} y={yAll} width={width} height={yAddressed-yAll} fill={`url(#${hatch})`}/>}
        {addressed>0&&<rect x={from} y={yAddressed} width={width} height={base-yAddressed} fill={subsetFace}/>}
        <Connector x1={from} x2={end} y1={yAll} y2={yAll} lineWidth={1} color={totalInk} cap="butt"/>
        {addressed>0&&<Connector x1={from} x2={end} y1={yAddressed} y2={yAddressed} lineWidth={1.25} color={subsetInk} cap="butt"/>}
        <Connector x1={center} x2={center} y1={yAll} y2={yAll-5} color={totalInk} lineWidth={1}/>
        <TextLines x={center} y={yAll-15-allLabel.height} textLines={allLabel} anchor="middle" textColor={totalText}/>
        <TextLines x={center} y={Math.min(yAddressed+5,base-addressedLabel.height-5)} textLines={addressedLabel} anchor="middle" textColor={colors.strong}/>
      </g>;
    })}
    <Connector x1={left} x2={right} y1={base} y2={base} lineWidth={1}/>
    {stages.map(({from,center,label,details},i)=><g key={i}>
      <Connector x1={from} x2={from} y1={base+6} y2={base+33} lineWidth={0.85} lineOpacity={0.67}/>
      <TextLines x={center} y={base+13} textLines={label} anchor="middle" textColor={colors.strong}/>
      <TextLines x={center} y={base+19+label.height} textLines={details} anchor="middle" textColor={colors.muted}/>
    </g>)}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
