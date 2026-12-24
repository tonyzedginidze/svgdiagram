import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, STATUS_TONES, TYPE_SCALE, boxFaces, evenCeil, mixHex, prismFaceFills, readableInk, scopedId, seriesColors,
  styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=19,minimumPanel=113,panelGap=18,span=51;
const points=(coords)=>coords.map(([x,y])=>x+","+y).join(" ");

export function layoutReleaseReadinessDecks({workstreams,stages,requirements},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=125)=>wrapLines(text,{measureText,style,maxWidth,wordCap:Math.max(236,maxWidth)});
  const checked=(stage,workstreamId)=>requirements.find((item)=>item.stage===stage&&item.workstreamId===workstreamId).status;
  const byStage=stages.map(({id,name})=>({name,statuses:workstreams.map((workstream)=>checked(id,workstream.id))}));
  const stop=byStage.findIndex(({statuses})=>statuses.some((status)=>status!=="confirmed"));
  const cleared=stop<0?stages.length:stop;
  const title=wrapTitleBlock({
    eyebrow:localize("Release gates"),title:cleared===stages.length?localize("All {0} gates cleared in order", [cleared]):localize("First uncleared gate  ·  {0}", [byStage[cleared].name]),
    description:localize("{0} of {1} gates cleared in sequence", [cleared, stages.length]),
  },{measureText,style:styleText(options),maxWidth:632,wordCap:656});
  const names=workstreams.map(({name})=>fit(name,TYPE_SCALE.smallStrong,138));
  const gateLabels=byStage.map(({name,statuses},i)=>{
    const state=i<cleared?localize("Cleared"):i===cleared?localize("First uncleared"):statuses.every((status)=>status==="confirmed")?localize("Checks confirmed"):localize("Open checks");
    return {name:fit(name,TYPE_SCALE.bodyStrong,minimumPanel-3),state:fit(state,TYPE_SCALE.smallStrong,minimumPanel-3)};
  });
  const panel=evenCeil(Math.max(minimumPanel,...gateLabels.flatMap(({name,state})=>[name.width+18,state.width+18])));
  const colStep=panel+panelGap;
  const left=evenCeil(pad+36+Math.max(...names.map(({width})=>width)));
  const base=title.height+222;
  const project=([u,v,z])=>[left+u-v*0.25,base+v*0.79-z];
  const frame=boxFaces(project,[-8,-span*3-1,-14],[colStep*(stages.length-1)+panel+16,span*3+8,8]);
  const lanes=names.map((name,i)=>{
    const v=-((names.length-1-i)*span+span/2);
    const [end,y]=project([-10,v,3]);
    return {name,end,y};
  });
  const decks=byStage.map(({statuses},i)=>{
    const u=i*colStep;
    const cards=statuses.map((status,j)=>{
      const from=-((statuses.length-1-j)*span+span);
      const faces=boxFaces(project,[u,from,0],[panel,span-4,status==="confirmed"?11:0]);
      const [x,y]=project([u+panel/2,from+(span-4)*0.5,status==="confirmed"?11:0]);
      const words={confirmed:localize("Confirmed"),pending:localize("Pending"),blocked:localize("Blocked")};
      return {status,faces,x,y,label:fit(words[status],TYPE_SCALE.smallStrong),lane:j};
    });
    const [x]=project([u+panel/2,0,0]);
    return {x,...gateLabels[i],cards,cleared:i<cleared,held:i===cleared};
  });
  const railY=base+38;
  const foot=railY+86+Math.max(...decks.map(({name,state})=>name.height+state.height));
  const note=fit(localize("The release rail advances only across consecutive gates with every check confirmed"),TYPE_SCALE.small,676);
  return {
    title,lanes,decks,frame,cleared,left,base,railY,foot,note,panel,
    width:evenCeil(left+colStep*(stages.length-1)+panel+span*3*0.25+35),height:evenCeil(foot+note.height+17),
  };
}

export function ReleaseReadinessDecksBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const inks=seriesColors(3,{theme,palette:colors.palette});
  const blocked=STATUS_TONES.negative;
  const uncleared=readableInk(STATUS_TONES.warning,colors.strong,colors.surface);
  const hatch=scopedId("gate-blocked",[blocked,colors.surface]);
  const neutral=mixHex(colors.muted,colors.surface,0.69);
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const {title,lanes,decks,frame,left,railY,foot,note,base,cleared,panel}=layout;
  const start=decks[0].x-panel/2,end=decks.at(-1).x+panel/2;
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={6} height={6}>
      <rect width={6} height={6} fill={mixHex(blocked,colors.surface,0.9)}/>
      <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke={blocked} strokeOpacity={0.65} strokeWidth={0.8}/>
    </pattern></defs>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    <StyleSolid faces={frame} color={neutral} treatment={paint}/>
    {lanes.map(({name,end,y},i)=><g key={i}>
      <TextLines x={left-23} y={y-name.height/2} textLines={name} anchor="end" textColor={colors.strong}/>
      <Connector x1={left-14} x2={end} y1={y} y2={y} color={inks[i]} lineWidth={1.2}/>
    </g>)}
    {decks.map(({cards,x,name,state,cleared,held},i)=><g key={i}>
      {cards.map(({status,faces,x,y,label,lane})=>{
        const ink=inks[lane];
        const fill=mixHex(ink,colors.surface,0.3);
        const labelInk=status==="confirmed"?textOn(prismFaceFills(fill,theme).top):colors.strong;
        return <g key={lane}>
          {status==="confirmed"?<StyleSolid faces={faces} color={fill} treatment={paint}/>
            :<polygon points={points(faces.top)} fill={status==="blocked"?`url(#${hatch})`:colors.surface} stroke={ink} strokeWidth={1} strokeDasharray="4 3"/>}
          <TextLines x={x} y={y-label.height/2} textLines={label} textColor={labelInk} anchor="middle"/>
        </g>;
      })}
      <TextLines x={x} y={railY+24} textLines={name} anchor="middle" textColor={colors.strong}/>
      <TextLines x={x} y={railY+29+name.height} textLines={state} anchor="middle" textColor={held?uncleared:cleared?inks[0]:colors.muted}/>
    </g>)}
    <Connector x1={start} x2={end} y1={railY} y2={railY} lineWidth={1.3} dash="dotted"/>
    {cleared>0&&
      <Connector x1={start} x2={decks[cleared-1].x+panel/2} y1={railY} y2={railY} lineWidth={3.4} color={inks[0]} cap="butt"/>}
    {decks.map(({x,cleared,held},i)=><g key={i}>
      {held&&<Connector x1={x} x2={x} y1={base+13} y2={railY-8} lineWidth={1} color={uncleared} dash="dotted"/>}
      {held?<path d={`M${x} ${railY-7}l7 7-7 7-7-7Z`} fill={colors.surface} stroke={uncleared} strokeWidth={1.8}/>
        :<circle cx={x} cy={railY} r={5.3} fill={cleared?inks[0]:colors.surface} stroke={cleared?inks[0]:neutral} strokeWidth={1.35}/>}
    </g>)}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
