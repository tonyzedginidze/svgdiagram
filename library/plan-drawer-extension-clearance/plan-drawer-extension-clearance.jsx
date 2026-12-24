import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, accentShade, amountFormatter, boxFaces, evenCeil, isometricProjection,
  mixHex, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const SCENE=Object.freeze({
  plot:325, row:224, inset:23, width:308, height:160, pad:16,
  slope:0.38, lift:1.12, planeHeight:1.45, deckShare:0.055, railShare:0.035,
});

export function layoutDrawerExtensionClearance({unit,cabinetDepth,drawerDepth,drawerWidth,drawerHeight,drawerTravel,aisleClearance},measureText,options, localize = englishLabels) {
  const stop=cabinetDepth+aisleClearance;
  const full=cabinetDepth+drawerTravel;
  const over=Math.max(0,drawerTravel-aisleClearance), remaining=Math.max(0,aisleClearance-drawerTravel);
  const format=amountFormatter([drawerTravel,aisleClearance], undefined, localize.language);
  const amount=(value)=>format(value)+" "+unit;
  const fit=(text,style=TYPE_SCALE.small,maxWidth=190)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+31});
  const summary=wrapTitleBlock({
    eyebrow:localize("At the requested extension"),
    title:over?localize("{0} beyond the plane", [amount(over)]):remaining?localize("{0} short of the plane", [amount(remaining)]):localize("Touches the clearance plane"),
    description:localize("{0} requested travel · {1} available", [amount(drawerTravel), amount(aisleClearance)]),
  },{measureText,style:styleText(options),maxWidth:479,wordCap:515});
  const run=Math.max(full,stop);
  const deckDepth=drawerWidth*SCENE.deckShare, rail=drawerWidth*SCENE.railShare;
  const planeHeight=drawerHeight*SCENE.planeHeight;
  const projectedHeight=(planeHeight+deckDepth*2)*SCENE.lift+(run+drawerWidth+2*rail)*SCENE.slope;
  const u=Math.min(SCENE.width/(run+drawerWidth),SCENE.height/projectedHeight);
  const z=u*SCENE.lift, v=u*SCENE.slope;
  const top=summary.height+75;
  const scene=[0,drawerTravel].map((travel,i)=>{
    const rowTop=top+i*SCENE.row;
    const base=rowTop+planeHeight*z+rail*v;
    const project=isometricProjection({x:SCENE.pad+(drawerWidth+2*rail)*u,y:base,unitX:u,unitY:v,unitZ:z});
    const floor=boxFaces(project,[0,-rail,-deckDepth],[cabinetDepth,drawerWidth+2*rail,deckDepth]);
    const backRail=boxFaces(project,[0,-rail,0],[cabinetDepth,rail,drawerHeight*0.36]);
    const frontRail=boxFaces(project,[0,drawerWidth,0],[cabinetDepth,rail,drawerHeight*0.36]);
    const start=cabinetDepth-drawerDepth+travel, end=cabinetDepth+travel;
    const until=Math.min(end,stop);
    const visible=until>start?boxFaces(project,[start,0,0],[until-start,drawerWidth,drawerHeight]):null;
    const blocked=end>stop?boxFaces(project,[Math.max(start,stop),0,0],[end-Math.max(start,stop),drawerWidth,drawerHeight]):null;
    const plane=[[stop,-rail,-deckDepth],[stop,drawerWidth+rail,-deckDepth],
      [stop,drawerWidth+rail,planeHeight],[stop,-rail,planeHeight]].map(project);
    const arrow=[project([cabinetDepth,drawerWidth+rail,-deckDepth*2]),project([end,drawerWidth+rail,-deckDepth*2])];
    const railLabel=fit(i?localize("{0} travel", [amount(travel)]):localize("Closed front"));
    const railLabelX=Math.max(SCENE.pad+railLabel.width/2,(arrow[0][0]+arrow[1][0])/2);
    return {i,floor,backRail,frontRail,visible,blocked,plane,arrow,railLabel,railLabelX,
      name:fit(i?localize("Requested extension"):localize("Fully stowed"),TYPE_SCALE.bodyStrong), nameY:rowTop-26,
      desc:fit(i?over?localize("{0} overrun", [amount(over)]):remaining?localize("{0} remaining", [amount(remaining)]):localize("At the boundary"):localize("Front aligned with cabinet"),TYPE_SCALE.smallStrong),
    };
  });
  const right=Math.max(...scene.flatMap(({plane,arrow})=>[...plane,...arrow].map(([x])=>x)))+SCENE.inset;
  const labelX=Math.max(right+50,SCENE.pad+SCENE.plot+17);
  const bottom=Math.max(...scene.flatMap(({plane,arrow})=>[...plane,...arrow].map(([,y])=>y)))+57;
  const key=[localize("Drawer"),localize("Clearance plane"),localize("Overrun")].map((text)=>fit(text));
  const fixed=fit(localize("Same length scale in both views · the plane stays fixed relative to the cabinet"),TYPE_SCALE.small,670);
  const notes=[fit(localize("Cabinet depth · {0}", [amount(cabinetDepth)])),fit(localize("Drawer depth · {0}", [amount(drawerDepth)])),
    fit(localize("Drawer width · {0}", [amount(drawerWidth)])),fit(localize("Drawer height · {0}", [amount(drawerHeight)]))];
  return {
    width:evenCeil(Math.max(
      labelX+Math.max(...notes.map(({width})=>width),...scene.map(({desc})=>desc.width))+24,
      Math.max(fixed.width,summary.width)+2*SCENE.pad,
    )),
    height:evenCeil(bottom+69+fixed.height),
    scene,summary,bottom,labelX,key,fixed,notes,over,remaining,
  };
}

const pts=(points)=>points.map((point)=>point.join(",")).join(" ");

export function DrawerExtensionClearanceBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const {scene,summary,bottom,labelX,key,fixed,notes}=layout;
  const [tray,over]=seriesColors(2,{palette:colors.palette,theme});
  const boundary=accentShade(over,theme);
  const neutral=mixHex(colors.muted,colors.surface,0.68);
  const finish=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  let keyX=SCENE.pad;
  return <g>
    <TitleBlock titleBlock={summary} x={SCENE.pad} y={0}/>
    {scene.map(({i,floor,backRail,frontRail,visible,blocked,plane,arrow,name,nameY,desc,railLabel,railLabelX})=>{
      const [start,end]=arrow;
      const [firstNote,secondNote]=notes.slice(i*2,i*2+2);
      const firstNoteY=nameY+Math.max(37,12+desc.height+6);
      return <g key={i}>
        <TextLines x={SCENE.pad} y={nameY} textLines={name} textColor={colors.strong}/>
        <StyleSolid faces={floor} color={neutral} treatment={finish}/>
        <StyleSolid faces={backRail} color={neutral} treatment={finish}/>
        {visible&&<StyleSolid faces={visible} color={mixHex(tray,colors.surface,0.27)} treatment={finish}/>}
        {blocked&&<StyleSolid faces={blocked} color={mixHex(over,colors.surface,0.28)} treatment={finish}/>}
        <StyleSolid faces={frontRail} color={neutral} treatment={finish}/>
        <polygon points={pts(plane)} fill={over} fillOpacity={0.10} stroke={boundary} strokeWidth={1.12} strokeDasharray="4 3"/>
        {i>0&&<Connector x1={start[0]} x2={end[0]} y1={start[1]} y2={end[1]} color={tray} lineWidth={1.65}
          head={Math.hypot(end[0]-start[0],end[1]-start[1])>16?{length:5,halfWidth:3}:false}/>}
        <TextLines x={railLabelX} y={(start[1]+end[1])/2+12} textLines={railLabel}
          anchor="middle" textColor={colors.muted}/>
        <TextLines x={labelX} y={nameY+12} textLines={desc} textColor={blocked?boundary:colors.strong}/>
        <TextLines x={labelX} y={firstNoteY} textLines={firstNote} textColor={colors.muted}/>
        <TextLines x={labelX} y={firstNoteY+Math.max(22,firstNote.height+5)} textLines={secondNote} textColor={colors.muted}/>
      </g>;
    })}
    <Connector x1={SCENE.pad} x2={layout.width-SCENE.pad} y1={bottom-7} y2={bottom-7} lineWidth={1}/>
    {key.map((entry,i)=>{
      const x=keyX;
      keyX+=entry.width+35;
      return <g key={i}>
        <rect x={x} y={bottom+7} width={10} height={10} rx={1.6} fill={i===1?colors.surface:i===2?over:tray}
          stroke={i===1?boundary:i===2?over:tray} strokeWidth={0.9} strokeDasharray={i===1?"2 1":undefined}/>
        <TextLines x={x+15} y={bottom+5} textLines={entry} textColor={colors.muted}/>
      </g>;
    })}
    <TextLines x={SCENE.pad} y={bottom+31} textLines={fixed} textColor={colors.muted}/>
  </g>;
}
