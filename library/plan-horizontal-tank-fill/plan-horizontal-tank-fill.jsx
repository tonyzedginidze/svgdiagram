import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, evenCeil, mixHex, pointOnCircle, scopedId,
  seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=19, frontRadius=90, span=356;
const extrusion={x:64,y:-18};
const coordinates=(p)=>p.join(" ");

function volumeFraction(height,radius) {
  if(height===radius)return 0.5;
  const half=Math.min(height,2*radius-height);
  const theta=2*Math.asin(Math.sqrt(half/(2*radius)));
  const t2=theta*theta;
  const segment=theta<0.001?theta*t2*(2/3-t2*(2/15-t2*4/315)):theta-Math.sin(theta)*Math.cos(theta);
  return height<=radius?segment/Math.PI:1-segment/Math.PI;
}

function vesselTank(cx,cy,height,radius) {
  const r=frontRadius,back={cx:cx+extrusion.x,cy:cy+extrusion.y};
  const turn=Math.atan2(extrusion.x,-extrusion.y)*180/Math.PI;
  const tangent=(center,angle)=>pointOnCircle({...center,radius:r,angle});
  const a=turn-90,b=turn+90,front={cx,cy};
  const outer=`M${coordinates(tangent(front,a))}L${coordinates(tangent(back,a))}${arcPath({...back,radius:r,start:a,end:b}).replace(/^M[^A]+/,"")}L${coordinates(tangent(front,b))}A${r} ${r} 0 0 0 ${coordinates(tangent(front,a))}Z`;
  const axis=r*(1-height/radius);
  const half=r*Math.sqrt((height/radius)*(2-height/radius));
  const start=[cx-half,cy+axis],end=[cx+half,cy+axis];
  const rear=(point)=>[point[0]+extrusion.x,point[1]+extrusion.y];
  const sheet=[start,end,rear(end),rear(start)].map(coordinates).join(" ");
  const liquid=height>0&&height<radius*2?`M${coordinates(start)}A${r} ${r} 0 ${height>radius?1:0} 0 ${coordinates(end)}Z`:null;
  return {cx,cy,outer,sheet,liquid,start,end,full:height===radius*2};
}

export function layoutHorizontalTankFill({unit,radius,length,before,after},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=264)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+24});
  const volume=Math.PI*radius*radius*length;
  const fractions=[before,after].map((height)=>volumeFraction(height,radius));
  const fmt=amountFormatter([radius,length,before,after], undefined, localize.language);
  const volumeText=(value)=>localize("{0} cubic {1}", [(value>0?localize("About "):"")+fmt(Number(value.toPrecision(5))), unit]);
  const share=(fraction,height)=>{
    if(height===0)return localize.decimal("0%");
    if(height===radius*2)return localize.decimal("100%");
    if(fraction<0.0001)return localize("under 0.01%");
    if(fraction>0.9999)return localize("over 99.99%");
    const rounded=Number((100*fraction).toFixed(2));
    return (rounded===100*fraction?"":localize("about "))+localize.percent(fmt(rounded));
  };
  const title=wrapTitleBlock({
    eyebrow:localize("Cylinder volume"),title:localize("{0} total capacity", [volumeText(volume)]),
    description:localize("{0} {1} internal radius · {2} {3} internal length", [fmt(radius), unit, fmt(length), unit]),
  },{measureText,style:styleText(options),maxWidth:640,wordCap:666});
  const cy=title.height+206;
  const vessels=[before,after].map((height,i)=>{
    const model=vesselTank(pad+119+i*span,cy,height,radius);
    const liquidVolume=fractions[i]*volume;
    const volumeReading=height>0&&liquidVolume===0?localize("Nonzero volume below display precision"):volumeText(liquidVolume);
    return {...model,volume:liquidVolume,share:fractions[i],height,
      name:fit(i?localize("After"):localize("Before"),TYPE_SCALE.bodyStrong),
      level:fit(localize("{0} {1} liquid height", [fmt(height), unit]),TYPE_SCALE.smallStrong),
      reading:fit(localize("{0} · {1} full", [volumeReading, share(fractions[i],height)]),TYPE_SCALE.bodyStrong),
    };
  });
  const note=fit(localize("The end section is to scale · the liquid area determines volume · axial projection is schematic"),TYPE_SCALE.small,678);
  const foot=cy+frontRadius+Math.max(73,...vessels.map(({reading})=>reading.height+39));
  return {width:evenCeil(Math.max(span*2+pad,title.width+2*pad,note.width+2*pad)),height:evenCeil(foot+note.height+18),title,vessels,note,foot,cy,volume};
}

export function HorizontalTankFillBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [water]=seriesColors(1,{theme,palette:colors.palette});
  const hatch=scopedId("tank-liquid",[water]);
  const {title,vessels,cy,note,foot}=layout;
  const shell=mixHex(colors.muted,colors.surface,0.84);
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={7} height={7}>
      <rect width={7} height={7} fill={mixHex(water,colors.surface,0.51)}/>
      <path d="M0 2H7M3 5H7" stroke={water} opacity={0.38} strokeWidth={0.75}/>
    </pattern></defs>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    <Connector x1={span-5} x2={span-5} y1={cy-frontRadius-44} y2={foot-15} lineWidth={1} lineOpacity={0.59}/>
    {vessels.map(({cx,cy,outer,sheet,liquid,start,end,full,name,level,reading},i)=>{
      const center=cx+extrusion.x/3,datum=cx-frontRadius-11,bottom=cy+frontRadius;
      return <g key={i}>
        <TextLines x={center} y={cy-frontRadius-60} textLines={name} anchor="middle" textColor={colors.strong}/>
        <TextLines x={center} y={cy-frontRadius-37} textLines={level} anchor="middle" textColor={colors.muted}/>
        <path d={outer} fill={shell} stroke={colors.muted} strokeWidth={1}/>
        <circle cx={cx+extrusion.x} cy={cy+extrusion.y} r={frontRadius} fill="none" stroke={colors.muted} strokeOpacity={0.44} strokeWidth={0.8}/>
        {liquid&&<polygon points={sheet} fill={mixHex(water,colors.surface,0.66)} stroke={water} strokeWidth={0.95}/>}
        <circle cx={cx} cy={cy} r={frontRadius} fill={colors.surface} fillOpacity={0.79} stroke={colors.muted} strokeWidth={1.1}/>
        <Connector x1={cx-frontRadius} x2={cx+frontRadius} y1={cy} y2={cy} lineWidth={0.75} dash="dotted" lineOpacity={0.42}/>
        {full&&<circle cx={cx} cy={cy} r={frontRadius} fill={`url(#${hatch})`}/>}
        {liquid&&<path d={liquid} fill={`url(#${hatch})`} stroke={water} strokeWidth={0.85}/>}
        <circle cx={cx} cy={cy} r={frontRadius} fill="none" stroke={colors.muted} strokeWidth={1.2}/>
        <Connector x1={datum} x2={start[0]} y1={start[1]} y2={start[1]} color={water} lineWidth={1}/>
        {start[1]!==bottom&&<Connector x1={datum} x2={datum} y1={start[1]} y2={bottom} color={water} lineWidth={1.1}/>}
        <Connector x1={datum-4} x2={cx} y1={bottom} y2={bottom} color={colors.muted} lineWidth={0.85}/>
        <TextLines x={center} y={bottom+27} textLines={reading} anchor="middle" textColor={colors.strong}/>
      </g>;
    })}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
