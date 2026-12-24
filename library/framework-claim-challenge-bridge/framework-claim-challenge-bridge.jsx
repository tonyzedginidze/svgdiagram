import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil, mixHex, readableInk, roundedPolygonPath,
  seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const BRIDGE = Object.freeze({ lane: 218, gap: 26, inset: 13, deckDepth: 18, pad: 18, base: 8 });

function panel(points) {
  return roundedPolygonPath(points, 3);
}

export function layoutClaimChallengeBridge({claim,reasons,challenges},measureText,options, localize = englishLabels) {
  const fit=(text,style=TYPE_SCALE.small,maxWidth=176)=>wrapLines(text,{measureText,style,maxWidth,wordCap:maxWidth+36});
  const headline=wrapTitleBlock({ eyebrow:localize("Proposal to test"), title:claim },
    {measureText,style:styleText(options),maxWidth:580,wordCap:616});
  const marks=reasons.map(({id,label,evidence},index)=>{
    const issue=challenges.find(({from})=>from===id);
    return { index, title:fit(label,TYPE_SCALE.bodyStrong), evidence:fit(evidence),
      issue:issue?{question:fit(issue.label,TYPE_SCALE.smallStrong),answer:issue.response === undefined ? undefined : fit(issue.response)}:null };
  });
  const laneWidth=Math.max(BRIDGE.lane,...marks.flatMap(({title,evidence,issue})=>
    [title,evidence,issue?.question,issue?.answer].filter(Boolean).map(({width})=>width+2*BRIDGE.inset+33)));
  const cap=marks.length*laneWidth+(marks.length-1)*BRIDGE.gap;
  const x=BRIDGE.pad, y=headline.height+31;
  const project=([u,v,z])=>[x+u+(BRIDGE.deckDepth-v)*0.73,y+(BRIDGE.deckDepth-v)*-0.46-z];
  const deck=boxFaces(project,[0,0,-BRIDGE.base],[cap,BRIDGE.deckDepth,BRIDGE.base]);
  const supportHeight=Math.max(94,...marks.map(({title,evidence})=>title.height+evidence.height+49));
  const top=y+BRIDGE.base-2;
  const challengeHead = fit(localize("Challenge"), TYPE_SCALE.smallStrong);
  const responseHead = fit(localize("Response"), TYPE_SCALE.smallStrong);
  const questionHeight = Math.max(...marks.map(({ issue }) => issue?.question.height ?? 0)) + challengeHead.height + 27;
  const lanes=marks.map((mark,i)=>{
    const laneX=x+(laneWidth+BRIDGE.gap)*i;
    const [start,end]=[laneX+9,laneX+laneWidth-11];
    const bottom=top+supportHeight;
    const questionY = bottom + 38;
    const foldY = questionY + questionHeight;
    return { ...mark, x: laneX, start, end, top, bottom, questionY, foldY };
  });
  const footer = Math.max(...lanes.map(({ issue, bottom, foldY }) =>
    issue ? foldY + (issue.answer ? responseHead.height + issue.answer.height + 46 : 24) : bottom + 18));
  const evidenceHead = fit(localize("Supporting evidence"), TYPE_SCALE.smallStrong);
  return {width:evenCeil(Math.max(cap+2*x+19,headline.width+2*x)),height:evenCeil(footer+29),
    headline, deck, lanes, footer, challengeHead, responseHead, evidenceHead };
}

export function ClaimChallengeBridgeBody({layout}) {
  const theme=useTheme(), {colors}=theme;
  const { headline, deck, lanes, footer, challengeHead, responseHead, evidenceHead } = layout;
  const inks=seriesColors(lanes.length+1,{palette:colors.palette,theme});
  const issueInk=inks.at(-1);
  const ground=theme.grounds[0].background;
  const issueFill=mixHex(issueInk,colors.surface,0.88);
  const challengeInk=readableInk(issueInk,colors.contrast,issueFill);
  const routeOnGround=readableInk(issueInk,colors.contrast,ground,3);
  const routeOnIssue=readableInk(routeOnGround,colors.contrast,issueFill,3);
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  return <g>
    <TitleBlock titleBlock={headline} x={BRIDGE.pad} y={0}/>
    <StyleSolid faces={deck} color={mixHex(colors.muted,colors.surface,0.57)} treatment={paint}/>
    {lanes.map(({ index, start, end, top, bottom, title, evidence, issue, questionY, foldY }) => {
      const ink = inks[index];
      const reasonFill = mixHex(ink, colors.surface, 0.86);
      const responseFill = mixHex(ink, colors.surface, 0.95);
      const evidenceInk = readableInk(colors.muted, colors.contrast, reasonFill);
      const responseInk = readableInk(ink, colors.contrast, responseFill);
      const routeInk = readableInk(routeOnIssue, colors.contrast, reasonFill, 3);
      const seamInk = readableInk(routeInk, colors.contrast, colors.surface, 3);
      const seamX = end - 7;
      const seamY = bottom - 27;
      const outline = [[start - 3, top], [end + 3, top], [end, top + 11], [end, seamY - 6],
        [seamX, seamY], [end, seamY + 6], [end, bottom - 9], [end + 5, bottom],
        [start - 5, bottom], [start, bottom - 9], [start, top + 11]];
      const crest = [[start - 3, top], [end + 3, top], [end, top + 11], [start, top + 11]];
      const corner = [[start - 5, bottom], [end + 5, bottom], [end + 9, bottom + 7], [start - 1, bottom + 7]];
      const lower = issue?.answer ? foldY + responseHead.height + issue.answer.height + 24 : 0;
      const issueTop = [[start - 2, questionY + 10], [end - 8, questionY], [end, questionY + 6],
        [end, foldY - 7], [start - 2, foldY + 6]];
      const issueBottom = [[start - 2, foldY + 6], [end, foldY - 7], [end, lower],
        [start + 7, lower], [start - 2, lower - 8]];
      return <g key={index}>
        <path d={panel(outline.map(([u, v]) => [u + 6, v + 4]))} fill={mixHex(ink, colors.surface, 0.63)} />
        <path d={panel(outline)} fill={reasonFill} stroke={mixHex(ink, colors.surface, 0.45)} strokeWidth={1.1} />
        <path d={panel(crest)} fill={ink} fillOpacity={0.3} />
        <path d={panel(corner)} fill={mixHex(ink, colors.surface, 0.63)} />
        <TextLines x={start + BRIDGE.inset} y={top + 17} textLines={title} textColor={colors.strong} />
        <TextLines x={start + BRIDGE.inset} y={top + title.height + 27} textLines={evidence} textColor={evidenceInk} />
        {issue && <g>
          <path d={`M${seamX} ${seamY} C${end + 24} ${seamY} ${end + 22} ${questionY + 3} ${end - 8} ${questionY}`}
            fill="none" stroke={routeInk} strokeWidth={1.5} />
          <circle cx={seamX} cy={seamY} r={3.3} fill={colors.surface} stroke={seamInk} strokeWidth={1.15} />
          {issue.answer && <path d={panel(issueBottom.map(([u, v]) => [u + 4, v + 3]))} fill={mixHex(ink, colors.surface, 0.75)} />}
          <path d={panel(issueTop)} fill={issueFill} stroke={mixHex(issueInk, colors.surface, 0.42)} strokeWidth={1} />
          {issue.answer && <>
            <path d={panel(issueBottom)} fill={responseFill} stroke={mixHex(ink, colors.surface, 0.54)} strokeWidth={1} />
            <Connector x1={start - 1} x2={end - 1} y1={foldY + 6} y2={foldY - 7}
              color={mixHex(ink, colors.muted, 0.45)} lineWidth={1.05} />
          </>}
          <TextLines x={start + 11} y={questionY + 16} textLines={challengeHead} textColor={challengeInk} />
          <TextLines x={start + 11} y={questionY + 20 + challengeHead.height} textLines={issue.question} textColor={colors.strong} />
          {issue.answer && <>
            <TextLines x={start + 11} y={foldY + 12} textLines={responseHead} textColor={responseInk} />
            <TextLines x={start + 11} y={foldY + responseHead.height + 16} textLines={issue.answer} textColor={colors.strong} />
          </>}
        </g>}
      </g>;
    })}
    <Connector x1={BRIDGE.pad} x2={layout.width - BRIDGE.pad} y1={footer - 6} y2={footer - 6} lineWidth={1} />
    <rect x={BRIDGE.pad} y={footer + 7} width={9} height={9} rx={2}
      fill={mixHex(inks[0], colors.surface, 0.73)} stroke={inks[0]} strokeWidth={0.8} />
    <TextLines x={BRIDGE.pad + 15} y={footer + 4} textLines={evidenceHead} textColor={colors.muted} />
  </g>;
}
