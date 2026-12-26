import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, decimalIntegerGrid, evenCeil, mixHex, readableInk, scopedId,
  seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=25;
const marker=11;

function within(waypoint,site) {
  const {values:[x,y,cx,cy,r]}=decimalIntegerGrid([waypoint.x,waypoint.y,site.x,site.y,site.reachRadius]);
  return (x-cx)**2n+(y-cy)**2n<=r**2n;
}

export function layoutFacilityReachOverlap({unit,width,depth,sites,waypoints},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=180)=>wrapLines(text,{measureText,style,maxWidth,wordCap:Math.max(maxWidth+24,Math.ceil(measureText(text,style)))});
  const fmt=amountFormatter([width,depth,...sites.map(({reachRadius})=>reachRadius)], undefined, localize.language);
  const coverage=waypoints.map((point)=>sites.flatMap((site,i)=>within(point,site)?[i]:[]));
  const multiple=coverage.filter(({length})=>length===2).length;
  const uncovered=coverage.filter(({length})=>length===0).length;
  const total=waypoints.length;
  const title=wrapTitleBlock({
    eyebrow:localize("Facility reach"),title:total?localize("{0} of {1} marked locations in reach", [total-uncovered, total]):localize("Reach at two stations"),
    description:total?localize("{0} in both areas · {1} outside the supplied limits", [multiple, uncovered]):localize("No checkpoints were supplied"),
  },{measureText,style:styleText(options),maxWidth:620,wordCap:649});
  const scale=Math.min(530/width,338/depth);
  const w=width*scale,h=depth*scale;
  const axes={width:fit(localize("Width  {0} {1}", [fmt(width), unit]),TYPE_SCALE.smallStrong),depth:fit(localize("Depth  {0} {1}", [fmt(depth), unit]),TYPE_SCALE.smallStrong)};
  const top=title.height+76,left=evenCeil(Math.max(pad,pad+(axes.width.width-w)/2));
  const side=evenCeil(Math.max(left+w+54,left+axes.depth.width+24));
  const x=(value)=>left+value*scale;
  const y=(value)=>top+value*scale;
  const marks=[...sites,...waypoints];
  const dense=(px,py)=>marks.some((other)=>(other.x!==px||other.y!==py)&&Math.hypot(px-other.x,py-other.y)*scale<marker*2+2);
  const coordinate=(px,py)=>fit(`${fmt(px)}, ${fmt(py)} ${unit}`);
  let siteY=top+5;
  const anchors=sites.map(({name,reachRadius,x:cx,y:cy},i)=>{
    const label=fit(name,TYPE_SCALE.bodyStrong),detail=fit(localize("{0} {1} radius", [fmt(reachRadius), unit]));
    const close=dense(cx,cy);
    const position=close?coordinate(cx,cy):null;
    const anchor={x:x(cx),y:y(cy),radius:reachRadius*scale,name:label,detail,tag:fit(i?"B":"A",TYPE_SCALE.smallStrong),siteY,close,position};
    siteY+=label.height+detail.height+(position?.height??0)+16;
    return anchor;
  });
  const areaLabel=total?fit(localize("REACH CHECKPOINTS"),TYPE_SCALE.smallStrong):null;
  const checkpointY=siteY+9;
  let listY=checkpointY+Math.max(20,(areaLabel?.height??0)+4);
  const locations=waypoints.map(({name,x:px,y:py},i)=>{
    const groups=coverage[i];
    const close=dense(px,py);
    const position=close?coordinate(px,py):null;
    const result={
      x:x(px),y:y(py),name:fit(name,TYPE_SCALE.bodyStrong),groups,listY,close,position,
      status:fit(groups.length===2?localize("Both stations"):groups.length?localize("Station {0}", [groups[0]?"B":"A"]):localize("Outside reach")),
      tag:fit(String(i+1),TYPE_SCALE.smallStrong),
    };
    listY+=result.name.height+result.status.height+(position?.height??0)+12;
    return result;
  });
  const hasDense=[...anchors,...locations].some(({close})=>close);
  const note=fit(localize("The hatched lens is shared · boundary points are included{0}", [hasDense?localize(" · close marks use the coordinate key"):""]),TYPE_SCALE.small,712);
  const bottom=Math.max(top+h+68,listY+12);
  return {
    title,anchors,locations,top,left,w,h,side,note,bottom,coverage,axes,checkpointY,areaLabel,
    width:evenCeil(Math.max(side+223,side+(areaLabel?.width??0)+pad,note.width+2*pad,title.width+2*pad,
      ...anchors.map(({name,detail,position})=>side+23+Math.max(name.width,detail.width,position?.width??0)+pad),
      ...locations.map(({name,status,position})=>side+23+Math.max(name.width,status.width,position?.width??0)+pad))),
    height:evenCeil(bottom+note.height+21),
  };
}

export function FacilityReachOverlapBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const inks=seriesColors(3,{theme,palette:colors.palette});
  const {title,anchors,locations,top,left,w,h,side,note,bottom,axes,areaLabel,checkpointY}=layout;
  const floor=scopedId("reach-floor",[left,top,w,h]),reach=scopedId("reach-west",[anchors[0].x,anchors[0].y,anchors[0].radius]);
  const hatch=scopedId("reach-both",[inks[2],colors.surface]);
  const light=mixHex(colors.muted,colors.surface,0.94);
  const ground=theme.grounds[0].background;
  const overlapFill=mixHex(inks[2],colors.surface,0.79);
  const hatchInk=readableInk(mixHex(inks[2],overlapFill,0.49),colors.contrast,overlapFill,3);
  const circleFills=inks.slice(0,2).map((ink)=>mixHex(ink,colors.surface,0.73));
  const backdrops=[light,...circleFills.map((fill)=>mixHex(fill,light,0.37)),overlapFill];
  const markInks=inks.map((ink)=>backdrops.reduce((mark,fill)=>readableInk(mark,colors.contrast,fill,3),ink));
  const codeInks=inks.map((ink)=>readableInk(readableInk(ink,colors.contrast,ground),colors.contrast,colors.surface));
  return <g>
    <defs>
      <clipPath id={floor}><rect x={left} y={top} width={w} height={h}/></clipPath>
      <clipPath id={reach}><circle cx={anchors[0].x} cy={anchors[0].y} r={anchors[0].radius}/></clipPath>
      <pattern id={hatch} patternUnits="userSpaceOnUse" width={7} height={7}>
        <rect width={7} height={7} fill={overlapFill}/>
        <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" stroke={hatchInk} strokeWidth={0.9}/>
      </pattern>
    </defs>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    <rect x={left} y={top} width={w} height={h} fill={light} stroke={colors.muted} strokeWidth={0.9}/>
    <g clipPath={`url(#${floor})`}>
      {[0.25,0.5,0.75].map((part)=><g key={part}>
        <Connector x1={left+w*part} x2={left+w*part} y1={top} y2={top+h} lineWidth={0.75} lineOpacity={0.41} dash="dashed"/>
        <Connector x1={left} x2={left+w} y1={top+h*part} y2={top+h*part} lineWidth={0.75} lineOpacity={0.41} dash="dashed"/>
      </g>)}
      {anchors.map(({x,y,radius},i)=>
        <circle key={i} cx={x} cy={y} r={radius} fill={circleFills[i]} fillOpacity={0.63}/>)}
      <circle cx={anchors[1].x} cy={anchors[1].y} r={anchors[1].radius}
        clipPath={`url(#${reach})`} fill={`url(#${hatch})`}/>
      {anchors.map(({x,y,radius},i)=><g key={i}>
        <circle cx={x} cy={y} r={radius} fill="none" stroke={markInks[i]} strokeWidth={1.2} strokeDasharray="5 4"/>
        <Connector x1={x} x2={x} y1={y} y2={y-radius} lineWidth={1} color={markInks[i]}/>
      </g>)}
    </g>
    {locations.flatMap(({x,y,groups},i)=>groups.map((index)=><Connector key={i+"-"+index} x1={anchors[index].x} y1={anchors[index].y}
      x2={x} y2={y} color={markInks[index]} lineWidth={1.15}/>))}
    <TextLines x={left+w/2} y={top-28} textLines={axes.width} anchor="middle" textColor={colors.muted}/>
    <TextLines x={left} y={top+h+19} textLines={axes.depth} textColor={colors.muted}/>
    {anchors.map(({x,y,tag,name,detail,siteY:sy,close,position},i)=>{
      const ink=codeInks[i];
      return <g key={i}>
        {close?<circle cx={x} cy={y} r={3} fill={markInks[i]}/>:<>
          <path d={`M${x} ${y-marker}L${x+marker} ${y}L${x} ${y+marker}L${x-marker} ${y}Z`} fill={colors.surface} stroke={markInks[i]} strokeWidth={1.5}/>
          <TextLines x={x} y={y-tag.height/2} textLines={tag} anchor="middle" textColor={ink}/>
        </>}
        <TextLines x={side} y={sy} textLines={tag} textColor={ink}/>
        <TextLines x={side+23} y={sy} textLines={name} textColor={colors.strong}/>
        <TextLines x={side+23} y={sy+name.height+2} textLines={detail} textColor={colors.muted}/>
        {position&&<TextLines x={side+23} y={sy+name.height+detail.height+2} textLines={position} textColor={colors.muted}/>}
      </g>;
    })}
    {areaLabel&&<TextLines x={side} y={checkpointY} textLines={areaLabel} textColor={colors.muted}/>}
    {locations.map(({x,y,name,status,groups,tag,listY,close,position},i)=>{
      const index=groups.length===2?2:groups[0];
      const ink=codeInks[index]??colors.strong;
      const outline=markInks[index]??colors.strong;
      return <g key={i}>
        <circle cx={x} cy={y} r={close?3:marker-1} fill={colors.surface} stroke={outline} strokeWidth={close?1:1.5} strokeDasharray={groups.length?undefined:"2 2"}/>
        {!close&&<TextLines x={x} y={y-tag.height/2} textLines={tag} anchor="middle" textColor={ink}/>}
        <Connector x1={side} x2={layout.width-pad} y1={listY-4} y2={listY-4} lineWidth={1} lineOpacity={0.59}/>
        <TextLines x={side} y={listY+1} textLines={tag} textColor={ink}/>
        <TextLines x={side+23} y={listY} textLines={name} textColor={colors.strong}/>
        <TextLines x={side+23} y={listY+name.height+2} textLines={status} textColor={colors.muted}/>
        {position&&<TextLines x={side+23} y={listY+name.height+status.height+2} textLines={position} textColor={colors.muted}/>}
      </g>;
    })}
    <TextLines x={pad} y={bottom} textLines={note} textColor={colors.muted}/>
  </g>;
}
