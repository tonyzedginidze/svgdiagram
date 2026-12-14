import React from "react";
import { TYPE_SCALE, styleText, StyleShape, Badge, BADGE_SIZES, TextLines, wrapLines, itemColors, mixHex, styleGeometry, useTheme, evenCeil } from "svgdiagram-ai/kit";
const BRANCH = Object.freeze({ labelWidth: 112, leafWidth: 148, inset: 16, prongGap: 12, rowGap: 18, band: 12, fan: 90, labelGap: 8, margin: 16 });
const ROOT = Object.freeze({ width: 122, inset: 16 });
export function layoutBranchProngs(parameters, measureText, options = {}) {
 const topic = wrapLines(parameters.topic, { style: styleText(options).title, maxWidth: ROOT.width, wordCap: Infinity, measureText });
 const branches = parameters.branches.map((branch) => ({ icon: branch.icon, label: wrapLines(branch.label, { style: styleText(options).title, maxWidth: BRANCH.labelWidth, wordCap: Infinity, measureText }), points: branch.points.map((point) => wrapLines(point, { style: TYPE_SCALE.body, maxWidth: BRANCH.leafWidth, wordCap: Infinity, measureText })) }));
 const badgeSize = BADGE_SIZES.sm.badgeSize, rootWidth = evenCeil(topic.width + ROOT.inset * 2), rootHeight = evenCeil(Math.max(topic.height + ROOT.inset * 2, branches.length * (BRANCH.band + 4)));
 const titleWidth = evenCeil(Math.max(BRANCH.labelWidth, ...branches.map(({ label }) => label.width), badgeSize)) + BRANCH.inset * 2;
 const leafWidth = evenCeil(Math.max(BRANCH.leafWidth, ...branches.flatMap(({ points }) => points.map(({ width }) => width)))) + BRANCH.inset * 2;
 const prongHeight = evenCeil(Math.max(...branches.flatMap(({ points }) => points.map(({ height }) => height)))) + BRANCH.inset * 2;
 const rowHeight = evenCeil(Math.max(prongHeight * 2 + BRANCH.prongGap, badgeSize + BRANCH.labelGap + Math.max(...branches.map(({ label }) => label.height)) + BRANCH.inset * 2));
 const height = Math.max(rootHeight, branches.length * rowHeight + (branches.length - 1) * BRANCH.rowGap) + BRANCH.margin * 2, centerY = height / 2;
 const branchX = BRANCH.margin + rootWidth + BRANCH.fan, rootRight = BRANCH.margin + rootWidth;
 const placed = branches.map((branch, index) => { const top = BRANCH.margin + index * (rowHeight + BRANCH.rowGap), middle = top + rowHeight / 2, leafX = branchX + titleWidth, right = leafX + leafWidth, prongInset = (rowHeight - BRANCH.prongGap) / 2; const polygon = [[branchX, top], [right, top], [right, top + prongInset], [leafX, top + prongInset], [leafX, top + prongInset + BRANCH.prongGap], [right, top + prongInset + BRANCH.prongGap], [right, top + rowHeight], [branchX, top + rowHeight]]; return { ...branch, top, middle, leafX, right, prongHeight: prongInset, polygon, fanPoints: (() => {const portTop=centerY-rootHeight/2+(rootHeight-branches.length*(BRANCH.band+4)+4)/2+index*(BRANCH.band+4),edge=(lower,reverse)=>Array.from({length:41},(_,j)=>{const t=(reverse?40-j:j)/40,s=t*t*(3-2*t),start=portTop+(lower?BRANCH.band:0),end=top+(lower?rowHeight:0);return[rootRight+(branchX-rootRight)*t,start+(end-start)*s];});return[...edge(false,false),...edge(true,true)];})() }; });
 return { topic, branches: placed, badgeSize, rootWidth, rootHeight, centerY, titleWidth, leafWidth, branchX, width: branchX + titleWidth + leafWidth + BRANCH.margin, height };
}
export function BranchProngsBody({ layout: l }) {
 const theme = useTheme(), colors = itemColors(3, { colors: "palette", palette: theme.colors.palette }), treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
 return <g>
  {l.branches.map((branch, index) => <g key={index}><StyleShape points={branch.fanPoints} radius={0} color={mixHex(colors[index],theme.colors.surface,.65)} treatment={treatment}/><StyleShape points={branch.polygon} radius={4} color={mixHex(colors[index], theme.colors.surface, .65)} treatment={treatment}>
   <Badge icon={branch.icon} x={l.branchX + (l.titleWidth - l.badgeSize) / 2} y={branch.middle - (l.badgeSize + BRANCH.labelGap + branch.label.height) / 2} size="sm" color={colors[index]} /><TextLines textLines={branch.label} x={l.branchX + l.titleWidth / 2} y={branch.middle - (l.badgeSize + BRANCH.labelGap + branch.label.height) / 2 + l.badgeSize + BRANCH.labelGap} anchor="middle" />
   {branch.points.map((block, i) => <TextLines key={i} textLines={block} x={branch.leafX + l.leafWidth / 2} y={branch.top + i * (branch.prongHeight + BRANCH.prongGap) + (branch.prongHeight - block.height) / 2} anchor="middle" />)}
  </StyleShape></g>)}
  <StyleShape points={[[BRANCH.margin, l.centerY - l.rootHeight / 2], [BRANCH.margin + l.rootWidth, l.centerY - l.rootHeight / 2], [BRANCH.margin + l.rootWidth, l.centerY + l.rootHeight / 2], [BRANCH.margin, l.centerY + l.rootHeight / 2]]} radius={8} color={mixHex(theme.colors.accent, theme.colors.surface, .70)} treatment={treatment}><TextLines textLines={l.topic} x={BRANCH.margin + l.rootWidth / 2} y={l.centerY - l.topic.height / 2} anchor="middle" /></StyleShape>
 </g>;
}
