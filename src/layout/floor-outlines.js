export function cutCornerBar(start, end, back, front, cut) {
  const { frontLeft, frontRight, backLeft, backRight } = cut;
  const corners = [frontLeft, frontRight, backLeft, backRight];
  if (![start, end, back, front, ...corners].every(Number.isFinite) || start >= end || back >= front || corners.some((size) => size < 0)) {
    throw new TypeError("A cut-corner bar needs finite increasing bounds and nonnegative corner cuts");
  }
  return [
    [start, back + backLeft], [start, front - frontLeft], [start + frontLeft, front], [end - frontRight, front],
    [end, front - frontRight], [end, back + backRight], [end - backRight, back], [start + backLeft, back],
  ].filter(([along, depth], index, points) => {
    const [nextAlong, nextDepth] = points[(index + 1) % points.length];
    return along !== nextAlong || depth !== nextDepth;
  });
}

export function floorChannelOutline(path, width) {
  if (!Array.isArray(path) || path.length < 2 || !path.every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) || !Number.isFinite(width) || width <= 0) {
    throw new TypeError("A floor channel needs at least two finite points and a positive width");
  }
  const directions = path.slice(1).map(([u, v], index) => {
    const [fromU, fromV] = path[index], length = Math.hypot(u - fromU, v - fromV);
    if (!Number.isFinite(length) || !length) throw new TypeError("A floor channel's consecutive points must be distinct with a finite distance");
    return [(u - fromU) / length, (v - fromV) / length];
  });
  const offsets = path.map(([u, v], index) => {
    const [inU, inV] = directions[Math.max(0, index - 1)], [outU, outV] = directions[Math.min(directions.length - 1, index)];
    const [sumU, sumV] = [inU + outU, inV + outV], length = Math.hypot(sumU, sumV);
    if (!length) throw new TypeError("A floor channel must not reverse direction at a corner");
    const [normalU, normalV] = [-sumV / length, sumU / length], reach = width / 2 / (normalU * -inV + normalV * inU);
    const pair = [[u + normalU * reach, v + normalV * reach], [u - normalU * reach, v - normalV * reach]];
    if (!pair.flat().every(Number.isFinite)) throw new TypeError("A floor channel's mitred corners must remain finite");
    return pair;
  });
  return [...offsets.map(([left]) => left), ...offsets.map(([, right]) => right).reverse()];
}
