import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil, mixHex, readableInk, scopedId,
  seriesColors, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW=Object.freeze({length:497,width:25,row:171,plotLeft:23,ledge:37,sideGap:36,sideWidth:239});
const ids="ABCDE";

export function layoutServiceRouteEffortProfiles({routes,sections,timeUnit},measureText,options, localize = englishLabels) {
  const profiles=routes.map(({name})=>{
    const parts=sections.filter(({group})=>group===name);
    const elapsed=sumAmounts(parts.map(({duration})=>duration));
    const active=parts.filter(({kind})=>kind==="active").map(({duration})=>duration);
    const waiting=parts.filter(({kind})=>kind==="waiting").map(({duration})=>duration);
    return {name,parts,elapsed,active:sumAmounts(active),waiting:sumAmounts(waiting)};
  });
  const fmt=amountFormatter(profiles.map(({elapsed})=>elapsed), undefined, localize.language);
  const show=(value)=>fmt(Number(value.toPrecision(11)));
  const fit=(text,style=TYPE_SCALE.small,maxWidth=187)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+28});
  const summary=wrapTitleBlock({
    eyebrow:localize("Total time by route"),title:localize("{0} vs {1} {2}", [show(profiles[0].elapsed), show(profiles[1].elapsed), timeUnit]),
    description:localize("{0} vs {1} {2} of customer activity", [show(profiles[0].active), show(profiles[1].active), timeUnit]),
  },{measureText,style:styleText(options),maxWidth:459,wordCap:497});
  const scale=valueScale([0,Math.max(...profiles.map(({elapsed})=>elapsed))],{ticks:6});
  const tickLabels=scale.ticks.map((tick)=>fit(show(tick)));
  const span=evenCeil(Math.max(VIEW.length,scale.minimumLength(tickLabels.map(({width})=>width),13)));
  const x=(t)=>VIEW.plotLeft+span*scale.position(t);
  const start=summary.height+67;
  let top=start;
  const sheets=profiles.map(({name,parts,elapsed,active,waiting},series)=>{
    const base=top+86;
    const project=([u,v,z])=>[x(u)+(VIEW.width-v)*0.72,base-(VIEW.width-v)*0.43-z];
    const floor=boxFaces(project,[0,0,-6],[elapsed,VIEW.width,6]);
    const segments=parts.map(({label,kind,duration},i)=>{
      const from=i?sumAmounts(parts.slice(0,i).map(({duration})=>duration)):0;
      const to=sumAmounts(parts.slice(0,i+1).map(({duration})=>duration));
      const faces=kind==="active"?boxFaces(project,[from,0,0],[to-from,VIEW.width,VIEW.ledge]):null;
      const level=[[from,0,0],[to,0,0],[to,VIEW.width,0],[from,VIEW.width,0]].map(project);
      return {faces,level,from:x(from),to:x(to),id:fit(ids[i],TYPE_SCALE.smallStrong),label:fit(label,TYPE_SCALE.smallStrong),
        duration:fit(show(duration)),kind };
    });
    let rowY=top+34;
    const ledger=segments.map((segment)=>{
      const row={...segment,y:rowY};
      rowY+=Math.max(segment.label.height,segment.duration.height,segment.id.height)+10;
      return row;
    });
    const block= {
      name:fit(name,TYPE_SCALE.bodyStrong),total:fit(localize("{0} {1} total", [show(elapsed), timeUnit]),TYPE_SCALE.smallStrong),
      active:fit(localize("{0} active · {1} waiting", [show(active), show(waiting)])),
      segments,ledger,floor,series,base,top,end:x(elapsed),
    };
    top=Math.max(top+VIEW.row,rowY+17);
    return block;
  });
  const axis=fit(localize("Elapsed time ({0})", [timeUnit]),TYPE_SCALE.smallStrong);
  const note=fit(localize("Segment length follows duration · raised sections are active · hatched sections are waiting"),TYPE_SCALE.small,675);
  const right=x(scale.max), side=right+VIEW.sideGap;
  const last=sheets.at(-1);
  const foot=Math.max(top,last.base+86)+26;
  return {
    width:evenCeil(Math.max(side+VIEW.sideWidth,note.width+VIEW.plotLeft+15)),height:evenCeil(foot+note.height+14),
    summary,sheets,axis,note,right,side,foot,profiles,ticks:scale.ticks.map((tick,i)=>({at:x(tick),text:tickLabels[i]})),
  };
}

export function ServiceRouteEffortProfilesBody({layout}) {
  const theme=useTheme(), {colors}=theme;
  const {summary,sheets,axis,note,right,side,foot,ticks}=layout;
  const background=theme.grounds[0].background;
  const inks=seriesColors(sheets.length,{palette:colors.palette,theme});
  const waitingFill=mixHex(colors.muted,colors.surface,0.83);
  const waitingInk=readableInk(mixHex(waitingFill,colors.muted,0.57),colors.contrast,waitingFill,3.6);
  const hatch=scopedId("journey-waiting",[waitingFill,waitingInk]);
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const left=VIEW.plotLeft;
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={7} height={7}>
      <rect width={7} height={7} fill={waitingFill}/>
      <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" fill="none" stroke={waitingInk} strokeWidth={0.7}/>
    </pattern></defs>
    <TitleBlock titleBlock={summary} x={left} y={0}/>
    {sheets.map(({name,total,active,segments,ledger,floor,series,base,top,end},i)=>{
      const ink=inks[series];
      const labelInk=readableInk(ink,colors.contrast,background);
      const activeFill=readableInk(mixHex(ink,colors.surface,0.27),colors.contrast,background,4.4);
      return <g key={i}>
        <TextLines x={left} y={top-10} textLines={name} textColor={colors.strong}/>
        <TextLines x={left} y={top+name.height-7} textLines={active} textColor={colors.muted}/>
        <TextLines x={side} y={top-2} textLines={total} textColor={labelInk}/>
        {ticks.map(({at},j)=><Connector key={j} x1={at} x2={at} y1={base-43} y2={base+27} lineWidth={1} lineOpacity={0.37}/>)}
        <StyleSolid faces={floor} color={mixHex(colors.muted,colors.surface,0.66)} treatment={paint}/>
        {segments.map(({faces,level,from,to,id},j)=><g key={j}>
          {faces?<StyleSolid faces={faces} color={activeFill} treatment={paint}/>
            :<polygon points={level.map((p)=>p.join(",")).join(" ")} fill={`url(#${hatch})`} stroke={colors.surface} strokeWidth={0.72}/>}
          {to-from>id.width+7&&<TextLines x={(from+to)/2} y={base+12} textLines={id} anchor="middle" textColor={colors.strong}/>}
          <Connector x1={to} x2={to} y1={base+8} y2={base+30} lineWidth={1} lineOpacity={0.62}/>
        </g>)}
        <Connector x1={left} x2={right} y1={base+33} y2={base+33} lineWidth={1}/>
        <Connector x1={left} x2={end} y1={base+33} y2={base+33} color={ink} lineWidth={1.6} cap="butt"/>
        {ledger.map(({label,duration,id,y,kind},j)=><g key={j}>
          <Connector x1={side} x2={layout.width-13} y1={y-4} y2={y-4} lineWidth={1} lineOpacity={0.56}/>
          <TextLines x={side} y={y} textLines={id} textColor={kind==="active"?labelInk:colors.muted}/>
          <TextLines x={side+19} y={y} textLines={label} textColor={colors.strong}/>
          <TextLines x={layout.width-17} y={y} textLines={duration} anchor="end" textColor={colors.muted}/>
        </g>)}
        {i===sheets.length-1&&ticks.map(({at,text},j)=><TextLines key={j} x={at} y={base+42}
          textLines={text} textColor={colors.muted} anchor="middle"/>)}
        {i===sheets.length-1&&<TextLines x={(left+right)/2} y={base+63} textLines={axis} textColor={colors.strong} anchor="middle"/>}
      </g>;
    })}
    <TextLines x={left} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
