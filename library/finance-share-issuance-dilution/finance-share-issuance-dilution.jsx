import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, countShareText, evenCeil, floorCirclePoint, isometricProjection,
  readableInk, ringSectorFaces, ringSectorPaintOrder, seriesColors, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=18, radius=136, depth=26, centers=[169,520];

export function layoutShareIssuanceDilution({holders,newHolder,issuedShares},measureText,options, localize = englishLabels) {
  const owners=[...holders,{name:newHolder,shares:issuedShares}];
  const before=sumAmounts(holders.map(({shares})=>shares));
  const after=sumAmounts(owners.map(({shares})=>shares));
  const fmt=amountFormatter([before,after,issuedShares], undefined, localize.language);
  const fit=(text,style=TYPE_SCALE.small,maxWidth=195)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+28});
  const summary=wrapTitleBlock({
    eyebrow:localize("Share issuance"),title:localize("{0} to {1} shares", [fmt(before), fmt(after)]),
    description:localize("{0} · each original holder keeps the same count", [fmt(issuedShares)+(issuedShares === 1 ? localize(" new share") : localize(" new shares"))]),
  },{measureText,style:styleText(options),maxWidth:650,wordCap:679});
  const top=summary.height+72;
  const mainY=top+128;
  const disks=[before,after].map((total,i)=>{
    const r=radius*Math.sqrt(total/after);
    const present=i?owners:holders;
    const zero=25;
    const parts=present.map(({shares},j)=>{
      const prefix=sumAmounts(present.slice(0,j+1).map(({shares})=>shares));
      return {index:j,startAngle:zero+360*(prefix-shares)/total,endAngle:zero+360*prefix/total};
    });
    const x=centers[i];
    const project=isometricProjection({x,y:mainY,unitX:Math.SQRT1_2,unitY:0.53*Math.SQRT1_2,unitZ:1});
    const [centerX, centerY] = project([0, 0, depth]);
    const segments=ringSectorPaintOrder(parts).map(({index,startAngle,endAngle})=>{
      const [u,v]=floorCirclePoint([0,0],r*0.72,(startAngle+endAngle)/2);
      const sector = ringSectorFaces(project, [0, 0, 0], 0, r, startAngle, endAngle, depth);
      const sides = sector?.sides.filter(({ points }) => !points.some(([x, y]) => x === centerX && y === centerY));
      return {index,faces:sector && { top: sector.top, sides },
        key:fit(String.fromCharCode(65+index),TYPE_SCALE.bodyStrong),at:project([u,v,depth]),
        room:r*0.55*Math.min(1,(endAngle-startAngle)*Math.PI/180)>20};
    });
    return {x,r,total,segments,title:fit(i?localize("After issuance"):localize("Before issuance"),TYPE_SCALE.bodyStrong),label:fit(localize("{0} shares", [fmt(total)]),TYPE_SCALE.small)};
  });
  let rowY=mainY+138;
  const rows=owners.map(({name,shares},i)=>{
    const owner=fit(name,TYPE_SCALE.bodyStrong),newly=i===owners.length-1;
    const row={owner,shares,y:rowY,newly,key:fit(String.fromCharCode(65+i),TYPE_SCALE.smallStrong),
      units:fit(fmt(shares)),before:fit(newly?localize.decimal("0%"):countShareText(shares,before, localize.language),TYPE_SCALE.bodyStrong),after:fit(countShareText(shares,after, localize.language),TYPE_SCALE.bodyStrong)};
    rowY+=Math.max(owner.height,row.units.height,row.before.height,row.after.height)+13;
    return row;
  });
  const note=fit(localize("Top-face area follows share count · sector angle shows ownership percentage · thickness is schematic"),TYPE_SCALE.small,648);
  return {width:evenCeil(Math.max(692,Math.max(summary.width,note.width)+2*pad)),height:evenCeil(rowY+note.height+37),summary,mainY,top,disks,rows,rowY,note,
    headers:[localize("HOLDER"),localize("SHARES"),localize("BEFORE"),localize("AFTER")].map((label)=>fit(label,TYPE_SCALE.smallStrong))};
}

export function ShareIssuanceDilutionBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const {summary,mainY,top,disks,rows,rowY,note,headers}=layout;
  const inks=seriesColors(rows.length,{theme,palette:colors.palette});
  const labelInks = inks.map((ink) => readableInk(ink, colors.contrast, theme.grounds[0].background));
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const columns=[pad+24,350,497,650];
  return <g>
    <TitleBlock x={pad} y={0} titleBlock={summary}/>
    <Connector x1={346} x2={346} y1={top-11} y2={mainY+85} lineWidth={1} lineOpacity={0.57}/>
    {disks.map(({x,segments,title,label},i)=><g key={i}>
      <TextLines x={x} y={top-19} textLines={title} anchor="middle" textColor={colors.strong}/>
      <TextLines x={x} y={top+3} textLines={label} anchor="middle" textColor={colors.muted}/>
      {segments.map(({faces,index})=>faces&&<StyleSolid key={index} faces={faces} color={inks[index]} treatment={paint}/>)}
      {segments.map(({faces,index,key,at,room})=>faces&&room&&<g key={index}>
        <circle cx={at[0]} cy={at[1]} r={10.8} fill={colors.surface} fillOpacity={0.92}/>
        <TextLines x={at[0]} y={at[1]-key.height/2} textLines={key} anchor="middle" textColor={colors.strong}/>
      </g>)}
    </g>)}
    {headers.map((textLines,i)=><TextLines key={i} x={columns[i]} y={rows[0].y-27} textLines={textLines} anchor={i?"end":"start"} textColor={colors.muted}/>)}
    {rows.map(({owner,key,y,units,before,after,newly},i)=><g key={i}>
      <Connector x1={pad} x2={670} y1={y-5} y2={y-5} lineWidth={1} lineOpacity={0.56}/>
      <TextLines x={pad} y={y+1} textLines={key} textColor={labelInks[i]}/>
      <TextLines x={columns[0]} y={y} textLines={owner} textColor={colors.strong}/>
      <TextLines x={columns[1]} y={y+1} textLines={units} anchor="end" textColor={colors.muted}/>
      <TextLines x={columns[2]} y={y} textLines={before} anchor="end" textColor={colors.strong}/>
      <TextLines x={columns[3]} y={y} textLines={after} anchor="end" textColor={newly ? labelInks[i] : colors.strong}/>
    </g>)}
    <TextLines x={pad} y={rowY+18} textLines={note} textColor={colors.muted}/>
  </g>;
}
