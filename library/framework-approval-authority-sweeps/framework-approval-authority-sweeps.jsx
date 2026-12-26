import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, evenCeil, mixHex, pointOnCircle, readableInk,
  sectorPath, seriesColors, styleText, useTheme, valuePosition, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const sweep = {start:-90,end:90};
const pad = 18;

export function layoutApprovalAuthoritySweeps({unit, maximum, roles}, measureText, options, localize = englishLabels) {
  const fmt = amountFormatter([maximum,...roles.map((role)=>role.maximum)], undefined, localize.language);
  const fit = (text,style=TYPE_SCALE.small,maxWidth=175)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+25});
  const ceiling = roles.at(-1).maximum;
  const summary = wrapTitleBlock({
    eyebrow:localize("Delegated approval"), title:localize("Listed authority through {0} {1}", [fmt(ceiling), unit]),
    description:localize("Each role may independently approve an amount up to its ceiling"),
  },{measureText,style:styleText(options),maxWidth:630,wordCap:660});
  const outer = 171 + 7*(roles.length-4);
  const cx = outer + 49, cy = summary.height + outer + 59;
  const projection = {cx,cy};
  const angle = (value)=>sweep.start+valuePosition(value,0,maximum)*(sweep.end-sweep.start);
  const point = (radius,angle)=>pointOnCircle({...projection,radius,angle});
  const a = (radius,start,end)=>arcPath({...projection,radius,start,end});
  const maxAngle = angle(ceiling);
  const ticks = Array.from({length:5},(_,i)=>{
    const value = maximum*i/4;
    const tick = angle(value);
    const [tickX,tickY] = point(outer+18,tick);
    const at = i === 0 ? [tickX-9,tickY] : i === 4 ? [tickX+9,tickY] : point(outer+31,tick);
    return {
      outer:[tickX,tickY],inner:point(outer+10,tick),at,label:fit(fmt(value)),position:i,
      anchor:i === 0 ? "end" : i === 4 ? "start" : "middle",
    };
  });
  const side = Math.max(2*cx+24,ticks[4].at[0]+ticks[4].label.width+20);
  const band = sectorPath({...projection,inner:48,outer:outer+7,start:maxAngle,end:sweep.end});
  const sideTitle = fit(localize("ROLE  ·  INCLUSIVE CEILING"),TYPE_SCALE.smallStrong,230);
  const beyond = fit(localize("Above {0} {1} · no listed role", [fmt(ceiling), unit]),TYPE_SCALE.smallStrong,220);
  const axis = fit(localize("Amount ({0})", [unit]),TYPE_SCALE.smallStrong);
  const sideTitleY = summary.height+47;
  let rowY = Math.max(summary.height+80,sideTitleY+sideTitle.height+17);
  const rings = roles.map(({name,maximum:limit},i)=>{
    const radius = outer-12-(roles.length-1-i)*24;
    const end = angle(limit);
    const label = fit(name,TYPE_SCALE.bodyStrong,201), amount = fit(fmt(limit)+" "+unit);
    const result = {
      key:fit(String.fromCharCode(65+i),TYPE_SCALE.smallStrong),
      rail:a(radius,sweep.start,sweep.end),
      active:a(radius,sweep.start,end),
      rim:a(radius-4,sweep.start,end),
      baseline:[cx-radius,cy+13],
      cap:[point(radius-7,end),point(radius+7,end)],
      label,amount,rowY,
    };
    rowY+=Math.max(label.height+amount.height+4,35)+15;
    return result;
  });
  const foot = Math.max(cy+65,rowY+beyond.height+18);
  return {
    summary, projection, rings, ticks, band, beyond, sideTitle, sideTitleY, axis, side, rowY,
    axisPath:a(outer+10,sweep.start,sweep.end), width:evenCeil(side+249), height:evenCeil(foot),
    datum:[[cx-outer,cy],[cx-48,cy]], cut:[point(48,maxAngle),point(outer+7,maxAngle)],
  };
}

const join = (points)=>points.map(([x,y])=>x+","+y).join(" ");

export function ApprovalAuthoritySweepsBody({layout}) {
  const theme = useTheme(), {colors} = theme;
  const {summary,rings,ticks,band,beyond,sideTitle,axis,side,axisPath,projection,datum,cut,rowY}=layout;
  const inks = seriesColors(rings.length,{theme,palette:colors.palette});
  const ground = theme.grounds[0].background;
  const bandFill = mixHex(colors.muted,colors.surface,0.87);
  const cutOnGround = readableInk(mixHex(colors.muted,ground,0.28),colors.contrast,ground,3);
  const cutInk = readableInk(cutOnGround,colors.contrast,bandFill,3);
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={summary}/>
    <path d={band} fill={bandFill}/>
    <polyline points={join(cut)} stroke={cutInk} strokeWidth={1} strokeDasharray="3 3"/>
    <path d={axisPath} fill="none" stroke={colors.muted} strokeWidth={1}/>
    <polyline points={join(datum)} stroke={colors.muted} strokeWidth={1} opacity={0.75}/>
    {rings.map(({rail,active,rim,baseline,cap,label,amount,key,rowY},i)=>{
      const ink = readableInk(inks[i],colors.contrast,ground);
      return <g key={i}>
        <path d={rail} fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray="2 3" opacity={0.64}/>
        <path d={active} fill="none" stroke={ink} strokeWidth={13} strokeLinecap="butt"/>
        <path d={rim} fill="none" stroke={colors.surface} strokeWidth={1.15} strokeOpacity={0.61}/>
        <polyline points={join(cap)} stroke={ink} strokeWidth={2.1}/>
        <TextLines x={baseline[0]} y={baseline[1]} textLines={key} anchor="middle" textColor={ink}/>
        <Connector x1={side} x2={layout.width-18} y1={rowY-6} y2={rowY-6} lineWidth={1} lineOpacity={0.58}/>
        <TextLines x={side} y={rowY+1} textLines={key} textColor={ink}/>
        <TextLines x={side+26} y={rowY} textLines={label} textColor={colors.strong}/>
        <TextLines x={side+26} y={rowY+label.height+4} textLines={amount} textColor={colors.muted}/>
      </g>;
    })}
    {ticks.map(({inner,outer,at,label,position,anchor})=><g key={position}>
      <polyline points={join([inner,outer])} stroke={colors.muted} strokeWidth={1}/>
      <TextLines x={at[0]} y={at[1]-label.height/2} anchor={anchor} textLines={label} textColor={colors.muted}/>
    </g>)}
    <TextLines x={projection.cx} y={projection.cy+34} textLines={axis} anchor="middle" textColor={colors.muted}/>
    <TextLines x={side} y={layout.sideTitleY} textLines={sideTitle} textColor={colors.muted}/>
    <TextLines x={side} y={rowY-6} textLines={beyond} textColor={colors.strong}/>
  </g>;
}
