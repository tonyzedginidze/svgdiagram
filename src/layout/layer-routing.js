// Helpers for orthogonal links between rows or columns of nodes: ports spread along a node's side, and tracks that keep
// parallel runs through a shared gap apart.

// Offsets from a side's center for count ports, spread evenly over share of the side's length and rounded to whole pixels.
export function spreadPorts(count, length, share = 0.6) {
  if (count <= 1) return count ? [0] : [];
  const span = length * share;
  return Array.from({ length: count }, (_, index) => Math.round(-span / 2 + (span * index) / (count - 1)));
}

// First-fit tracks for intervals ([start, end] along the gap) in the order given: an interval takes the lowest track
// whose intervals it does not touch. Returns each interval's track and the number of tracks used.
export function assignTracks(intervals, clearance = 0) {
  const tracks = [];
  const assigned = intervals.map(([start, end]) => {
    const [low, high] = [Math.min(start, end), Math.max(start, end)];
    let track = tracks.findIndex((spans) => spans.every(([a, b]) => high + clearance < a || b + clearance < low));
    if (track === -1) track = tracks.push([]) - 1;
    tracks[track].push([low, high]);
    return track;
  });
  return { tracks: assigned, count: tracks.length };
}
