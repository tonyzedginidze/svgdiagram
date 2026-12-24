import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, seriesColors, styleText, textOn,
  useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=19;

export function layoutDispatchCutoffSorts({timeUnit,dispatches,orders},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=151)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+23});
  const assigned=orders.map(({name,arrival},i)=>({name,arrival,i,group:dispatches.findIndex(({cutoff})=>arrival<=cutoff)}));
  const count=assigned.filter(({group})=>group<0).length;
  const fmt=amountFormatter([...orders.map(({arrival})=>arrival),...dispatches.map(({departure})=>departure)], undefined, localize.language);
  const reading=(value)=>fmt(value)+" "+timeUnit;
  const title=wrapTitleBlock({
    eyebrow:localize("Dispatch assignment"),title:localize("{0} of {1} orders make a listed pickup", [orders.length-count, orders.length]),
    description:localize("{0} after the final cutoff · an order ready at the cutoff is included", [count]),
  },{measureText,style:styleText(options),maxWidth:637,wordCap:663});
  const domain=valueScale([0,...orders.map(({arrival})=>arrival),...dispatches.map(({departure})=>departure)],{ticks:7});
  const ticks=domain.ticks.map((value)=>fit(fmt(value)));
  const span=evenCeil(Math.max(515,domain.minimumLength(ticks.map(({width})=>width),17)));
  const left=pad+14;
  const x=(value)=>left+span*domain.position(value);
  const top=title.height+102;
  const orderTiers=[];
  const stamps=[...assigned].sort((a,b)=>a.arrival-b.arrival).map((order)=>{
    const at=x(order.arrival);
    let tier=orderTiers.findIndex((entry)=>entry+26<=at);
    if(tier<0)tier=orderTiers.length;
    orderTiers[tier]=at;
    return {...order,x:at,tier,key:fit(String(order.i+1),TYPE_SCALE.smallStrong)};
  });
  const y=top+Math.max(0,orderTiers.length-1)*29;
  stamps.forEach((stamp)=>{stamp.y=y-19-stamp.tier*29;});
  const baseline=y+128;
  const departureTiers=[];
  const cuts=dispatches.map(({name,cutoff,departure},i)=>{
    const depart=x(departure);
    let tier=departureTiers.findIndex((entry)=>entry+28<=depart);
    if(tier<0)tier=departureTiers.length;
    departureTiers[tier]=depart;
    return {name,cutoff,departure,from:x(i?dispatches[i-1].cutoff:0),to:x(cutoff),depart,at:baseline+tier*25,
      key:fit(String.fromCharCode(65+i),TYPE_SCALE.smallStrong)};
  });
  const axisY=baseline+(departureTiers.length-1)*25;
  let listY=top-19;
  const list=[...cuts,{name:localize("After final cutoff"),key:fit("—",TYPE_SCALE.smallStrong)}].map((batch,i)=>{
    const group=i===cuts.length?-1:i;
    const items=assigned.filter((item)=>item.group===group);
    const name=fit(batch.name+"  ·  "+items.length,TYPE_SCALE.bodyStrong);
    const detail="cutoff" in batch?fit(localize("Cutoff {0} · departs {1}", [reading(batch.cutoff), reading(batch.departure)]),TYPE_SCALE.small,190):null;
    const labelY=listY;
    listY+=name.height+(detail?detail.height+3:0)+5;
    const itemRows=items.map((item)=>{
      const row={at:listY,key:fit(String(item.i+1),TYPE_SCALE.smallStrong),label:fit(item.name+" · "+reading(item.arrival),TYPE_SCALE.small,190)};
      listY+=row.label.height+5;
      return row;
    });
    listY+=15;
    return {group,name,detail,y:labelY,items:itemRows,key:batch.key};
  });
  const right=x(domain.max);
  const foot=Math.max(axisY+88,listY+10);
  const note=fit(localize("Numbered tickets sit at readiness times · lettered endpoints mark dispatch departures"),TYPE_SCALE.small,689);
  return {title,cuts,stamps,list,y,baseline,axisY,left,right,side:right+36,foot,note,count,assigned,ticks:domain.ticks.map((value,i)=>({at:x(value),label:ticks[i]})),
    axis:fit(localize("Elapsed time ({0})", [timeUnit]),TYPE_SCALE.smallStrong),ready:fit(localize("ORDER READY"),TYPE_SCALE.smallStrong),depart:fit(localize("DISPATCH DEPARTURE"),TYPE_SCALE.smallStrong),
    width:evenCeil(Math.max(right+267,note.width+2*pad)),height:evenCeil(foot+note.height+17)};
}

export function DispatchCutoffSortsBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const {title,cuts,stamps,list,y,baseline,axisY,left,right,side,foot,note,ticks,axis,ready,depart}=layout;
  const inks=seriesColors(cuts.length,{theme,palette:colors.palette});
  const ink=(index)=>index<0?colors.muted:inks[index];
  const ground=theme.grounds[0].background;
  const keyInk=(index)=>readableInk(ink(index),colors.contrast,ground);
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    {ticks.map(({at,label},i)=><g key={i}>
      <Connector x1={at} x2={at} y1={y+3} y2={axisY+35} lineWidth={0.7} lineOpacity={0.46}/>
      <TextLines x={at} y={axisY+42} textLines={label} textColor={colors.muted} anchor="middle"/>
    </g>)}
    {cuts.map(({from,to},i)=><g key={i}>
      <rect x={from} y={y+4} width={to-from} height={44} fill={mixHex(ink(i),colors.surface,0.91)}/>
      <Connector x1={to} x2={to} y1={y-1} y2={y+50} color={ink(i)} lineWidth={1} dash="dashed"/>
      <circle cx={to} cy={y+4} r={3.15} fill={colors.surface} stroke={ink(i)} strokeWidth={1}/>
    </g>)}
    <Connector x1={left} x2={right} y1={y+4} y2={y+4} lineWidth={1} lineOpacity={0.68}/>
    {stamps.map(({x,y:at,group},i)=>{
      const target=group<0?x:cuts[group].depart;
      const lower=group<0?baseline-34:cuts[group].at;
      const line=`M${x} ${at+9}V${y+39}C${x} ${y+73} ${target} ${lower-39} ${target} ${lower}`;
      return <g key={i}>
        <path d={line} fill="none" stroke={colors.surface} strokeWidth={4}/>
        <path d={line} fill="none" stroke={ink(group)} strokeWidth={1.75} strokeDasharray={group<0?"4 3":undefined}/>
        {group<0&&<path d={`M${target-4} ${lower-4}l8 8m-8 0l8-8`} stroke={colors.muted} strokeWidth={1.3}/>}
      </g>;
    })}
    {stamps.map(({x,y:at,group,key},i)=><g key={i}>
      <circle cx={x} cy={at} r={9.6} fill={colors.surface} stroke={ink(group)} strokeWidth={1.35}/>
      <TextLines x={x} y={at-key.height/2} textLines={key} textColor={colors.strong} anchor="middle"/>
    </g>)}
    <Connector x1={left} x2={right} y1={baseline} y2={baseline} lineWidth={1} lineOpacity={0.64}/>
    {cuts.map(({depart,key,at},i)=><g key={i}>
      <rect x={depart-10} y={at-9} width={20} height={18} rx={3} fill={ink(i)} stroke={colors.surface} strokeWidth={0.9}/>
      <TextLines x={depart} y={at-key.height/2} textLines={key} anchor="middle" textColor={textOn(ink(i))}/>
    </g>)}
    <TextLines x={left} y={stamps.reduce((m,item)=>Math.min(m,item.y),y)-34} textLines={ready} textColor={colors.strong}/>
    <TextLines x={left} y={axisY+12} textLines={depart} textColor={colors.strong}/>
    {list.map(({group,name,detail,y,items,key},i)=><g key={i}>
      <Connector x1={side} x2={layout.width-pad} y1={y-5} y2={y-5} lineWidth={1} lineOpacity={0.58}/>
      <TextLines x={side} y={y+1} textLines={key} textColor={keyInk(group)}/>
      <TextLines x={side+20} y={y} textLines={name} textColor={colors.strong}/>
      {detail&&<TextLines x={side+20} y={y+name.height+3} textLines={detail} textColor={colors.muted}/>}
      {items.map(({at,key,label},j)=><g key={j}>
        <TextLines x={side+20} y={at} textLines={key} textColor={keyInk(group)}/>
        <TextLines x={side+40} y={at} textLines={label} textColor={colors.strong}/>
      </g>)}
    </g>)}
    <TextLines x={(left+right)/2} y={axisY+62} textLines={axis} textColor={colors.strong} anchor="middle"/>
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
