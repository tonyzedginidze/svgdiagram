// Circle packing: siblings packed by the front-chain method (each new circle is set tangent to two circles on the
// outer chain, nearest the cluster's center), then held in their smallest enclosing circle.

const TOUCH_TOLERANCE = 1e-6;
const ENCLOSE_STEPS = 80;

function placeTangent(b, a, c) {
  const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
  if (!d2) {
    c.x = a.x + c.r;
    c.y = a.y;
    return;
  }
  const a2 = (a.r + c.r) ** 2, b2 = (b.r + c.r) ** 2;
  if (a2 > b2) {
    const x = (d2 + b2 - a2) / (2 * d2), y = Math.sqrt(Math.max(0, b2 / d2 - x * x));
    c.x = b.x - x * dx - y * dy;
    c.y = b.y - x * dy + y * dx;
  } else {
    const x = (d2 + a2 - b2) / (2 * d2), y = Math.sqrt(Math.max(0, a2 / d2 - x * x));
    c.x = a.x + x * dx - y * dy;
    c.y = a.y + x * dy + y * dx;
  }
}

function overlaps(a, b) {
  const reach = a.r + b.r - TOUCH_TOLERANCE, dx = b.x - a.x, dy = b.y - a.y;
  return reach > 0 && reach * reach > dx * dx + dy * dy;
}

function chainScore(node) {
  const a = node.circle, b = node.next.circle, span = a.r + b.r;
  const x = (a.x * b.r + b.x * a.r) / span, y = (a.y * b.r + b.y * a.r) / span;
  return x * x + y * y;
}

const chainNode = (circle) => ({ circle, next: null, previous: null });

function reachFrom(circles, x, y) {
  return Math.max(...circles.map((circle) => Math.hypot(circle.x - x, circle.y - y) + circle.r));
}

function lowestAlong(low, high, cost) {
  for (let step = 0; step < ENCLOSE_STEPS; step += 1) {
    const first = low + (high - low) / 3, second = high - (high - low) / 3;
    if (cost(first) <= cost(second)) high = second;
    else low = first;
  }
  return (low + high) / 2;
}

// The smallest circle holding every circle: the farthest reach from a point is convex in that point, so a nested
// search over x and y finds its one minimum.
export function enclosingCircle(circles) {
  const left = Math.min(...circles.map((circle) => circle.x - circle.r)), right = Math.max(...circles.map((circle) => circle.x + circle.r));
  const top = Math.min(...circles.map((circle) => circle.y - circle.r)), bottom = Math.max(...circles.map((circle) => circle.y + circle.r));
  const bestY = (x) => lowestAlong(top, bottom, (y) => reachFrom(circles, x, y));
  const x = lowestAlong(left, right, (candidate) => reachFrom(circles, candidate, bestY(candidate)));
  const y = bestY(x);
  return { x, y, r: reachFrom(circles, x, y) };
}

// Packs circles of the given radii, in the order given, so that none overlap and each touches its neighbors; returns
// their centers relative to the center of their smallest enclosing circle, and that circle's radius.
export function packCircles(radii) {
  const circles = radii.map((r) => ({ r, x: 0, y: 0 }));
  if (circles.length > 1) {
    circles[0].x = -circles[1].r;
    circles[1].x = circles[0].r;
  }
  if (circles.length > 2) {
    placeTangent(circles[1], circles[0], circles[2]);
    let a = chainNode(circles[0]), b = chainNode(circles[1]), c = chainNode(circles[2]);
    a.next = c.previous = b;
    b.next = a.previous = c;
    c.next = b.previous = a;
    for (let index = 3; index < circles.length; index += 1) {
      const circle = circles[index];
      let placed = false;
      while (!placed) {
        placeTangent(a.circle, b.circle, circle);
        let j = b.next, k = a.previous, aheadLength = b.circle.r, behindLength = a.circle.r, blocked = false;
        do {
          if (aheadLength <= behindLength) {
            if (overlaps(j.circle, circle)) {
              b = j;
              blocked = true;
              break;
            }
            aheadLength += j.circle.r;
            j = j.next;
          } else {
            if (overlaps(k.circle, circle)) {
              a = k;
              blocked = true;
              break;
            }
            behindLength += k.circle.r;
            k = k.previous;
          }
        } while (j !== k.next);
        if (blocked) {
          a.next = b;
          b.previous = a;
        } else placed = true;
      }
      c = chainNode(circle);
      c.previous = a;
      c.next = b;
      a.next = b.previous = c;
      b = c;
      let best = chainScore(a);
      for (let node = c.next; node !== b; node = node.next) {
        const score = chainScore(node);
        if (score < best) {
          a = node;
          best = score;
        }
      }
      b = a.next;
    }
  }
  const enclosure = enclosingCircle(circles);
  return { radius: enclosure.r, centers: circles.map((circle) => ({ x: circle.x - enclosure.x, y: circle.y - enclosure.y })) };
}

// The smallest gap between any two of the placed circles; negative when two overlap.
export function smallestGap(circles) {
  let gap = Infinity;
  circles.forEach((a, index) => circles.slice(index + 1).forEach((b) => {
    gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r);
  }));
  return gap;
}
