import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, evenCeil, mixHex, readableInk, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const step = 53;
const stationGap = 56;
const pad = 18;

function rail(stops) {
  return stops.slice(1).reduce((path,{x,y},i)=>{
    const previous = stops[i];
    if (previous.y === y) return path + `H${x}`;
    const mid = (previous.x + x) / 2;
    const direction = Math.sign(y - previous.y), turn = 12;
    return path + `H${mid-turn}Q${mid} ${previous.y} ${mid} ${previous.y+direction*turn}V${y-direction*turn}Q${mid} ${y} ${mid+turn} ${y}H${x}`;
  }, `M${stops[0].x} ${stops[0].y}`);
}

export function layoutStationTravelerRoutes({stations,routes}, measureText, options, localize = englishLabels) {
  const fit = (text,style=TYPE_SCALE.small,maxWidth=152) => wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+34});
  const title = wrapTitleBlock({
    eyebrow:localize("Station travelers"), title:localize("Follow the visits across each job"),
    description:localize("Numbered stops belong to one traveler · position across the page shows visit order"),
  }, {measureText,style:styleText(options),maxWidth:654,wordCap:682});
  const labels = stations.map((name)=>fit(name,TYPE_SCALE.smallStrong,139));
  const left = evenCeil(Math.max(127,pad + Math.max(...labels.map(({width})=>width)) + 25));
  const top = title.height + 89;
  const stops = Math.max(...routes.map(({stops})=>stops.length));
  const breadth = step * (stops-1) + 54;
  const gap = 31;
  const panes = routes.map(({name,stops: entries},i)=>{
    const x = left + i*(breadth+gap);
    const marks = entries.map((station,j)=>{
      const index = stations.indexOf(station);
      return {x:x+27+j*step,y:top+index*stationGap,returning:entries.slice(0,j).includes(station), label:fit(String(j+1),TYPE_SCALE.smallStrong)};
    });
    const repeats = marks.filter(({returning})=>returning).length;
    return {x, name:fit(name,TYPE_SCALE.bodyStrong,breadth-23), detail:fit(localize("{0} visits · {1} repeats", [entries.length, repeats]),TYPE_SCALE.small,breadth-23), marks,path:rail(marks)};
  });
  const bottom = top+(stations.length-1)*stationGap;
  const note = fit(localize("A double ring marks a return to an earlier station on the same traveler"), TYPE_SCALE.small, 615);
  return { width:evenCeil(left+2*breadth+gap+pad), height:evenCeil(bottom+59+note.height), title,labels,panes,breadth,top,bottom,note,left };
}

export function StationTravelerRoutesBody({layout}) {
  const theme = useTheme(), {colors} = theme;
  const inks = seriesColors(2,{theme,palette:colors.palette});
  const {title,labels,panes,breadth,top,bottom,note,left} = layout;
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    {labels.map((label,i)=>{
      const y = top+i*stationGap;
      return <g key={i}>
        <TextLines x={left-13} y={y-label.height/2} anchor="end" textLines={label} textColor={colors.strong}/>
        <Connector x1={left-8} x2={left} y1={y} y2={y} lineWidth={1.1}/>
      </g>;
    })}
    {panes.map(({x,name,detail,marks,path},i)=>{
      const hue = inks[i];
      const pale = mixHex(hue,colors.surface,0.9);
      const background = theme.grounds[0].background;
      const ink = [background, colors.surface, pale].reduce(
        (mark, fill) => readableInk(mark, colors.contrast, fill, 3), hue,
      );
      return <g key={i}>
        <TextLines x={x+4} y={top-62} textLines={name} textColor={colors.strong}/>
        <TextLines x={x+4} y={top-60+name.height} textLines={detail} textColor={readableInk(hue,colors.contrast,background)}/>
        {labels.map((_,j)=>{
          const y=top+j*stationGap;
          return <g key={j}>
            <path d={`M${x} ${y-15}H${x+breadth-12}l12 15-12 15H${x}Z`} fill={pale}/>
            <Connector x1={x+5} x2={x+breadth-9} y1={y} y2={y} lineWidth={0.8} lineOpacity={0.48} dash="dotted"/>
          </g>;
        })}
        <path d={path} fill="none" stroke={colors.surface} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round"/>
        <path d={path} fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round"/>
        <path d={path} fill="none" stroke={pale} strokeWidth={1} opacity={0.8} strokeLinecap="round" strokeLinejoin="round"/>
        {marks.map(({x,y,returning,label},j)=><g key={j}>
          <circle cx={x} cy={y} r={13} fill={colors.surface} stroke={ink} strokeWidth={returning?1.4:2}/>
          {returning&&<circle cx={x} cy={y} r={9.6} fill={pale} stroke={ink} strokeWidth={0.9}/>}
          <TextLines x={x} y={y-label.height/2} textLines={label} anchor="middle" textColor={colors.strong}/>
        </g>)}
      </g>;
    })}
    <TextLines x={pad} y={bottom+39} textLines={note} textColor={colors.muted}/>
  </g>;
}
