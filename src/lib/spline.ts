interface Point2D {
  x: number;
  y: number;
}

/* Closed smooth Catmull-Rom spline path on Canvas2D (zero sharp polygon edges). */
export function drawClosedSpline(ctx: CanvasRenderingContext2D, pts: Point2D[]) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    if (i === 0) ctx.moveTo(p1.x, p1.y);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  ctx.closePath();
}

/* Evaluate a normalized position u in [0, 1) along a closed Catmull-Rom spline. */
export function sampleClosedSpline(pts: Point2D[], u: number): Point2D {
  const n = pts.length;
  if (n === 0) return { x: 0, y: 0 };
  const wrapped = ((u % 1) + 1) % 1;
  const segF = wrapped * n;
  const i = Math.floor(segF) % n;
  const t = segF - Math.floor(segF);

  const p0 = pts[(i - 1 + n) % n];
  const p1 = pts[i];
  const p2 = pts[(i + 1) % n];
  const p3 = pts[(i + 2) % n];

  const cp1x = p1.x + (p2.x - p0.x) / 6;
  const cp1y = p1.y + (p2.y - p0.y) / 6;
  const cp2x = p2.x - (p3.x - p1.x) / 6;
  const cp2y = p2.y - (p3.y - p1.y) / 6;
  const mt = 1 - t;

  return {
    x:
      mt * mt * mt * p1.x +
      3 * mt * mt * t * cp1x +
      3 * mt * t * t * cp2x +
      t * t * t * p2.x,
    y:
      mt * mt * mt * p1.y +
      3 * mt * mt * t * cp1y +
      3 * mt * t * t * cp2y +
      t * t * t * p2.y,
  };
}
