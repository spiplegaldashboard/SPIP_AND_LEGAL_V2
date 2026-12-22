// Frekuensi inspeksi aset dari kolom assets.periode (teks bebas hasil impor: Daily, Weekly, Monthly, Every 3 Months, ...).
// Kunci: h harian, w mingguan, m bulanan, q tiga bulanan, o lainnya (2 bulan, semester, tahunan).
export const FREQ_TABS = [
  ['h', 'Harian'],
  ['w', 'Mingguan'],
  ['m', 'Bulanan'],
  ['q', '3 Bulanan'],
  ['o', 'Semester / Tahunan'],
];

export const FREQ_EXPR = String.raw`(CASE WHEN lower(a.periode) ~ '(daily|harian|hari|day)' THEN 'h' WHEN lower(a.periode) ~ '(week|minggu)' THEN 'w' ELSE (CASE LEAST(12, GREATEST(1, COALESCE(NULLIF(substring(lower(a.periode) from '(\d+)\s*(?:month|bulan)'), '')::int, CASE WHEN lower(a.periode) ~ '(year|tahun|annual)' THEN 12 WHEN lower(a.periode) ~ '(semester|half)' THEN 6 WHEN lower(a.periode) ~ '(quarter|triwulan|kuartal)' THEN 3 ELSE 1 END))) WHEN 1 THEN 'm' WHEN 3 THEN 'q' ELSE 'o' END) END)`;

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (s) => new Date(`${s}T00:00:00Z`);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// Kolom grid per frekuensi: [{ label, sub, from, to }] dengan tanggal ISO inklusif.
export function freqCols(fr, year, bln) {
  const cols = [];
  if (fr === 'h' || fr === 'w') {
    const [y, m] = bln.split('-').map(Number);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    if (fr === 'h') {
      for (let d = 1; d <= last; d++) { const s = `${bln}-${pad(d)}`; cols.push({ label: String(d), sub: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][utc(s).getUTCDay()], from: s, to: s }); }
      return cols;
    }
    // Minggu Senin–Minggu yang beririsan dengan bulan, dipotong di batas bulan.
    const first = utc(`${bln}-01`);
    let cur = new Date(first.getTime() - ((first.getUTCDay() + 6) % 7) * 864e5);
    const end = utc(`${bln}-${pad(last)}`);
    let n = 1;
    while (cur <= end) {
      const wk = new Date(cur.getTime() + 6 * 864e5);
      const from = cur < first ? `${bln}-01` : iso(cur);
      const to = wk > end ? `${bln}-${pad(last)}` : iso(wk);
      cols.push({ label: `Mgg ${n}`, sub: `${from.slice(8)}–${to.slice(8)} ${MON[m - 1]}`, from, to });
      cur = new Date(cur.getTime() + 7 * 864e5);
      n += 1;
    }
    return cols;
  }
  if (fr === 'q') {
    for (let q = 0; q < 4; q++) cols.push({ label: `Q${q + 1}`, sub: `${MON[q * 3]}–${MON[q * 3 + 2]}`, from: `${year}-${pad(q * 3 + 1)}-01`, to: iso(new Date(Date.UTC(year, q * 3 + 3, 0))) });
    return cols;
  }
  if (fr === 'o') {
    for (let h = 0; h < 2; h++) cols.push({ label: `Semester ${h + 1}`, sub: `${MON[h * 6]}–${MON[h * 6 + 5]}`, from: `${year}-${pad(h * 6 + 1)}-01`, to: iso(new Date(Date.UTC(year, h * 6 + 6, 0))) });
    return cols;
  }
  for (let m = 0; m < 12; m++) cols.push({ label: MON[m], sub: '', from: `${year}-${pad(m + 1)}-01`, to: iso(new Date(Date.UTC(year, m + 1, 0))) });
  return cols;
}

// Awal jendela periode berjalan (untuk "sudah / belum" pada periode ini).
export function windowStart(fr, today) {
  const d = utc(today);
  if (fr === 'h') return today;
  if (fr === 'w') return iso(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5));
  if (fr === 'q') return `${today.slice(0, 4)}-${pad(Math.floor(d.getUTCMonth() / 3) * 3 + 1)}-01`;
  if (fr === 'o') return `${today.slice(0, 4)}-${pad(Math.floor(d.getUTCMonth() / 6) * 6 + 1)}-01`;
  return `${today.slice(0, 7)}-01`;
}

export const FREQ_NAME = { h: 'hari ini', w: 'minggu ini', m: 'bulan ini', q: 'triwulan ini', o: 'semester ini' };

// Awal jendela periode berjalan per baris aset (sama dengan windowStart), untuk SQL. t = placeholder tanggal hari ini, mis. '$1'.
export const winSql = (t) => `(CASE ${FREQ_EXPR} WHEN 'h' THEN ${t}::date WHEN 'w' THEN date_trunc('week', ${t}::date)::date WHEN 'q' THEN date_trunc('quarter', ${t}::date)::date WHEN 'o' THEN make_date(EXTRACT(YEAR FROM ${t}::date)::int, ((EXTRACT(MONTH FROM ${t}::date)::int - 1) / 6) * 6 + 1, 1) ELSE date_trunc('month', ${t}::date)::date END)`;

// "Sudah diinspeksi pada periode berjalan": tanggal terakhir di data aset atau catatan checklist, sama dengan dashboard komputer.
export const doneSql = (t) => `(a.last_inspection >= ${winSql(t)} OR EXISTS (SELECT 1 FROM inspections i WHERE i.asset_id = a.id AND i.kind = 'inspeksi' AND i.inspected_on >= ${winSql(t)}))`;
