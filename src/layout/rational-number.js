export function rationalNumber(numerator, denominator, exponent = 0) {
  if (typeof numerator !== "bigint" || typeof denominator !== "bigint" || denominator <= 0n || !Number.isSafeInteger(exponent)) throw new TypeError("A rational conversion needs integer coefficients, a positive denominator and a safe integer decimal exponent");
  if (numerator === 0n) return 0;
  const sign = numerator < 0n ? -1 : 1;
  numerator = numerator < 0n ? -numerator : numerator;
  if (exponent >= 0) numerator *= 10n ** BigInt(exponent);
  else denominator *= 10n ** BigInt(-exponent);
  let binaryExponent = numerator.toString(2).length - denominator.toString(2).length;
  const belowPower = binaryExponent >= 0 ? numerator < denominator << BigInt(binaryExponent) : numerator << BigInt(-binaryExponent) < denominator;
  if (belowPower) binaryExponent--;
  if (binaryExponent > 1023) return sign * Infinity;
  const step = Math.max(binaryExponent - 52, -1074);
  const scaledNumerator = step < 0 ? numerator << BigInt(-step) : numerator;
  const scaledDenominator = step > 0 ? denominator << BigInt(step) : denominator;
  let significand = scaledNumerator / scaledDenominator;
  const remainder = scaledNumerator % scaledDenominator;
  if (2n * remainder > scaledDenominator || (2n * remainder === scaledDenominator && significand % 2n)) significand++;
  return sign * Number(significand) * 2 ** step;
}

