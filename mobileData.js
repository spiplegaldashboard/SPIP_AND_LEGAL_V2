import { loadSertifikat } from './sertifikat';
import { loadAllLatestCounts } from './ujiriksa';
import { loadKalibrasi } from './kalibrasi';
import { loadRecom } from './recom';
import { db } from './db';
import { countPendingApproval } from './p2h';

const safe = (p) => p.catch(() => null);

// Ringkasan angka per modul untuk Beranda HP.
let _memo = null;
let _memoAt = 0;

// Ringkasan beranda HP disimpan 20 detik di memori server: buka beranda dan menu Aplikasi berturut-turut tanpa menunggu database.
export async function loadMobileSummary() {
  if (_memo && Date.now() - _memoAt < 20000) return _memo;
  const v = await loadMobileSummaryRaw();
  _memo = v;
  _memoAt = Date.now();
  return v;
}

async function loadMobileSummaryRaw() {
  const [sert, uji, kal, rec, p2h, appr] = await Promise.all([
    safe(loadSertifikat({ v: 'sert' })),
    safe(loadAllLatestCounts()),
    safe(loadKalibrasi({})),
    safe(loadRecom({})),
    safe(db().query('SELECT count(*)::int AS n FROM p2h_unit WHERE is_active')),
    safe(countPendingApproval()),
  ]);
  return {
    sert: sert ? sert.kpi : null,
    uji,
    kal: kal ? kal.kpi : null,
    rec: rec ? { ...rec.kpi } : null,
    p2h: p2h ? p2h[0].n : null,
    appr: typeof appr === 'number' ? appr : 0,
  };
}

// Jumlah yang perlu perhatian (kedaluwarsa dan akan segera habis) per menu, untuk titik merah / kuning di ikon.
export function badgeOf(sum, key) {
  const g = (o, ...ks) => (o ? ks.reduce((a, k) => a + (o[k] || 0), 0) : 0);
  if (!sum) return { n: 0, bad: false };
  if (key === 'sertifikat') return { n: g(sum.sert, 'exp', 'soon'), bad: g(sum.sert, 'exp') > 0 };
  if (key === 'uji') return { n: g(sum.uji, 'exp', 'soon'), bad: g(sum.uji, 'exp') > 0 };
  if (key === 'kal') return { n: g(sum.kal, 'exp', 'soon', 'belum'), bad: g(sum.kal, 'exp', 'belum') > 0 };
  if (key === 'appr') return { n: sum.appr || 0, bad: (sum.appr || 0) > 0 };
  if (key === 'rec') return { n: g(sum.rec, 'exp', 'soon', 'belum'), bad: g(sum.rec, 'exp', 'belum') > 0 };
  return { n: 0, bad: false };
}
