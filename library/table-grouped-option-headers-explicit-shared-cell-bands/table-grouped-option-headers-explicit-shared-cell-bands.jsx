import React from "react";
import { TYPE_SCALE, styleText, Surface, TextLines, Connector, wrapLines, useTheme, itemColors, mixHex, evenCeil } from "svgdiagram-ai/kit";

const TABLE=Object.freeze({column:116,rowWidth:126,inset:14,gutter:4,headerGap:8,rowGap:8,margin:16});
export function layoutSharedCells(parameters,measureText, options = {}){
 const wrap=(text,style,width)=>wrapLines(text,{style,maxWidth:width,wordCap:Infinity,measureText});
 const rowLabel=wrap(parameters.label,TYPE_SCALE.smallStrong,TABLE.rowWidth),rows=parameters.rows.map(row=>({...row,text:wrap(row.label,styleText(options).title,TABLE.rowWidth)})),groups=parameters.groups.map(group=>({...group,text:wrap(group.name,styleText(options).title,TABLE.column*2-TABLE.inset*2)})),columns=parameters.columns.map(column=>({...column,text:wrap(column.label,styleText(options).title,TABLE.column-TABLE.inset*2)}));
 const columnWidth=evenCeil(Math.max(TABLE.column,...columns.map(column=>column.text.width+TABLE.inset*2),...groups.map(group=>(group.text.width+TABLE.inset*2)/2),...parameters.cells.map(cell=>(wrap(cell.value,TYPE_SCALE.body,cell.columns.length*TABLE.column-TABLE.inset*2).width+TABLE.inset*2)/cell.columns.length)));
 const rowWidth=evenCeil(Math.max(rowLabel.width,...rows.map(row=>row.text.width))+TABLE.inset*2),columnX=TABLE.margin+rowWidth;
 const groupHeight=Math.max(...groups.map(group=>group.text.height))+TABLE.inset*2,columnHeight=Math.max(...columns.map(column=>column.text.height))+TABLE.inset*2;
 const bodyY=TABLE.margin+groupHeight+TABLE.headerGap+columnHeight+TABLE.rowGap;
 const cells=parameters.cells.map(cell=>{const column=parameters.columns.findIndex(column=>column.id===cell.columns[0]),span=cell.columns.length;const groupIds=new Set(parameters.columns.slice(column,column+span).map(column=>column.group)),groupIndex=groupIds.size===1?parameters.groups.findIndex(group=>group.id===[...groupIds][0]):null;return{...cell,column,span,groupIndex,text:wrap(cell.value,TYPE_SCALE.body,span*columnWidth-TABLE.inset*2)};});
 let cursor=bodyY;
 const placed=rows.map(row=>{const owned=cells.filter(cell=>cell.row===row.id),height=evenCeil(Math.max(row.text.height,...owned.map(cell=>cell.text.height))+TABLE.inset*2),y=cursor;cursor+=height+TABLE.rowGap;return{...row,y,height,cells:owned};});
 return{columnWidth,rowLabel,rows:placed,groups,columns,rowWidth,columnX,groupHeight,columnHeight,bodyY,width:TABLE.margin*2+rowWidth+columnWidth*4,height:cursor-TABLE.rowGap+TABLE.margin};
}
export function SharedCellsBody({layout:l}){const theme=useTheme(),colors=itemColors(2,{colors:'palette',palette:theme.colors.palette});return <g>
 {l.groups.map((group,index)=><g key={group.id}><Surface x={l.columnX+index*l.columnWidth*2+2} y={TABLE.margin} width={l.columnWidth*2-4} height={l.groupHeight+TABLE.headerGap+l.columnHeight} fill={mixHex(colors[index],theme.colors.surface,.80)} border={false}/><TextLines textLines={group.text} x={l.columnX+(index*2+1)*l.columnWidth} y={TABLE.margin+(l.groupHeight-group.text.height)/2} anchor="middle"/></g>)}
 <TextLines textLines={l.rowLabel} x={TABLE.margin+TABLE.inset} y={TABLE.margin+l.groupHeight+TABLE.headerGap+(l.columnHeight-l.rowLabel.height)/2}/>
 {l.columns.map((column,index)=><g key={column.id}><TextLines textLines={column.text} x={l.columnX+(index+.5)*l.columnWidth} y={TABLE.margin+l.groupHeight+TABLE.headerGap+(l.columnHeight-column.text.height)/2} anchor="middle"/><Connector x1={l.columnX+index*l.columnWidth+TABLE.gutter} y1={l.bodyY-4} x2={l.columnX+(index+1)*l.columnWidth-TABLE.gutter} y2={l.bodyY-4} lineWidth={1}/></g>)}
 {l.rows.map(row=><g key={row.id}><TextLines textLines={row.text} x={TABLE.margin+TABLE.inset} y={row.y+(row.height-row.text.height)/2}/>{row.cells.map((cell,index)=><g key={index}><Surface x={l.columnX+cell.column*l.columnWidth+TABLE.gutter} y={row.y} width={cell.span*l.columnWidth-TABLE.gutter*2} height={row.height} fill={cell.groupIndex===null?mixHex(mixHex(colors[0],colors[1],.5),theme.colors.surface,.82):mixHex(colors[cell.groupIndex],theme.colors.surface,.91)} border={false}/><TextLines textLines={cell.text} x={l.columnX+(cell.column+cell.span/2)*l.columnWidth} y={row.y+(row.height-cell.text.height)/2} anchor="middle"/></g>)}</g>)}
 </g>;}
