import React from "react";
import {
  englishLabels,
  useTheme, TextLines, TYPE_SCALE, measureLines, mixHex, textOn,
} from "svgdiagram-ai/kit";


export function measure(P, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const axes = ["priorities","measures","goals","objectives"].map(kind => P.nodes.filter(n => n.kind === kind).map(n => ({ ...n, text: line(n.label) })));
  const step = 25, core = Math.max(154, ...axes.flat().map(n => n.text.width + 26));
  const [north,east,south,west] = axes;
  const x = west.length * step, y = north.length * step;
  const key = [localize("Primary"),localize("Supporting")].map(s => line(s,TYPE_SCALE.small));
  return {axes, step, core, x, y, key, links:P.edges, width:x + core + east.length*step, height:y + core + south.length*step + 34};
}

export function Body({ layout, localize = englishLabels }) {
  const theme = useTheme(), { colors } = theme;
  const {axes,step,core,x,y,width,height,links,key} = layout;
  const [north,east,south,west] = axes;
  const paints = [colors.accent, colors.palette[1 % colors.palette.length],colors.strong,colors.palette[2 % colors.palette.length]];
  const cx=x+core/2, cy=y+core/2, bottom=height-34;
  const cells = (vertical,horizontal,left,top) => vertical.map((row,r) => horizontal.map((col,c) => {
    const atX=left+c*step, atY=top+r*step;
    const link=links.find(e => (e.from===row.id && e.to===col.id)||(e.from===col.id && e.to===row.id));
    return <g key={row.id+":"+col.id}>
      <rect x={atX} y={atY} width={step} height={step} fill={(r+c)%2 ? colors.surface:colors.soft} stroke={colors.rule} strokeWidth={0.65}/>
      {link && <circle cx={atX+step/2} cy={atY+step/2} r={link.kind==="primary"?4.8:3.4} fill={link.kind==="primary"?colors.strong:colors.surface} stroke={colors.strong} strokeWidth={1.5}/>}
    </g>;
  }));
  const horizontalArm=(items,top,paint) => items.map((n,i)=><g key={n.id}>
    <rect x={x} y={top+i*step} width={core} height={step} fill={mixHex(paint,colors.surface,i%2?0.93:0.87)} stroke={colors.surface}/>
    <TextLines textLines={n.text} x={cx} y={top+(i+0.5)*step-n.text.height/2} anchor="middle"/>
  </g>);
  const verticalArm=(items,left,paint) => items.map((n,i)=><g key={n.id}>
    <rect x={left+i*step} y={y} width={step} height={core} fill={mixHex(paint,colors.surface,i%2?0.93:0.87)} stroke={colors.surface}/>
    <g transform={`translate(${left+(i+0.5)*step} ${cy}) rotate(-90)`}><TextLines textLines={n.text} x={0} y={-n.text.height/2} anchor="middle"/></g>
  </g>);
  const wedges=[
    [`M${x} ${y}h${core}L${cx} ${cy}Z`,cx,y+core*.14,localize("Priorities"),0],
    [`M${x+core} ${y}v${core}L${cx} ${cy}Z`,x+core*.85,cy,localize("Measures"),-90],
    [`M${x} ${y+core}h${core}L${cx} ${cy}Z`,cx,y+core*.86,localize("Long-term goals"),0],
    [`M${x} ${y}v${core}L${cx} ${cy}Z`,x+core*.15,cy,localize("Annual objectives"),-90],
  ];
  return <g>
    {cells(north,west,0,0)}{cells(north,east,x+core,0)}{cells(south,west,0,y+core)}{cells(south,east,x+core,y+core)}
    {horizontalArm(north,0,paints[0])}{horizontalArm(south,y+core,paints[2])}
    {verticalArm(west,0,paints[3])}{verticalArm(east,x+core,paints[1])}
    {wedges.map(([d,tx,ty,label,rot],i)=><g key={label}><path d={d} fill={paints[i]} stroke={colors.surface} strokeWidth={1.7}/>
      <text x={tx} y={ty} transform={`rotate(${rot} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill={textOn(paints[i])}>{label}</text></g>)}
    {key.map((k,i)=>{const xx=i?key[0].width+37:9;return <g key={i}><circle cx={xx} cy={bottom+21} r={4} stroke={colors.strong} strokeWidth={1.4} fill={i?colors.surface:colors.strong}/>
      <TextLines x={xx+10} y={bottom+21-k.height/2} textLines={k}/></g>;})}
  </g>;
}
