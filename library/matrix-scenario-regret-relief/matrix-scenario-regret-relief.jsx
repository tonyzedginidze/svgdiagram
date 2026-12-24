import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil, mixHex, prismFaceFills, readableInk,
  seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ col:136, row:130, lift:65, brick:52, depth:24, pad:13 });

export function layoutScenarioRegretRelief({unit,options,scenarios,costCells},measureText,settings, localize = englishLabels) {
  const cases=scenarios.map(({name})=>{
    const costs=options.map(({name:optionName})=>costCells.find((item)=>item.optionName===optionName&&item.scenarioName===name).cost);
    const least=Math.min(...costs);
    return {name,least,penalties:costs.map((value)=>value-least)};
  });
  const maxima=options.map((_,i)=>Math.max(...cases.map(({penalties})=>penalties[i])));
  const smallest=Math.min(...maxima);
  const best=maxima.flatMap((value,i)=>value===smallest?[i]:[]);
  const fmt=amountFormatter(maxima, undefined, localize.language);
  const money=(value)=>fmt(value)+" "+unit;
  const fit=(label,style=TYPE_SCALE.small,maxWidth=147)=>wrapLines(label,{measureText,style,maxWidth,wordCap:maxWidth+28});
  const summary=wrapTitleBlock({
    eyebrow:localize("Smallest worst-case cost penalty"),title:money(smallest),
    description:best.length===1?options[best[0]].name:localize("{0} plans tie on worst-case penalty", [best.length]),
  },{measureText,style:styleText(settings),maxWidth:423,wordCap:461});
  const labels=cases.map(({name,least})=>({name:fit(name,TYPE_SCALE.smallStrong),least:fit(localize("Best cost · {0}", [money(least)]))}));
  const side=Math.max(137,...labels.map(({name,least})=>Math.max(name.width,least.width)+23));
  const optionText=options.map(({name},i)=>({name:fit(name,TYPE_SCALE.smallStrong),cost:fit(money(maxima[i]),TYPE_SCALE.bodyStrong)}));
  const col=Math.max(VIEW.col,...optionText.map(({name,cost})=>Math.max(name.width,cost.width)+25));
  const x=(index)=>side+(index+0.5)*col;
  const start=summary.height+Math.max(81,...optionText.map(({name,cost})=>name.height+cost.height+13));
  const max=Math.max(1,...maxima);
  const rows=cases.map(({penalties},i)=>{
    const base=start+VIEW.lift+37+i*VIEW.row;
    const project=([u,v,z])=>[u-v*0.72,base+v*0.28-z];
    const rail=boxFaces(project,[side+24,0,-5],[col*options.length-12,32,5]);
    const cells=penalties.map((value,index)=>{
      const height=VIEW.lift*value/max;
      const origin=x(index)-VIEW.brick/2+VIEW.depth*0.36;
      const faces=value>0?boxFaces(project,[origin,0,0],[VIEW.brick,VIEW.depth,height]):null;
      const zero=project([origin+VIEW.brick/2,VIEW.depth/2,0]);
      return {value,index,faces,zero,height,text:fit(value>0?"+"+fmt(value):"0",TYPE_SCALE.smallStrong)};
    });
    return {base,rail,cells,label:labels[i],labelY:base-30};
  });
  const headings=optionText.map((item,i)=>{
    const costY=start-17+TYPE_SCALE.bodyStrong.lineSpacing-item.cost.height;
    return {...item,x:x(i),chosen:best.includes(i),costY,nameY:costY-item.name.height-2};
  });
  const note=fit(localize("Height = extra cost over the cheapest option in that scenario · common scale in {0}", [unit]),TYPE_SCALE.small,661);
  const footer=rows.at(-1).base+47;
  return {
    width:evenCeil(Math.max(side+col*options.length+37,note.width+26)),height:evenCeil(footer+note.height+19),
    summary,rows,start,headings,note,footer,col,side,header:fit(localize("Worst case"),TYPE_SCALE.smallStrong),maxima,best,
  };
}

export function ScenarioRegretReliefBody({layout}) {
  const theme=useTheme(), {colors}=theme;
  const {summary,rows,start,headings,note,footer,col,side,header}=layout;
  const ink=seriesColors(headings.length,{palette:colors.palette,theme});
  const background = theme.grounds[0].background;
  const railColor = mixHex(colors.muted, colors.surface, 0.76);
  const railTop = prismFaceFills(railColor, theme).top;
  const selectedOpacity = 0.06;
  const headingInk = headings.map(({ chosen }, i) => readableInk(ink[i], colors.contrast,
    chosen ? mixHex(ink[i], background, 1 - selectedOpacity) : background));
  const zeroInk = ink.map((color) => [background, colors.surface, railTop].reduce(
    (stroke, fill) => readableInk(stroke, colors.contrast, fill, 3.15), color,
  ));
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  return <g>
    <TitleBlock titleBlock={summary} x={VIEW.pad} y={0}/>
    {headings.map(({x,name,cost,chosen,nameY,costY},i)=><g key={i}>
      {chosen&&<rect x={x-col/2+5} y={nameY-2} width={col-10} height={rows.at(-1).base+38-nameY} rx={7} fill={ink[i]} fillOpacity={selectedOpacity}/>}
      <TextLines x={x} y={nameY} textLines={name} anchor="middle" textColor={colors.strong}/>
      <TextLines x={x} y={costY} textLines={cost} anchor="middle" textColor={headingInk[i]}/>
    </g>)}
    <TextLines x={VIEW.pad} y={start-29} textLines={header} textColor={colors.muted}/>
    {rows.map(({base,rail,cells,label,labelY},i)=><g key={i}>
      <TextLines x={VIEW.pad} y={labelY} textLines={label.name} textColor={colors.strong}/>
      <TextLines x={VIEW.pad} y={labelY+label.name.height+3} textLines={label.least} textColor={colors.muted}/>
      <StyleSolid faces={rail} color={railColor} treatment={paint}/>
      {cells.map(({index,faces,zero,height,text})=><g key={index}>
        {faces?<StyleSolid faces={faces} color={mixHex(ink[index],colors.surface,0.25)} treatment={paint}/>
          :<circle cx={zero[0]} cy={zero[1]} r={3.7} fill={colors.surface} stroke={zeroInk[index]} strokeWidth={1.3}/>}
        <TextLines x={zero[0]} y={zero[1]-height-text.height-9} textLines={text} anchor="middle" textColor={colors.strong}/>
      </g>)}
      <Connector x1={side} x2={layout.width-VIEW.pad} y1={base+31} y2={base+31} lineWidth={1} lineOpacity={0.56}/>
    </g>)}
    <TextLines x={VIEW.pad} y={footer} textLines={note} textColor={colors.muted}/>
  </g>;
}
