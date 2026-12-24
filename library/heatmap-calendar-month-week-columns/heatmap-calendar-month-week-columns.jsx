import React from "react";
import { englishLabels, Surface, TextLines, TYPE_SCALE, amountFormatter, calendarDate, calendarDay, evenCeil, mixHex, styleGeometry, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

const DAY=Object.freeze({width:60,height:42,gap:5,monthGap:24,labelWidth:82,headingGap:14});
export function layoutCalendarHeatmap({start,end,weekdays,months,entries,countLabel,unknownLabel,footnote},measureText,options, localize = englishLabels){
  const{padding,gap}=styleGeometry(options),style=styleText(options),first=calendarDay(start,"start"),last=calendarDay(end,"end"),observed=new Map(entries.map(entry=>[entry.date,entry.value])),maximum=Math.max(0,...entries.map(entry=>entry.value??0)),format=amountFormatter(entries.filter(entry=>entry.value!==null).map(entry=>entry.value).concat([0,maximum]), undefined, localize.language);
  const labels=weekdays.map(name=>wrapLines(name,{maxWidth:DAY.labelWidth,measureText,style:TYPE_SCALE.smallStrong})),weekdayWidth=evenCeil(Math.max(...labels.map(label=>label.width))+gap);
  const fields=months.map(month=>{const days=[];for(let day=first;day<=last;day++)if(calendarDate(day).startsWith(month.id))days.push(day);const monday=days[0]-((new Date(`${calendarDate(days[0])}T00:00:00Z`).getUTCDay()+6)%7);return{...month,monday,columns:Math.floor((days.at(-1)-monday)/7)+1,heading:wrapLines(month.name,{maxWidth:180,measureText,style:style.title}),days:days.map(day=>{const date=calendarDate(day),value=observed.get(date)??null;return{date,value,column:Math.floor((day-monday)/7),row:(day-monday)%7,dayText:wrapLines(String(Number(date.slice(8))),{maxWidth:DAY.width-8,measureText,style:TYPE_SCALE.small}),valueText:wrapLines(value===null?"?":format(value),{maxWidth:124,measureText,style:TYPE_SCALE.smallStrong})}})};});
  const cellWidth=evenCeil(Math.max(DAY.width,...fields.flatMap(field=>field.days.map(day=>day.valueText.width+12))));
  const headingHeight=Math.max(...fields.map(field=>field.heading.height)),gridY=padding+headingHeight+DAY.headingGap;let x=padding+weekdayWidth;fields.forEach(field=>{field.x=x;x+=Math.max(field.columns*(cellWidth+DAY.gap),field.heading.width)+DAY.monthGap;});const width=evenCeil(x-DAY.monthGap+padding),gridBottom=gridY+7*(DAY.height+DAY.gap)-DAY.gap;
  const hasObservations=entries.some(entry=>entry.value!==null);
  const countHeading=wrapLines(hasObservations?`${countLabel}: 0–${format(maximum)}`:countLabel,{maxWidth:width-padding*2,measureText,style:TYPE_SCALE.smallStrong}),unknown=wrapLines(`? · ${unknownLabel}`,{maxWidth:width-padding*2,measureText,style:TYPE_SCALE.small}),note=wrapLines(footnote,{maxWidth:width-padding*2,measureText,style:TYPE_SCALE.small}),legendY=gridBottom+gap,noteY=legendY+countHeading.height+8+unknown.height+gap;
  return{width,height:evenCeil(noteY+note.height+padding),padding,gap,labels,fields,cellWidth,maximum,gridY,gridBottom,countHeading,unknown,legendY,note,noteY};
}
export function CalendarHeatmapBody({layout:l,options}){
  const theme=useTheme(),accent=options.accent??theme.colors.accent;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} border={false}/>
    {l.labels.map((label,index)=><TextLines key={index} textLines={label} x={l.padding} y={l.gridY+index*(DAY.height+DAY.gap)+(DAY.height-label.height)/2} textColor={theme.colors.muted}/>)}
    {l.fields.map(field=><g key={field.id}>
      <TextLines textLines={field.heading} x={field.x} y={l.padding}/>
      {field.days.map(day=>{const x=field.x+day.column*(l.cellWidth+DAY.gap),y=l.gridY+day.row*(DAY.height+DAY.gap),fill=day.value===null?theme.colors.surface:day.value===0?theme.colors.soft:mixHex(theme.colors.soft,accent,day.value/l.maximum),ink=textOn(fill);return <g key={day.date} data-date={day.date} data-observation={day.value===null?"unknown":day.value}>
        <Surface x={x} y={y} width={l.cellWidth} height={DAY.height} radius={0} fill={fill} border={day.value===null?theme.colors.edge:false} finish="flat" lift={false}/>
        <TextLines textLines={day.dayText} x={x+5} y={y+4} textColor={ink}/><TextLines textLines={day.valueText} x={x+l.cellWidth-6} y={y+DAY.height-day.valueText.height-4} anchor="end" textColor={ink}/>
      </g>})}
    </g>)}
    <TextLines textLines={l.countHeading} x={l.padding} y={l.legendY}/><TextLines textLines={l.unknown} x={l.padding} y={l.legendY+l.countHeading.height+8} textColor={theme.colors.muted}/>
    <TextLines textLines={l.note} x={l.padding} y={l.noteY} textColor={theme.colors.muted}/>
  </g>;
}
