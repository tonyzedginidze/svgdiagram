import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, measureLines, readableInk, styleText, textOn, useTheme,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const roles=P.roles.map(r=>({...r,name:line(r.label)})),candidates=P.candidates.map(c=>({...c,name:line(c.label,TYPE_SCALE.small)}));
  const assess=(r,c)=>P.assessments.find(a=>a.from===r&&a.to===c)?.kind;
  const owner=new Map();
  function assign(role,visited){for(const c of candidates){if(visited.has(c.label)||assess(role,c.label)!=="now")continue;
    visited.add(c.label);if(!owner.has(c.label)||assign(owner.get(c.label),visited)){owner.set(c.label,role);return true;}}return false;}
  roles.forEach(r=>assign(r.label,new Set()));
  const left=Math.max(110,...roles.map(r=>r.name.width+16)),step=Math.max(56,...candidates.map(c=>c.name.width+13)),side=left+step*candidates.length+14;
  const results=roles.map(r=>{const chosen=[...owner].find(([,role])=>role===r.label)?.[0];return {role:r,chosen,text:line(chosen||localize("Uncovered")),cells:candidates.map(c=>assess(r.label,c.label))};});
  const head=line(localize("{0} of {1} roles can be covered together", [owner.size, roles.length]),styleText(options).title);
  const legend=[localize("Assigned now"),localize("Ready now"),localize("Developing"),localize("Blank · unassessed")].map(s=>line(s,TYPE_SCALE.small));
  const top=Math.max(67,head.height+38);
  const col=line(localize("Assigned cover"),TYPE_SCALE.small);
  return {results,candidates,step,left,side,top,head,legend,
    width:Math.max(side+Math.max(118,col.width+8,...results.map(r=>r.text.width+8)),head.width+8,legend.reduce((n,item)=>n+item.width+30,0)),
    height:top+68+roles.length*32,col};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {results,candidates,step,left,side,width,height,top}=layout;
  const ready=[colors.soft,colors.surface,theme.grounds[0].background]
    .reduce((ink,fill)=>readableInk(ink,colors.contrast,fill,3),colors.accent);
  return <g><TextLines x={0} y={3} textLines={layout.head}/>
    {candidates.map((c,i)=><TextLines key={c.label} x={left+(i+.5)*step} y={top-26} textLines={c.name} anchor="middle"/>)}
    <TextLines x={side} y={top-26} textLines={layout.col}/>
    {results.map((r,i)=>{const yy=top+i*32,ink=r.chosen?colors.strong:colors.muted;return <g key={i}>
      <rect x={left} y={yy} width={step*candidates.length} height={29} fill={i%2?colors.surface:colors.soft}/><path d={`M0 ${yy+30}H${width}`} stroke={colors.rule}/>
      <TextLines x={left-12} y={yy+7} textLines={r.role.name} anchor="end"/>
      {r.cells.map((kind,j)=>{if(!kind)return null;const xx=left+(j+.5)*step,cy=yy+14,chosen=r.chosen===candidates[j].label;
        return <g key={j}><circle cx={xx} cy={cy} r={chosen?7.5:4.5} fill={kind==="now"?ready:colors.surface} stroke={kind==="now"?ready:colors.muted} strokeWidth={1.5}/>
          {chosen&&<path d={`M${xx-3.5} ${cy}l2.5 2.5 4.6-5`} stroke={textOn(ready)} strokeWidth={1.4} fill="none"/>}</g>;})}
      <TextLines x={side} y={yy+7} textLines={r.text} textColor={ink}/></g>;})}
    {layout.legend.map((t,i)=>{const xx=layout.legend.slice(0,i).reduce((n,k)=>n+k.width+30,0)+8,cy=height-19;
      return <g key={i}>{i<3&&<circle cx={xx} cy={cy} r={i?4.4:7} fill={i<2?ready:colors.surface} stroke={i===2?colors.muted:ready} strokeWidth={1.3}/>}
        {i===0&&<path d={`M${xx-3} ${cy}l2 2 4-4`} stroke={textOn(ready)} fill="none"/>}
        <TextLines x={xx+13} y={cy-7} textLines={t}/></g>;})}</g>;
}
