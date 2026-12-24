import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil, mixHex, seriesColors,
  styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=18,levelHeight=48;

export function layoutLiftServiceZones({levels,cars,from,to},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=151)=>wrapLines(text,{measureText,style,maxWidth,wordCap:Math.max(180,maxWidth)});
  const direct=cars.flatMap(({stops},i)=>stops.includes(from)&&stops.includes(to)?[i]:[]);
  const candidates=[];
  cars.forEach((first,i)=>{
    if(!first.stops.includes(from))return;
    cars.forEach((last,j)=>{
      if(i===j||!last.stops.includes(to))return;
      const via=levels.filter((floor)=>floor!==from&&floor!==to&&first.stops.includes(floor)&&last.stops.includes(floor));
      if(via.length)candidates.push({i,j,via});
    });
  });
  const transferLevels=levels.filter((level)=>candidates.some(({via})=>via.includes(level)));
  const title=wrapTitleBlock({
    eyebrow:localize("Lift stops"),title:localize("{0} to {1}", [from, to]),
    description:localize(direct.length===1 ? transferLevels.length===1 ? "{0} direct car · {1} transfer floor with one change" : "{0} direct car · {1} transfer floors with one change" : transferLevels.length===1 ? "{0} direct cars · {1} transfer floor with one change" : "{0} direct cars · {1} transfer floors with one change", [direct.length, transferLevels.length]),
  },{measureText,style:styleText(options),maxWidth:698,wordCap:726});
  const labels=levels.map((level)=>fit(level,TYPE_SCALE.smallStrong,115));
  const left=evenCeil(pad+27+Math.max(...labels.map(({width})=>width)));
  const firstY=title.height+143,base=firstY+(levels.length-1)*levelHeight;
  const floorY=(floor)=>base-levels.indexOf(floor)*levelHeight;
  const carNames=cars.map(({name})=>fit(name,TYPE_SCALE.bodyStrong,106));
  const shaftPitch=Math.ceil(Math.max(117,...carNames.map(({width})=>width+12)));
  const deckW=shaftPitch*cars.length+7;
  const endpoint=fit(localize("Trip endpoints"),TYPE_SCALE.smallStrong);
  const transfer=fit(localize("Transfer"),TYPE_SCALE.smallStrong);
  const transferLegendX=left+Math.ceil(Math.max(132,20+endpoint.width+16));
  const legendRight=transferLegendX+20+transfer.width;
  const side=Math.ceil(Math.max(left+deckW+64,legendRight+18));
  const floor=(name,i)=>{
    const y=floorY(name);
    const project=([u,v,z])=>[left+u-v*0.7,y+v*0.34-z];
    const faces=boxFaces(project,[0,-23,-5],[deckW,23,5]);
    return {name,faces,y,label:labels[i],selected:name===from||name===to,transfer:transferLevels.includes(name)};
  };
  const floors=levels.map(floor).reverse();
  const shafts=cars.map(({name,stops},i)=>{
    const x=left+Math.ceil(shaftPitch/2)+i*shaftPitch;
    const used=levels.map((name)=>({name,y:floorY(name)-13,served:stops.includes(name),selected:name===from||name===to,transfer:candidates.some(({i:first,j:last,via})=>(first===i||last===i)&&via.includes(name))}));
    return {x,name:carNames[i],stops:used,from:floorY(stops[0])-16,to:floorY(stops.at(-1))-16,i,
      routed:direct.includes(i)||candidates.some((route)=>route.i===i||route.j===i)};
  });
  const note=fit(localize("A door marks an exact stop · floors are schematic · shaded decks mark the trip endpoints and transfer floors"),TYPE_SCALE.small,708);
  let listY=firstY-27;
  const list=[
    {title:localize("Direct cars"),items:direct.length?direct.map((i)=>cars[i].name):[localize("None for this trip")]},
    {title:localize("One-transfer options"),items:candidates.length?candidates.map(({i,j,via})=>localize("{0} to {1} via {2}", [cars[i].name, cars[j].name, via.join(", ")])):[localize("None for this trip")]},
  ].map(({title,items})=>{
    const heading=fit(title,TYPE_SCALE.bodyStrong,220),at=listY;
    listY+=heading.height+10;
    const rows=items.map((item)=>{
      const text=fit(item,TYPE_SCALE.small,220),y=listY;
      listY+=text.height+11;
      return {text,y};
    });
    listY+=14;
    return {heading,at,rows};
  });
  const foot=Math.max(base+66,listY+30);
  return {title,floors,shafts,left,side,list,foot,note,firstY,base,direct,candidates,transferLevels,
    width:evenCeil(Math.max(side+250,pad+title.width,pad+note.width+17)),height:evenCeil(foot+note.height+17),
    endpoint,transfer,transferLegendX};
}

export function LiftServiceZonesBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const inks=seriesColors(4,{theme,palette:colors.palette});
  const {title,floors,shafts,left,side,list,foot,note,firstY,base,endpoint,transfer,transferLegendX}=layout;
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const backdrop=mixHex(colors.muted,colors.surface,0.74),exchange=inks[3],endColor=colors.strong;
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    {floors.map(({name,faces,y,label,selected,transfer})=><g key={name}>
      <StyleSolid faces={faces} color={selected?mixHex(endColor,colors.surface,0.52):transfer?mixHex(exchange,colors.surface,0.51):backdrop} treatment={paint}/>
      <Connector x1={left-12} x2={left} y1={y-13} y2={y-13} lineWidth={1} lineOpacity={0.66}/>
      <TextLines x={left-17} y={y-13-label.height/2} textLines={label} anchor="end" textColor={selected||transfer?colors.strong:colors.muted}/>
    </g>)}
    {shafts.map(({x,name,stops,from,to,i,routed})=>{
      const ink=inks[i];
      return <g key={i}>
        <rect x={x-20} y={firstY-53} width={40} height={base-firstY+61} rx={3}
          fill={mixHex(ink,colors.surface,0.92)} fillOpacity={0.52} stroke={ink} strokeWidth={0.6} strokeOpacity={0.58}/>
        <TextLines x={x} y={firstY-91-name.height/2} textLines={name} anchor="middle" textColor={colors.strong}/>
        <Connector x1={x} x2={x} y1={to} y2={from} lineWidth={routed?2.25:1.25} color={ink} lineOpacity={0.78}/>
        {stops.map(({name,y,served,selected,transfer})=>served?<g key={name}>
          <rect x={x-10} y={y-12} width={20} height={23} rx={1.2} fill={colors.surface} stroke={ink} strokeWidth={selected||transfer?1.65:1.05}/>
          <path d={`M${x-7} ${y+8}V${y-7}h14v15M${x} ${y-7}v15`} fill="none" stroke={ink} strokeWidth={0.8}/>
          {transfer&&<circle cx={x+13} cy={y-8} r={3.3} fill={exchange} stroke={colors.surface} strokeWidth={0.8}/>}
        </g>:<Connector key={name} x1={x-6} x2={x+6} y1={y} y2={y} lineWidth={0.75} lineOpacity={0.5}/>)}
      </g>;
    })}
    {list.map(({heading,at,rows},i)=><g key={i}>
      <Connector x1={side} x2={layout.width-pad} y1={at-6} y2={at-6} lineWidth={0.8} lineOpacity={0.66}/>
      <TextLines x={side} y={at} textLines={heading} textColor={colors.strong}/>
      {rows.map(({text,y},j)=><TextLines key={j} x={side} y={y} textLines={text} textColor={colors.muted}/>)}
    </g>)}
    <Connector x1={left} x2={left+13} y1={base+31} y2={base+31} lineWidth={3.25} color={endColor}/>
    <TextLines x={left+20} y={base+25} textLines={endpoint} textColor={colors.muted}/>
    <Connector x1={transferLegendX} x2={transferLegendX+13} y1={base+31} y2={base+31} lineWidth={3.25} color={exchange}/>
    <TextLines x={transferLegendX+20} y={base+25} textLines={transfer} textColor={colors.muted}/>
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
