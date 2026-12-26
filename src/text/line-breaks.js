const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
export const graphemes = text => Array.from(segmenter.segment(text), ({ segment }) => segment);

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\u3000-\u303f\u30a0-\u30ff\uff01-\uffef]/u;
const HAN_OR_KANA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HANGUL = /\p{Script=Hangul}/u;
const OPEN = /^[\p{Ps}\p{Pi}\p{Sc}˙]/u;
const CLOSE = /^[\p{Pe}\p{Pf}、。，．！？：；・･､｡,.!?:;…‥％%‰°℃℉々〻ゝゞヽヾーｰ〜～ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶｧｨｩｪｫｯｬｭｮˉˊˋˇ]/u;
const NUMERIC_SUFFIX = /^[年月日时時分秒元円万萬亿億兆倍년월일시분초원만억조배개명건회]/u;
const CURRENCY_PAIR = /^(?:[美欧歐日港澳加新韩韓台臺]元|英[镑鎊]|日[圆圓]|[台臺][币幣]|[만억조]원|ドル)$/u;
const CURRENCY_NAME = /^(?:人民[币幣]|新[台臺][幣币])$/u;
const NONBREAKING_SPACE = /[\u00a0\u2007\u202f]/u;
const WORD_SEPARATOR = /[^\S\u00a0\u2007\u202f]+/u;

export const hasCjk = text => CJK.test(text);
export const hasHangul = text => HANGUL.test(text);
// Some layouts reserve a complete name or phrase before deciding where to
// wrap it. Nonbreaking separators inside a number belong to the same group.
export const spaceSeparatedWords = text => text.split(WORD_SEPARATOR);

// Chinese and Japanese allow breaks between characters. Keep opening marks with the following
// grapheme, trailing marks and small kana with the preceding one, and Western runs intact.
function canBreak(left, right, space, splitHangul) {
  if (NONBREAKING_SPACE.test(left) || NONBREAKING_SPACE.test(right)) return false;
  if (OPEN.test(left) || CLOSE.test(right)) return false;
  if (/\p{Nd}/u.test(left) && NUMERIC_SUFFIX.test(right)) return false;
  if (space) return true;
  if (CURRENCY_PAIR.test(left + right)) return false;
  if (/[，．]/u.test(left) && /\p{Nd}/u.test(right)) return false;
  return HAN_OR_KANA.test(left) || HAN_OR_KANA.test(right)
    || (splitHangul && (HANGUL.test(left) || HANGUL.test(right)))
    || OPEN.test(right) || (CJK.test(left) && CLOSE.test(left));
}

// Each unit carries the separator to use when it continues a line. A new line always starts
// with its own text, so no spaces are invented around Han, kana or embedded Latin words.
export function lineUnits(paragraph, splitHangul = false) {
  if (!hasCjk(paragraph)) return spaceSeparatedWords(paragraph).filter(Boolean).map(text => ({ text, space: " " }));
  const units = [];
  let previous = "";
  let space = "";
  for (const { segment, index } of segmenter.segment(paragraph)) {
    if (WORD_SEPARATOR.test(segment)) {
      space = segment === "\u3000" ? segment : " ";
      continue;
    }
    const insideCurrency = /[民币幣台臺]/u.test(segment)
      && (CURRENCY_NAME.test(paragraph.slice(index - 1, index + 2)) || CURRENCY_NAME.test(paragraph.slice(index - 2, index + 1)));
    if (!previous || (!insideCurrency && canBreak(previous, segment, space, splitHangul))) units.push({ text: segment, space });
    else units.at(-1).text += space + segment;
    previous = segment;
    space = "";
  }
  return units;
}

export function wrappingWords(text) {
  if (!hasCjk(text)) return spaceSeparatedWords(text);
  return text.split("\n").flatMap(paragraph => lineUnits(paragraph, true).map(unit => unit.text));
}
