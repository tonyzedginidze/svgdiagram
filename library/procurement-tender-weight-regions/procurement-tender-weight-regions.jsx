import React from "react";
import {
  englishLabels,
  TextLines, TYPE_SCALE, amountFormatter, decimalIntegerGrid, interiorLabelPoint, measureLines, mixHex, rationalNumber, readableInk, styleText, useTheme,
} from "svgdiagram-ai/kit";


function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0);}

function winningSide(polygon,advantage){
  const result=[];
  for(const [i,a] of polygon.entries()){
    const b=polygon[(i+1)%polygon.length],da=dot(a,advantage),db=dot(b,advantage);
    if(da>=0) result.push(a);
    if((da>0&&db<0)||(da<0&&db>0)){
      const t=da/(da-db);
      result.push(a.map((v,k)=>v+t*(b[k]-v)));
    }
  }
  return result;
}

export function measure(P, measureText, styleOptions, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const criteria=P.criteria.map(c=>({name:line(c.label),weight:line(localize.decimal(c.weight+"%"),TYPE_SCALE.small)}));
  const mapWidth=Math.max(250,criteria[1].name.width+criteria[2].name.width+11);
  const corners=[[26+mapWidth/2,35],[26+mapWidth,235],[26,235]],weights=P.criteria.map(c=>c.weight/100);
  const project=w=>corners.reduce(([x,y],p,i)=>[x+w[i]*p[0],y+w[i]*p[1]],[0,0]);
  const decimals=decimalIntegerGrid(P.ratings.map(({value})=>value));
  const format=amountFormatter(P.ratings.map(({value})=>value), undefined, localize.language);
  const options=P.candidates.map((c,index)=>{
    const scores=P.criteria.map(k=>decimals.values[P.ratings.findIndex(r=>r.from===c.label&&r.to===k.label)]);
    const score=scores.reduce((sum,value,i)=>sum+value*BigInt(P.criteria[i].weight),0n);
    return {index,name:line(c.label),code:line(String.fromCharCode(65+index)),scores,score};
  });
  for(const a of options){
    let polygon=[[1,0,0],[0,1,0],[0,0,1]];
    for(const b of options)if(b!==a)polygon=winningSide(polygon,a.scores.map((v,i)=>rationalNumber(v-b.scores[i],1n,decimals.exponent)));
    a.polygon=polygon.map(project);
    const area=a.polygon.reduce((v,p,i)=>{const q=a.polygon[(i+1)%a.polygon.length];return v+p[0]*q[1]-p[1]*q[0];},0);
    if(a.polygon.length>=3&&Math.abs(area)>1) a.anchor=interiorLabelPoint([[a.polygon]]);
    a.result=line(format(rationalNumber(a.score,100n,decimals.exponent)));
  }
  const summary=[...options].sort((a,b)=>a.score===b.score?0:a.score>b.score?-1:1);
  const heading=line(localize("Review weights"),styleText(styleOptions).title);
  const score=line(localize("Weighted score / 100"),styleText(styleOptions).title);
  const side=corners[1][0]+32,width=side+Math.max(185,heading.width+6,score.width+6,
    ...options.map(o=>o.name.width+o.result.width+43),...criteria.map(c=>c.name.width+c.weight.width+25));
  const firstCriterion=heading.height+11,scoreY=firstCriterion+3*21+12;
  const firstResult=scoreY+score.height+13;
  return {options,criteria,corners,project,review:project(weights),summary,side,width,firstCriterion,scoreY,firstResult,
    height:Math.max(282,firstResult+options.length*26+28),heading,score,marker:line(localize("Review weighting"),TYPE_SCALE.small)};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {options,criteria,corners,project,review,summary,side,width,height,firstCriterion,scoreY,firstResult}=layout;
  const pigment=o=>colors.palette[o.index%colors.palette.length];
  const regions=options.filter(o=>o.anchor).map(o=>({
    index:o.index,points:o.polygon.map(p=>p.join(",")).join(" "),
    fill:mixHex(pigment(o),colors.surface,.68),
  }));
  const boundary=[theme.grounds[0].background,...regions.map(({fill})=>fill)]
    .reduce((ink,fill)=>readableInk(ink,colors.contrast,fill,3),colors.muted);
  return <g>
    {regions.map(({index,points,fill})=><polygon key={index} points={points} fill={fill}/>)}
    {[.25,.5,.75].flatMap(w=>[0,1,2].map(i=>{const a=[0,0,0],b=[0,0,0];a[i]=b[i]=w;a[(i+1)%3]=1-w;b[(i+2)%3]=1-w;
      return <path key={i+":"+w} d={`M${project(a)}L${project(b)}`} stroke={colors.surface} strokeWidth={1} opacity={.7}/>;}))}
    {regions.map(({index,points})=><polygon key={index} points={points} fill="none" stroke={boundary} strokeWidth={1.7}/>)}
    <polygon points={corners.map(p=>p.join(",")).join(" ")} fill="none" stroke={colors.edge}/>
    {options.filter(o=>o.anchor?.clearance>9).map(o=>{const {x,y,clearance}=o.anchor,near=Math.hypot(x-review[0],y-review[1])<17;return near?null:<g key={o.index}>
      <circle cx={x} cy={y} r={8} fill={colors.surface}/><TextLines x={x} y={y-o.code.height/2} textLines={o.code} anchor="middle"/></g>;})}
    <circle cx={review[0]} cy={review[1]} r={6.4} fill={colors.surface} stroke={colors.strong} strokeWidth={1.6}/><circle cx={review[0]} cy={review[1]} r={2.7} fill={colors.strong}/>
    {criteria.map((c,i)=><TextLines key={i} x={corners[i][0]} y={i===0?8:242} anchor={i===0?"middle":i===1?"end":"start"} textLines={c.name}/>)}
    <path d={`M${side-14} 2V${height-5}`} stroke={colors.rule}/><TextLines x={side} y={4} textLines={layout.heading}/>
    {criteria.map((c,i)=>{const yy=firstCriterion+i*21;return <g key={i}><TextLines x={side} y={yy} textLines={c.name}/><TextLines x={width-3} y={yy} anchor="end" textLines={c.weight}/></g>;})}
    <path d={`M${side} ${scoreY-11}H${width}`} stroke={colors.edge}/><TextLines x={side} y={scoreY} textLines={layout.score}/>
    {summary.map((o,i)=>{const yy=firstResult+i*26;return <g key={o.index}><circle cx={side+7} cy={yy+6} r={8} fill={mixHex(pigment(o),colors.surface,.6)}/>
      <TextLines x={side+7} y={yy+6-o.code.height/2} anchor="middle" textLines={o.code}/><TextLines x={side+22} y={yy} textLines={o.name}/><TextLines x={width-3} y={yy} anchor="end" textLines={o.result}/>
      <path d={`M${side} ${yy+19}H${width}`} stroke={colors.rule}/></g>;})}
    <circle cx={side+7} cy={height-16} r={5.2} fill={colors.surface} stroke={colors.strong}/><circle cx={side+7} cy={height-16} r={2.3} fill={colors.strong}/>
    <TextLines x={side+20} y={height-23} textLines={layout.marker}/></g>;
}
