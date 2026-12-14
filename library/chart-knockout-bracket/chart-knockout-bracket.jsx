import React from "react";
import {
  Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, badgeDimensions, evenCeil, markerExtent, measureLines,
  roundCoordinate, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Each slot holds one entrant in one round: its name wrapped to name px in bodyStrong at the outer edge, its score in that
// round's match in smallStrong at the inner edge (toward the final), scoreGap px apart, inside padX and padY.
const SLOT = Object.freeze({ name: 120, padX: 10, padY: 7, scoreGap: 12 });
// The two slots of a first-round pair sit pair px apart; neighbouring pairs sit group px apart.
const PITCH = Object.freeze({ pair: 8, group: 20 });
// Every round is a lane padX px wider than its slots on each side, its header padTop below the lane's top edge and the
// slots headerGap below the header, padBottom px of lane under the lowest part. Lanes stand gap px apart, each match's
// junction on the middle of the gap. A header wraps at header px.
const LANE = Object.freeze({ padX: 10, padTop: 10, headerGap: 10, padBottom: 12, gap: 32, header: 160 });
// The two finalists face each other gap px apart in the centre lane; their runs drop drop px below them to the final's
// marker, and the champion card hangs cardGap px under the marker.
const FINAL = Object.freeze({ gap: 24, drop: 22, cardGap: 16, marker: "md" });
// The run each entrant draws toward the centre: lineWidth of an eliminated run, an advancing run and the champion's run,
// each round already won adding step, so a run thickens as its entrant goes further. The champion's run rides on a tint
// casing px wider. Elbows round by radius. An eliminated run stops stop px short of the winner's turn in a dot of dot px.
const RUN = Object.freeze({ eliminated: 1.5, advanced: 2, champion: 2.5, step: 0.5, casing: 5, radius: 10, stop: 7, dot: 7 });
// The champion card: a badge, then its eyebrow and name wrapped at text px, gap px after the badge, inside padX and padY.
const CHAMPION = Object.freeze({ badge: "md", icon: "tabler:trophy", padX: 14, padY: 12, gap: 12, text: 200 });

const half = (list) => list.length / 2;

// The entrants of every round in slot order, round 0 being the supplied entrants: each match of a round pairs two
// neighbouring slots of the round before, its winner taking the next round's slot. The last round holds the champion.
// Throws a TypeError naming the match whose winner is not one of its two entrants.
export function bracketRounds(entrants, matches) {
  const rounds = [entrants.map((entrant) => entrant.name)];
  const results = [];
  let next = 0;
  while (rounds.at(-1).length > 1) {
    const previous = rounds.at(-1), round = [], played = [];
    for (let index = 0; index < previous.length; index += 2) {
      const match = matches[next], pair = [previous[index], previous[index + 1]];
      if (!pair.includes(match.winner)) {
        throw new TypeError(`matches[${next}].winner must be ${pair[0]} or ${pair[1]}, the two entrants of that match, not ${match.winner}`);
      }
      round.push(match.winner);
      played.push({ ...match, pair });
      next += 1;
    }
    rounds.push(round);
    results.push(played);
  }
  return { rounds, results, champion: rounds.at(-1)[0] };
}

export function layoutKnockoutBracket({ entrants, matches, roundLabels, championLabel }, measureText) {
  const { rounds, results, champion } = bracketRounds(entrants, matches);
  const count = results.length, finalRound = count - 1;
  const scored = matches[0].matchScores !== undefined;

  // One measured slot per entrant per round it played, in the round's slot order, with its score in that match.
  const played = results.map((round) => round.flatMap((match) => match.pair.map((name) => {
    const won = name === match.winner;
    const score = won ? match.matchScores?.winnerScore : match.matchScores?.loserScore;
    return {
      name, won, champion: name === champion,
      block: wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: SLOT.name, wordCap: Infinity, measureText }),
      ...(score !== undefined && { score: measureLines([score], { style: TYPE_SCALE.smallStrong, measureText }) }),
    };
  })));
  const all = played.flat();
  const scoreWidth = Math.max(0, ...all.map((slot) => slot.score?.width ?? 0));
  const nameWidth = Math.max(...all.map((slot) => slot.block.width));
  const slotWidth = evenCeil(nameWidth + (scored ? SLOT.scoreGap + scoreWidth : 0) + SLOT.padX * 2);
  const slotHeight = evenCeil(Math.max(...all.map((slot) => Math.max(slot.block.height, slot.score?.height ?? 0))) + SLOT.padY * 2);

  const headers = roundLabels.map((label) => wrapEyebrow(label, { maxWidth: LANE.header, wordCap: Infinity, measureText }));
  const headerHeight = Math.max(...headers.map((header) => header.height));

  const badge = badgeDimensions(CHAMPION.badge).badgeSize;
  const eyebrow = wrapEyebrow(championLabel, { maxWidth: CHAMPION.text, wordCap: Infinity, measureText });
  const championName = wrapLines(champion, { style: TYPE_SCALE.title, maxWidth: CHAMPION.text, wordCap: Infinity, measureText });
  const championText = { width: Math.max(eyebrow.width, championName.width), height: eyebrow.height + championName.height };
  const cardWidth = evenCeil(CHAMPION.padX * 2 + badge + CHAMPION.gap + championText.width);
  const cardHeight = evenCeil(CHAMPION.padY * 2 + Math.max(badge, championText.height));

  const laneWidth = evenCeil(Math.max(slotWidth, ...headers.slice(0, finalRound).map((header) => header.width)) + LANE.padX * 2);
  const centerWidth = evenCeil(Math.max(slotWidth * 2 + FINAL.gap, cardWidth, headers[finalRound].width) + LANE.padX * 2);
  const sideWidth = finalRound * (laneWidth + LANE.gap);
  const width = sideWidth * 2 + centerWidth;
  const centerX = sideWidth, middle = width / 2;
  const sideLaneX = (side, round) => (side === 0 ? round * (laneWidth + LANE.gap) : width - (round + 1) * laneWidth - round * LANE.gap);
  const slotsTop = LANE.padTop + headerHeight + LANE.headerGap;

  // Slot rectangles round by round: first-round slots stacked in pairs, every later slot centred on the two it follows;
  // a side lane's slots centred in it, the finalists facing each other across the centre.
  const slots = [];
  played.forEach((round, roundIndex) => {
    const perSide = half(round);
    slots.push(round.map((slot, index) => {
      const side = index < perSide ? 0 : 1, position = index % perSide;
      const centerY = roundIndex === 0
        ? slotsTop + position * (slotHeight + PITCH.pair) + Math.floor(position / 2) * (PITCH.group - PITCH.pair) + slotHeight / 2
        : (slots[roundIndex - 1][index * 2].centerY + slots[roundIndex - 1][index * 2 + 1].centerY) / 2;
      const x = roundIndex === finalRound
        ? (side === 0 ? middle - FINAL.gap / 2 - slotWidth : middle + FINAL.gap / 2)
        : sideLaneX(side, roundIndex) + (laneWidth - slotWidth) / 2;
      return { ...slot, side, centerY, x: roundCoordinate(x), y: roundCoordinate(centerY - slotHeight / 2) };
    }));
  });
  const bracketBottom = Math.max(...slots[0].map((slot) => slot.y + slotHeight));

  // The final: both finalists' runs drop from their slots and meet at the marker; the champion's run falls to the card.
  const finalists = slots[finalRound];
  const knot = { x: roundCoordinate(middle), y: roundCoordinate(finalists[0].y + slotHeight + FINAL.drop) };
  const reach = markerExtent(FINAL.marker);
  const card = { x: roundCoordinate(middle - cardWidth / 2), y: roundCoordinate(knot.y + reach + FINAL.cardGap), width: cardWidth, height: cardHeight };
  const height = evenCeil(Math.max(bracketBottom, card.y + cardHeight) + LANE.padBottom);

  const lanes = [
    ...[0, 1].flatMap((side) => Array.from({ length: finalRound }, (_, round) => ({ x: sideLaneX(side, round), width: laneWidth, header: headers[round] }))),
    { x: centerX, width: centerWidth, header: headers[finalRound] },
  ].map((lane) => ({ ...lane, y: 0, height, headerAt: [roundCoordinate(lane.x + lane.width / 2), LANE.padTop] }));

  const lineWidth = (slot, roundIndex) => (slot.champion ? RUN.champion : slot.won ? RUN.advanced : RUN.eliminated) + roundIndex * RUN.step;
  const runs = [];
  slots.slice(0, finalRound).forEach((round, roundIndex) => {
    round.forEach((slot, index) => {
      const inward = slot.side === 0 ? 1 : -1;
      const exitX = slot.side === 0 ? slot.x + slotWidth : slot.x;
      const laneEdge = slot.side === 0 ? sideLaneX(0, roundIndex) + laneWidth : sideLaneX(1, roundIndex);
      const junctionX = laneEdge + inward * LANE.gap / 2;
      const target = slots[roundIndex + 1][Math.floor(index / 2)];
      const toward = Math.sign(target.centerY - slot.centerY);
      const start = [exitX, slot.centerY], turn = [junctionX, slot.centerY];
      if (slot.won) {
        const entryX = target.side === 0 ? target.x : target.x + slotWidth;
        runs.push({ slot, lineWidth: lineWidth(slot, roundIndex), points: [start, turn, [junctionX, target.centerY], [entryX, target.centerY]] });
      } else {
        runs.push({ slot, lineWidth: lineWidth(slot, roundIndex), points: [start, turn, [junctionX, target.centerY - toward * RUN.stop]], dot: true });
      }
    });
  });
  finalists.forEach((slot) => {
    const dropX = roundCoordinate(slot.x + slotWidth / 2);
    const endX = slot.side === 0 ? knot.x - reach : knot.x + reach;
    runs.push({ slot, lineWidth: lineWidth(slot, finalRound), points: [[dropX, slot.y + slotHeight], [dropX, knot.y], [endX, knot.y]] });
  });
  const crown = { lineWidth: RUN.champion + count * RUN.step, x: knot.x, y1: knot.y + reach, y2: card.y };

  const roundedRuns = runs.map((run) => ({ ...run, points: run.points.map((point) => point.map(roundCoordinate)) }));
  const order = (run) => (run.slot.champion ? 2 : run.slot.won ? 1 : 0);
  return {
    width, height, slotWidth, slotHeight, lanes, slots: slots.flat(), knot, card, crown,
    runs: roundedRuns.sort((a, b) => order(a) - order(b)),
    champion: { eyebrow, name: championName, badge, text: championText },
  };
}

function SlotCard({ slot, width, height, accent }) {
  const theme = useTheme();
  const { colors } = theme;
  const fill = slot.champion ? accentTint(accent, theme) : colors.surface;
  const ink = slot.champion ? accentShade(accent, theme) : slot.won ? colors.strong : colors.muted;
  const outer = slot.side === 0;
  const nameX = outer ? slot.x + SLOT.padX : slot.x + width - SLOT.padX;
  const scoreX = outer ? slot.x + width - SLOT.padX : slot.x + SLOT.padX;
  return <g>
    <Surface x={slot.x} y={slot.y} width={width} height={height} fill={fill} border={slot.won && !slot.champion ? undefined : false} />
    <TextLines textLines={slot.block} x={nameX} y={roundCoordinate(slot.y + (height - slot.block.height) / 2)} anchor={outer ? "start" : "end"} textColor={ink} />
    {slot.score && <TextLines textLines={slot.score} x={scoreX} y={roundCoordinate(slot.y + (height - slot.score.height) / 2)} anchor={outer ? "end" : "start"} textColor={slot.champion ? ink : colors.muted} />}
  </g>;
}

function RunLine({ run, accent }) {
  const theme = useTheme();
  const { colors } = theme;
  const color = run.slot.champion ? accent : run.slot.won ? colors.muted : colors.line;
  const shape = { route: "orthogonal", points: run.points, radius: RUN.radius };
  return <g>
    {run.slot.champion && <Connector {...shape} color={accentTint(accent, theme)} lineWidth={run.lineWidth + RUN.casing} cap="round" />}
    <Connector {...shape} color={color} lineWidth={run.lineWidth} {...(run.dot && { head: { length: RUN.dot, halfWidth: RUN.dot }, headStyle: "dot" })} />
  </g>;
}

export function KnockoutBracketBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const { card, champion, crown } = layout;
  const textX = card.x + CHAMPION.padX + champion.badge + CHAMPION.gap;
  const textY = roundCoordinate(card.y + (card.height - champion.text.height) / 2);
  return <g>
    {layout.lanes.map((lane) => <g key={`${lane.x}`}>
      <Surface x={lane.x} y={lane.y} width={lane.width} height={lane.height} fill={colors.soft} border={false} />
      <TextLines textLines={lane.header} x={lane.headerAt[0]} y={lane.headerAt[1]} anchor="middle" textColor={colors.muted} />
    </g>)}
    {layout.runs.map((run) => <RunLine key={run.points.flat().join(",")} run={run} accent={accent} />)}
    <Connector x1={crown.x} y1={crown.y1} x2={crown.x} y2={crown.y2} color={accentTint(accent, theme)} lineWidth={crown.lineWidth + RUN.casing} />
    <Connector x1={crown.x} y1={crown.y1} x2={crown.x} y2={crown.y2} color={accent} lineWidth={crown.lineWidth} />
    {layout.slots.map((slot) => <SlotCard key={`${slot.x},${slot.y}`} slot={slot} width={layout.slotWidth} height={layout.slotHeight} accent={accent} />)}
    <Marker x={layout.knot.x} y={layout.knot.y} size={FINAL.marker} color={accent} />
    <Surface x={card.x} y={card.y} width={card.width} height={card.height} fill={accentTint(accent, theme)} border={false} />
    <Badge x={card.x + CHAMPION.padX} y={roundCoordinate(card.y + (card.height - champion.badge) / 2)} size={CHAMPION.badge} icon={CHAMPION.icon} color={accent} />
    <TextLines textLines={champion.eyebrow} x={textX} y={textY} textColor={accentShade(accent, theme)} />
    <TextLines textLines={champion.name} x={textX} y={textY + champion.eyebrow.height} textColor={colors.strong} />
  </g>;
}
