import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, calendarDate, calendarDay, evenCeil, mixHex,
  roundedRectPath, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const GRID=Object.freeze({width:81, height:65, row:80, fold:9, pad:12, depth:5});
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const LAST_DAY = calendarDay("9999-12-31", "maximum date");
export const workingWeekday = (day) => ((day + 3) % 7 + 7) % 7 + 1;

export function countWorkdays(first, target, working, closures) {
  const counted=new Map();
  let day=first;
  while(counted.size<target) {
    day++;
    if (day > LAST_DAY) throw new TypeError("The working-day deadline must fit the supported calendar");
    if (working.includes(workingWeekday(day)) && !closures.has(day)) counted.set(day, counted.size + 1);
  }
  return { counted, due:day };
}

export function layoutWorkingDayCountdownCalendar({receivedDate,workingDaysDue,calendars,closures},measureText,options, localize = englishLabels) {
  const received=calendarDay(receivedDate,"receivedDate");
  const list=calendars.map((calendar,index)=>{
    const blocked=new Map(closures.filter(({group})=>group===calendar.name).map(({date,label})=>[calendarDay(date,"date"),label]));
    return {...calendar,index,blocked,...countWorkdays(received,workingDaysDue,calendar.workingWeekdays,blocked)};
  });
  const fit=(text,style=TYPE_SCALE.small,maxWidth=156)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+28});
  const closing=Math.max(...list.map(({due})=>due));
  const lastClosure=Math.max(closing,...list.flatMap(({blocked})=>[...blocked.keys()]));
  const equality=list[0].due===list[1].due;
  const farther=Math.abs(list[0].due-list[1].due);
  const sameYear = receivedDate.slice(0, 4) === calendarDate(lastClosure).slice(0, 4);
  const dates = new Intl.DateTimeFormat(localize.language ?? "en", { year: localize.language && !sameYear ? "numeric" : undefined, month: "short", day: "numeric", timeZone: "UTC" });
  const shownDate = day => dates.format(new Date(calendarDate(day))) + (sameYear || localize.language ? "" : " " + calendarDate(day).slice(0, 4));
  const summary=wrapTitleBlock({
    eyebrow:localize("Computed working-day deadline"), title:equality?localize("Same due date"):localize(farther===1 ? "{0} calendar day apart" : "{0} calendar days apart", [farther]),
    description:localize("{0} working days after {1} · skips each calendar’s closures", [workingDaysDue, shownDate(received)]),
  },{measureText,style:styleText(options),maxWidth:505,wordCap:544});
  const datesHead=list.map(({name,due})=>({name:fit(name,TYPE_SCALE.smallStrong),due:fit(localize("Due {0}", [shownDate(due)]))}));
  const first=received-workingWeekday(received)+1;
  const final=Math.min(LAST_DAY,lastClosure+7-workingWeekday(lastClosure));
  const top=summary.height+95;
  const left=96, span=7*GRID.width;
  const cells=[];
  for(let day=first;day<=final;day++){
    const offset=day-first, col=offset%7, week=Math.floor(offset/7);
    const x=left+col*GRID.width, y=top+week*GRID.row;
    const active=day>=received&&day<=closing;
    const date=fit(String(Number(calendarDate(day).slice(8,10))),TYPE_SCALE.smallStrong);
    const rows=list.map(({counted,due,blocked,workingWeekdays},index)=>{
      const count=counted.get(day);
      const waiting=day>received&&day<due;
      const state=count? day===due?"due":"counted":blocked.has(day)?"closed":waiting&&!workingWeekdays.includes(workingWeekday(day))?"off":"outside";
      const label=count?fit(String(count),TYPE_SCALE.smallStrong):null;
      return {index,state,label};
    });
    cells.push({day,col,week,x,y,date,rows,active,received:day===received});
  }
  const closureKey=closures.map(({date,group,label})=>fit(shownDate(calendarDay(date,"date"))+" · "+group+" · "+label,TYPE_SCALE.small,610));
  const weekDates = new Intl.DateTimeFormat(localize.language ?? "en", { month: "short", day: "numeric", timeZone: "UTC" });
  const weeks=cells.filter(({col})=>col===0).map(({day,y})=>({y,label:fit(weekDates.format(new Date(calendarDate(day))),TYPE_SCALE.smallStrong)}));
  const footer=top+weeks.length*GRID.row+4;
  const note=fit(localize("Dates before receipt and after the later deadline are dimmed · × marks a supplied closure"),TYPE_SCALE.small,640);
  return {
    width:evenCeil(Math.max(left+span+GRID.pad+8,summary.width+26)),
    height:evenCeil(footer+note.height+29+closureKey.reduce((sum,line)=>sum+line.height+4,0)),
    summary,top,left,span,headers:DAYS.map((name)=>fit(localize(name),TYPE_SCALE.smallStrong)),datesHead,cells,weeks,footer,note,closureKey,
    receivedLabel:fit(localize("Received"),TYPE_SCALE.smallStrong),dueDates:list.map(({due})=>due),
  };
}

export function WorkingDayCountdownCalendarBody({layout}) {
  const theme=useTheme();
  const {colors}=theme;
  const {summary,top,left,span,headers,datesHead,cells,weeks,footer,note,closureKey,receivedLabel}=layout;
  const palette=seriesColors(2,{palette:colors.palette,theme});
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  return <g>
    <TitleBlock titleBlock={summary} x={GRID.pad} y={0}/>
    {datesHead.map(({name,due},i)=>{
      const x=left+i*(span/2), y=summary.height+22;
      return <g key={i}>
        <rect x={x} y={y+4} width={9} height={9} rx={2} fill={palette[i]}/>
        <TextLines x={x+15} y={y} textLines={name} textColor={colors.strong}/>
        <TextLines x={x+15} y={y+name.height+2} textLines={due} textColor={colors.muted}/>
      </g>;
    })}
    {headers.map((label,i)=><TextLines key={i} x={left+i*GRID.width+GRID.width/2} y={top-25} anchor="middle" textLines={label} textColor={colors.strong}/>)}
    {weeks.map(({y,label},i)=><TextLines key={i} x={GRID.pad} y={y+11} textLines={label} textColor={colors.muted}/>)}
    {cells.map(({day,x,y,col,date,rows,active,received})=>{
      const project=([u,v,z])=>[x+u+GRID.fold-v*0.55,y+v-z];
      const plate=boxFaces(project,[0,0,-GRID.depth],[GRID.width-11,20,GRID.depth]);
      const accent=received?colors.accent:colors.muted;
      return <g key={day}>
        <StyleSolid faces={plate} color={mixHex(accent,colors.surface,received?0.60:active?0.77:0.91)} treatment={paint}/>
        <TextLines x={x+GRID.width/2} y={y+4} anchor="middle" textLines={date} textColor={active?colors.strong:colors.muted}/>
        {rows.map(({index,state,label})=>{
          const lineY=y+34+index*15, ink=palette[index];
          const active=state==="counted"||state==="due";
          const mid=x+GRID.width/2;
          return <g key={index}>
            {!received&&state!=="outside"&&<Connector x1={x+6} x2={x+GRID.width-2} y1={lineY} y2={lineY}
              color={ink} lineWidth={active?1.5:1} lineOpacity={active?0.64:0.32} dash={active?undefined:"dotted"}/>}
            {active&&<path d={roundedRectPath({x:mid-9,y:lineY-7,width:18,height:14,radius:4})}
              fill={state==="due"?mixHex(ink,colors.surface,0.55):colors.surface} stroke={ink} strokeWidth={state==="due"?1.4:1}/>}
            {label&&<TextLines x={mid} y={lineY-label.height/2} anchor="middle" textLines={label} textColor={colors.strong}/>}
            {state==="closed"&&<path d={`M${mid-3} ${lineY-3}L${mid+3} ${lineY+3}M${mid+3} ${lineY-3}L${mid-3} ${lineY+3}`}
              stroke={ink} strokeWidth={1.3} fill="none"/>}
          </g>;
        })}
        {received&&<TextLines x={x+GRID.width/2} y={y+38} anchor="middle" textLines={receivedLabel} textColor={colors.strong}/>}
        {col===6&&<Connector x1={left} x2={left+span} y1={y+GRID.height-2} y2={y+GRID.height-2} lineWidth={1} lineOpacity={0.45}/>}
      </g>;
    })}
    <TextLines x={GRID.pad} y={footer} textLines={note} textColor={colors.muted}/>
    {closureKey.map((label,i)=><TextLines key={i} x={GRID.pad} y={footer+note.height+10+closureKey.slice(0,i).reduce((sum,text)=>sum+text.height+4,0)}
      textLines={label} textColor={colors.muted}/>)}
  </g>;
}
