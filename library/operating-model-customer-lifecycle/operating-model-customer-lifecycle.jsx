import React from "react";
import { Surface, TitleBlock, mixHex, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ stages, groups },measureText,options) {
  const text=(content,maxWidth)=>wrapTitleBlock(content,{measureText,style:styleText(options),maxWidth,wordCap:490});
  const blocks=stages.map(s=>text({eyebrow:s.owner,title:s.label,description:s.description},150));
  const bases=groups.map(g=>text({title:g.label,description:g.description},300));
  const cell=Math.max(152,...blocks.map(b=>b.width+32)),span=Math.max(stages.length*cell,...bases.map(b=>b.width+40));
  const platform=Math.max(...blocks.map(b=>b.height))+36;
  const support=Math.max(...bases.map(b=>b.height))+23;
  return {blocks,bases,span,cell:span/stages.length,platform,support,width:span+18,height:platform+22+support*bases.length+13};
}
export function Body({layout}) {
  const {colors}=useTheme(),{blocks,bases,cell,span,platform,support}=layout;
  return <g>
    {blocks.map((b,i)=>{
      const x=i*cell+1, w=cell-5, top=13, hue=colors.palette[i%colors.palette.length], fill=mixHex(hue,colors.surface,0.82);
      return <g key={i}>
        <path d={`M${x} ${top} l15 -12 h${w} l-15 12 Z`} fill={mixHex(hue,colors.surface,0.65)}/>
        <path d={`M${x+w} ${top} l15 -12 v${platform-13} l-15 12 Z`} fill={mixHex(hue,colors.surface,0.48)}/>
        <rect x={x} y={top} width={w} height={platform-13} fill={fill}/>
        <TitleBlock titleBlock={b} x={x+13} y={top+(platform-13-b.height)/2}/>
      </g>;
    })}
    {bases.map((b,i)=>{
      const y=platform+12+i*support, h=support-3, fill=i===0?colors.strong:mixHex(colors.muted,colors.strong,0.48);
      return <g key={i}>
        <path d={`M1 ${y} l15 -10 h${span-5} l-15 10 Z`} fill={mixHex(fill,colors.surface,0.22)}/>
        <path d={`M${span-4} ${y} l15 -10 v${h} l-15 10 Z`} fill={mixHex(fill,colors.contrast,0.14)}/>
        <rect x={1} y={y} width={span-5} height={h} fill={fill}/>
        <TitleBlock titleBlock={b} x={16} y={y+(h-b.height)/2} textColor={colors.surface} mutedColor={colors.surface}/>
      </g>;
    })}
  </g>;
}
