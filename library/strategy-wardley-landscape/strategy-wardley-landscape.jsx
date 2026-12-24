import React from "react";
import {
  englishLabels,
  Connector, TextFitError, TextLines, TYPE_SCALE, measureLines, mixHex, placePointLabels, readableInk,
  segmentBoxRange, styleText, useTheme, valuePosition,
} from "svgdiagram-ai/kit";


export function measure(parameters, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const left=47,top=67;
  const stages=[localize("Genesis"),localize("Custom-built"),localize("Product"),localize("Commodity")].map(s=>line(s));
  const labels=parameters.nodes.map(node=>{
    const anchor=node.label===parameters.need;
    return {...node,anchor,title:line(node.label,anchor?styleText(options).title:TYPE_SCALE.smallStrong)};
  });
  const pw=Math.max(520,labels.length*64,...labels.map(({title})=>title.width*2+40));
  const ph=Math.max(242,labels.length*38);
  const points=labels.map(node=>({
    key:node.label,anchor:node.anchor,title:node.title,
    x:left+pw*valuePosition(node.x,0,100),y:top+ph*(1-valuePosition(node.y,0,100)),
    reach:node.anchor?11:7,text:{width:node.title.width+10,height:node.title.height+4},
  }));
  function routeEdges(positions) {
    const byLabel=new Map(positions.map(node=>[node.key,node]));
    return parameters.edges.map(({from,to})=>{
      const a=byLabel.get(from),b=byLabel.get(to);
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(length<=a.reach+b.reach+10) throw new TextFitError("A dependency needs room for both exact point positions and its arrowhead");
      const ux=dx/length,uy=dy/length;
      const first=[a.x+ux*a.reach,a.y+uy*a.reach];
      const last=[b.x-ux*b.reach,b.y-uy*b.reach];
      for(const point of positions){
        if(point===a||point===b) continue;
        const clear=point.reach+2;
        if(segmentBoxRange(first,last,{x:point.x-clear,y:point.y-clear,width:2*clear,height:2*clear})!==null) {
          throw new TextFitError(`Dependency ${from} to ${to} crosses the mark for ${point.key}`);
        }
      }
      return {key:JSON.stringify([from,to]),first,last};
    });
  }
  let edges=routeEdges(points);
  const clearLeaders=(labels)=>labels.every(({leader,label})=>!leader||labels.every(({label:other})=>
    other===label||segmentBoxRange(leader.first,leader.last,other)===null));
  const labelOptions={
    bounds:{x:left,y:18,width:pw,height:ph+top-18},gap:4,round:true,leader:36,obstacles:edges,acceptLayout:clearLeaders,
  };
  let nodes, keyRows=[];
  try {
    nodes=placePointLabels(points,labelOptions);
  } catch(error) {
    if(!(error instanceof TextFitError)) throw error;
    keyRows=points.map(({title},index)=>line(`${index+1} · ${title.lines[0]}`,title.style));
    nodes=points.map((point,index)=>{
      const keyText=line(index+1,TYPE_SCALE.small);
      const reach=Math.max(point.reach,Math.ceil(Math.hypot(keyText.width,keyText.height)/2+2));
      return {...point,keyText,reach};
    });
    if(nodes.some((point,i)=>nodes.slice(i+1).some(other=>Math.hypot(point.x-other.x,point.y-other.y)<point.reach+other.reach+2))) {
      throw new TextFitError("The supplied positions leave no room to distinguish neighboring component keys");
    }
    edges=routeEdges(nodes);
  }
  const plotRight=left+pw+Math.max(15,...nodes.map(({reach})=>reach+3));
  const keyX=plotRight+16;
  const keyHeight=keyRows.length?Math.max(...keyRows.map(({height})=>height))+7:0;
  const width=keyRows.length?keyX+Math.max(...keyRows.map(({width})=>width))+12:plotRight;
  return {nodes,edges,stages,left,top,pw,ph,width,plotRight,keyX,keyRows,keyHeight,height:Math.max(top+ph+41,top+keyRows.length*keyHeight+8),
    visibility:line(localize("Visibility to user")),evolution:line(localize("Evolution")),high:line(localize("High"),TYPE_SCALE.small),low:line(localize("Low"),TYPE_SCALE.small)};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {nodes,edges,stages,left,top,pw,ph,plotRight,keyX,keyRows,keyHeight}=layout;
  const stageFills = stages.map((_, i) => mixHex(colors.accent, colors.surface, 0.985 - i * 0.022));
  const nodeInk = [colors.surface, ...stageFills].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), colors.accent,
  );
  return <g>
    <TextLines x={left} y={0} textLines={layout.visibility}/>
    {stages.map((s,i)=><g key={i}><rect x={left+i*pw/4} y={top} width={pw/4} height={ph} fill={stageFills[i]}/>
      <path d={`M${left+i*pw/4} ${top+ph}v-${ph}`} stroke={colors.rule} strokeDasharray={i?"2 4":undefined}/>
      <TextLines textLines={s} x={left+(i+.5)*pw/4} y={top+ph+17} anchor="middle"/></g>)}
    <TextLines x={left-9} y={top} textLines={layout.high} anchor="end"/><TextLines x={left-9} y={top+ph-layout.low.height} textLines={layout.low} anchor="end"/>
    <TextLines x={plotRight} y={0} anchor="end" textLines={layout.evolution}/>
    <path d={`M${left} ${top}v${ph}h${pw}`} fill="none" stroke={colors.edge}/>
    {edges.map(({key,first:[x1,y1],last:[x2,y2]})=>
      <Connector key={key} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1.65}
        color={colors.muted} head={{length:6,halfWidth:3}} />)}
    {nodes.map(({key,x,y,anchor,label,title,leader,keyText,reach})=><g key={key}>
      {leader&&<Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
      {keyText ? <>
        <circle cx={x} cy={y} r={reach-1} fill={colors.surface} stroke={nodeInk} strokeWidth={anchor?2:1.5}/>
        <TextLines x={x} y={y-keyText.height/2} anchor="middle" textLines={keyText}/>
      </> : <>
        {anchor&&<circle cx={x} cy={y} r={10} fill={colors.surface} stroke={nodeInk} strokeWidth={1.5}/>}
        <circle cx={x} cy={y} r={5.5} fill={anchor?nodeInk:colors.surface} stroke={nodeInk} strokeWidth={2}/>
        <rect x={label.x} y={label.y} width={label.width} height={label.height} rx={2} fill={colors.surface}/>
        <TextLines x={label.x+5} y={label.y+2} textLines={title}/>
      </>}</g>)}
    {keyRows.map((row,index)=><TextLines key={index} x={keyX} y={top+index*keyHeight} textLines={row}/>)}
  </g>;
}
