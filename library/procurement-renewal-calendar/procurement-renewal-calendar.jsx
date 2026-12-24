import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, arcPath, calendarDate, calendarDay, measureLines, pointOnCircle, readableInk, seriesColors, styleText, useTheme,
} from "svgdiagram-ai/kit";


export function measure({year,contracts}, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const start=calendarDay(year+"-01-01","year"),end=calendarDay(year+"-12-31","year")+1;
  const angle=d=>(d-start)/(end-start)*360;
  const format=d=>new Date(calendarDate(d)+"T00:00:00Z").toLocaleDateString(localize.language ?? "en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
  const rows=contracts.map(r=>{
    const s=calendarDay(r.start,"notice date"),e=calendarDay(r.end,"renewal date");
    return {name:line(r.label),start:angle(s),end:angle(e),a:line(format(s),TYPE_SCALE.small),b:line(format(e),TYPE_SCALE.small)};
  });
  const months=Array.from({length:12},(_,i)=>{
    const iso=year+"-"+String(i+1).padStart(2,"0")+"-01";
    return {angle:angle(calendarDay(iso,"month")),text:line(new Date(iso+"T00:00:00Z").toLocaleDateString(localize.language ?? "en-GB",{month:"short",timeZone:"UTC"}),TYPE_SCALE.small)};
  });
  const cols=[localize("Agreement"),localize("Notice"),localize("Renews")].map(t=>line(t,TYPE_SCALE.smallStrong));
  const keyX=281;
  const nameWidth=Math.max(95,cols[0].width+10,...rows.map(r=>r.name.width+26));
  const noticeX=keyX+nameWidth+Math.max(48,cols[1].width,...rows.map(r=>r.a.width));
  const width=noticeX+Math.max(86,cols[2].width+16,...rows.map(r=>r.b.width+16));
  return {rows,months,noticeX,keyX,width,height:Math.max(273,rows.length*30+57),year:line(year,styleText(options).title),cols};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {rows,months,keyX,noticeX,width,height}=layout,cx=133,cy=135;
  const backdrops=[theme.grounds[0].background,colors.surface];
  const palette=seriesColors(rows.length,{palette:colors.palette,theme}).map(hue=>
    backdrops.reduce((ink,fill)=>readableInk(ink,colors.contrast,fill,3),hue));
  const outer=95,space=Math.min(10,58/rows.length);
  return <g>
    {months.map((m,i)=>{const [tx,ty]=pointOnCircle({cx,cy,radius:119,angle:m.angle}),a=pointOnCircle({cx,cy,radius:100,angle:m.angle}),b=pointOnCircle({cx,cy,radius:i%3?104:108,angle:m.angle});
      return <g key={i}><path d={`M${a}L${b}`} stroke={i%3?colors.rule:colors.strong}/><TextLines x={tx} y={ty-m.text.height/2} anchor="middle" textLines={m.text}/></g>;})}
    {rows.map((r,i)=>{const radius=outer-i*space,ink=palette[i];
      const a=pointOnCircle({cx,cy,radius,angle:r.start}),b=pointOnCircle({cx,cy,radius,angle:r.end});return <g key={i}>
        <circle cx={cx} cy={cy} r={radius} stroke={colors.rule} strokeWidth={.7} fill="none"/>
        <path d={arcPath({cx,cy,radius,start:r.start,end:r.end})} stroke={ink} strokeWidth={4.5} fill="none"/>
        <circle cx={a[0]} cy={a[1]} r={3.5} fill={colors.surface} stroke={ink} strokeWidth={1.7}/>
        <circle cx={b[0]} cy={b[1]} r={3.8} fill={ink}/></g>;})}
    <TextLines x={cx} y={cy-layout.year.height/2} textLines={layout.year} anchor="middle"/>
    <path d={`M${keyX-13} 7V${height-7}`} stroke={colors.rule}/>
    {layout.cols.map((t,i)=><TextLines key={i} x={i===0?keyX:i===1?noticeX:width-2} y={17} textLines={t} anchor={i===0?"start":"end"}/>)}
    {rows.map((r,i)=>{const yy=48+i*30,ink=palette[i];return <g key={i}>
      <path d={`M${keyX} ${yy+6}h9`} stroke={ink} strokeWidth={4}/>
      <TextLines x={keyX+16} y={yy} textLines={r.name}/>
      <TextLines x={noticeX} y={yy} textLines={r.a} anchor="end"/>
      <TextLines x={width-2} y={yy} textLines={r.b} anchor="end"/>
      <path d={`M${keyX} ${yy+19}H${width}`} stroke={colors.rule}/></g>;})}</g>;
}
