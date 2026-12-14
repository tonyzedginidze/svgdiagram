import { randomLcg } from "d3-random";

// The one source of randomness for layouts: a generator of numbers in [0, 1) that repeats exactly for a seed, so a
// render never changes between runs. Nothing in a layout calls Math.random.
export function seededRandom(seed = 1) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError("A random seed must be a whole number from 0 to 4294967295");
  return randomLcg(seed);
}
