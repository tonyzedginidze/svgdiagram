import React from "react";
import { TYPE_SCALE, styleText, Surface, StylePersonCard, TextLines, Connector, wrapTitleBlock, wrapLines, personText, personAvatar, measureAvatar, BADGE_SIZES, styleGeometry, useTheme, itemColors, mixHex, evenCeil, buildTree, flattenTree, spreadTree, topDownLinks } from "svgdiagram-ai/kit";

const ORG = Object.freeze({ textWidth:124, gap:14, groupGap:30, staffGap:32, rootGap:66, childGap:46, margin:16, panelInset:10, legendGap:22 });
export function layoutAdvisoryOrg(parameters,measureText, options = {}){
 const treatment=styleGeometry({cardFill:"neutral",borderWeight:"fine",shadow:"none",iconSize:"sm",spacing:"compact",alignment:"start"}),avatarSize=BADGE_SIZES[treatment.icon].badgeSize;
 const measure=person=>({...person,block:wrapTitleBlock(personText(person),{maxWidth:ORG.textWidth,wordCap:Infinity,measureText,style:{title:styleText(options).title,description:TYPE_SCALE.body,gap:5}}),avatar:measureAvatar(personAvatar(person),{size:treatment.icon,measureText})});
 const all=[parameters.leader,...parameters.nodes,...parameters.people].map(measure),byId=new Map(all.map(person=>[person.id,person]));
 const cardWidth=evenCeil(Math.max(...all.map(person=>person.block.width))+avatarSize+treatment.gap+treatment.padding*2),cardHeight=evenCeil(Math.max(avatarSize,...all.map(person=>person.block.height))+treatment.padding*2);
 const tree=buildTree([parameters.leader,...parameters.nodes]),span=spreadTree(tree,{breadthOf:()=>cardWidth,gap:ORG.gap,groupGap:ORG.groupGap});
 const rootExtent=cardWidth*3+ORG.staffGap*2, width=evenCeil(Math.max(span,rootExtent)+ORG.margin*2), offsetX=(width-span)/2;
 const yByDepth=[ORG.margin,ORG.margin+cardHeight+ORG.rootGap,ORG.margin+cardHeight*2+ORG.rootGap+ORG.childGap];
 const entries=flattenTree(tree);entries.forEach(entry=>{entry.center+=offsetX;entry.top=yByDepth[entry.depth];entry.bottom=entry.top+cardHeight;entry.person=byId.get(entry.node.id);entry.branch=tree.children.findIndex(child=>child.node.id===(entry.depth===1?entry.node.id:entry.node.parent));});
 const root=entries[0],staff=parameters.people.map((person,index)=>({person:byId.get(person.id),x:root.center-cardWidth/2+(index?1:-1)*(cardWidth+ORG.staffGap),y:ORG.margin}));
 const links=topDownLinks(entries,{clearance:0,rowGap:ORG.childGap});
 const labels=[parameters.valueLabel,parameters.label].map(text=>wrapLines(text,{style:TYPE_SCALE.small,maxWidth:210,wordCap:Infinity,measureText}));
 const legendY=entries.at(-1).bottom+ORG.legendGap;
 return{entries,staff,links,labels,treatment,cardWidth,cardHeight,width,height:evenCeil(legendY+Math.max(...labels.map(label=>label.height))+ORG.margin),legendY,root,panels:tree.children.map(child=>{const children=entries.filter(entry=>entry.node.parent===child.node.id);const parent=entries.find(entry=>entry.node.id===child.node.id);return{x:children[0].center-cardWidth/2-ORG.panelInset,y:parent.top-ORG.panelInset,width:children.at(-1).center-children[0].center+cardWidth+ORG.panelInset*2,height:children[0].bottom-parent.top+ORG.panelInset*2};})};
}
export function AdvisoryOrgBody({layout:l}){
 const theme=useTheme(),colors=itemColors(2,{colors:"palette",palette:theme.colors.palette});
 const leaderTreatment=styleGeometry({cardFill:"solid",borderWeight:"none",shadow:"none",iconSize:"sm",spacing:"compact",alignment:"start"});
 const person=(record,x,y,color,leader=false)=> <StylePersonCard avatar={record.avatar} titleBlock={record.block} x={x} y={y} width={l.cardWidth} height={l.cardHeight} color={color} treatment={leader?leaderTreatment:l.treatment} avatarShape="circle"/>;
 return <g>
  {l.panels.map((panel,index)=><Surface key={index} {...panel} fill={mixHex(colors[index],theme.colors.surface,.88)} border={false}/>)}
  {l.links.map((link,index)=><Connector key={index} {...link} lineWidth={1.5}/>)}
  {l.staff.map((staff,index)=><Connector key={staff.person.id} x1={index?l.root.center+l.cardWidth/2:l.root.center-l.cardWidth/2} y1={ORG.margin+l.cardHeight/2} x2={index?staff.x:staff.x+l.cardWidth} y2={ORG.margin+l.cardHeight/2} dash="dashed" lineWidth={1.5}/>)}
  {l.entries.map(entry=><g key={entry.node.id}>{person(entry.person,entry.center-l.cardWidth/2,entry.top,entry.branch<0?theme.colors.accent:colors[entry.branch],entry.depth===0)}</g>)}
  {l.staff.map(staff=><g key={staff.person.id}>{person(staff.person,staff.x,staff.y,theme.colors.muted)}</g>)}
  {l.labels.map((label,index)=>{const x=ORG.margin+index*(l.labels[0].width+84);return <g key={index}><Connector x1={x} y1={l.legendY+label.height/2} x2={x+28} y2={l.legendY+label.height/2} dash={index?"dashed":undefined} lineWidth={1.5}/><TextLines textLines={label} x={x+38} y={l.legendY}/></g>;})}
 </g>;
}
