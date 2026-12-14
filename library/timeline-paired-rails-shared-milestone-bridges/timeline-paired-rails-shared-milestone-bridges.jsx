import React from "react";
import { TYPE_SCALE, styleText, StyleShape, itemColors, mixHex, Marker, TextLines, wrapLines, markerExtent, styleGeometry, useTheme, evenCeil } from "svgdiagram-ai/kit";

const HISTORY = Object.freeze({ captionWidth: 126, inset: 16, margin: 18, railGap: 124, captionGap: 24, periodGap: 24, neck: 9, shoulder: 30 });

export function layoutSharedHistory(parameters, measureText, options = {}) {
  const tracks = parameters.tracks.map((track) => ({ ...track, block: wrapLines(track.title, { style: styleText(options).title, maxWidth: 102, wordCap: Infinity, measureText }) }));
  const periods = parameters.periods.map((period) => wrapLines(period, { style: styleText(options).title, maxWidth: 120, wordCap: Infinity, measureText }));
  const milestones = parameters.milestones.map((milestone) => ({ ...milestone, block: wrapLines(milestone.title, { style: styleText(options).title, maxWidth: HISTORY.captionWidth, wordCap: Infinity, measureText }) }));
  const pitch = evenCeil(Math.max(...milestones.map(({ block }) => block.width), ...periods.map(({ width }) => width)) + HISTORY.inset * 2 + HISTORY.captionGap / 2);
  const left = Math.max(...tracks.map(({ block }) => block.width)) + HISTORY.margin * 2;
  const captionHeight = Math.max(...milestones.filter(({ tracks }) => tracks.length === 1).map(({ block }) => block.height));
  const sharedHeight = Math.max(...milestones.filter(({ tracks }) => tracks.length === 2).map(({ block }) => block.height));
  const periodHeight = Math.max(...periods.map(period => period.height));
  const topRail = HISTORY.margin + periodHeight + HISTORY.periodGap + captionHeight + HISTORY.captionGap;
  const bottomRail = topRail + Math.max(HISTORY.railGap, sharedHeight + HISTORY.shoulder * 2 + HISTORY.inset * 2);
  const periodsY = HISTORY.margin;
  const xAt = (column) => left + pitch * (column + 0.5);
  return { tracks, periods, milestones: milestones.map((milestone) => ({ ...milestone, x: xAt(milestone.column), lane: milestone.tracks.length === 1 ? parameters.tracks.findIndex(({ id }) => id === milestone.tracks[0]) : null })), left, pitch, topRail, bottomRail, periodsY, width: left + parameters.periods.length * pitch + HISTORY.margin, height: bottomRail + HISTORY.captionGap + captionHeight + HISTORY.margin };
}

export function SharedHistoryBody({ layout: l }) {
  const theme = useTheme(), colors=itemColors(2,{colors:"palette",palette:theme.colors.palette}), extent = markerExtent("md"), right = l.width - HISTORY.margin;
  const treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {l.tracks.map((track, lane) => {
      const y = lane ? l.bottomRail : l.topRail;
      return <g key={track.id}><TextLines textLines={track.block} x={HISTORY.margin} y={y-track.block.height/2}/><StyleShape points={[[l.left,y-5],[right,y-5],[right,y+5],[l.left,y+5]]} radius={3} color={mixHex(colors[lane],theme.colors.surface,.62)} treatment={styleGeometry({cardFill:"solid",borderWeight:"none",shadow:"none"})}/></g>;
    })}
    {l.milestones.map((milestone, index) => {
      if (milestone.lane !== null) {
        const y = milestone.lane ? l.bottomRail : l.topRail;
        const captionY = milestone.lane ? y + HISTORY.captionGap : y - HISTORY.captionGap - milestone.block.height;
        const half=milestone.block.width/2+12,x=milestone.x,upper=captionY-8,lower=captionY+milestone.block.height+8;
        const flag=milestone.lane?[[x,y+extent],[x+10,upper],[x+half,upper],[x+half,lower],[x-half,lower],[x-half,upper],[x-10,upper]]:[[x-half,upper],[x+half,upper],[x+half,lower],[x+10,lower],[x,y-extent],[x-10,lower],[x-half,lower]];
        return <g key={index}><StyleShape points={flag} radius={3} color={mixHex(colors[milestone.lane],theme.colors.surface,.78)} treatment={treatment}><TextLines textLines={milestone.block} x={x} y={captionY} anchor="middle"/></StyleShape><Marker x={x} y={y} size="md" color={colors[milestone.lane]}/></g>;
      }
      const half = milestone.block.width / 2 + HISTORY.inset, x = milestone.x, top = l.topRail + extent, bottom = l.bottomRail - extent;
      return <g key={index}>
        <StyleShape points={[[x - HISTORY.neck, top], [x + HISTORY.neck, top], [x + half, top + HISTORY.shoulder], [x + half, bottom - HISTORY.shoulder], [x + HISTORY.neck, bottom], [x - HISTORY.neck, bottom], [x - half, bottom - HISTORY.shoulder], [x - half, top + HISTORY.shoulder]]} treatment={treatment} color={mixHex(colors[0],colors[1],.5)} radius={4}><TextLines textLines={milestone.block} x={x} y={(top + bottom - milestone.block.height) / 2} anchor="middle" /></StyleShape>
        <Marker x={x} y={l.topRail} size="md" /><Marker x={x} y={l.bottomRail} size="md" />
      </g>;
    })}
    {l.periods.map((period, index) => <TextLines key={index} textLines={period} x={l.left + l.pitch * (index + 0.5)} y={l.periodsY} anchor="middle" />)}
  </g>;
}
