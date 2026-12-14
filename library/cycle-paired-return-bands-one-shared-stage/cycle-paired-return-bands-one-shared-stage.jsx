import React from "react";
import { TYPE_SCALE, styleText, StyleShape, TitleBlock, TextLines, Connector, wrapTitleBlock, wrapLines, styleGeometry, itemColors, mixHex, useTheme, evenCeil } from "svgdiagram-ai/kit";
const LOOPS = Object.freeze({ textWidth: 148, centerWidth: 130, inset: 16, arrowReserve: 34, margin: 16, textGap: 6 });
export function layoutSharedStageLoops(parameters, measureText, options = {}) {
 const wrap = (record, width) => wrapTitleBlock(record, { maxWidth: width, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: LOOPS.textGap } });
 const shared = wrap({ title: parameters.center, description: parameters.description }, LOOPS.centerWidth);
 const loops = parameters.loops.map(loop => ({ label: wrapLines(loop.label, { style: styleText(options).title, maxWidth: LOOPS.textWidth, wordCap: Infinity, measureText }), stages: parameters.stages.filter(stage => stage.loop === loop.id).map(stage => wrap(stage, LOOPS.textWidth)) }));
 const band = evenCeil(Math.max(...loops.flatMap(loop => loop.stages.map(({ height }) => height))) + LOOPS.inset * 2), hole = evenCeil(Math.max(44, ...loops.map(({ label }) => label.height + LOOPS.inset * 2)));
 const run = evenCeil(Math.max(LOOPS.textWidth, ...loops.flatMap(loop => loop.stages.map(({ width }) => width)), ...loops.map(({ label }) => label.width))) + LOOPS.inset + LOOPS.arrowReserve;
 const centerWidth=evenCeil(shared.width+LOOPS.inset*2+32),height=Math.max(band*2+hole,shared.height+LOOPS.inset*2),actualHole=height-band*2,turn=height/2,wing=turn+run;
 const arc=(radius,reverse)=>Array.from({length:65},(_,i)=>{const a=-Math.PI/2+(reverse?64-i:i)*Math.PI/64;return[turn-radius*Math.cos(a),height/2+radius*Math.sin(a)];});
 const left=[[wing,0],...arc(turn,false),[wing-12,height],[wing+16,height-band/2],[wing-12,height-band],[turn,height-band],...arc(actualHole/2,true),[wing,band]];
 return { shared, loops, turn, wing, run, centerWidth, band, hole:actualHole, left, right:left.map(([x,y])=>[wing*2+centerWidth-x,y]),bodyHeight:height,width:wing*2+centerWidth+LOOPS.margin*2,height:height+LOOPS.margin*2 };

}
export function SharedStageLoopsBody({ layout: l }) {
 const theme = useTheme(), colors = itemColors(2, { colors: "palette", palette: theme.colors.palette }), treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
 const mirror = (x, side) => side ? l.wing * 2 + l.centerWidth - x : x;
 return <g transform={`translate(${LOOPS.margin} ${LOOPS.margin})`}>
  <StyleShape points={[[l.wing, 0], [l.wing + l.centerWidth, 0], [l.wing + l.centerWidth, l.bodyHeight], [l.wing, l.bodyHeight]]} radius={0} color={mixHex(theme.colors.accent, theme.colors.surface, .88)} treatment={treatment}><TitleBlock titleBlock={l.shared} x={l.wing + l.centerWidth / 2} y={(l.bodyHeight - l.shared.height) / 2} anchor="middle" /></StyleShape>
  {l.loops.map((loop, side) => <StyleShape key={side} points={side ? l.right : l.left} radius={0} color={mixHex(colors[side], theme.colors.surface, .60)} treatment={treatment}>
   {loop.stages.map((block, row) => { const x = l.turn + LOOPS.inset, center = x + (l.run - LOOPS.inset - LOOPS.arrowReserve) / 2, top = row ? l.bodyHeight - l.band : 0; return <TitleBlock key={row} titleBlock={block} x={mirror(center, side)} y={top + (l.band - block.height) / 2} anchor="middle" />; })}
   <Connector x1={mirror(l.band / 2, side)} x2={mirror(l.band / 2, side)} y1={l.bodyHeight / 2 - 14} y2={l.bodyHeight / 2 + 14} lineWidth={1.5} head={{ length: 7, halfWidth: 4 }} />
   <Connector x1={mirror(l.wing - 5, side)} x2={mirror(l.wing - 27, side)} y1={l.band / 2} y2={l.band / 2} lineWidth={1.5} head={{ length: 7, halfWidth: 4 }} />
  </StyleShape>)}

  {l.loops.map((loop, side) => <TextLines key={side} textLines={loop.label} x={mirror(l.turn + (l.wing-l.turn)/2, side)} y={(l.bodyHeight - loop.label.height) / 2} anchor="middle" />)}
 </g>;
}
