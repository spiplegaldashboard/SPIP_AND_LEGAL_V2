// Grafik donat kecil/besar untuk HP. segs: [{ n, color }]; total default = jumlah n. Busur digambar dengan animasi.
export default function MRing({ segs = [], total, size = 120, stroke = 12, children, label }) {
  const R = 50 - stroke / 2; const C = 2 * Math.PI * R;
  const tot = total || segs.reduce((a, s) => a + (s.n || 0), 0) || 1;
  let off = 0;
  const arcs = segs.filter((s) => s.n > 0).map((s) => {
    const len = Math.max((s.n / tot) * C - (segs.length > 1 ? 1.2 : 0), 0.5);
    const a = { s, len, off };
    off += (s.n / tot) * C;
    return a;
  });
  return (
    <div className="mr" style={{ '--mr': `${size}px` }} role="img" aria-label={label || ''}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="bg" cx="50" cy="50" r={R} strokeWidth={stroke} />
        {arcs.map((a, i) => (
          <circle key={i} className="arc" cx="50" cy="50" r={R} strokeWidth={stroke} stroke={a.s.color} strokeDasharray={`${a.len} ${C}`} strokeDashoffset={-a.off} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </svg>
      <div className="mr-c">{children}</div>
    </div>
  );
}
