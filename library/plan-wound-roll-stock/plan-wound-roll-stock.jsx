import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, evenCeil, mixHex, pointOnCircle,
  scopedId, sectorPath, seriesColors, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const view={radius:105,left:19,spacing:343,depth:24,lift:13};
const pos=([x,y])=>x+" "+y;

function cutaway(cx,cy,radius,core) {
  const back={cx:cx+view.depth,cy:cy-view.lift};
  const turn=Math.atan2(view.depth,view.lift)*180/Math.PI;
  const a=turn-90,b=turn+90;
  const tangent=(center,angle)=>pointOnCircle({...center,radius,angle});
  const front={cx,cy};
  const wall=`M${pos(tangent(front,a))}L${pos(tangent(back,a))}${arcPath({...back,radius,start:a,end:b}).replace(/^M[^A]+/,"")}L${pos(tangent(front,b))}A${radius} ${radius} 0 0 0 ${pos(tangent(front,a))}Z`;
  const material=radius>core?sectorPath({cx,cy,inner:core,outer:radius,start:0,end:360}):null;
  const contours=material?Array.from({length:7},(_,i)=>core+(i+1)*(radius-core)/8):[];
  return {cx,cy,radius,core,material,contours,wall};
}

export function layoutWoundRollStock({unit,coreRadius,thickness,before,after},measureText,options, localize = englishLabels) {
  const fmt=amountFormatter([before,after,coreRadius,thickness], undefined, localize.language);
  const show=(value)=>fmt(value)+" "+unit;
  const fit=(text,style=TYPE_SCALE.small,maxWidth=300)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+20});
  const stock=(from,to)=>Math.PI*sumAmounts([from,-to])*(from+to)/thickness;
  const estimate=(value)=>show(Number(value.toPrecision(5)));
  const used=stock(before,after);
  const summary=wrapTitleBlock({
    eyebrow:localize("Roll stock"),title:localize("Estimated length used  {0}", [estimate(used)]),
    description:localize("Core radius {0} · material thickness {1}", [show(coreRadius), show(thickness)]),
  },{measureText,style:styleText(options),maxWidth:650,wordCap:676});
  const scale=view.radius/before,core=coreRadius*scale;
  const cy=summary.height+185;
  const rolls=[before,after].map((outer,i)=>{
    const cx=view.left+133+i*view.spacing;
    const radius=outer===before?view.radius:outer*scale;
    const form=cutaway(cx,cy,radius,core);
    const usedRing=i && radius<view.radius ? sectorPath({cx,cy,inner:radius,outer:view.radius,start:0,end:360}) : null;
    const reading=fit(localize("Outer radius  {0}", [show(outer)]),TYPE_SCALE.smallStrong);
    return {
      ...form,usedRing,reading,
      title:fit(i?localize("After"):localize("Before"),TYPE_SCALE.bodyStrong),
      length:fit(localize("Estimated stock  {0}", [estimate(stock(outer,coreRadius))]),TYPE_SCALE.bodyStrong),
    };
  });
  const note=fit(localize("Front radius is to scale · hatch marks stock used · depth and winding grooves are schematic"),TYPE_SCALE.small,654);
  const outer=fit(localize("Before outline"),TYPE_SCALE.small);
  const noteY=cy+view.radius+Math.max(61,...rolls.map(({length})=>length.height+34));
  const width=evenCeil(Math.max(view.spacing*2+view.left,rolls[1].cx+view.radius+13+outer.width+view.left,Math.max(summary.width,note.width)+2*view.left));
  return {summary,rolls,cy,note,outer,noteY,used,remaining:stock(after,coreRadius),width,height:evenCeil(noteY+note.height+22)};
}

export function WoundRollStockBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [paper,removed]=seriesColors(2,{theme,palette:colors.palette});
  const hatch=scopedId("roll-removed",[removed,colors.surface]);
  const {summary,rolls,cy,note,outer,noteY}=layout;
  return <g>
    <defs><pattern id={hatch} width={7} height={7} patternUnits="userSpaceOnUse">
      <rect width={7} height={7} fill={mixHex(removed,colors.surface,0.92)}/>
      <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" stroke={removed} strokeOpacity={0.44} strokeWidth={1}/>
    </pattern></defs>
    <TitleBlock x={view.left} y={0} titleBlock={summary}/>
    <Connector x1={view.spacing} x2={view.spacing} y1={cy-view.radius-44} y2={noteY-11} lineWidth={1} lineOpacity={0.61}/>
    {rolls.map(({cx,cy,radius,core,material,contours,wall,usedRing,reading,title,length},i)=><g key={i}>
      <TextLines x={cx} y={cy-view.radius-54} textLines={title} anchor="middle" textColor={colors.strong}/>
      <TextLines x={cx} y={cy-view.radius-33} textLines={reading} anchor="middle" textColor={colors.muted}/>
      {usedRing&&<>
        <path d={usedRing} fill={`url(#${hatch})`}/>
        <circle cx={cx} cy={cy} r={view.radius} fill="none" stroke={removed} strokeDasharray="3 3" strokeWidth={1}/>
        <TextLines x={cx+view.radius+13} y={cy+17} textLines={outer} textColor={colors.muted}/>
      </>}
      <path d={wall} fill={mixHex(material?paper:colors.muted,colors.strong,0.16)}/>
      {material&&<path d={material} fill={mixHex(paper,colors.surface,0.51)}/>}
      {contours.map((r,j)=><circle key={j} cx={cx} cy={cy} r={r} fill="none" stroke={paper} strokeWidth={0.63} strokeOpacity={0.49}/>)}
      <circle cx={cx} cy={cy} r={core} fill={mixHex(colors.muted,colors.surface,0.73)} stroke={colors.muted} strokeWidth={Math.min(0.8,core/4)}/>
      <circle cx={cx} cy={cy} r={core*0.51} fill={mixHex(colors.muted,colors.surface,0.34)} stroke={colors.muted} strokeWidth={Math.min(0.8,core/8)}/>
      <circle cx={cx} cy={cy} r={radius} fill="none" stroke={material?paper:colors.muted} strokeWidth={Math.min(1.1,radius/4)}/>
      <Connector x1={cx} x2={cx-radius} y1={cy} y2={cy} lineWidth={1} color={colors.strong} lineOpacity={0.56}/>
      <circle cx={cx} cy={cy} r={2.15} fill={colors.strong}/>
      <TextLines x={cx} y={cy+view.radius+22} textLines={length} anchor="middle" textColor={colors.strong}/>
    </g>)}
    <TextLines x={view.left} y={noteY} textLines={note} textColor={colors.muted}/>
  </g>;
}
