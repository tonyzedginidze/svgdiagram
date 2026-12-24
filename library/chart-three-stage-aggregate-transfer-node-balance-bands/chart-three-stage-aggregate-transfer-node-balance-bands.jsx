import React from "react";
import { englishLabels, Surface, TextFitError, TextLines, TYPE_SCALE, accentTint, amountFormatter, evenCeil, measureLines, rationalNumber, ribbonPath, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";
import { aggregateCounts } from "./counts.js";

const FLOW=Object.freeze({columnMinimum:148,inner:12,bayMinimum:150,massHeight:100,railWidth:12,leadWidth:26,labelGap:5,headingGap:12,ledgerGap:16,rowGap:4,footerGap:12,wordCap:260,keyClearance:2});
export function layoutAggregateTransfers({stages,nodes,edges,unit},measureText,options, localize = englishLabels){
  const {padding,gap,textScale}=styleGeometry(options),style=styleText(options),nodeGap=gap-6;
  const {bays,total,totals}=aggregateCounts(stages,nodes,edges),format=amountFormatter([total,...edges.map(edge=>edge.value),...totals.values()], undefined, localize.language);
  const columns=stages.map((stage,index)=>({...stage,index,heading:measureLines([stage.name],{style:style.title,measureText}),nodes:nodes.filter(node=>node.stage===stage.id).map((node,at)=>({...node,key:`${index+1}${String.fromCharCode(65+at)}`,value:totals.get(node.id),label:wrapLines(`${index+1}${String.fromCharCode(65+at)} · ${node.name}`,{maxWidth:FLOW.columnMinimum-FLOW.inner*2,wordCap:FLOW.wordCap*textScale,style:TYPE_SCALE.smallStrong,measureText}),amount:measureLines([format(totals.get(node.id))],{style:TYPE_SCALE.small,measureText})}))}));
  const all=columns.flatMap(column=>column.nodes),byId=new Map(all.map(node=>[node.id,node])),columnWidth=evenCeil(Math.max(FLOW.columnMinimum,...columns.map(column=>column.heading.width+FLOW.inner*2),...all.map(node=>Math.max(node.label.width,node.amount.width)+FLOW.inner*2))),labelHeight=Math.max(...all.map(node=>node.label.height+3+node.amount.height));
  const ledgers=bays.map((bay,index)=>({index,heading:measureLines([localize("{0} to {1}", [stages[index].name, stages[index+1].name])],{style:TYPE_SCALE.smallStrong,measureText}),rows:bay.map((edge,at)=>({...edge,index:at,key:`${index===0?"L":"R"}${at+1}`,keyBlock:measureLines([`${index===0?"L":"R"}${at+1}`],{style:TYPE_SCALE.smallStrong,measureText}),label:measureLines([localize("{0}{1} · {2} to {3}", [index===0?"L":"R", at+1, byId.get(edge.from).key, byId.get(edge.to).key])],{style:TYPE_SCALE.small,measureText}),amount:measureLines([format(edge.value)],{style:TYPE_SCALE.smallStrong,measureText})}))}));
  const leadWidth=evenCeil(Math.max(FLOW.leadWidth,...ledgers.flatMap(ledger=>ledger.rows.map(row=>row.keyBlock.width+FLOW.keyClearance*2))));
  const ledgerWidth=evenCeil(Math.max(...ledgers.map(ledger=>ledger.heading.width),...ledgers.flatMap(ledger=>ledger.rows.map(row=>row.label.width+FLOW.inner+row.amount.width)))),bayWidth=evenCeil(Math.max(FLOW.bayMinimum,leadWidth+FLOW.inner,ledgerWidth-columnWidth/2)),plotTop=padding+Math.max(...columns.map(column=>column.heading.height))+FLOW.headingGap;
  const scale=count=>total?rationalNumber(BigInt(count)*BigInt(FLOW.massHeight),BigInt(total)):0;
  columns.forEach(column=>{column.x=padding+column.index*(columnWidth+bayWidth);let cursor=plotTop;column.nodes.forEach(node=>{node.column=column.index;node.x=column.x;node.labelY=cursor;node.barY=cursor+labelHeight+FLOW.labelGap;node.height=scale(node.value);node.railX=column.index===0?column.x+columnWidth-FLOW.railWidth:column.x;node.railWidth=column.index===1?columnWidth:FLOW.railWidth;cursor=node.barY+node.height+nodeGap;});column.bottom=cursor-nodeGap;});
  const bands=ledgers.flatMap(ledger=>{const fromPrefix=new Map(),toPrefix=new Map();return ledger.rows.map(row=>{const from=byId.get(row.from),to=byId.get(row.to),a=fromPrefix.get(from.id)||0n,b=toPrefix.get(to.id)||0n,count=BigInt(row.value),height=scale(row.value),sourceStart=from.barY+(total?rationalNumber(a*BigInt(FLOW.massHeight),BigInt(total)):0),sourceEnd=from.barY+(total?rationalNumber((a+count)*BigInt(FLOW.massHeight),BigInt(total)):0),targetStart=to.barY+(total?rationalNumber(b*BigInt(FLOW.massHeight),BigInt(total)):0),targetEnd=to.barY+(total?rationalNumber((b+count)*BigInt(FLOW.massHeight),BigInt(total)):0);fromPrefix.set(from.id,a+count);toPrefix.set(to.id,b+count);
    const anchors=[{x:from.railX+from.railWidth,y:sourceStart,width:leadWidth,height},{x:to.railX,y:targetStart,width:0,height}];
    if(row.value>0)for(const[side,start,end,anchor]of[["source",sourceStart,sourceEnd,anchors[0]],["target",targetStart,targetEnd,anchors[1]]])if(roundCoordinate(start)===roundCoordinate(end)||roundCoordinate(anchor.y)===roundCoordinate(anchor.y+anchor.height))throw new TextFitError(`${row.key} ${row.from} to ${row.to} positive count ${row.value} collapses its ${side} endpoints [${start}, ${end}] on original-count cohort domain [0, ${total}]`);
    return{...row,bay:ledger.index,height,anchors,path:row.value?ribbonPath(anchors):null,sourcePrefix:String(a),targetPrefix:String(b),keyVisible:height>=row.keyBlock.height+FLOW.keyClearance*2};
  });});
  for(const node of all)if(node.value>0&&roundCoordinate(node.barY)===roundCoordinate(node.barY+node.height))throw new TextFitError(`${node.id} positive node total ${node.value} collapses on original-count cohort domain [0, ${total}]`);
  const plotBottom=Math.max(...columns.map(column=>column.bottom)),width=evenCeil(columns.at(-1).x+columnWidth+padding),ledgerY=plotBottom+FLOW.ledgerGap,ledgerHeadingHeight=Math.max(...ledgers.map(ledger=>ledger.heading.height));
  ledgers.forEach((ledger,index)=>{ledger.x=padding+index*(width-padding*2)/2;let y=ledgerY+ledgerHeadingHeight+6;ledger.rows.forEach(row=>{row.y=y;y+=Math.max(row.label.height,row.amount.height)+FLOW.rowGap;});ledger.bottom=y-FLOW.rowGap;});
  const footer=measureLines([localize("Cohort {0} · adjacent aggregates only", [format(total)])],{style:TYPE_SCALE.small,measureText}),unitBlock=measureLines(unit.split("\n"),{style:TYPE_SCALE.small,measureText}),footerY=Math.max(...ledgers.map(ledger=>ledger.bottom))+FLOW.footerGap,unitX=padding+footer.width+FLOW.inner;
  return{padding,width:evenCeil(Math.max(width,unitX+unitBlock.width+padding)),height:evenCeil(footerY+Math.max(footer.height,unitBlock.height)+padding),columns,columnWidth,labelHeight,all,bands,ledgers,ledgerWidth,ledgerY,plotTop,plotBottom,total,footer,footerY,unitBlock,unitX};
}
export function AggregateTransferBody({layout:l,options}){
  const theme=useTheme(),accent=options.accent||theme.colors.accent,fill=accentTint(accent,theme),{padding}=l;
  return <g>
    <Surface x={l.columns[1].x} y={l.plotTop} width={l.columnWidth} height={l.plotBottom-l.plotTop} fill={theme.colors.soft} border={false}/>
    {l.bands.filter(band=>band.path).map(band=><path key={band.key} d={band.path} fill={fill} data-transfer-key={band.key} data-transfer-from={band.from} data-transfer-to={band.to} data-transfer-value={band.value} data-transfer-bay={band.bay}/>)}
    {l.columns.map(column=><g key={column.id} data-stage-id={column.id}>
      <TextLines textLines={column.heading} x={column.x+FLOW.inner} y={padding}/>
      {column.nodes.map(node=><g key={node.id} data-category-id={node.id} data-category-key={node.key} data-category-total={node.value}>
        {node.value>0&&<Surface x={node.railX} y={node.barY} width={node.railWidth} height={node.height} radius={0} fill={column.index===1?theme.colors.edge:accent} border={false} lift={false} finish="flat"/>}
        <TextLines textLines={node.label} x={node.x+FLOW.inner} y={node.labelY}/><TextLines textLines={node.amount} x={node.x+FLOW.inner} y={node.labelY+node.label.height+3} textColor={theme.colors.muted}/>
      </g>)}
    </g>)}
    {l.bands.filter(band=>band.path&&band.keyVisible).map(band=><TextLines key={band.key} textLines={band.keyBlock} x={band.anchors[0].x+band.anchors[0].width/2} y={band.anchors[0].y+(band.height-band.keyBlock.height)/2} anchor="middle" textColor={theme.colors.body}/>)}
    {l.ledgers.map(ledger=><g key={ledger.index} data-adjacent-ledger={ledger.index}>
      <TextLines textLines={ledger.heading} x={ledger.x} y={l.ledgerY}/>
      {ledger.rows.map(row=><g key={row.key} data-ledger-key={row.key} data-ledger-from={row.from} data-ledger-to={row.to}><TextLines textLines={row.label} x={ledger.x} y={row.y} textColor={theme.colors.muted}/><TextLines textLines={row.amount} x={ledger.x+l.ledgerWidth} y={row.y} anchor="end"/></g>)}
    </g>)}
    <TextLines textLines={l.footer} x={padding} y={l.footerY} textColor={theme.colors.muted}/><TextLines textLines={l.unitBlock} x={l.unitX} y={l.footerY} textColor={theme.colors.muted}/>
  </g>;
}
