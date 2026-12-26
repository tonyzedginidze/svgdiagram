import { graphemes, hasCjk, hasHangul, lineUnits } from "./line-breaks.js";
import { TextFitError } from "./text-fit-error.js";

function breakWord(word, maxWidth, style, measureText) {
  const pieces = [];
  let piece = "";
  for (const character of graphemes(word)) {
    const candidate = piece + character;
    if (measureText(candidate, style) <= maxWidth) piece = candidate;
    else {
      if (!piece || measureText(character, style) > maxWidth) throw new TextFitError(`"${character}" cannot fit in a ${maxWidth}px line`);
      pieces.push(piece);
      piece = character;
    }
  }
  return piece ? [...pieces, piece] : pieces;
}

// A word's break opportunities fall after hyphens and slashes: "ci/cd-ready" becomes ["ci/", "cd-", "ready"].
const segmentsOf = (word) => word.match(/[^-/]*[-/]+|[^-/]+$/g);

const ELLIPSIS = "\u2026";

// Keeps the first maxLines lines, ending the last with an ellipsis that still fits maxWidth by dropping characters.
function truncateLines(lines, maxLines, maxWidth, style, measureText, cjk) {
  if (lines.length <= maxLines) return lines;
  const last = lines[maxLines - 1];
  const pieces = cjk ? lineUnits(last, true).map(({ text, space }, index) => (index ? space : "") + text) : graphemes(last);
  const ending = () => `${pieces.join("").trimEnd()}${ELLIPSIS}`;
  if (maxWidth !== undefined) {
    while (pieces.length && measureText(ending(), style) > maxWidth) pieces.pop();
    if (!pieces.length && measureText(ELLIPSIS, style) > maxWidth) throw new TextFitError(`The ellipsis is wider than the ${maxWidth}px line`);
  }
  return [...lines.slice(0, maxLines - 1), ending()];
}

const LONG_WORD_MODES = Object.freeze(["reject", "segments", "break"]);

// Greedy measured wrapping. A word wider than the line is rejected; with longWords "segments" it splits after its
// hyphens and slashes and a segment still too wide is rejected; with "break" that segment also breaks by character. With
// maxLines, text past that many lines is cut and the last line ends with an ellipsis.
export function wrapText(text, { maxWidth, style, measureText, longWords = "reject", maxLines }) {
  if (!LONG_WORD_MODES.includes(longWords)) throw new RangeError(`Unsupported longWords mode: ${longWords}`);
  if (maxLines !== undefined && (!Number.isInteger(maxLines) || maxLines < 1)) throw new RangeError("maxLines must be a positive whole number");
  const lines = [];
  for (const paragraph of String(text ?? "").split("\n")) {
    let words = lineUnits(paragraph);
    const cjk = hasCjk(paragraph);
    if (!words.length) continue;
    if (maxWidth === undefined) {
      lines.push(words.map(({ text, space }, index) => (index ? space : "") + text).join(""));
      continue;
    }
    // Break Korean at spaces when possible. A long word can still wrap between
    // syllable blocks, respecting the same punctuation and price boundaries.
    if (hasHangul(paragraph)) {
      words = words.flatMap(word => {
        if (!hasHangul(word.text) || measureText(word.text, style) <= maxWidth) return [word];
        const parts = lineUnits(word.text, true);
        parts[0].space = word.space;
        return parts;
      });
    }
    let line = "";
    for (const { text: word, space } of words) {
      const wordWidth = measureText(word, style);
      if (wordWidth > maxWidth) {
        const protectedRun = cjk && (hasCjk(word) || /[\p{Nd}\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Sc}]/u.test(word));
        if (longWords === "reject" || protectedRun) {
          throw new TextFitError(`Unbreakable word "${word}" (${wordWidth.toFixed(1)}px) exceeds available width of ${maxWidth}px`);
        }
        segmentsOf(word).forEach((segment, index) => {
          const candidate = line ? `${line}${index ? "" : space}${segment}` : segment;
          if (measureText(candidate, style) <= maxWidth) {
            line = candidate;
            return;
          }
          if (line) lines.push(line);
          const segmentWidth = measureText(segment, style);
          if (longWords === "segments" && segmentWidth > maxWidth) {
            const part = segment === word ? `Word "${word}" is` : `Word "${word}" splits at its hyphens and slashes, but "${segment}" is`;
            throw new TextFitError(`${part} ${segmentWidth.toFixed(1)}px wide, wider than the ${maxWidth}px line; widen the line or shorten the word`);
          }
          const pieces = segmentWidth <= maxWidth ? [segment] : breakWord(segment, maxWidth, style, measureText);
          lines.push(...pieces.slice(0, -1));
          line = pieces.at(-1);
        });
        continue;
      }
      const candidate = line ? `${line}${space}${word}` : word;
      if (!line || measureText(candidate, style) <= maxWidth) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  return maxLines === undefined ? lines : truncateLines(lines, maxLines, maxWidth, style, measureText, hasCjk(text));
}
