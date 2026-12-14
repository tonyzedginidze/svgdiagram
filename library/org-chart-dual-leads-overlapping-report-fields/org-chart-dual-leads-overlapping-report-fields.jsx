import React from "react";
import { TYPE_SCALE, styleText, Surface, StylePersonCard, Connector, TextLines, wrapTitleBlock, wrapLines, measureAvatar, personAvatar, personText, styleGeometry, useTheme, itemColors, mixHex, evenCeil, BADGE_SIZES } from "svgdiagram-ai/kit";

const FIELD = Object.freeze({ textWidth: 136, inset: 16, gap: 14, margin: 16, headingGap: 24, neck: 24 });

export function layoutDualLeads(parameters, measureText, options = {}) {
  const treatment = styleGeometry({ cardFill: "tinted", borderWeight: "none", shadow: "none", iconSize: "sm", spacing: "compact" });
  const avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measure = (person) => ({ person, block: wrapTitleBlock(personText(person), { maxWidth: FIELD.textWidth, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: 5 } }), avatar: measureAvatar(personAvatar(person), { size: treatment.icon, measureText }) });
  const leaders = parameters.people.map(measure), members = parameters.members.map(measure);
  const heading = wrapLines(parameters.center, { style: styleText(options).title, maxWidth: FIELD.textWidth, wordCap: Infinity, measureText });
  const rows = [...leaders, ...members];
  const cardWidth = evenCeil(Math.max(...rows.map(({ block }) => block.width)) + avatarSize + treatment.gap + treatment.padding * 2);
  const cardHeight = evenCeil(Math.max(avatarSize, ...rows.map(({ block }) => block.height)) + treatment.padding * 2);
  const column = Math.max(cardWidth, heading.width) + FIELD.inset * 2;
  const reportTop = FIELD.margin + cardHeight + FIELD.neck;
  const cardTop = reportTop + FIELD.inset + heading.height + FIELD.headingGap;
  const groups = [members.filter(({ person }) => person.parents.length === 1 && person.parents[0] === parameters.people[0].id), members.filter(({ person }) => person.parents.length === 2), members.filter(({ person }) => person.parents.length === 1 && person.parents[0] === parameters.people[1].id)];
  const reportHeight = cardTop - reportTop + Math.max(...groups.map((group) => group.length)) * (cardHeight + FIELD.gap) + FIELD.inset - FIELD.gap;
  return { leaders, groups, heading, column, cardWidth, cardHeight, treatment, reportTop, cardTop, reportHeight, width: column * 3 + FIELD.margin * 2, height: reportTop + reportHeight + FIELD.margin };
}

export function DualLeadsBody({ layout: l }) {
  const theme = useTheme(), left = FIELD.margin, shared = left + l.column, right = shared + l.column;
  const colors=itemColors(2,{colors:"palette",palette:theme.colors.palette}),sharedColor=mixHex(colors[0],colors[1],.5),overlap=mixHex(sharedColor,theme.colors.surface,.70);
  const leaderTreatment=styleGeometry({cardFill:"solid",borderWeight:"none",shadow:"none",iconSize:"sm",spacing:"compact"});
  const personCard = (record, x, y, key, color, leader=false) => <StylePersonCard key={key} avatar={record.avatar} titleBlock={record.block} x={x} y={y} width={l.cardWidth} height={l.cardHeight} treatment={leader?leaderTreatment:l.treatment} color={color} avatarShape="circle" />;
  return <g>
    <Surface x={left} y={l.reportTop} width={l.column * 2} height={l.reportHeight} fill={mixHex(colors[0],theme.colors.surface,.90)} />
    <Surface x={shared} y={l.reportTop} width={l.column * 2} height={l.reportHeight} fill={mixHex(colors[1],theme.colors.surface,.90)} />
    <Surface x={shared + 1} y={l.reportTop + 1} width={l.column - 2} height={l.reportHeight - 2} fill={overlap} border={false} />
    {l.leaders.map((leader, index) => {
      const center = left + l.column * (index + 1);
      return <g key={index}>{personCard(leader, center - l.cardWidth / 2, FIELD.margin, `leader-${index}`,colors[index],true)}<Connector x1={center} y1={FIELD.margin + l.cardHeight + 3} x2={center} y2={l.reportTop - 3} /></g>;
    })}
    <TextLines textLines={l.heading} x={shared + l.column / 2} y={l.reportTop + FIELD.inset} anchor="middle" />
    {l.groups.flatMap((group, column) => group.map((member, index) => personCard(member, [left, shared, right][column] + (l.column - l.cardWidth) / 2, l.cardTop + index * (l.cardHeight + FIELD.gap), `member-${column}-${index}`,column===1?sharedColor:colors[column===0?0:1])))}
  </g>;
}
