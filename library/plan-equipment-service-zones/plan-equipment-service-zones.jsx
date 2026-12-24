import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxesOverlap, evenCeil,
  measureBadgeLabel, mixHex, placePointLabels, readableInk, scopedId, segmentBoxRange, seriesColors, STATUS_TONES,
  styleText, sumAmounts, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";
export function floorBounds({x,y,width,depth}) {
  return {left:x,top:y,right:sumAmounts([x,width]),bottom:sumAmounts([y,depth])};
}
export function footprintOverlap(a,b) {
  const part={left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)};
  return part.left<part.right&&part.top<part.bottom?part:null;
}

const pad=23;
const badgeSize=BADGE_SIZES.xs.badgeSize;
const badgeRadius=badgeSize/2;

function boundsOf({x,y,width,height}) {
  return {left:x,right:x+width,top:y,bottom:y+height};
}

function labelFootprints(marks,bounds) {
  const bodies=marks.map(({body})=>body);
  const conflicts=marks.flatMap(({conflicts})=>conflicts);
  const badgeBox=(x,y)=>({x:x-badgeRadius,y:y-badgeRadius,width:badgeSize,height:badgeSize});
  const inside=marks.map(({body,x,cy})=>Math.min(body.width,body.height)>=badgeSize+4&&
    !conflicts.some((conflict)=>boxesOverlap(boundsOf(conflict),boundsOf(badgeBox(x,cy)),2)));
  if(inside.every(Boolean))return marks.map(({x,cy})=>badgeBox(x,cy));
  const points=marks.map(({x,cy,code,body},i)=>({
    x,y:cy,key:code,index:i,reach:inside[i]?badgeRadius:Math.min(body.width,body.height)/2,
    text:inside[i]?undefined:{width:badgeSize,height:badgeSize},
  }));
  const keepClear=[...bodies,...conflicts].map(boundsOf);
  const leaderFor=({x,y,index,label})=>{
    const start=[x,y],end=[label.x+badgeRadius,label.y+badgeRadius];
    const angle=Math.atan2(y-end[1],x-end[0]);
    const last=[end[0]+Math.cos(angle)*badgeRadius,end[1]+Math.sin(angle)*badgeRadius];
    const [,exit]=segmentBoxRange(start,last,bodies[index]);
    return {index,first:[start[0]+(last[0]-start[0])*exit,start[1]+(last[1]-start[1])*exit],last};
  };
  const placed=placePointLabels(points,{bounds,gap:7,leader:42,round:true,acceptLayout:(labels)=>{
    if(labels.some(({label})=>keepClear.some((box)=>boxesOverlap(box,boundsOf(label),2))))return false;
    return labels.map(leaderFor).every(({index,first,last})=>
      bodies.every((body,i)=>i===index||!segmentBoxRange(first,last,body))&&
      labels.every(({index:other,label})=>index===other||!segmentBoxRange(first,last,label)));
  }});
  const byIndex=new Map(placed.map((item)=>[item.index,{...item.label,leader:leaderFor(item)}]));
  return marks.map(({x,cy},i)=>byIndex.get(i)??badgeBox(x,cy));
}

function clearanceZone(bounds,accessSide,serviceDepth) {
  const {left,right,top,bottom}=bounds;
  const reach={
    north:()=>({...bounds,bottom:top,top:sumAmounts([top,-serviceDepth])}),
    east:()=>({...bounds,left:right,right:sumAmounts([right,serviceDepth])}),
    south:()=>({...bounds,top:bottom,bottom:sumAmounts([bottom,serviceDepth])}),
    west:()=>({...bounds,right:left,left:sumAmounts([left,-serviceDepth])}),
  };
  return reach[accessSide]();
}

export function layoutEquipmentServiceZones({unit,width,depth,equipment,obstacles},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=168)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+24});
  const amount=amountFormatter([width,depth,...equipment.map(({serviceDepth})=>serviceDepth)], undefined, localize.language);
  const solidBodies=[...equipment,...obstacles].map(({name,...item},index)=>({name,index,rect:floorBounds(item)}));
  const zones=equipment.map(({name,accessSide,serviceDepth},i)=>{
    const body=solidBodies[i].rect,zone=clearanceZone(body,accessSide,serviceDepth);
    const blockers=solidBodies.filter((item,index)=>index!==i&&footprintOverlap(zone,item.rect));
    const room={left:0,top:0,right:width,bottom:depth};
    const wall=zone.left<0||zone.right>width||zone.top<0||zone.bottom>depth;
    const wallPart=wall?({
      north:{...zone,bottom:room.top},east:{...zone,left:room.right},
      south:{...zone,top:room.bottom},west:{...zone,right:room.left},
    })[accessSide]:null;
    return {name,body,zone,wall,blockers,accessSide,serviceDepth,
      conflicts:[...(wallPart?[wallPart]:[]),...blockers.map(({rect})=>footprintOverlap(zone,rect))]};
  });
  const blocked=zones.filter(({conflicts})=>conflicts.length).length;
  const summary=wrapTitleBlock({
    eyebrow:localize("Service-face clearance"),title:localize("{0} of {1} service zones clear", [zones.length-blocked, zones.length]),
    description:localize("{0} × {1} {2} room · room and clearances share one scale", [amount(width), amount(depth), unit]),
  },{measureText,style:styleText(options),maxWidth:655,wordCap:678});
  const envelope={
    left:Math.min(0,...zones.map(({zone})=>zone.left)),top:Math.min(0,...zones.map(({zone})=>zone.top)),
    right:Math.max(width,...zones.map(({zone})=>zone.right)),bottom:Math.max(depth,...zones.map(({zone})=>zone.bottom)),
  };
  const scale=Math.min(503/(envelope.right-envelope.left),315/(envelope.bottom-envelope.top));
  const top=summary.height+73;
  const x=(value)=>pad+(value-envelope.left)*scale,y=(value)=>top+(value-envelope.top)*scale;
  const graphic=(rect)=>({x:x(rect.left),y:y(rect.top),width:(rect.right-rect.left)*scale,height:(rect.bottom-rect.top)*scale});
  const floor=graphic({left:0,top:0,right:width,bottom:depth});
  const side=x(envelope.right)+30;
  const depthScale=137/Math.max(...zones.map(({serviceDepth})=>serviceDepth));
  let listY=top;
  const marks=solidBodies.map(({name,rect},i)=>{
    const body=graphic(rect);
    const source=zones[i];
    const details=source?fit(localize("{0} {1} · {2} face", [amount(source.serviceDepth), unit, localize(source.accessSide)])):null;
    const title=fit(name,TYPE_SCALE.bodyStrong);
    const obstructionNames=source?[...(source.wall?[localize("Room wall")]:[]),...source.blockers.map(({name})=>name)]:[];
    const state=source?fit(obstructionNames.length?localize("Overlap  ·  {0}", [obstructionNames.join(", ")]):localize("Clear"),TYPE_SCALE.smallStrong,185):null;
    const interval=(conflict)=>{
      const {left,right,top,bottom}=source.zone;
      const distances={
        north:[sumAmounts([bottom,-conflict.bottom]),sumAmounts([bottom,-conflict.top])],
        east:[sumAmounts([conflict.left,-left]),sumAmounts([conflict.right,-left])],
        south:[sumAmounts([conflict.top,-top]),sumAmounts([conflict.bottom,-top])],
        west:[sumAmounts([right,-conflict.right]),sumAmounts([right,-conflict.left])],
      };
      return distances[source.accessSide].map((value)=>value*depthScale);
    };
    const profile=source?{length:source.serviceDepth*depthScale,conflicts:source.conflicts.map(interval)}:null;
    const code=String.fromCharCode(65+i);
    const conflicts=source?.conflicts.map((area,index)=>({
      ...graphic(area), blocker:source.blockers[index-Number(source.wall)]?.index??-1,
    }))??[];
    const item={body,title,detail:details,state,profile,y:listY,x:body.x+body.width/2,cy:body.y+body.height/2,code,
      marker:fit(code,TYPE_SCALE.smallStrong),badge:measureBadgeLabel(code,{size:"xs",measureText}),zone:source&&graphic(source.zone),conflicts};
    listY+=title.height+(details?.height??0)+(state?.height??0)+(source?34:10);
    return item;
  });
  const badges=labelFootprints(marks,{x:5,y:top-40,width:side-10,height:y(envelope.bottom)-top+81});
  const foot=Math.max(y(envelope.bottom),listY)+42;
  const note=fit(localize("Hatching marks overlap · inset strips measure obstructions out from the equipment face"),TYPE_SCALE.small,680);
  const legendWidth=Math.max(...marks.map(({title,detail,state})=>Math.max(title.width,detail?.width??0,state?.width??0)));
  return {summary,floor,marks,badges,side,foot,note,zones,blocked,
    width:evenCeil(Math.max(side+223,side+19+legendWidth+pad,Math.max(summary.width,note.width)+2*pad)),height:evenCeil(foot+note.height+17)};
}

export function EquipmentServiceZonesBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const warn=STATUS_TONES.negative;
  const inks=seriesColors(layout.zones.length,{theme,palette:colors.palette});
  const {summary,floor,marks,badges,side,foot,note}=layout;
  const bodyFills=marks.map(({detail},i)=>mixHex(detail?inks[i]:colors.muted,colors.surface,detail?0.24:0.51));
  const floorHatches=[colors.surface,...bodyFills].map((fill,index)=>({
    id:scopedId("service-collision-plan",[index,fill]),
    ink:readableInk(warn,textOn(fill),fill,3),
  }));
  const profileFill=mixHex(warn,colors.surface,0.77);
  const profileHatch=scopedId("service-collision-profile",[warn,profileFill]);
  const profileInk=readableInk(warn,colors.contrast,profileFill,3);
  const hatchLines="M-1 1L1 -1M-1 7L7 -1M5 7L7 5";
  return <g>
    <defs>
      {floorHatches.map(({id,ink})=><pattern key={id} id={id} patternUnits="userSpaceOnUse" width={6} height={6}>
        <path d={hatchLines} stroke={ink} strokeWidth={0.92}/>
      </pattern>)}
      <pattern id={profileHatch} patternUnits="userSpaceOnUse" width={6} height={6}>
        <rect width={6} height={6} fill={profileFill}/>
        <path d={hatchLines} stroke={profileInk} strokeWidth={0.92}/>
      </pattern>
    </defs>
    <TitleBlock x={pad} y={0} titleBlock={summary}/>
    <rect {...floor} fill={mixHex(colors.muted,colors.surface,0.94)} stroke={colors.muted} strokeWidth={1.2}/>
    {[0.25,0.5,0.75].map((fraction)=><g key={fraction}>
      <Connector x1={floor.x+floor.width*fraction} x2={floor.x+floor.width*fraction} y1={floor.y} y2={floor.y+floor.height} lineWidth={0.75} lineOpacity={0.44} dash="dotted"/>
      <Connector x1={floor.x} x2={floor.x+floor.width} y1={floor.y+floor.height*fraction} y2={floor.y+floor.height*fraction} lineWidth={0.75} lineOpacity={0.44} dash="dotted"/>
    </g>)}
    {marks.map(({zone},i)=>zone&&<rect key={i} {...zone} fill={inks[i]} fillOpacity={0.14}
      stroke={inks[i]} strokeWidth={1.25} strokeDasharray="5 3"/>)}
    {marks.map(({body,detail},i)=>{
      const ink=detail?inks[i]:colors.muted;
      return <rect key={i} {...body} fill={bodyFills[i]} stroke={ink} strokeWidth={1}/>;
    })}
    {marks.flatMap(({conflicts},i)=>conflicts.map(({blocker,...area},j)=>{
      const {id,ink}=floorHatches[blocker+1];
      return <rect key={i+"-"+j} {...area} fill={`url(#${id})`} stroke={ink} strokeWidth={0.72}/>;
    }))}
    {marks.map(({body},i)=>body.width>=23&&body.height>=22&&<rect key={i}
      x={body.x+5} y={body.y+5} width={body.width-10} height={body.height-10}
      fill="none" stroke={colors.surface} strokeWidth={1} strokeOpacity={0.68}/>)}
    {marks.map(({y,detail,title,state,marker,badge,profile},i)=>{
      const ink=detail?inks[i]:colors.muted;
      const profileY=y+title.height+(detail?.height??0)+(state?.height??0)+12;
      const {x,y:badgeY,leader}=badges[i];
      return <g key={i}>
        {leader&&<Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={ink} lineWidth={1}/>}
        <Badge x={x} y={badgeY} size="xs" radius="full" label={badge} color={ink} borderStyle="strong"/>
        <Connector x1={side} x2={layout.width-pad} y1={y-5} y2={y-5} lineWidth={0.8} lineOpacity={0.55}/>
        <TextLines x={side} y={y+1} textLines={marker} textColor={ink}/>
        <TextLines x={side+19} y={y} textLines={title} textColor={colors.strong}/>
        {detail&&<TextLines x={side+19} y={y+title.height+2} textLines={detail} textColor={colors.muted}/>}
        {state&&<TextLines x={side+19} y={y+title.height+detail.height+5} textLines={state} textColor={colors.strong}/>}
        {profile&&<g transform={`translate(${side+19} ${profileY})`}>
          <path d={`M0 0H${profile.length}V8H0Z`} fill={mixHex(ink,colors.surface,0.78)} stroke={ink} strokeWidth={0.77}/>
          {profile.conflicts.map(([from,to],j)=><rect key={j} x={from} y={0} width={to-from} height={8} fill={`url(#${profileHatch})`} stroke={profileInk} strokeWidth={0.65}/>)}
          <path d={`M0 -3V11M${profile.length} -3V11`} fill="none" stroke={ink} strokeWidth={0.9}/>
        </g>}
      </g>;
    })}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
