function requireAmount(value) {
  if (!Number.isFinite(value)) throw new TypeError("An amount must be a finite number");
  return String(value);
}

// Group integer digits without rounding the supplied fraction, including sub-precision values.
const formats = new Map();

function numberFormat(language) {
  if (!language || language === "en") return null;
  if (!formats.has(language)) {
    const formatter = new Intl.NumberFormat(language);
    const decimal = formatter.formatToParts(1.5).find(part => part.type === "decimal").value;
    const percent = new Intl.NumberFormat(language, { style: "percent" }).formatToParts(1)
      .filter(part => part.type === "literal" || part.type === "percentSign").map(part => part.value).join("");
    formats.set(language, { formatter, decimal, percent });
  }
  return formats.get(language);
}

export function percentSign(language) {
  return numberFormat(language)?.percent ?? "%";
}

// Derived measures have already chosen their precision and rounding. Preserve it, including
// inequality signs on tiny remainders. Only renderer-produced numbers go through this helper.
export function decimalText(value, language) {
  const format = numberFormat(language);
  const text = String(value);
  if (!format) return text;
  return text.replace(/(\d)\.(?=\d)/, "$1" + format.decimal).replace(/(\d)%$/, "$1" + format.percent);
}

// Formats every amount with exactly its own supplied decimals ($24.6B beside $0.42B, never $24.60B), its prefix
// attached ($1,200), and its suffix attached when it is one character (40%, 3.2k, 12M) or after a
// space when it is a word or a unit (12 ms, 4 users). A negative amount's sign leads its prefix (-$1,200). Scientific
// notation preserves extreme magnitudes without rounding.
export function amountFormatter(values, { prefix = "", suffix = "" } = {}, language) {
  if (!Array.isArray(values) || !values.length) throw new TypeError("Amount formatting needs at least one finite number");
  values.forEach(requireAmount);
  const format = numberFormat(language);
  const unit = suffix === "%" && format ? format.percent : !suffix ? "" : suffix.length === 1 ? suffix : ` ${suffix}`;
  return (value) => {
    const signed = requireAmount(value);
    const sign = signed.startsWith("-") ? "-" : "";
    const text = signed.slice(sign.length);
    if (text.includes("e")) return `${sign}${prefix}${text}${unit}`;
    const [integer, fraction = ""] = text.split(".");
    const grouped = format ? format.formatter.format(BigInt(integer)) : integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${sign}${prefix}${grouped}${fraction ? `${format?.decimal ?? "."}${fraction}` : ""}${unit}`;
  };
}
