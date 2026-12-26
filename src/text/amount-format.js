function requireAmount(value) {
  if (!Number.isFinite(value)) throw new TypeError("An amount must be a finite number");
  return String(value);
}

// ICU versions disagree on four-digit Italian numbers. Keep 1073 ungrouped
// and 10.000 grouped in both rendered diagrams and browser tools.
export function localeNumberFormat(language = "en", options) {
  const italian = /^it(?:-IT)?$/i.test(language);
  return new Intl.NumberFormat(language, italian ? { useGrouping: "min2", ...options } : options);
}

// Group integer digits without rounding the supplied fraction, including sub-precision values.
const formats = new Map();

function numberFormat(language) {
  if (!language || language === "en") return null;
  if (!formats.has(language)) {
    const formatter = localeNumberFormat(language);
    const decimal = formatter.formatToParts(1.5).find(part => part.type === "decimal").value;
    const percent = localeNumberFormat(language, { style: "percent" }).formatToParts(1);
    const number = percent.findIndex(part => part.type === "integer");
    const before = percent.slice(0, number).map(part => part.value).join("");
    const after = percent.slice(number + 1).map(part => part.value).join("");
    formats.set(language, { formatter, decimal, before, after });
  }
  return formats.get(language);
}

// Insert a leading percent sign after a comparison or sign (Turkish "<%0,1", "-%25").
// Reformatting as a numeric percentage here would change the caller's scale and precision.
export function percentText(value, language) {
  const format = numberFormat(language);
  if (!format) return `${value}%`;
  return String(value).replace(/(?=\d)/, format.before) + format.after;
}

// Editable rates keep their original spelling. Accept exactly one percent sign,
// on either side of the amount, and read the value without changing the label.
export function percentageValue(text, maxDecimals = Infinity) {
  const parts = /^(%)?(\d{1,3})(?:[.,](\d+))?([ \u00a0\u202f]?%)?$/.exec(text);
  if (!parts) return null;
  const [, prefix, whole, decimals = "", suffix] = parts;
  if (Boolean(prefix) === Boolean(suffix) || decimals.length > maxDecimals) return null;
  return Number(decimals ? `${whole}.${decimals}` : whole);
}

// Derived measures have already chosen their precision and rounding. Preserve it, including
// inequality signs on tiny remainders. Only renderer-produced numbers go through this helper.
export function decimalText(value, language) {
  const format = numberFormat(language);
  const text = String(value);
  if (!format) return text;
  const decimal = text.replace(/(\d)\.(?=\d)/, "$1" + format.decimal);
  return /\d%$/.test(decimal) ? percentText(decimal.slice(0, -1), language) : decimal;
}

// Formats every amount with exactly its own supplied decimals ($24.6B beside $0.42B, never $24.60B), its prefix
// attached ($1,200), and its suffix attached when it is one character (40%, 3.2k, 12M) or after a
// space when it is a word or a unit (12 ms, 4 users). A negative amount's sign leads its prefix (-$1,200). Scientific
// notation preserves extreme magnitudes without rounding.
export function amountFormatter(values, { prefix = "", suffix = "" } = {}, language) {
  if (!Array.isArray(values) || !values.length) throw new TypeError("Amount formatting needs at least one finite number");
  values.forEach(requireAmount);
  const format = numberFormat(language);
  const unit = !suffix ? "" : suffix.length === 1 ? suffix : ` ${suffix}`;
  const withUnit = value => suffix === "%" ? percentText(value, language) : value + unit;
  return (value) => {
    const signed = requireAmount(value);
    const sign = signed.startsWith("-") ? "-" : "";
    const text = signed.slice(sign.length);
    if (text.includes("e")) return withUnit(`${sign}${prefix}${text}`);
    const [integer, fraction = ""] = text.split(".");
    const grouped = format ? format.formatter.format(BigInt(integer)) : integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return withUnit(`${sign}${prefix}${grouped}${fraction ? `${format?.decimal ?? "."}${fraction}` : ""}`);
  };
}
