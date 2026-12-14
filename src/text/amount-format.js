function requireAmount(value) {
  if (!Number.isFinite(value)) throw new TypeError("An amount must be a finite number");
  return String(value);
}

// Formats every amount with exactly its own supplied decimals ($24.6B beside $0.42B, never $24.60B), its prefix
// attached ($1,200), and its suffix attached when it is one character (40%, 3.2k, 12M) or after a
// space when it is a word or a unit (12 ms, 4 users). A negative amount's sign leads its prefix (-$1,200). Scientific
// notation preserves extreme magnitudes without rounding.
export function amountFormatter(values, { prefix = "", suffix = "" } = {}) {
  if (!Array.isArray(values) || !values.length) throw new TypeError("Amount formatting needs at least one finite number");
  values.forEach(requireAmount);
  const unit = !suffix ? "" : suffix.length === 1 ? suffix : ` ${suffix}`;
  return (value) => {
    const signed = requireAmount(value);
    const sign = signed.startsWith("-") ? "-" : "";
    const text = signed.slice(sign.length);
    if (text.includes("e")) return `${sign}${prefix}${text}${unit}`;
    const [integer, fraction = ""] = text.split(".");
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${sign}${prefix}${grouped}${fraction ? `.${fraction}` : ""}${unit}`;
  };
}
