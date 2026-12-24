import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, pointOnCircle, readableInk, sectorPath,
  seriesColors, styleText, sumAmountProducts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CLOCK = Object.freeze({inner:73, range:42, tariff:15, max:139, pad:18, pairGap:63, row:26, ledgerGap:16});
const hh=(hour)=>String(hour).padStart(2,"0")+":00";

function combine(intervals,tariffPeriods) {
  return tariffPeriods.map(({start,end,unitPrice})=>intervals.flatMap((item)=>{
    const lo=Math.max(start,item.start), hi=Math.min(end,item.end);
    return hi>lo?[{start:lo,end:hi,power:item.power,unitPrice}]:[];
  }));
}

const energyTerms = (items) => items.map(({ start, end, power }) => [end - start, power]);
const costTerms = (items) => items.map(({ start, end, power, unitPrice }) => [end - start, power, unitPrice]);

export function layoutTimeOfUseEnergyClocks({beforeLabel,afterLabel,priceUnit,tariffPeriods,loadIntervals},measureText,options, localize = englishLabels) {
  const powers=loadIntervals.map(({power})=>power);
  const limit=Math.max(...powers);
  const amount=amountFormatter(powers, undefined, localize.language);
  const fit=(text,style=TYPE_SCALE.small,maxWidth=173)=>wrapLines(text,{
    measureText,style,maxWidth,wordCap:Math.max(maxWidth+34,Math.ceil(measureText(text,style))),
  });
  const costAmount=(value)=>{
    const rounded=Number(value.toFixed(2));
    return value>0&&!rounded?localize.decimal("<0.01"):amount(rounded);
  };
  const plans=[beforeLabel,afterLabel].map((name)=>{
    const segments=combine(loadIntervals.filter(({group})=>group===name),tariffPeriods);
    const byRate=segments.map((items)=>({ items, charge: items.length ? sumAmountProducts(costTerms(items)) : 0 }));
    const all = segments.flat();
    const terms = costTerms(all);
    return { name, byRate, energy: sumAmountProducts(energyTerms(all)), charge: sumAmountProducts(terms), terms };
  });
  const diff = sumAmountProducts([...plans[1].terms, ...plans[0].terms.map(([hours, power, price]) => [-hours, power, price])]);
  const difference = Math.abs(diff);
  const changeTitle = diff && !Number(difference.toFixed(2))
    ? localize(diff > 0 ? "Under 0.01 {0} higher" : "Under 0.01 {0} lower", [priceUnit])
    : (diff > 0 ? "+" : diff < 0 ? "-" : "") + costAmount(difference) + " " + priceUnit;
  const summary=wrapTitleBlock({
    eyebrow:localize("After minus before · variable charge"),
    title:changeTitle,
    description:localize("Load rings share a {0} kW maximum", [amount(limit)]),
  },{measureText,style:styleText(options),maxWidth:443,wordCap:478});
  const top=summary.height+37;
  const cy=top+CLOCK.max+52;
  const cx=(index)=>CLOCK.pad+CLOCK.max+24+index*(2*CLOCK.max+CLOCK.pairGap+36);
  const circles=plans.map(({name,byRate,energy,charge},index)=>{
    const x=cx(index), y=cy;
    const make=(start,end,inner,outer)=>sectorPath({cx:x,cy:y,inner,outer,start:start*15,end:end*15});
    const periods=tariffPeriods.map(({start,end},i)=>({
      i, background:make(start,end,CLOCK.inner+CLOCK.range+3,CLOCK.inner+CLOCK.range+CLOCK.tariff),
      arcs:byRate[i].items.map(({start,end,power})=>make(start,end,CLOCK.inner,CLOCK.inner+CLOCK.range*power/limit)),
    }));
    const ticks=Array.from({length:24},(_,hour)=>{
      const major=hour%6===0, angle=hour*15;
      const point=(radius)=>pointOnCircle({cx:x,cy:y,radius,angle});
      const text = major ? fit(hh(hour)) : null;
      const labelReach = hour === 6 || hour === 18 ? 10 + text.width / 2 : 16;
      return {line:[point(CLOCK.max-5),point(CLOCK.max+(major?5:1))],point:point(CLOCK.max+labelReach),text};
    });
    return {
      name:fit(name,TYPE_SCALE.bodyStrong), price:fit(costAmount(charge)+" "+priceUnit,TYPE_SCALE.bodyStrong),
      energy:fit(localize("{0} kWh", [amount(energy)])),x,y,periods,ticks,
    };
  });
  const ledger=cy+CLOCK.max+47;
  const columns=[CLOCK.pad,206,cx(1)-43,cx(1)+96];
  const headings=[localize("Tariff windows"),localize("{0} / kWh", [priceUnit]),localize("{0} cost", [beforeLabel]),localize("{0} cost", [afterLabel])].map((item)=>fit(item,TYPE_SCALE.smallStrong));
  const periods=tariffPeriods.map(({start,end,unitPrice},i)=>({
    time:fit(hh(start)+"–"+hh(end),TYPE_SCALE.smallStrong), rate:fit(amount(unitPrice)),
    cost:plans.map(({byRate})=>fit(costAmount(byRate[i].charge))),i,
  }));
  const columnWidths = headings.map((head, i) => Math.max(head.width,
    ...periods.map(({ time, rate, cost }) => [time.width + 16, rate.width, ...cost.map(({ width }) => width)][i])));
  for (let i = 1; i < columns.length; i++) {
    columns[i] = Math.max(columns[i], columns[i - 1] + columnWidths[i - 1] + CLOCK.ledgerGap);
  }
  const rowStart = ledger + Math.max(...headings.map(({ height }) => height)) + 13;
  const footer = rowStart + periods.length * CLOCK.row + 15;
  const note=fit(localize("Outer bands show tariff windows · inner radial depth shows kW · charges rounded to two decimals"),TYPE_SCALE.small,670);
  const width = Math.max(cx(1) + CLOCK.max + 45, columns.at(-1) + columnWidths.at(-1) + CLOCK.pad);
  return {width:evenCeil(width),height:evenCeil(footer+note.height+17),
    summary,circles,top,ledger,columns,headings,periods,rowStart,footer,note,plans,diff,
  };
}

export function TimeOfUseEnergyClocksBody({layout}) {
  const theme=useTheme(), {colors}=theme;
  const {summary,circles,top,ledger,columns,headings,periods,rowStart,footer,note}=layout;
  const inks=seriesColors(periods.length,{palette:colors.palette,theme});
  const canvas = theme.grounds[0].background;
  const loadInks = inks.map((ink) => readableInk(mixHex(canvas, ink, 0.72), colors.contrast, canvas, 3.2));
  return <g>
    <TitleBlock titleBlock={summary} x={CLOCK.pad} y={0}/>
    {circles.map(({name,price,energy,x,y,periods,ticks},index)=><g key={index}>
      <TextLines x={x} y={top} textLines={name} anchor="middle" textColor={colors.strong}/>
      {[CLOCK.inner,CLOCK.inner+CLOCK.range/2,CLOCK.inner+CLOCK.range].map((r)=><circle key={r}
        cx={x} cy={y} r={r} fill="none" stroke={colors.line} strokeWidth={1} strokeOpacity={0.58} strokeDasharray={r===CLOCK.inner?undefined:"2 3"}/>)}
      {periods.map(({i,background,arcs})=><g key={i}>
        <path d={background} fill={mixHex(inks[i],colors.surface,0.68)} stroke={colors.surface} strokeWidth={0.9}/>
        {arcs.map((d,j)=><path key={j} d={d} fill={loadInks[i]} stroke={colors.surface} strokeWidth={0.7}/>)}
      </g>)}
      {ticks.map(({line:[[x1,y1],[x2,y2]],point,text},i)=><g key={i}>
        <Connector x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} color={text?colors.muted:colors.line}/>
        {text&&<TextLines x={point[0]} y={point[1]-text.height/2} textLines={text} anchor="middle" textColor={colors.muted}/>}
      </g>)}
      <TextLines x={x} y={y-price.height-2} textLines={price} anchor="middle" textColor={colors.strong}/>
      <TextLines x={x} y={y+4} textLines={energy} anchor="middle" textColor={colors.muted}/>
    </g>)}
    {headings.map((text,i)=><TextLines key={i} x={columns[i]} y={ledger} textLines={text} textColor={colors.strong}/>)}
    {periods.map(({i,time,rate,cost})=>{
      const y=rowStart+i*CLOCK.row;
      return <g key={i}>
        <Connector x1={columns[0]} x2={layout.width-CLOCK.pad} y1={y-5} y2={y-5} lineWidth={1} lineOpacity={0.56}/>
        <rect x={columns[0]} y={y+3} width={9} height={9} rx={1.5} fill={loadInks[i]}/>
        <TextLines x={columns[0]+16} y={y} textLines={time} textColor={colors.strong}/>
        <TextLines x={columns[1]} y={y} textLines={rate} textColor={colors.muted}/>
        {cost.map((text,j)=><TextLines key={j} x={columns[j+2]} y={y} textLines={text} textColor={colors.strong}/>)}
      </g>;
    })}
    <TextLines x={CLOCK.pad} y={footer} textLines={note} textColor={colors.muted}/>
  </g>;
}
