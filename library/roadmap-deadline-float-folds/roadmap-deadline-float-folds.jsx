import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, criticalPath, evenCeil, mixHex,
  readableInk, seriesColors, styleText, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=19;

export function layoutDeadlineFloatFolds({timeUnit,deadline,nodes,edges},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=139)=>wrapLines(text,{measureText,style,maxWidth,wordCap:Math.max(268,maxWidth)});
  const {edges:runs,duration}=criticalPath({nodes,edges});
  const buffer=deadline-duration;
  const fmt=amountFormatter([deadline,duration], undefined, localize.language);
  const title=wrapTitleBlock({
    eyebrow:localize("Deadline float"),title:localize("Earliest finish {0} · deadline {1}", [fmt(duration), fmt(deadline)]),
    description:localize("{0} {1} of project-level buffer on the stated dependency network", [fmt(buffer), timeUnit]),
  },{measureText,style:styleText(options),maxWidth:642,wordCap:674});
  const captions=edges.map(({label,duration})=>({
    name:fit(label,TYPE_SCALE.bodyStrong,137),
    duration:fit(localize("{0} {1} run", [fmt(duration), timeUnit])),
  }));
  const left=evenCeil(pad+24+Math.max(...captions.flatMap(({name,duration})=>[name.width,duration.width])));
  const pitch=Math.max(80,...captions.map(({name,duration})=>name.height+duration.height+33));
  const scale=valueScale([0,deadline],{ticks:8});
  const labels=scale.ticks.map((tick)=>fit(fmt(tick)));
  const span=evenCeil(Math.max(467,scale.minimumLength(labels.map(({width})=>width),15)));
  const x=(time)=>left+span*scale.position(time);
  const top=title.height+84;
  const rows=runs.map(({duration,earliestStart,earliestFinish,totalFloat,critical},i)=>{
    const float=totalFloat+buffer;
    const latestStart=earliestStart+float;
    const y=top+i*pitch;
    const early=[x(earliestStart),x(earliestFinish)],late=[x(latestStart),x(latestStart+duration)];
    const shift=fit(localize("Start {0} to {1}", [fmt(earliestStart), fmt(latestStart)]),TYPE_SCALE.smallStrong,151);
    return {...captions[i],y,early,late,earlyStart:earliestStart,latestStart,float,critical,shift,
      slack:fit(localize("Can shift {0} {1}", [fmt(float), timeUnit]),TYPE_SCALE.small,151)};
  });
  const bottom=top+rows.length*pitch;
  const right=x(scale.max),end=x(deadline),earliest=x(duration);
  const foot=bottom+73;
  const note=fit(localize("Ribbon width is task duration · latest starts depend on the full schedule and stated deadline"),TYPE_SCALE.small,674);
  return {title,rows,top,bottom,left,right,end,earliest,foot,note,buffer,duration,
    width:evenCeil(Math.max(right+204,right+38+Math.max(...rows.flatMap(({shift,slack})=>[shift.width,slack.width])),note.width+2*pad,title.width+2*pad)),
    height:evenCeil(foot+note.height+16),
    ticks:scale.ticks.map((tick,i)=>({x:x(tick),label:labels[i]})),
    axis:fit(localize("Elapsed time ({0})", [timeUnit]),TYPE_SCALE.smallStrong),headers:[localize("Earliest run"),localize("Latest run"),localize("START AND FLOAT")].map((label)=>fit(label,TYPE_SCALE.smallStrong,185))};
}

export function DeadlineFloatFoldsBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [earlyInk,lateInk]=seriesColors(2,{theme,palette:colors.palette});
  const ground=theme.grounds[0].background;
  const headingInk=[earlyInk,lateInk].map(ink=>readableInk(ink,colors.contrast,ground));
  const [earlyEdge,lateEdge]=[earlyInk,lateInk].map((ink,i)=>readableInk(
    headingInk[i],colors.contrast,mixHex(ground,ink,i?0.75:0.72),3.3
  ));
  const {title,rows,top,bottom,left,right,end,earliest,foot,note,ticks,axis,headers}=layout;
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    {ticks.map(({x,label},i)=><g key={i}>
      <Connector x1={x} x2={x} y1={top-6} y2={bottom} lineWidth={0.7} lineOpacity={0.49}/>
      <TextLines x={x} y={bottom+10} textLines={label} anchor="middle" textColor={colors.muted}/>
    </g>)}
    <Connector x1={earliest} x2={earliest} y1={top-6} y2={bottom} lineWidth={1} color={earlyInk} dash="dotted"/>
    <Connector x1={end} x2={end} y1={top-6} y2={bottom} lineWidth={1.2} color={lateInk} dash="dashed"/>
    {headers.map((heading,i)=><TextLines key={i} x={i===2?right+18:left+i*Math.max(104,headers[0].width+16)} y={top-33}
      textLines={heading} textColor={[...headingInk,colors.muted][i]}/>)}
    {rows.map(({name,duration,y,early:[a,b],late:[c,d],float,critical,shift,slack},i)=>{
      const upper=y+21,lower=y+53;
      const overlap=`M${a} ${upper+5}C${a} ${upper+13} ${c} ${lower-13} ${c} ${lower-5}H${d}C${d} ${lower-13} ${b} ${upper+13} ${b} ${upper+5}Z`;
      return <g key={i}>
        <Connector x1={pad} x2={layout.width-pad} y1={y-6} y2={y-6} lineWidth={0.9} lineOpacity={0.57}/>
        <TextLines x={pad} y={y+15} textLines={name} textColor={colors.strong}/>
        <TextLines x={pad} y={y+19+name.height} textLines={duration} textColor={colors.muted}/>
        <path d={overlap} fill={mixHex(critical?lateInk:earlyInk,colors.surface,0.8)} stroke={mixHex(lateInk,colors.surface,0.62)} strokeWidth={0.7}/>
        <rect x={a} y={upper-5} width={b-a} height={10} fill={earlyInk} opacity={0.72}/>
        <rect x={c} y={lower-5} width={d-c} height={10} fill={lateInk} opacity={0.75}/>
        <Connector x1={a} x2={b} y1={upper-4} y2={upper-4} color={earlyEdge} lineWidth={1.35} cap="butt"/>
        <Connector x1={c} x2={d} y1={lower-4} y2={lower-4} color={lateEdge} lineWidth={1.35} cap="butt"/>
        {float>0&&<path d={`M${a} ${upper-7}V${upper-12}H${c}V${upper-7}`} fill="none" stroke={colors.muted} strokeWidth={1} strokeOpacity={0.69}/>}
        <TextLines x={right+19} y={y+15} textLines={shift} textColor={colors.strong}/>
        <TextLines x={right+19} y={y+19+shift.height} textLines={slack} textColor={colors.muted}/>
      </g>;
    })}
    <Connector x1={left} x2={right} y1={bottom} y2={bottom} lineWidth={1.2}/>
    <TextLines x={(left+right)/2} y={bottom+35} textLines={axis} textColor={colors.strong} anchor="middle"/>
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
