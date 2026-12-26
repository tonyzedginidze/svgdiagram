import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, roundCoordinate, seriesColors, styleText,
  sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";
export function sharedEnds(reference,alternate) {
  let prefix=0,suffix=0;
  const limit=Math.min(reference.length,alternate.length);
  while(prefix<limit&&reference[prefix]===alternate[prefix]) prefix++;
  while(suffix<limit-prefix&&reference[reference.length-1-suffix]===alternate[alternate.length-1-suffix]) suffix++;
  return {prefix,suffix};
}


const pad=18;
const routeKeys=["Shared","Reference","Alternate"];
const routePath=(points)=>points.map(({px,py},i)=>(i?"L":"M")+px+" "+py).join("");

function trackLengths(points) {
  return points.slice(1).map(({x,y},i)=>Math.hypot(sumAmounts([x,-points[i].x]),sumAmounts([y,-points[i].y])));
}

export function layoutDetourSpliceDistance({unit,width,depth,waypoints,referencePath,alternatePath},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=175)=>wrapLines(text,{measureText,style,maxWidth,wordCap:Math.max(maxWidth+26,Math.ceil(measureText(text,style)))});
  const {prefix,suffix}=sharedEnds(referencePath,alternatePath);
  const scale=Math.min(495/width,274/depth);
  const floorW=width*scale,floorH=depth*scale;
  const fmt=amountFormatter([width,depth], undefined, localize.language);
  const distance=(value)=>{
    const rounded=Number(value.toPrecision(4));
    return (rounded===value?"":"~")+fmt(rounded)+" "+unit;
  };
  const pointAt=new Map(waypoints.map((item)=>[item.id,item]));
  const parts=[referencePath,alternatePath].map((path)=>{
    const lengths=trackLengths(path.map((id)=>pointAt.get(id)));
    const replacement=lengths.slice(prefix-1,path.length-suffix);
    return {path,total:sumAmounts(lengths),pre:prefix>1?sumAmounts(lengths.slice(0,prefix-1)):0,
      post:suffix>1?sumAmounts(lengths.slice(path.length-suffix)):0,part:sumAmounts(replacement)};
  });
  const change=sumAmounts([parts[1].part,-parts[0].part]);
  const summary=wrapTitleBlock({
    eyebrow:localize("Route comparison"),title:change===0?localize("Both paths cover the same distance"):localize(change>0 ? "Alternate is {0} longer" : "Alternate is {0} shorter", [distance(Math.abs(change))]),
    description:localize("{0} reference · {1} alternate", [distance(parts[0].total), distance(parts[1].total)]),
  },{measureText,style:styleText(options),maxWidth:647,wordCap:675});
  const top=summary.height+66;
  const siteRight=pad+floorW+30;
  const sites=waypoints.map(({id,name,x,y},i)=>({id,x,y,px:roundCoordinate(pad+x*scale),py:roundCoordinate(top+y*scale),marker:fit(String(i+1),TYPE_SCALE.smallStrong),name:fit(name,TYPE_SCALE.smallStrong,156)}));
  const byId=new Map(sites.map((site)=>[site.id,site]));
  const trace=(ids)=>routePath(ids.map((id)=>byId.get(id)));
  const pre=referencePath.slice(0,prefix),post=referencePath.slice(-suffix);
  const changed=(path)=>path.slice(prefix-1,path.length-suffix+1);
  const strokes=[
    {key:"start",kind:0,d:trace(pre)},{key:"end",kind:0,d:trace(post)},
    {key:"alternate",kind:2,d:trace(changed(alternatePath))},
    {key:"reference",kind:1,d:trace(changed(referencePath))},
  ];
  const join=new Set([pre.at(-1),post[0]]);
  let listY=top+8;
  const named=sites.map((site,index)=>{
    const dense=sites.some((other,i)=>i!==index&&Math.hypot(site.px-other.px,site.py-other.py)<29);
    const coordinate=dense?fit(`${fmt(site.x)}, ${fmt(site.y)} ${unit}`,TYPE_SCALE.small,156):null;
    const out={...site,dense,coordinate,join:join.has(site.id),listY};
    listY+=Math.max(site.name.height+(coordinate?.height??0),site.marker.height)+8;
    return out;
  });
  const legend=routeKeys.map((label)=>fit(localize(label),TYPE_SCALE.smallStrong));
  const legendX=[pad+40];
  for(const entry of legend.slice(0,-1)) legendX.push(legendX.at(-1)+Math.max(95,Math.ceil(entry.width)+30));
  const legendRight=legendX.at(-1)+legend.at(-1).width;
  const legendY=Math.max(top+floorH+12,legendRight+8>siteRight?listY:0);
  const rulerTop=Math.max(legendY+39,listY+27,...legend.map(({height})=>legendY+height+23));
  const lengths=parts.map(({total})=>total);
  const domain=valueScale([0,...lengths],{ticks:7});
  const tickLabels=domain.ticks.map((tick)=>fit(fmt(tick)));
  const rulerW=evenCeil(Math.max(472,domain.minimumLength(tickLabels.map(({width})=>width),16)));
  const rulerLeft=pad+Math.max(90,...legend.slice(1).map(({width})=>Math.ceil(width)+12));
  const lengthX=(value)=>rulerLeft+rulerW*domain.position(value);
  const rulers=parts.map(({total,pre,part,post},i)=>({
    from:lengthX(0),pre:lengthX(pre),changed:lengthX(sumAmounts([pre,part])),to:lengthX(total),post,total,part,
    label:legend[i+1],details:fit(localize("{0} replacement", [distance(part)]),TYPE_SCALE.smallStrong,204),
    y:rulerTop+26+i*52,
  }));
  const denseNote=named.some(({dense})=>dense)?localize(" · Close points are keyed by coordinates"):"";
  const note=fit(localize("Double rings mark the detour junctions · ~ marks rounded distances{0}", [denseNote]),TYPE_SCALE.small,689);
  const axisY=rulerTop+119;
  return {summary,top,floorW,floorH,siteRight,named,strokes,rulers,parts,change,axisY,note,
    tickLabels:domain.ticks.map((value,i)=>({at:lengthX(value),label:tickLabels[i]})),
    axis:fit(localize("Path length ({0})", [unit]),TYPE_SCALE.smallStrong),legend,legendX,legendY,
    width:evenCeil(Math.max(siteRight+205,legendRight+pad,lengthX(domain.max)+tickLabels.at(-1).width/2+pad,note.width+pad*2,
      summary.width+pad*2,...named.map(({name,coordinate})=>siteRight+20+Math.max(name.width,coordinate?.width??0)+pad),
      ...rulers.map(({pre,changed,details})=>(pre+changed)/2+details.width/2+pad))),height:evenCeil(axisY+80+note.height)};
}

export function DetourSpliceDistanceBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [reference,alternate,junction]=seriesColors(3,{theme,palette:colors.palette});
  const inks=[colors.muted,reference,alternate];
  const {summary,top,floorW,floorH,siteRight,named,strokes,rulers,axisY,note,tickLabels,axis,legend}=layout;
  const ground=theme.grounds[0].background;
  const floorFill=mixHex(colors.muted,colors.surface,0.95);
  const sharedFill=mixHex(inks[0],colors.surface,0.76);
  const routeInks=inks.map((ink)=>[floorFill,colors.surface,ground].reduce((mark,fill)=>readableInk(mark,colors.contrast,fill,3),ink));
  const junctionMark=readableInk(readableInk(junction,colors.contrast,floorFill,3),colors.contrast,colors.surface,3);
  const junctionText=readableInk(junction,colors.contrast,ground);
  const guideInk=readableInk(mixHex(junction,ground,0.28),colors.contrast,ground,3);
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={summary}/>
    <rect x={pad} y={top} width={floorW} height={floorH} fill={floorFill} stroke={colors.muted} strokeWidth={0.8}/>
    {[0.25,0.5,0.75].map((portion)=><g key={portion}>
      <Connector x1={pad+floorW*portion} x2={pad+floorW*portion} y1={top} y2={top+floorH} lineWidth={0.7} lineOpacity={0.43} dash="dotted"/>
      <Connector x1={pad} x2={pad+floorW} y1={top+floorH*portion} y2={top+floorH*portion} lineWidth={0.7} lineOpacity={0.43} dash="dotted"/>
    </g>)}
    {strokes.map(({key,kind,d})=><g key={key}>
      {kind!==1&&<path d={d} fill="none" stroke={colors.surface} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round"/>}
      <path d={d} fill="none" stroke={routeInks[kind]} strokeWidth={kind===1?4:6} strokeDasharray={kind===1?"6 5":undefined} strokeLinejoin="round" strokeLinecap="round"/>
      {kind!==1&&<path d={d} fill="none" stroke={colors.surface} strokeWidth={0.85} strokeOpacity={0.73} strokeLinejoin="round"/>}
    </g>)}
    {named.map(({px,py,marker,name,join,listY,dense,coordinate},i)=><g key={i}>
      {join&&<circle cx={px} cy={py} r={dense?5:13.1} fill="none" stroke={junctionMark} strokeWidth={dense?1:1.8}/>}
      <circle cx={px} cy={py} r={dense?2.8:9.3} fill={dense?colors.strong:colors.surface} stroke={colors.muted} strokeWidth={1}/>
      {!dense&&<TextLines x={px} y={py-marker.height/2} textLines={marker} textColor={colors.strong} anchor="middle"/>}
      <TextLines x={siteRight} y={listY} textLines={marker} textColor={join?junctionText:colors.muted}/>
      <TextLines x={siteRight+20} y={listY} textLines={name} textColor={colors.strong}/>
      {coordinate&&<TextLines x={siteRight+20} y={listY+name.height} textLines={coordinate} textColor={colors.muted}/>}
    </g>)}
    {legend.map((label,i)=><g key={i}>
      <Connector x1={layout.legendX[i]-18} x2={layout.legendX[i]-4} y1={layout.legendY+7} y2={layout.legendY+7}
        color={routeInks[i]} lineWidth={2} dash={i===1?"dashed":undefined}/>
      <TextLines x={layout.legendX[i]} y={layout.legendY} textLines={label} textColor={colors.muted}/>
    </g>)}
    {tickLabels.map(({at,label},i)=><g key={i}>
      <Connector x1={at} x2={at} y1={rulers[0].y-21} y2={axisY} lineWidth={0.75} lineOpacity={0.45}/>
      <TextLines x={at} y={axisY+8} textLines={label} textColor={colors.muted} anchor="middle"/>
    </g>)}
    {["pre","changed"].map((key)=><Connector key={key} x1={rulers[0][key]} x2={rulers[1][key]} y1={rulers[0].y+7} y2={rulers[1].y-7}
      color={guideInk} lineWidth={1.1} dash="dashed"/>)}
    {rulers.map(({from,pre,changed,to,y,label,details},i)=>{
      const ink=inks[i+1];
      const fill=mixHex(ink,colors.surface,0.27);
      const edge=[fill,sharedFill,ground].reduce((mark,backdrop)=>readableInk(mark,colors.contrast,backdrop,3),ink);
      const endpoint=[fill,sharedFill,colors.surface].reduce((mark,backdrop)=>readableInk(mark,colors.contrast,backdrop,3),junctionMark);
      const totalInk=[fill,sharedFill,ground].reduce((mark,backdrop)=>readableInk(mark,colors.contrast,backdrop,3),inks[0]);
      return <g key={i}>
        <TextLines x={pad} y={y-6} textLines={label} textColor={colors.strong}/>
        <path d={`M${from} ${y-7}H${to}V${y+7}H${from}Z`} fill={sharedFill}/>
        <path d={`M${pre} ${y-7}H${changed}V${y+7}H${pre}Z`} fill={fill}/>
        <path d={`M${pre} ${y-7}H${changed}M${pre} ${y+7}H${changed}`} fill="none" stroke={edge} strokeWidth={0.8}/>
        {[pre,changed].map((at,index)=><circle key={index} cx={at} cy={y} r={3.3} fill={colors.surface} stroke={endpoint} strokeWidth={1.1}/>)}
        <Connector x1={to} x2={to} y1={y-11} y2={y+11} color={totalInk} lineWidth={1}/>
        <TextLines x={(pre+changed)/2} y={y-13-details.height} textLines={details} textColor={readableInk(ink,colors.contrast,ground)} anchor="middle"/>
      </g>;
    })}
    <TextLines x={(tickLabels[0].at+tickLabels.at(-1).at)/2} y={axisY+28} anchor="middle" textLines={axis} textColor={colors.strong}/>
    <TextLines x={pad} y={axisY+59} textLines={note} textColor={colors.muted}/>
  </g>;
}
