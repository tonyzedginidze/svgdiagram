import React from "react";
import {
  englishLabels,
  TextFitError, TextLines, TYPE_SCALE, amountFormatter, decimalIntegerGrid, measureLines, rationalNumber, readableInk, sectorPath, seriesColors, styleText, useTheme,
} from "svgdiagram-ai/kit";


export function measure(parameters, measureText, options, localize = englishLabels) {
  const { unit, choices: alternatives, outcomes: rows } = parameters;
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const money=amountFormatter(rows.map(row=>row.value),unit==="$"?{prefix:unit}:{suffix:unit}, localize.language);
  const probabilities=decimalIntegerGrid([100,...rows.map(({probability})=>probability)]).values;
  const payoffs=decimalIntegerGrid(rows.map(({value})=>value));
  const whole=probabilities[0];
  const weighted=rows.map((row,i)=>({...row,weight:probabilities[i+1],payoff:payoffs.values[i]}));
  let y=51;
  const choices=alternatives.map(({label})=>{
    let offset=0n;
    const outcomes=weighted.filter(o=>o.choice===label).map((o,i)=>{
      const start=rationalNumber(offset*360n,whole);
      offset+=o.weight;
      return {...o,start,end:rationalNumber(offset*360n,whole),y:y+i*26,
        text:line(o.label),pct:line(localize.decimal(o.probability+"%"),TYPE_SCALE.small),amount:line(money(o.value))};
    });
    const expected=outcomes.reduce((total,o)=>total+o.weight*o.payoff,0n);
    const expectedLabel=money(rationalNumber(expected,whole,payoffs.exponent));
    const cy=(outcomes[0].y+outcomes.at(-1).y)/2;
    y=outcomes.at(-1).y+54;
    return {text:line(label,styleText(options).title),expected,expectedLabel,value:line(localize("EV {0}", [expectedLabel])),outcomes,cy};
  });
  if (choices.some(choice=>choices.some(other=>other.expected!==choice.expected&&other.expectedLabel===choice.expectedLabel))) {
    throw new TextFitError("Expected values are too close to display distinctly at their represented precision");
  }
  const best=choices.reduce((highest,{expected})=>expected>highest?expected:highest,choices[0].expected);
  const headings=[localize("Alternative"),localize("Probability"),localize("Outcome"),localize("Net payoff")].map(s=>line(s,TYPE_SCALE.small));
  const chance=Math.max(162,headings[0].width+52,...choices.map(c=>Math.max(c.text.width,c.value.width)+52));
  const label=chance+Math.max(82,headings[1].width+30,...choices.flatMap(c=>c.outcomes.map(o=>o.pct.width+50)));
  const pay=label+Math.max(headings[2].width,...choices.flatMap(c=>c.outcomes.map(o=>o.text.width)))+18;
  const width=pay+Math.max(headings[3].width,...choices.flatMap(c=>c.outcomes.map(o=>o.amount.width)))+3;
  return {choices,best,chance,label,width,height:y-26,headings};
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {choices,best,chance,label,width}=layout;
  const background = theme.grounds[0].background;
  const activeText = readableInk(colors.accent, colors.contrast, background);
  const activeLine = readableInk(colors.accent, colors.contrast, background, 3.15);
  const tones=seriesColors(Math.max(...choices.map(({outcomes})=>outcomes.length)),{palette:colors.palette,theme})
    .map((color) => readableInk(color, colors.contrast, background, 3.15));
  const mid=(choices[0].cy+choices.at(-1).cy)/2;
  return <g>
    {layout.headings.map((h,i)=><TextLines key={i} x={[32,chance+13,label,width][i]} y={0} anchor={i===3?"end":"start"} textLines={h}/>)}
    <path d={`M1 ${mid-5}h10v10H1Z`} fill={colors.strong}/>
    {choices.map((c,i)=>{const active=c.expected===best;
      return <g key={i}>
        <path d={`M11 ${mid}C22 ${mid} 19 ${c.cy} 32 ${c.cy}H${chance-15}`} stroke={active ? activeLine : colors.muted} fill="none" strokeWidth={active?2.7:1.3}/>
        <TextLines x={34} y={c.cy-c.text.height-7} textLines={c.text}/><TextLines x={34} y={c.cy+6} textLines={c.value} textColor={active ? activeText : colors.muted}/>
        {c.outcomes.map((o,j)=>{const tone=tones[j];return <g key={j}>
          <path d={sectorPath({cx:chance,cy:c.cy,inner:5,outer:13,start:o.start,end:o.end})} fill={tone}/>
          <path d={`M${chance+14} ${c.cy}L${chance+29} ${o.y}H${label-5}`} stroke={colors.edge} fill="none"/>
          <rect x={chance+30} y={o.y-9} width={o.pct.width+9} height={18} rx={4} fill={colors.surface}/>
          <TextLines x={chance+34} y={o.y-o.pct.height/2} textLines={o.pct}/>
          <circle cx={label-6} cy={o.y} r={2.5} fill={tone}/>
          <TextLines x={label} y={o.y-o.text.height/2} textLines={o.text}/><TextLines x={width} y={o.y-o.amount.height/2} anchor="end" textLines={o.amount}/></g>;})}
        {i<choices.length-1&&<path d={`M30 ${c.outcomes.at(-1).y+26}H${width}`} stroke={colors.rule}/>}
      </g>;})}
  </g>;
}
