const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
export const graphemes = text => Array.from(segmenter.segment(text), ({ segment }) => segment);

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\u30a0-\u30ff\uff01-\uffef]/u;
const IDEOGRAPH_OR_KANA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const OPEN = /^[\p{Ps}\p{Pi}\p{Sc}]/u;
const CLOSE = /^[\p{Pe}\p{Pf}、。，．！？：；・･､｡,.!?:;…‥％%‰°℃℉々〻ゝゞヽヾーｰ〜～ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶｧｨｩｪｫｯｬｭｮ]/u;
const NUMERIC_SUFFIX = /^[年月日时時分秒元円万萬亿億兆倍]/u;
// A break inside a currency name can leave a lone 元 on the next line of a price.
const CURRENCY_PAIR = /^(?:[美欧日港澳加新韩台]元|英镑|日圆|ドル)$/u;
const NONBREAKING_SPACE = /[\u00a0\u2007\u202f]/u;
const WORD_SEPARATOR = /[^\S\u00a0\u2007\u202f]+/u;

export const hasCjk = text => CJK.test(text);

// Chinese and Japanese allow breaks between characters. Keep opening marks with the following
// grapheme, trailing marks and small kana with the preceding one, and Western runs intact.
function canBreak(left, right, space) {
  if (NONBREAKING_SPACE.test(left) || NONBREAKING_SPACE.test(right)) return false;
  if (OPEN.test(left) || CLOSE.test(right)) return false;
  if (/\p{Nd}/u.test(left) && NUMERIC_SUFFIX.test(right)) return false;
  if (space) return true;
  if (CURRENCY_PAIR.test(left + right)) return false;
  if (/[，．]/u.test(left) && /\p{Nd}/u.test(right)) return false;
  return IDEOGRAPH_OR_KANA.test(left) || IDEOGRAPH_OR_KANA.test(right)
    || OPEN.test(right) || (CJK.test(left) && CLOSE.test(left));
}

// Each unit carries the separator to use when it continues a line. A new line always starts
// with its own text, so no spaces are invented around Han, kana or embedded Latin words.
export function lineUnits(paragraph) {
  if (!hasCjk(paragraph)) return paragraph.split(WORD_SEPARATOR).filter(Boolean).map(text => ({ text, space: " " }));
  const units = [];
  let previous = "";
  let space = "";
  for (const { segment, index } of segmenter.segment(paragraph)) {
    if (WORD_SEPARATOR.test(segment)) {
      space = segment === "\u3000" ? segment : " ";
      continue;
    }
    const insideYuan = (segment === "民" && paragraph.startsWith("人民币", index - 1))
      || (segment === "币" && paragraph.startsWith("人民币", index - 2));
    if (!previous || (!insideYuan && canBreak(previous, segment, space))) units.push({ text: segment, space });
    else units.at(-1).text += space + segment;
    previous = segment;
    space = "";
  }
  return units;
}

export function wrappingWords(text) {
  if (!hasCjk(text)) return text.split(WORD_SEPARATOR);
  return text.split("\n").flatMap(paragraph => lineUnits(paragraph).map(unit => unit.text));
}
