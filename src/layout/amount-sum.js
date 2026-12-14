function sumParts(parts) {
  const exponent = Math.min(...parts.map((part) => part.exponent));
  const coefficient = parts.reduce((sum, part) => sum + part.coefficient * 10n ** BigInt(part.exponent - exponent), 0n);
  return { coefficient, exponent };
}

export function decimalSum(values) {
  if (!Array.isArray(values) || !values.length || values.some((value) => !Number.isFinite(value))) throw new TypeError("An amount sum needs finite numbers");
  const parts = values.map((value) => {
    const [mantissa, exponent = "0"] = String(value).split("e");
    const [integer, fraction = ""] = mantissa.split(".");
    return { coefficient: BigInt(integer + fraction), exponent: Number(exponent) - fraction.length };
  });
  return sumParts(parts);
}

export function decimalIntegerGrid(values) {
  if (!Array.isArray(values) || !values.length) throw new TypeError("A decimal integer grid needs nonempty finite numbers");
  const parts = values.map(value => decimalSum([value]));
  const exponent = Math.min(...parts.map(part => part.exponent));
  return { exponent, values: parts.map(part => part.coefficient * 10n ** BigInt(part.exponent - exponent)) };
}

// Add decimal representations before converting the final total to a Number, retaining small changes through cancellation.
export function sumAmounts(values) {
  const { coefficient, exponent } = decimalSum(values);
  return Number(`${coefficient}e${exponent}`);
}

export function sumAmountProducts(terms) {
  if (!Array.isArray(terms) || !terms.length) throw new TypeError("An amount product sum needs nonempty finite-number terms");
  const products = terms.map((factors) => {
    if (!Array.isArray(factors) || !factors.length) throw new TypeError("An amount product sum needs nonempty finite-number terms");
    return factors.map((value) => decimalSum([value])).reduce((product, part) => ({ coefficient: product.coefficient * part.coefficient, exponent: product.exponent + part.exponent }), { coefficient: 1n, exponent: 0 });
  });
  const { coefficient, exponent } = sumParts(products);
  return Number(`${coefficient}e${exponent}`);
}

export function equalAmountSums(left, right) {
  const a = decimalSum(left), b = decimalSum(right);
  const exponent = Math.min(a.exponent, b.exponent);
  return a.coefficient * 10n ** BigInt(a.exponent - exponent) === b.coefficient * 10n ** BigInt(b.exponent - exponent);
}

