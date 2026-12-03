import QRCode from "qrcode";

/**
 * Telegram-style QR as an SVG string: liquid modules (each corner rounds off where it has no neighbour),
 * rounded finder eyes, and a cleared centre carrying a code-bracket badge. Error correction "H" keeps it
 * scannable with ~30 % of the modules hidden under the badge.
 */
export function qrSvg(text: string, ink: string): string {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const on = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && !!qr.modules.get(r, c);
  const finder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  let L = Math.round(n * 0.26); if ((n - L) % 2) L += 1;
  const lo = (n - L) / 2, hi = lo + L;
  const logo = (r: number, c: number) => r >= lo && r < hi && c >= lo && c < hi;
  const dark = (r: number, c: number) => on(r, c) && !finder(r, c) && !logo(r, c);

  const R = 0.5;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!dark(r, c)) continue;
    const up = dark(r - 1, c), dn = dark(r + 1, c), lf = dark(r, c - 1), rt = dark(r, c + 1);
    const tl = !up && !lf ? R : 0, tr = !up && !rt ? R : 0, br = !dn && !rt ? R : 0, bl = !dn && !lf ? R : 0;
    const x = c, y = r;
    d += `M${x + tl} ${y}H${x + 1 - tr}${tr ? `A${tr} ${tr} 0 0 1 ${x + 1} ${y + tr}` : ""}V${y + 1 - br}${br ? `A${br} ${br} 0 0 1 ${x + 1 - br} ${y + 1}` : ""}H${x + bl}${bl ? `A${bl} ${bl} 0 0 1 ${x} ${y + 1 - bl}` : ""}V${y + tl}${tl ? `A${tl} ${tl} 0 0 1 ${x + tl} ${y}` : ""}Z`;
  }

  const eye = (x: number, y: number) =>
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${ink}" stroke-width="1"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.95" fill="${ink}"/>`;

  const cx = n / 2, rad = L * 0.4, s = (rad * 1.05) / 12;
  const badge =
    `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="${ink}"/>` +
    `<g transform="translate(${cx - 12 * s} ${cx - 12 * s}) scale(${s})" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="geometricPrecision"><path d="${d}" fill="${ink}"/>${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}${badge}</svg>`;
}
