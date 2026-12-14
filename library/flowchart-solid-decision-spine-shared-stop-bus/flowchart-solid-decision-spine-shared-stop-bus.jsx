import React from "react";
import { styleText, StyleSolid, FlowShape, TextLines, Connector, StyleLink, measureFlowShape, measurePill, labelledLink, prismFaces, diagonalFloorPoint, isometricProjection, useTheme, styleGeometry, mixHex, evenCeil } from "svgdiagram-ai/kit";

const FLOW=Object.freeze({questionWidth:130,terminalWidth:150,thickness:16,gap:28,margin:18,answerGap:22});
export function layoutDecisionSpine(parameters,measureText, options = {}){
 const questions=parameters.nodes.filter(node=>node.kind==='decision').map(node=>({...node,shape:measureFlowShape(node.title,{shape:'diamond',style:styleText(options).title,maxWidth:FLOW.questionWidth,wordCap:Math.max(FLOW.questionWidth,measureText(node.title,styleText(options).title)),measureText})}));
 const complete=parameters.nodes.find(node=>node.kind==='complete'),halt=parameters.nodes.find(node=>node.kind==='halt');
 const terminals=[halt,complete].map(node=>({...node,shape:measureFlowShape(node.title,{shape:'stadium',style:styleText(options).title,maxWidth:FLOW.terminalWidth,wordCap:Math.max(FLOW.terminalWidth,measureText(node.title,styleText(options).title)),measureText})}));
 const pills=new Map(parameters.edges.map(edge=>[JSON.stringify([edge.from,edge.to]),measurePill(edge.label,{measureText})]));
 const halfWidth=Math.max(...questions.map(question=>question.shape.width/2)),halfHeight=Math.max(...questions.map(question=>question.shape.height/2)),maxPillWidth=Math.max(...Array.from(pills.values(),pill=>pill.width)),maxPillHeight=Math.max(...Array.from(pills.values(),pill=>pill.height));
 const passGap=maxPillWidth+FLOW.gap+22,failGap=maxPillHeight+FLOW.gap+18,pitch=halfWidth*2+passGap;
 const centerY=FLOW.margin+Math.max(halfHeight,terminals[1].shape.height/2,maxPillHeight/2);
 const firstX=FLOW.margin+Math.max(halfWidth,maxPillWidth/2,terminals[0].shape.width/2-pitch);
 const project=isometricProjection({x:0,y:FLOW.thickness,unitX:1,unitZ:1}),ground=([x,y])=>diagonalFloorPoint([x,y*Math.sqrt(3)]);
 const placed=questions.map((question,index)=>{const cx=firstX+index*pitch;return{...question,cx,cy:centerY,top:centerY-halfHeight,bottom:centerY+halfHeight+FLOW.thickness,left:cx-halfWidth,right:cx+halfWidth,faces:prismFaces(project,[[cx,centerY-halfHeight],[cx+halfWidth,centerY],[cx,centerY+halfHeight],[cx-halfWidth,centerY]].map(ground),0,FLOW.thickness)};});
 const busY=placed[0].bottom+failGap;
 const haltX=placed[1].cx,haltY=busY+FLOW.gap+terminals[0].shape.height/2+8,completeX=placed.at(-1).right+passGap+terminals[1].shape.width/2;
 const terminalNodes=terminals.map((terminal,index)=>({...terminal,cx:index?completeX:haltX,cy:index?centerY:haltY}));
 const links=[];
 for(const [index,question] of placed.entries()){
  const next=placed[index+1]??terminalNodes[1],targetId=(questions[index+1]??complete).id,pill=pills.get(JSON.stringify([question.id,targetId]));
  const end=index<2?next.left-4:next.cx-next.shape.width/2-4;
  links.push({...labelledLink([[question.right+4,centerY],[end,centerY]],{x:(question.right+4+end)/2,y:centerY},pill),from:question.id,to:targetId,kind:'continue'});
  const reject=pills.get(JSON.stringify([question.id,halt.id]));
  links.push({...labelledLink([[question.cx,question.bottom+4],[question.cx,busY]],{x:question.cx,y:(question.bottom+4+busY)/2},reject),from:question.id,to:halt.id,kind:'halt'});
 }
 const width=evenCeil(Math.max(completeX+terminals[1].shape.width/2,haltX+terminals[0].shape.width/2,...links.map(link=>link.label.x+link.label.pill.width))+FLOW.margin);
 return{questions:placed,terminals:terminalNodes,links,busY,haltX,haltY,halfWidth,halfHeight,width,height:evenCeil(Math.max(haltY+terminals[0].shape.height/2,centerY+terminals[1].shape.height/2)+FLOW.margin)};
}
export function DecisionSpineBody({layout:l}){const theme=useTheme(),treatment=styleGeometry({lineWeight:'regular',lineStyle:'solid',cardFill:'solid',borderWeight:'none',shadow:'none'});return <g>
 <Connector x1={l.questions[0].cx} y1={l.busY} x2={l.questions.at(-1).cx} y2={l.busY} lineWidth={1.5}/><Connector x1={l.haltX} y1={l.busY} x2={l.haltX} y2={l.haltY-l.terminals[0].shape.height/2-4} head lineWidth={1.5}/>
 {l.links.map((link,index)=><StyleLink key={index} {...link} treatment={treatment}/>)}
 {l.questions.map(question=><StyleSolid key={question.id} faces={question.faces} color={mixHex(theme.colors.accent,theme.colors.surface,.56)} treatment={treatment} labels={{top:<TextLines textLines={question.shape.text} x={question.cx} y={question.cy-question.shape.text.height/2} anchor="middle"/>}}/>)}
 {l.terminals.map(terminal=><FlowShape key={terminal.id} flowShape={terminal.shape} x={terminal.cx-terminal.shape.width/2} y={terminal.cy-terminal.shape.height/2} variant="tint" color={theme.colors.accent}/>)}
 </g>;}
