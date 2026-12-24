import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, amountFormatter, layoutVoronoiTreemap, measureLines,
  mixHex, readableInk, seriesColors, styleText, sumAmounts, useTheme,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const categories=[...new Set(P.rows.map(r=>r.category))],suppliers=[...new Set(P.rows.map(r=>r.supplier))];
  const total=sumAmounts(P.rows.map(({value})=>value));
  const format=amountFormatter(P.rows.map(({value})=>value), undefined, localize.language);
  const records=suppliers.map((name,i)=>{
    const spend=sumAmounts(P.rows.filter(r=>r.supplier===name).map(({value})=>value));
    const rounded=Number((100*spend/total).toFixed(1));
    const share=spend===total?localize.decimal("100%"):rounded===100?localize.decimal(">99.9%"):rounded===0?localize.decimal("<0.1%"):localize.decimal(rounded+"%");
    return {name,spend,code:line(String.fromCharCode(65+i)),text:line(name),share:line(share),details:[]};
  });
  const items=categories.map((c,i)=>({id:"g"+i,children:P.rows.map((row,j)=>({...row,j})).filter(r=>r.category===c).map(r=>({id:"p"+r.j,value:r.value}))}));
  const outline=[[72,3],[220,3],[283,55],[283,144],[221,195],[71,195],[8,144],[8,55]];
  const cells=layoutVoronoiTreemap({items,outline}).map(c=>{
    if(c.depth===1) return {...c,category:Number(c.id.slice(1))};
    const row=P.rows[Number(c.id.slice(1))],entry=records.find(r=>r.name===row.supplier);
    const amount=line(format(row.value),TYPE_SCALE.small);
    const showAmount=c.clearance>Math.max(Math.hypot(entry.code.width/2,14),Math.hypot(amount.width/2,amount.height+2))+2;
    if(!showAmount) entry.details.push(line(row.category+" · "+format(row.value),TYPE_SCALE.small));
    return {...c,category:categories.indexOf(row.category),code:entry.code,amount,showAmount};
  });
  const groups=categories.map(c=>line(c,TYPE_SCALE.small));
  const ranked=[...records].sort((a,b)=>b.spend-a.spend);
  const groupWidth=Math.max(144,...groups.map(({width})=>width+27));
  const reg=Math.max(311,2*groupWidth+18);
  const focus=line(localize("Supplier share"),styleText(options).title);
  const unit=line(localize("Spend in {0} · approximate shares and areas", [P.unit]),TYPE_SCALE.small);
  let y=focus.height+unit.height+29;
  for(const record of ranked){
    record.y=y;
    record.height=Math.max(record.text.height,record.share.height)+record.details.reduce((size,detail)=>size+detail.height+4,0)+12;
    y+=record.height;
  }
  return {cells,groups,ranked,groupWidth,reg,focus,unit,
    width:reg+Math.max(166,focus.width+8,unit.width+8,...records.map(r=>r.text.width+r.share.width+36),
      ...ranked.flatMap(r=>r.details.map(({width})=>width+34))),
    height:Math.max(224+20*Math.ceil(groups.length/2),y+7)};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {cells,groups,ranked,groupWidth,reg,width,height,focus,unit}=layout;
  const inks=seriesColors(groups.length,{palette:colors.palette,theme});
  const childCells=cells.filter(c=>c.depth===2).map((c,i)=>({
    ...c,fill:mixHex(inks[c.category],colors.surface,.64+.055*(i%3)),
  }));
  const backdrops=[theme.grounds[0].background,...childCells.map(({fill})=>fill)];
  const edgeInk=(color)=>backdrops.reduce((ink,fill)=>readableInk(ink,colors.contrast,fill,3),color);
  const cellEdge=edgeInk(colors.muted);
  const groupInks=inks.map(edgeInk);
  return <g>
    {childCells.map(c=>{const [x,y]=c.labelPoint;
      return <g key={c.id}><polygon points={c.polygon.map(p=>p.join(",")).join(" ")} fill={c.fill} stroke={cellEdge} strokeWidth={1}/>
        {c.clearance>Math.hypot(c.code.width/2,c.code.height/2)+1&&
          <TextLines x={x} y={y-(c.showAmount?14:c.code.height/2)} textLines={c.code} anchor="middle"/>}
        {c.showAmount&&<TextLines x={x} y={y+1} textLines={c.amount} anchor="middle"/>}</g>;})}
    {cells.filter(c=>c.depth===1).map(c=><polygon key={c.id} points={c.polygon.map(p=>p.join(",")).join(" ")} fill="none" stroke={groupInks[c.category]} strokeWidth={1.9}/>)}
    {groups.map((g,i)=>{const x=9+(i%2)*groupWidth,y=212+Math.floor(i/2)*20;return <g key={i}><path d={`M${x} ${y+6}h11`} stroke={groupInks[i]} strokeWidth={4}/>
      <TextLines x={x+17} y={y} textLines={g}/></g>;})}
    <path d={`M${reg-13} 3V${height-6}`} stroke={colors.rule}/>
    <TextLines x={reg} y={5} textLines={focus}/><TextLines x={reg} y={focus.height+11} textLines={unit}/>
    {ranked.map(r=>{const yy=r.y;return <g key={r.name}><circle cx={reg+8} cy={yy+5} r={8} fill={colors.soft}/>
      <TextLines x={reg+8} y={yy+5-r.code.height/2} textLines={r.code} anchor="middle"/><TextLines x={reg+24} y={yy} textLines={r.text}/><TextLines x={width-3} y={yy} textLines={r.share} anchor="end"/>
      {r.details.map((detail,i)=><TextLines key={i} x={reg+24} y={yy+r.text.height+5+r.details.slice(0,i).reduce((height,item)=>height+item.height+4,0)} textLines={detail} />)}
      <path d={`M${reg} ${yy+r.height-4}H${width}`} stroke={colors.rule}/></g>;})}</g>;
}
