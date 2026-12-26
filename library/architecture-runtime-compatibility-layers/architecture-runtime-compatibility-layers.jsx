import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil, isometricProjection, mixHex, readableInk,
  seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const GRID = Object.freeze({ step:53, gap:30, depth:7, tile:6, gutter:40, keyGap:12 });
const CAPTION = Object.freeze({ top:17, gap:4 });
const CLIENTS = "ABC", ADAPTERS = "123";

export function layoutRuntimeCompatibilityLayers({runtimeVersions,clientVersions,adapterVersions,supportedCombinations,selectedClient,selectedAdapter},measureText,options, localize = englishLabels) {
  const fit=(label,style=TYPE_SCALE.small,maxWidth=191)=>wrapLines(label,{measureText,style,maxWidth,wordCap:Math.max(maxWidth+31,Math.ceil(measureText(label,style)))});
  const supported=new Set(supportedCombinations.map(({runtimeVersion,clientVersion,adapterVersion})=>JSON.stringify([runtimeVersion,clientVersion,adapterVersion])));
  const request=(runtime,client,adapter)=>supported.has(JSON.stringify([runtime,client,adapter]));
  const number=runtimeVersions.filter((runtime)=>request(runtime,selectedClient,selectedAdapter)).length;
  const summary=wrapTitleBlock({
    eyebrow:localize("Runtimes supporting the selected pair"),
    title:localize("{0} of {1}", [number, runtimeVersions.length]),
    description:selectedClient+" + "+selectedAdapter,
  },{measureText,style:styleText(options),maxWidth:459,wordCap:498});
  const width=clientVersions.length*GRID.step, depth=adapterVersions.length*GRID.step;
  const unitX=0.87, unitY=0.30;
  const planeX=73+depth*unitX, top=summary.height+61;
  const grids=runtimeVersions.map((runtime)=>{
    const entries=clientVersions.flatMap((client,c)=>adapterVersions.map((adapter,a)=>({c,a,active:request(runtime,client,adapter)})));
    const trueCells=entries.filter(({active})=>active).length;
    const status=request(runtime,selectedClient,selectedAdapter);
    const label=fit(runtime,TYPE_SCALE.bodyStrong);
    const match=fit(localize(trueCells===1 ? "{0} supported pair" : "{0} supported pairs", [trueCells]));
    const verdict=fit(status?localize("Selected pair supported"):localize("Selected pair unsupported"),TYPE_SCALE.smallStrong);
    const matchY=CAPTION.top+label.height+CAPTION.gap;
    const verdictY=matchY+match.height+CAPTION.gap;
    return {entries,status,label,match,verdict,matchY,verdictY};
  });
  // A one-cell grid can be shorter than its wrapped verdict. Keep every layer on the same pitch
  // and leave clearance before the axis key below the last grid interval.
  const wrapped=grids.filter(({label,match,verdict})=>[label,match,verdict].some(({lines})=>lines.length>1));
  const pitch=Math.max((width+depth)*unitY+GRID.gap,
    ...wrapped.map(({verdictY,verdict})=>verdictY+verdict.height+CAPTION.gap-GRID.keyGap));
  const candidate=[clientVersions.indexOf(selectedClient),adapterVersions.indexOf(selectedAdapter)];
  const layers=grids.map(({entries,...caption},index)=>{
    const y=top+pitch*index;
    const project=isometricProjection({x:planeX,y,unitX,unitY,unitZ:1});
    const board=boxFaces(project,[0,0,-GRID.depth],[width,depth,GRID.depth]);
    const cells=entries.map(({c,a,active})=>{
      const u=c*GRID.step,v=a*GRID.step;
      const selected=c===candidate[0]&&a===candidate[1];
      const tray=boxFaces(project,[u+3,v+3,0],[GRID.step-6,GRID.step-6,GRID.tile]);
      const floor=[[u+1,v+1,0],[u+GRID.step-1,v+1,0],[u+GRID.step-1,v+GRID.step-1,0],[u+1,v+GRID.step-1,0]].map(project);
      const center=project([u+GRID.step/2,v+GRID.step/2,active?GRID.tile:0]);
      return {c,a,active,selected,tray,floor,center};
    }).sort((a,b)=>a.c+a.a-b.c-b.a);
    const marker=cells.find(({selected})=>selected).center;
    const xKey=planeX+width*unitX+GRID.gutter;
    const names=clientVersions.map((_,index)=>({pos:project([(index+0.5)*GRID.step,-13,0]),label:fit(CLIENTS[index],TYPE_SCALE.smallStrong)}));
    const bands=adapterVersions.map((_,index)=>({pos:project([-13,(index+0.5)*GRID.step,0]),label:fit(ADAPTERS[index],TYPE_SCALE.smallStrong)}));
    return {board,cells,marker,y,xKey,names,bands,...caption};
  });
  const keyY=top+pitch*runtimeVersions.length+GRID.keyGap;
  let keyX=17;
  let keyBottom=keyY;
  const axes=[
    { heading:fit(localize("Client axis"),TYPE_SCALE.smallStrong), versions:clientVersions, codes:CLIENTS },
    { heading:fit(localize("Adapter axis"),TYPE_SCALE.smallStrong), versions:adapterVersions, codes:ADAPTERS },
  ];
  const firstRowY=keyY+Math.max(...axes.map(({heading})=>heading.height))+7;
  const axisKeys=axes.map(({heading,versions,codes})=>{
    const x=keyX;
    let rowY=firstRowY;
    const rows=versions.map((name,index)=>{
      const text=fit(codes[index]+"  "+name);
      const y=rowY;
      rowY+=Math.max(17,text.height+4);
      return {text,y};
    });
    keyX+=Math.max(167,Math.ceil(Math.max(heading.width,...rows.map(({text})=>text.width)))+16);
    keyBottom=Math.max(keyBottom,rowY);
    return {x,heading,rows};
  });
  const legend=[fit(localize("Compatible")),fit(localize("Unsupported"))];
  const legendX=Math.max(layers[0].xKey,keyX);
  const note=fit(localize("Raised tiles are supported combinations · the vertical guide follows the selected pair"),TYPE_SCALE.small,641);
  const footerY=Math.max(keyY+81,keyBottom+7);
  const layerRight=Math.max(...layers.map(({xKey,label,match,verdict})=>xKey+Math.max(label.width,match.width,verdict.width)+17));
  const legendRight=legendX+30+Math.max(...legend.map(({width})=>width));
  return {
    width:evenCeil(Math.max(layerRight,legendRight,note.width+37,summary.width+28)),
    height:evenCeil(footerY+note.height+20),
    summary,layers,axisKeys,keyY,legend,legendX,note,footerY,number,
  };
}

const points=(value)=>value.map((pair)=>pair.join(",")).join(" ");

export function RuntimeCompatibilityLayersBody({layout}) {
  const theme=useTheme(), {colors}=theme;
  const {summary,layers,axisKeys,keyY,note,legend,legendX,footerY}=layout;
  const [valid,missing]=seriesColors(2,{palette:colors.palette,theme});
  const [validText,missingText]=[valid,missing].map((color)=>readableInk(color,colors.strong,theme.grounds[0].background));
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  return <g>
    <TitleBlock titleBlock={summary} x={14} y={0}/>
    {layers.map(({board,cells,marker,y,xKey,status,names,bands,label,match,verdict,matchY,verdictY},index)=><g key={index}>
      <StyleSolid faces={board} color={mixHex(colors.muted,colors.surface,0.73)} treatment={paint}/>
      {cells.map(({c,a,active,selected,tray,floor})=>{
        const color=selected?(status?valid:missing):valid;
        return <g key={c+":"+a}>
          <polygon points={points(floor)} fill={mixHex(selected?color:colors.muted,colors.surface,selected?0.76:0.91)}
            stroke={mixHex(selected?color:colors.line,colors.surface,selected?0.20:0.25)}
            strokeWidth={selected?1.5:0.85} strokeDasharray={selected&&!active?"3 2":undefined}/>
          {active&&<StyleSolid faces={tray} color={mixHex(color,colors.surface,selected?0.25:0.59)} treatment={paint}/>}
        </g>;
      })}
      {[...names,...bands].map(({pos,label},i)=><TextLines key={i} x={pos[0]} y={pos[1]-label.height/2}
        textLines={label} anchor="middle" textColor={colors.muted}/>)}
      {index+1<layers.length&&<Connector x1={marker[0]} x2={layers[index+1].marker[0]} y1={marker[1]+6} y2={layers[index+1].marker[1]-5}
        color={colors.strong} lineWidth={1} lineOpacity={0.65} dash="dotted"/>}
      <Marker x={marker[0]} y={marker[1]} size="sm" color={status?valid:missing}/>
      <Connector x1={xKey-24} x2={xKey-6} y1={y+28} y2={y+28} lineWidth={1} color={status?valid:missing}/>
      <TextLines x={xKey} y={y+CAPTION.top} textLines={label} textColor={colors.strong}/>
      <TextLines x={xKey} y={y+matchY} textLines={match} textColor={colors.muted}/>
      <TextLines x={xKey} y={y+verdictY} textLines={verdict} textColor={status?validText:missingText}/>
    </g>)}
    {axisKeys.map(({x,heading,rows},group)=><g key={group}>
      <TextLines x={x} y={keyY} textLines={heading} textColor={colors.strong}/>
      {rows.map(({text,y},i)=><TextLines key={i} x={x} y={y} textLines={text} textColor={colors.muted}/>)}
    </g>)}
    {legend.map((text,i)=><g key={i}>
      <circle cx={legendX+3} cy={keyY+13+i*21} r={3.5} fill={i?missing:valid}/>
      <TextLines x={legendX+13} y={keyY+7+i*21} textLines={text} textColor={colors.muted}/>
    </g>)}
    <TextLines x={17} y={footerY} textLines={note} textColor={colors.muted}/>
  </g>;
}
