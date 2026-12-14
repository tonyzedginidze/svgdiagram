const unicodeEscape = text => text.split('').map(character => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`).join('');

export function quotedText(value) {
  if (typeof value !== 'string') throw new TypeError('Quoted text must be an exact string');
  return JSON.stringify(value)
    .replace(/(?! )[\p{Cc}\p{Cf}\p{Zs}\p{Zl}\p{Zp}]/gu, unicodeEscape)
    .replace(/ {2,}/g, unicodeEscape);
}
