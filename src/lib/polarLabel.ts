/* Radius that leaves room for the axis labels when a polar chart is drawn at phone width. */
export function compactPolarRadius(width: number): number {
  return Math.max(56, Math.min(150, width / 2 - 62));
}

/* Axis label around a polar chart. Compact charts pull labels in and break the two that sit
 * level with the centre onto two lines, where a phone has the least width to spare. */
export function drawPolarLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  angle: number,
  cx: number,
  cy: number,
  radius: number,
  compact: boolean,
  offset: { x: number; y: number }
) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  ctx.textAlign = cos > 0.25 ? "left" : cos < -0.25 ? "right" : "center";
  ctx.textBaseline = "middle";
  if (!compact) {
    ctx.fillText(text, cx + cos * (radius + offset.x), cy + sin * (radius + offset.y));
    return;
  }
  if (Math.abs(cos) > 0.9) {
    const at = Math.max(text.lastIndexOf(" "), text.lastIndexOf("-")) + 1;
    const lines = at > 0 ? [text.slice(0, at).trim(), text.slice(at)] : [text];
    lines.forEach((line, i) => {
      ctx.fillText(line, cx + cos * (radius + 14), cy + (i - (lines.length - 1) / 2) * 14);
    });
    return;
  }
  ctx.fillText(text, cx + cos * (radius + 18), cy + sin * (radius + 24));
}
