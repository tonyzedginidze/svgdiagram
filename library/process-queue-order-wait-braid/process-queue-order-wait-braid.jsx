import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, seriesColors, styleText,
  sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=19;

function schedule(tasks) {
  return tasks.map((task,i)=>({
    ...task,start:i?sumAmounts(tasks.slice(0,i).map(({duration})=>duration)):0,
    end:sumAmounts(tasks.slice(0,i+1).map(({duration})=>duration)),
  }));
}

export function layoutQueueOrderWaitBraid({timeUnit,jobs},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=150)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+22});
  const sequence=jobs.map((job,index)=>({...job,index}));
  const original=schedule(sequence);
  const shortest=schedule([...sequence].sort((a,b)=>a.duration-b.duration));
  const total=original.at(-1).end;
  const mean=[original,shortest].map((track)=>sumAmounts(track.map(({start})=>start))/track.length);
  const fmt=amountFormatter([total,...sequence.map(({duration})=>duration)], undefined, localize.language);
  const read=(value)=>{
    const rounded=Number(value.toPrecision(7));
    return localize(rounded===value ? "{0}" : "about {0}", [fmt(rounded)]);
  };
  const title=wrapTitleBlock({
    eyebrow:localize("Queue order"),title:localize("Average wait  {0} to {1} {2}", [read(mean[0]), read(mean[1]), timeUnit]),
    description:localize("Both orders finish in {0} {1} · all jobs are ready at time zero", [fmt(total), timeUnit]),
  },{measureText,style:styleText(options),maxWidth:654,wordCap:674});
  const domain=valueScale([0,total],{ticks:7});
  const ticks=domain.ticks.map((mark)=>fit(fmt(mark)));
  const left=pad+14;
  const span=evenCeil(Math.max(590,domain.minimumLength(ticks.map(({width})=>width),14)));
  const x=(time)=>left+span*domain.position(time);
  const top=title.height+98,bottom=top+142;
  const keys=sequence.map(({index})=>fit(String.fromCharCode(65+index),TYPE_SCALE.smallStrong));
  const pair=[original,shortest].map((schedule,i)=>({
    name:fit(i?localize("Shortest first"):localize("Supplied order"),TYPE_SCALE.bodyStrong),
    at:i?bottom:top,segments:schedule.map(({index,start,end})=>({index,start,end,left:x(start),right:x(end),key:keys[index]})),
  }));
  const links=pair[0].segments.map(({index,left,right})=>{
    const target=pair[1].segments.find((segment)=>segment.index===index);
    return {index,near:[left,right],far:[target.left,target.right]};
  });
  const headY=bottom+105;
  let rowY=headY+26;
  const rows=original.map(({index,name,duration,start})=>{
    const later=shortest.find((entry)=>entry.index===index);
    const difference=sumAmounts([later.start,-start]);
    const label=fit(name,TYPE_SCALE.smallStrong,178);
    const row={index,label,key:keys[index],y:rowY,wait:start,newWait:later.start,delta:difference,
      readings:[fit(fmt(duration)),fit(fmt(start)),fit(fmt(later.start)),fit((difference>0?"+":"")+fmt(difference),TYPE_SCALE.smallStrong)]};
    rowY+=Math.max(label.height,...row.readings.map(({height})=>height))+10;
    return row;
  });
  const allTitles=[localize("JOB"),localize("RUN TIME"),localize("WAIT · SUPPLIED"),localize("WAIT · SHORTEST"),localize("WAIT CHANGE")].map((label)=>fit(label,TYPE_SCALE.smallStrong,260));
  const offsets=allTitles.slice(1).map((label,i)=>Math.max(label.width,...rows.map((row)=>row.readings[i].width))+28);
  const columns=[pad+20,...offsets.map((_,i)=>pad+20+Math.max(204,...rows.map(({label})=>label.width+22))+
    offsets.slice(0,i+1).reduce((sum,offset)=>sum+offset,0))];
  const note=fit(localize("Ribbon width follows run time · links track the same job through both orders"),TYPE_SCALE.small,712);
  const foot=rowY+17,right=x(domain.max);
  return {title,pair,links,rows,columns,headY,allTitles,note,foot,right,left,top,bottom,total,mean,
    ticks:domain.ticks.map((value,i)=>({at:x(value),label:ticks[i]})),axis:fit(localize("Elapsed time ({0})", [timeUnit]),TYPE_SCALE.smallStrong),
    width:evenCeil(Math.max(right+ticks.at(-1).width/2+pad,columns.at(-1)+pad,note.width+pad*2,title.width+pad*2)),height:evenCeil(foot+note.height+19)};
}

export function QueueOrderWaitBraidBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const {title,pair,links,rows,columns,headY,allTitles,note,foot,right,left,top,bottom,ticks,axis}=layout;
  const inks=seriesColors(rows.length,{theme,palette:colors.palette});
  const background=theme.grounds[0].background;
  const ribbons=inks.map(ink=>mixHex(ink,colors.surface,0.54));
  const blocks=inks.map(ink=>mixHex(ink,colors.surface,0.37));
  const routeBackdrops=[background,...ribbons,...blocks];
  const routeInks=inks.map(hue=>routeBackdrops.reduce((ink,fill)=>readableInk(ink,colors.contrast,fill,3),hue));
  const readingInks=inks.map(ink=>readableInk(ink,colors.contrast,background));
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    {ticks.map(({at,label},i)=><g key={i}>
      <Connector x1={at} x2={at} y1={top-14} y2={bottom+41} lineWidth={0.72} lineOpacity={0.49}/>
      <TextLines x={at} y={bottom+47} textLines={label} anchor="middle" textColor={colors.muted}/>
    </g>)}
    {links.map(({index,near:[l,r],far:[a,b]})=>{
      const y0=top+12,y1=bottom-12;
      return <path key={index} d={`M${l} ${y0}C${l} ${y0+55} ${a} ${y1-55} ${a} ${y1}H${b}C${b} ${y1-55} ${r} ${y0+55} ${r} ${y0}Z`}
        fill={ribbons[index]} fillOpacity={0.77} stroke={routeInks[index]} strokeWidth={0.78}/>;
    })}
    {pair.map(({name,at,segments},i)=><g key={i}>
      <TextLines x={left} y={i?at+24:at-40} textLines={name} textColor={colors.strong}/>
      {segments.map(({index,left,right,key})=><g key={index}>
        <rect x={left} y={at-12} width={right-left} height={24} fill={blocks[index]}/>
        <path d={`M${left} ${at-12}H${right}M${left} ${at+12}H${right}`} fill="none" stroke={routeInks[index]} strokeWidth={1}/>
        {right-left>=key.width+8&&<TextLines x={(left+right)/2} y={at-key.height/2} textLines={key} anchor="middle" textColor={colors.strong}/>}
      </g>)}
    </g>)}
    <TextLines x={(left+right)/2} y={bottom+68} textLines={axis} anchor="middle" textColor={colors.strong}/>
    {allTitles.map((heading,i)=><TextLines key={i} x={columns[i]} y={headY} textLines={heading} anchor={i?"end":"start"} textColor={colors.muted}/>)}
    {rows.map(({index,label,key,y,readings,delta})=><g key={index}>
      <Connector x1={pad} x2={layout.width-pad} y1={y-5} y2={y-5} lineWidth={1} lineOpacity={0.56}/>
      <TextLines x={pad} y={y} textLines={key} textColor={readingInks[index]}/>
      <TextLines x={columns[0]} y={y} textLines={label} textColor={colors.strong}/>
      {readings.map((entry,i)=><TextLines key={i} x={columns[i+1]} y={y} textLines={entry} anchor="end"
        textColor={i===3&&delta!==0?readingInks[index]:colors.strong}/>)}
    </g>)}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
