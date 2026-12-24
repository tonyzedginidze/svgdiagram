import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, STATUS_TONES, amountFormatter, layoutBeeswarm, measureLines, mixHex, readableInk, styleText, useTheme, valuePosition,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const lo=Math.min(...P.grades.map(g=>g.minimum),...P.observations.map(o=>o.value)),hi=Math.max(...P.grades.map(g=>g.maximum),...P.observations.map(o=>o.value));
  const pos=v=>161*valuePosition(v,lo,hi);
  let below=0,above=0;
  const grades=P.grades.map(g=>{const obs=P.observations.filter(o=>o.grade===g.label);
    const swarm=layoutBeeswarm({points:obs.map(o=>({id:o.id,position:pos(o.value),radius:3.5})),gap:.7});
    return {...g,name:line(g.label),width:Math.max(72,line(g.label).width+12,2*Math.max(swarm.above,swarm.below)+26),points:obs.map((o,i)=>{if(o.value<g.minimum)below++;if(o.value>g.maximum)above++;return {value:o.value,dx:swarm.points[i].offset,out:o.value<g.minimum||o.value>g.maximum};})};});
  const format=amountFormatter([lo,hi], undefined, localize.language);
  const ticks=[lo,(lo+hi)/2,hi].map(value=>({value,label:line(format(value),TYPE_SCALE.small)}));
  const gutter=Math.max(49,...ticks.map(({label})=>label.width+18));
  let left=gutter;for(const g of grades){g.x=left;left+=g.width;}
  const unit=line(localize("Annual pay · {0}", [P.unit]),styleText(options).title);
  const summary=line(localize("{0} below range  ·  {1} above range", [below, above]));
  const mid=line(localize("Policy midpoint"),TYPE_SCALE.small);
  const width=Math.max(left+6,unit.width+mid.width+33,summary.width+21);
  const top=Math.max(unit.height,mid.height)+15;
  return {grades,pos,width,height:top+226,ticks,gutter,unit,summary,mid,top};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {grades,pos,width,top,gutter,ticks}=layout,base=top+161,y=v=>base-pos(v);
  const bands=[0.86,0.9].map(weight=>mixHex(colors.accent,colors.surface,weight));
  const backdrops=[theme.grounds[0].background,...bands];
  const observationInk=(ink)=>backdrops.reduce((mark,fill)=>readableInk(mark,colors.contrast,fill,3),ink);
  const warning=observationInk(STATUS_TONES.warning);
  const midpoint=observationInk(colors.muted);
  const trace=field=>grades.map((g,i)=>(i?"V"+y(g[field]):"M"+g.x+" "+y(g[field]))+"H"+(g.x+g.width)).join("");
  return <g><TextLines x={0} y={2} textLines={layout.unit}/><TextLines x={width} y={2} anchor="end" textLines={layout.mid}/>
    <path d={`M${width-layout.mid.width-21} 9h14`} stroke={colors.strong} strokeDasharray="3 2"/>
    {ticks.map(({value,label})=><g key={value}><path d={`M${gutter-5} ${y(value)}H${width}`} stroke={colors.rule} strokeDasharray="2 3"/><TextLines x={gutter-9} y={y(value)-label.height/2} textLines={label} anchor="end"/></g>)}
    {grades.map((g,i)=>{const cx=g.x+g.width/2;return <g key={i}><rect x={g.x} y={y(g.maximum)} width={g.width} height={y(g.minimum)-y(g.maximum)} fill={bands[i%2]}/>
      <path d={`M${g.x+3} ${y(g.midpoint)}h${g.width-6}`} stroke={midpoint} strokeDasharray="3 2"/>
      {g.points.map((p,j)=><circle key={j} cx={cx+p.dx} cy={y(p.value)} r={3.5} fill={p.out?warning:colors.strong} stroke={colors.surface} strokeWidth={.8}/>)}
      <TextLines x={cx} y={base+12} textLines={g.name} anchor="middle"/></g>;})}
    <path d={trace("minimum")+" "+trace("maximum")} stroke={observationInk(colors.accent)} fill="none" strokeWidth={1.4}/>
    <path d={`M0 ${base+35}H${width}`} stroke={colors.rule}/><circle cx={5} cy={base+50} r={3.5} fill={warning}/><TextLines x={15} y={base+43} textLines={layout.summary}/></g>;
}
