import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil, isometricPaintOrder, mixHex, readableInk, seriesColors, styleGeometry,
  styleText, sumAmountProducts, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=18;
const columns={left:23,right:415,width:284};
const tiles={width:16,depth:17,height:13,step:20,row:39};

const trayProjection=(x,y)=>([u,v,z])=>[x+u-v*0.56,y+v*0.45-z];

function blocks(keys,x,y,perRow) {
  const project=trayProjection(x,y);
  const size=[tiles.width,tiles.depth,tiles.height];
  const boxes=keys.map((part,i)=>({part,size,at:[(i%perRow)*tiles.step,-Math.floor(i/perRow)*tiles.row-tiles.depth,0]}));
  return isometricPaintOrder(boxes).map(({part,at,size})=>({part,faces:boxFaces(project,at,size)}));
}

function platform(x,y,width,extent) {
  return boxFaces(trayProjection(x,y),[-9,7-extent,-8],[width,extent,8]);
}

export function layoutComponentPartsRollup({assemblies,parts,componentUses},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=204)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+24});
  const index=new Map(parts.map(({id},i)=>[id,i]));
  const quantities=new Map(assemblies.map(({id,quantity})=>[id,quantity]));
  const totals=parts.map(({id})=>sumAmountProducts(componentUses.filter(({partId})=>partId===id)
    .map(({assemblyId,quantity})=>[quantities.get(assemblyId),quantity])));
  const title=wrapTitleBlock({
    eyebrow:localize("Bill of materials"),title:localize("{0} units across {1} component types", [sumAmounts(totals), parts.length]),
    description:localize("Each block represents one item in a single finished kit"),
  },{measureText,style:styleText(options),maxWidth:632,wordCap:662});
  const top=title.height+63;
  const source=assemblies.map(({id,name,quantity},i)=>{
    const y=top+39+i*109;
    const keys=componentUses.filter(({assemblyId})=>assemblyId===id)
      .sort((a,b)=>index.get(a.partId)-index.get(b.partId))
      .flatMap(({partId,quantity})=>Array(quantity).fill(index.get(partId)));
    const stack=Array.from({length:quantity},(_,copy)=>{
      const x=columns.left+26+copy*136;
      const base=y+63;
      return {tray:platform(x,base,128,keys.length>6?75:33),tiles:blocks(keys,x,base,6)};
    });
    return {y,stack,name:fit(name+"  × "+quantity,TYPE_SCALE.bodyStrong),quantity,perCopy:keys.length};
  });
  const bins=parts.map(({name},i)=>{
    const y=top+38+i*74;
    const count=totals[i];
    const from=columns.right+14;
    return {
      y,name:fit(name,TYPE_SCALE.smallStrong,180),count:fit(String(count),TYPE_SCALE.bodyStrong,69),total:count,
      tray:platform(from,y+56,columns.width-9,35),tiles:blocks(Array(count).fill(i),from,y+56,12),
    };
  });
  const foot=Math.max(source.at(-1).y+100,bins.at(-1).y+87);
  return {
    width:evenCeil(columns.right+columns.width+30),height:evenCeil(foot+40), title,top,source,bins,totals,foot,
    headers:[fit(localize("Build by subassembly"),TYPE_SCALE.bodyStrong),fit(localize("Order by component"),TYPE_SCALE.bodyStrong)],
    arrow:fit(localize("Count by part"),TYPE_SCALE.smallStrong,101),
    note:fit(localize("Each subassembly copy has its own tray · the bins sum the same component units across all copies"),TYPE_SCALE.small,680),
  };
}

export function ComponentPartsRollupBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const inks=seriesColors(layout.bins.length,{theme,palette:colors.palette});
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const countInks=inks.map(ink=>readableInk(ink,colors.contrast,theme.grounds[0].background));
  const neutral=mixHex(colors.muted,colors.surface,0.7);
  const {title,top,source,bins,headers,arrow,foot,note}=layout;
  const bend=columns.right-30;
  const mid=top+122;
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    <TextLines x={columns.left} y={top-2} textLines={headers[0]} textColor={colors.strong}/>
    <TextLines x={columns.right} y={top-2} textLines={headers[1]} textColor={colors.strong}/>
    {source.map(({y,name,stack},i)=><g key={i}>
      <Connector x1={columns.left} x2={columns.left+columns.width} y1={y-7} y2={y-7} lineWidth={1} lineOpacity={0.64}/>
      <TextLines x={columns.left} y={y} textLines={name} textColor={colors.strong}/>
      {stack.map(({tray,tiles},j)=><g key={j}>
        <StyleSolid faces={tray} color={neutral} treatment={paint}/>
        {tiles.map(({faces,part},k)=><StyleSolid key={k} faces={faces} color={inks[part]} treatment={paint}/>)}
      </g>)}
    </g>)}
    <path d={`M${bend-68} ${mid-9}h48v-9l20 18-20 18v-9h-48z`} fill={mixHex(colors.muted,colors.surface,0.74)} stroke={colors.muted} strokeWidth={0.8}/>
    <TextLines x={bend-35} y={mid+27} textLines={arrow} anchor="middle" textColor={colors.muted}/>
    {bins.map(({y,name,count,tray,tiles},i)=><g key={i}>
      <Connector x1={columns.right} x2={columns.right+columns.width} y1={y-7} y2={y-7} lineWidth={1} lineOpacity={0.64}/>
      <TextLines x={columns.right} y={y} textLines={name} textColor={colors.strong}/>
      <TextLines x={columns.right+columns.width-9} y={y} textLines={count} anchor="end" textColor={countInks[i]}/>
      <StyleSolid faces={tray} color={mixHex(inks[i],colors.surface,0.82)} treatment={paint}/>
      {tiles.map(({faces,part},j)=><StyleSolid key={j} faces={faces} color={inks[part]} treatment={paint}/>)}
    </g>)}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
