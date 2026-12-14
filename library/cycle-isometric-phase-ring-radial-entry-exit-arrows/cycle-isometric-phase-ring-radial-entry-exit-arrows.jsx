import React from "react";
import { TYPE_SCALE, styleText, StyleSolid, TextLines, TitleBlock, Connector, TextFitError, wrapLines, wrapTitleBlock, ringSectorFaces, ringSectorPaintOrder, floorCirclePoint, prismFaces, isometricProjection, visibleParts, useTheme, itemColors, styleGeometry, mixHex, evenCeil } from "svgdiagram-ai/kit";

const LOOP = Object.freeze({ phaseWidth: 106, fieldWidth: 142, margin: 18, innerShare: .36, initialRadius: 160, maximumRadius: 1600, radiusStep: 8, thickness: 24, portLength: 82, shaftWidth: 28, arrowHead: 30, captionGap: 18, padding: 8 });
export function layoutOpenCycle(parameters, measureText, options = {}) {
 const wrap = (stage, width) => wrapTitleBlock(stage, { maxWidth: width, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.small, gap: 6 } });
 const blocks = parameters.stages.filter(stage => stage.kind === "phase").map(stage => wrap(stage, LOOP.phaseWidth));
 const entry = wrap(parameters.stages.find(stage => stage.kind === "entry"), LOOP.fieldWidth), exit = wrap(parameters.stages.find(stage => stage.kind === "exit"), LOOP.fieldWidth);
 const center = wrapLines(parameters.center, { style: styleText(options).title, maxWidth: 110, wordCap: Infinity, measureText });
 const origin = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
 const at = (project, radius, angle) => project([...floorCirclePoint([0, 0], radius, angle), LOOP.thickness]);
 function arrange(project, radius) {
  const phases = blocks.map((block, index) => {
   const angle = index * 120, startAngle = angle - 58, endAngle = angle + 58;
   const point = at(project, radius * (1 + LOOP.innerShare) / 2, angle);
   const faces = ringSectorFaces(project, [0, 0, 0], radius * LOOP.innerShare, radius, startAngle, endAngle, LOOP.thickness);
   return { index, block, point, startAngle, endAngle, faces, direction: [at(project, radius * (LOOP.innerShare + .12), endAngle - 18), at(project, radius * (LOOP.innerShare + .12), endAngle - 2)] };
  });
  return ringSectorPaintOrder(phases);
 }
 function captionsFit(phases) {
  return phases.every(({ block, point: [x, y], faces }) => visibleParts([[x-block.width/2-LOOP.padding,y-block.height/2-LOOP.padding],[x+block.width/2+LOOP.padding,y-block.height/2-LOOP.padding],[x+block.width/2+LOOP.padding,y+block.height/2+LOOP.padding],[x-block.width/2-LOOP.padding,y+block.height/2+LOOP.padding]], [faces.top]).length === 0);
 }
 let radius = LOOP.initialRadius;
 while (radius <= LOOP.maximumRadius && (!captionsFit(arrange(origin, radius)) || Math.hypot((center.width/2+LOOP.padding)/Math.sqrt(2),(center.height/2+LOOP.padding+LOOP.thickness)*Math.sqrt(3/2))>radius*LOOP.innerShare)) radius += LOOP.radiusStep;
 if (radius > LOOP.maximumRadius) throw new TextFitError("The three phase captions do not fit their exact projected ring sectors");
 const inner = radius * LOOP.innerShare;
 if (Math.hypot((center.width/2+LOOP.padding)/Math.sqrt(2), (center.height/2+LOOP.padding)*Math.sqrt(3/2)) > inner) throw new TextFitError("The supplied center label does not fit the ring opening");
 const arrow = (project, angle, entering) => {
  const start = floorCirclePoint([0, 0], radius + (entering ? LOOP.portLength : 0), angle), end = floorCirclePoint([0, 0], radius + (entering ? 0 : LOOP.portLength), angle);
  const dx = (end[0]-start[0])/LOOP.portLength, dy = (end[1]-start[1])/LOOP.portLength;
  const point = (along, across) => [start[0]+dx*along-dy*across,start[1]+dy*along+dx*across];
  const shoulder = LOOP.portLength - LOOP.arrowHead;
  const footprint = [point(0,-LOOP.shaftWidth/2),point(shoulder,-LOOP.shaftWidth/2),point(shoulder,-LOOP.shaftWidth),point(LOOP.portLength,0),point(shoulder,LOOP.shaftWidth),point(shoulder,LOOP.shaftWidth/2),point(0,LOOP.shaftWidth/2)];
  return { faces: prismFaces(project,footprint,0,LOOP.thickness), endpoint: at(project, radius+LOOP.portLength, angle), contact: at(project,radius,angle), footprint };
 };
 const make = project => {
  const phases = arrange(project,radius), inlet = arrow(project,0,true), outlet = arrow(project,120,false), centerAt = project([0,0,LOOP.thickness]);
  const entryAt = [inlet.endpoint[0],inlet.endpoint[1]-LOOP.captionGap-entry.height], exitAt = [outlet.endpoint[0]+LOOP.captionGap,outlet.endpoint[1]-exit.height/2];
  return { phases,inlet,outlet,centerAt,entryAt,exitAt };
 };
 const initial = make(origin), points = [...initial.phases.map(phase=>phase.faces),initial.inlet.faces,initial.outlet.faces].flatMap(faces=>[...faces.top,...faces.sides.flatMap(side=>side.points)]);
 const minX = Math.min(...points.map(([x])=>x),initial.entryAt[0]-entry.width/2), minY = Math.min(...points.map(([,y])=>y),initial.entryAt[1],initial.exitAt[1]);
 const maxX = Math.max(...points.map(([x])=>x),initial.entryAt[0]+entry.width/2,initial.exitAt[0]+exit.width), maxY = Math.max(...points.map(([,y])=>y),initial.exitAt[1]+exit.height);
 const layout = make(isometricProjection({x:LOOP.margin-minX,y:LOOP.margin-minY,unitX:1,unitZ:1}));
 return {...layout,entry,exit,center,radius,inner,width:evenCeil(maxX-minX+LOOP.margin*2),height:evenCeil(maxY-minY+LOOP.margin*2)};
}
export function OpenCycleBody({ layout: l }) {
 const theme=useTheme(), colors=itemColors(3,{colors:"palette",palette:theme.colors.palette}), treatment=styleGeometry({cardFill:"solid",borderWeight:"none",shadow:"none"});
 return <g>
  <StyleSolid faces={l.inlet.faces} color={mixHex(colors[0],theme.colors.surface,.48)} treatment={treatment}/>
  {l.phases.map(phase=><StyleSolid key={phase.index} faces={phase.faces} color={mixHex(colors[phase.index],theme.colors.surface,.62)} treatment={treatment} labels={{top:<><TitleBlock titleBlock={phase.block} x={phase.point[0]} y={phase.point[1]-phase.block.height/2} anchor="middle"/><Connector x1={phase.direction[0][0]} y1={phase.direction[0][1]} x2={phase.direction[1][0]} y2={phase.direction[1][1]} head={{length:7,halfWidth:3.5}} lineWidth={1.5}/></>}}/>)}
  <StyleSolid faces={l.outlet.faces} color={mixHex(theme.colors.muted,theme.colors.surface,.65)} treatment={treatment}/>
  <TitleBlock titleBlock={l.entry} x={l.entryAt[0]} y={l.entryAt[1]} anchor="middle"/>
  <TitleBlock titleBlock={l.exit} x={l.exitAt[0]} y={l.exitAt[1]}/>
  <TextLines textLines={l.center} x={l.centerAt[0]} y={l.centerAt[1]-l.center.height/2} anchor="middle"/>
 </g>;
}
