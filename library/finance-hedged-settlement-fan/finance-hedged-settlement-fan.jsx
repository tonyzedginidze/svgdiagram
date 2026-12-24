import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contrastRatio, evenCeil, mixHex, readableInk, scopedId, seriesColors,
  styleText, sumAmountProducts, useTheme, valuePosition, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const pad=20;
const positions=(points)=>points.map(([x,y])=>x+" "+y).join("L");

export function layoutHedgedSettlementFan({foreignUnit,settlementUnit,foreignAmount,hedgedAmount,forwardRate,scenarios},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=168)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+23});
  const fixed=sumAmountProducts([[hedgedAmount,forwardRate]]),variable=foreignAmount-hedgedAmount;
  const at=(spotRate)=>({
    spot:sumAmountProducts([[foreignAmount,spotRate]]),
    hedge:sumAmountProducts([[hedgedAmount,forwardRate],[variable,spotRate]]),
    diff:sumAmountProducts([[hedgedAmount,forwardRate],[-hedgedAmount,spotRate]]),
  });
  const models=scenarios.map((scenario)=>({...scenario,...at(scenario.spotRate)}));
  const fmt=amountFormatter([fixed,foreignAmount,forwardRate,...models.flatMap(({spot,hedge})=>[spot,hedge])], undefined, localize.language);
  const title=wrapTitleBlock({
    eyebrow:localize("Partial currency hedge"),title:localize("Both approaches meet at {0} {1} per {2}", [fmt(forwardRate), settlementUnit, foreignUnit]),
    description:localize("{0} of {1} {2} at the fixed rate · fees excluded", [fmt(hedgedAmount), fmt(foreignAmount), foreignUnit]),
  },{measureText,style:styleText(options),maxWidth:660,wordCap:685});
  const rateScale=valueScale(scenarios.map(({spotRate})=>spotRate),{ticks:6});
  const costScale=valueScale(models.flatMap(({spot,hedge})=>[spot,hedge]),{ticks:6});
  const ticksX=rateScale.ticks.map((value)=>({value,label:fit(fmt(value))})),ticksY=costScale.ticks.map((value)=>({value,label:fit(fmt(value))}));
  const left=pad+28+Math.max(...ticksY.map(({label})=>label.width));
  const legend={basis:fit(localize("Settlement cost ({0})", [settlementUnit]),TYPE_SCALE.smallStrong,281),open:fit(localize("Spot-only"),TYPE_SCALE.smallStrong),
      hedge:fit(localize("Partial hedge"),TYPE_SCALE.smallStrong),funding:fit(localize("PARTIAL HEDGE  ·  FUNDING SPLIT"),TYPE_SCALE.smallStrong,520),
      fixed:fit(localize("At fixed rate"),TYPE_SCALE.smallStrong),variable:fit(localize("At spot"),TYPE_SCALE.smallStrong)};
  const hedgeOffset=Math.max(78,legend.hedge.width);
  const openOffset=Math.max(155,hedgeOffset+legend.open.width+16);
  const fixedX=pad+Math.max(308,legend.funding.width+38);
  const variableX=fixedX+Math.max(119,legend.fixed.width+38);
  const width=evenCeil(Math.max(549,legend.basis.width+openOffset+24,rateScale.minimumLength(ticksX.map(({label})=>label.width),15)));
  const chartHeight=evenCeil(Math.max(216,costScale.minimumLength(ticksY.map(({label})=>label.height),12)));
  const top=title.height+78,bottom=top+chartHeight;
  const x=(value)=>left+width*rateScale.position(value),y=(value)=>bottom-chartHeight*costScale.position(value);
  const right=x(rateScale.max);
  const split=x(forwardRate);
  const [first,last]=[models[0],models.at(-1)];
  const meet=y(at(forwardRate).spot);
  const x1=x(first.spotRate),x2=x(last.spotRate);
  const openLine=[[x1,y(first.spot)],[x2,y(last.spot)]],fixedLine=[[x1,y(first.hedge)],[x2,y(last.hedge)]];
  const fan=[`M${positions([openLine[0],fixedLine[0],[split,meet]])}Z`,`M${positions([[split,meet],openLine[1],fixedLine[1]])}Z`];
  const lower=bottom+86;
  const labels=models.map(({name,spotRate,hedge,diff})=>({
    name:fit(name,TYPE_SCALE.bodyStrong),rate:fit(fmt(spotRate)+" "+settlementUnit+" / "+foreignUnit),
    payment:fit(fmt(hedge)+" "+settlementUnit,TYPE_SCALE.smallStrong),gap:fit(localize("{0} vs spot-only", [(diff>0?"+":"")+fmt(diff)])),
  }));
  const step=evenCeil(Math.max(156,...labels.flatMap((stack)=>Object.values(stack).map(({width})=>width+25))));
  const fundingScale=Math.max(...models.map(({hedge})=>hedge));
  const payoff=models.map(({spotRate,spot,hedge},i)=>{
    const from=pad+i*step;
    return {spotRate,x:x(spotRate),spotY:y(spot),hedgeY:y(hedge),from,...labels[i],
      fixedWidth:(step-15)*valuePosition(fixed,0,fundingScale),allWidth:(step-15)*valuePosition(hedge,0,fundingScale),
    };
  });
  const tallest=(field)=>Math.max(...labels.map((label)=>label[field].height));
  const rateY=lower+20+tallest("name");
  const barY=Math.max(lower+56,rateY+tallest("rate")+8);
  const paymentY=barY+17;
  const gapY=paymentY+tallest("payment")+6;
  const axis=fit(localize("Spot rate ({0} per {1})", [settlementUnit, foreignUnit]),TYPE_SCALE.smallStrong,307);
  const foot=Math.max(lower+137,gapY+tallest("gap")+18);
  const note=fit(localize("Funding strips show total settlement with the partial hedge · the fixed portion is {0} {1} in every scenario", [fmt(fixed), settlementUnit]),TYPE_SCALE.small,720);
  return {
    title,left,right,top,bottom,openLine,fixedLine,fan,split,meet,payoff,lower,step,axis,note,foot,forwardRate,
    rateY,barY,paymentY,gapY,
    width:evenCeil(Math.max(right+Math.max(36,ticksX.at(-1).label.width/2+13),pad+step*payoff.length+10,
      Math.max(note.width,title.width)+pad*2,variableX+legend.variable.width+pad)),height:evenCeil(foot+note.height+19),
    ticksX:ticksX.map((tick)=>({...tick,at:x(tick.value)})),ticksY:ticksY.map((tick)=>({...tick,at:y(tick.value)})),
    legend,openOffset,hedgeOffset,fixedX,variableX,
  };
}

export function HedgedSettlementFanBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const [open,fixed,variable]=seriesColors(3,{theme,palette:colors.palette});
  const {title,left,right,top,bottom,openLine,fixedLine,fan,split,meet,payoff,lower,step,axis,note,foot,ticksX,ticksY,legend,
    forwardRate,rateY,barY,paymentY,gapY,openOffset,hedgeOffset,fixedX,variableX}=layout;
  const background = theme.grounds[0].background;
  const hatchOpacity = 0.53;
  const hatches = [open, fixed].map((hue) => {
    const tint = mixHex(hue, colors.surface, 0.88);
    return { hue, tint, stripe: mixHex(tint, hue, hatchOpacity), id: scopedId("settlement-spread", [hue, colors.surface]) };
  });
  const weakestBackdrop = hatches.flatMap(({ tint, stripe }) => [tint, stripe])
    .reduce((weakest, fill) => contrastRatio(colors.contrast, fill) < contrastRatio(colors.contrast, weakest) ? fill : weakest, colors.surface);
  const openStroke = readableInk(open, colors.contrast, weakestBackdrop, 3.2);
  const fixedStroke = readableInk(fixed, colors.contrast, weakestBackdrop, 3.2);
  const openLabel = readableInk(open, colors.contrast, background);
  const fixedLabel = readableInk(fixed, colors.contrast, background);
  const fixedStrip = readableInk(mixHex(fixed, colors.surface, 0.28), colors.contrast, background, 3.2);
  const spotStrip = readableInk(mixHex(variable, colors.surface, 0.46), colors.contrast, background, 3.2);
  return <g>
    <defs>{hatches.map(({ hue, tint, id }) => <pattern key={id} id={id} width={7} height={7} patternUnits="userSpaceOnUse">
      <rect width={7} height={7} fill={tint}/>
      <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" stroke={hue} strokeOpacity={hatchOpacity} strokeWidth={0.8}/>
    </pattern>)}</defs>
    <TitleBlock x={pad} y={0} titleBlock={title}/>
    <TextLines x={left} y={top-38} textLines={legend.basis} textColor={colors.strong}/>
    <TextLines x={right-openOffset} y={top-38} textLines={legend.open} textColor={openLabel}/>
    <TextLines x={right-hedgeOffset} y={top-38} textLines={legend.hedge} textColor={fixedLabel}/>
    {ticksY.map(({at,label},i)=><g key={i}>
      <Connector x1={left-5} x2={right} y1={at} y2={at} lineWidth={0.75} lineOpacity={0.47}/>
      <TextLines x={left-12} y={at-label.height/2} textLines={label} anchor="end" textColor={colors.muted}/>
    </g>)}
    {ticksX.map(({at,label},i)=><g key={i}>
      <Connector x1={at} x2={at} y1={top} y2={bottom} lineWidth={0.75} lineOpacity={0.48}/>
      <TextLines x={at} y={bottom+11} textLines={label} anchor="middle" textColor={colors.muted}/>
    </g>)}
    {fan.map((path,i)=><path key={i} d={path} fill={`url(#${hatches[i].id})`}/>)}
    <Connector x1={split} x2={split} y1={top} y2={bottom} color={colors.muted} lineWidth={1} dash="dotted"/>
    <path d={`M${positions(openLine)}`} fill="none" stroke={openStroke} strokeWidth={2.1} strokeDasharray="6 3"/>
    <path d={`M${positions(fixedLine)}`} fill="none" stroke={fixedStroke} strokeWidth={2.15}/>
    <circle cx={split} cy={meet} r={4.3} fill={colors.surface} stroke={colors.strong} strokeWidth={1.4}/>
    {payoff.filter(({spotRate})=>spotRate!==forwardRate).map(({x,spotY,hedgeY,spotRate})=><g key={spotRate}>
      <circle cx={x} cy={spotY} r={3.2} fill={colors.surface} stroke={openStroke} strokeWidth={1.35}/>
      <circle cx={x} cy={hedgeY} r={3.1} fill={fixedStroke} stroke={colors.surface} strokeWidth={0.9}/>
    </g>)}
    <TextLines x={(left+right)/2} y={bottom+36} textLines={axis} anchor="middle" textColor={colors.strong}/>
    <TextLines x={pad} y={lower-15} textLines={legend.funding} textColor={colors.muted}/>
    <Connector x1={fixedX-22} x2={fixedX-6} y1={lower-9} y2={lower-9} color={fixedStrip} lineWidth={3} cap="butt"/>
    <TextLines x={fixedX} y={lower-15} textLines={legend.fixed} textColor={colors.muted}/>
    <Connector x1={variableX-22} x2={variableX-6} y1={lower-9} y2={lower-9} color={spotStrip} lineWidth={3} cap="butt"/>
    <TextLines x={variableX} y={lower-15} textLines={legend.variable} textColor={colors.muted}/>
    {payoff.map(({from,name,rate,payment,gap,fixedWidth,allWidth},i)=><g key={i}>
      <Connector x1={from} x2={from+step-12} y1={lower+10} y2={lower+10} lineWidth={1} lineOpacity={0.59}/>
      <TextLines x={from} y={lower+16} textLines={name} textColor={colors.strong}/>
      <TextLines x={from} y={rateY} textLines={rate} textColor={colors.muted}/>
      <rect x={from} y={barY} width={fixedWidth} height={10} fill={fixedStrip}/>
      <rect x={from+fixedWidth} y={barY} width={allWidth-fixedWidth} height={10} fill={spotStrip}/>
      <Connector x1={from + fixedWidth} x2={from + fixedWidth} y1={barY} y2={barY + 10}
        color={background} lineWidth={Math.min(1.6, fixedWidth, allWidth - fixedWidth)} cap="butt" />
      <TextLines x={from} y={paymentY} textLines={payment} textColor={colors.strong}/>
      <TextLines x={from} y={gapY} textLines={gap} textColor={colors.muted}/>
    </g>)}
    <TextLines x={pad} y={foot} textLines={note} textColor={colors.muted}/>
  </g>;
}
